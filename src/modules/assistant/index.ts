// The seller's assistant. One loop, five steps: understand, check permission, find the row, propose or read, remember.
// The model only picks a tool from the list. It cannot write SQL, reach another shop, or change anything by itself.
import { AppError, log, withStore } from '../../db.ts'
import { allow, may, type Member } from '../../permissions.ts'
import { isUuid } from '../chat/index.ts'
import { type Ask, type Plan, type Reply, type Slots, TOOLS } from './tools.ts'
import { command, numbers, orderRef } from './understand.ts'

const A_MINUTE = 30, CONFIRM_MINUTES = 15, UNDO_HOURS = 24, REMEMBER_MINUTES = 30
export const LIMITS = { read: 0.35, write: 0.45 }
export type Action = { id: string; summary: string; show: [string, string]; note?: string; warning?: string; final: boolean; status: string }
export type Answer = Reply & { unsure?: true } & { action?: Action | { id: string; status: string; summary: string } }
type About = { tool: string; slots: Slots; need?: boolean; text?: string; action?: string }

const HELP: Reply = { text: 'I can tell you about your shop and change it for you. Nothing changes until you confirm.', choices: ['What are my tasks today?', 'Who still has to pay?', 'How much did I earn this month?', 'What is waiting for my reply?'].map(say => ({ label: say, say })) }
const NEVER: Reply = { text: 'I do not do this one. Refunds, cancelling, deleting, bank details and buyers\' phone numbers stay in your own hands. Please open the order or settings page.' }
const YES = /^(?:yes|yeah|ok|okay|confirm|do it|go ahead|ha+n?|kar do|avunu|cheyandi|sare)(?: (?:please|ji|andi|do it|confirm))?\W*$/i, NO = /^(?:no|nahi|vaddu|cancel|stop|don'?t|leave it)(?: (?:it|please|thanks))?\W*$/i, UNDO = /^(?:please )?undo\b/i
const IT = /\b(?:it|its|that|this|same|iska|uska|isko|usko|ise|use|daani|daanni|deeni|adi|idi)\b/i, AND = /^(?:and|also|what about|how about|aur|mari)\b/i

const history = (who: Member, limit: number) => withStore(who.storeId, async db => (await db.query(
  `select id, sender, body, reply, about, created_at > now() - make_interval(mins => $3) fresh from assistant_messages where store_id = $1 and user_id = $2 order by id desc limit $4`, [who.storeId, who.userId, REMEMBER_MINUTES, limit])).rows, true)

export async function ask(who: Member, input: { text?: unknown; pick?: unknown }): Promise<Answer> {
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (!text || text.length > 500 || text.includes('\0')) throw new AppError('BAD_MESSAGE', 400)
  const pick = Object.fromEntries(Object.entries(input.pick && typeof input.pick === 'object' ? input.pick : {}).filter(([k, v]) => ['itemId', 'variantId', 'orderId'].includes(k) && isUuid(v))) as Slots
  const shop = await withStore(who.storeId, async db => {
    const { rows: [r] } = await db.query(`select (select vertical from stores where id = $1) shop, (select count(*)::int from assistant_messages where user_id = $2 and sender = 'seller' and created_at > now() - interval '1 minute') n`, [who.storeId, who.userId])
    if (r.n >= A_MINUTE) throw new AppError('TOO_FAST', 429)
    return r.shop as string
  }, true)
  const last = (await history(who, 1))[0], memory: About | undefined = last?.sender === 'assistant' && last.fresh ? last.about ?? undefined : undefined

  // A typed yes, no or undo means the last proposal and nothing older.
  let answer: Answer, about: About | undefined = memory
  if (memory?.action && (YES.test(text) || NO.test(text) || UNDO.test(text))) {
    const step = YES.test(text) ? 'confirm' : NO.test(text) ? 'cancel' : 'undo'
    const action = await decide(who, memory.action, step).catch(err => { if (!(err instanceof AppError)) throw err; return err.message })
    answer = typeof action === 'string' ? { text: SAID[action] ?? SAID.CHANGED! } : { text: DONE[action.status]!(action.summary), action }
    if (step !== 'confirm') about = { ...memory, action: step === 'cancel' ? undefined : memory.action }
  } else {
    const heard = command(text), words = text.split(/\s+/).length, known = Object.hasOwn(TOOLS, heard.tool)
    // A short reply to our own question finishes the earlier command. A new full command drops it.
    const goesOn = memory?.need && (Object.keys(pick).length > 0 || (words <= 6 && (heard.chance < 0.75 || heard.tool === memory.tool || (numbers(text).length > 0 && words <= 2))))
    const more = !goesOn && memory && AND.test(text) && words <= 8 && !(known && heard.chance > 0.8)
    const tool = goesOn || more ? memory!.tool : heard.tool, whole = goesOn && memory!.text ? `${memory!.text} ${text}` : text
    // "Set cupcakes to 800" names one number. If price or stock is not said, the tool asks.
    const sure = goesOn || more || (['set_price', 'set_stock'].includes(tool) && numbers(text).length === 1 && heard.chance >= LIMITS.read) || heard.chance >= (TOOLS[tool]?.kind === 'write' ? LIMITS.write : LIMITS.read)
    // "It" means the last thing we talked about, and only when no other order is named.
    const slots: Slots = { ...(goesOn || (IT.test(text) && !orderRef(text)) ? memory?.slots : {}), ...pick }
    if (tool === 'never' && heard.chance >= LIMITS.read) answer = NEVER
    else if (tool === 'help' && sure) answer = HELP
    else if (!sure || !Object.hasOwn(TOOLS, tool)) answer = { ...HELP, text: 'I am not sure what you want, so I changed nothing. You can ask like this:', unsure: true }
    else if (!may(who, TOOLS[tool]!.may)) answer = { text: 'Only the shop owner can see or change this.' }
    else {
      answer = await run(tool, { who, shop, text: whole, slots })
      about = { tool, slots: { ...slots, ...answer.slots }, need: answer.need, text: answer.need ? whole.slice(-600) : undefined, action: answer.action?.id }
    }
  }
  const { slots: _, ...reply } = answer
  await withStore(who.storeId, db => db.query(`insert into assistant_messages (store_id, user_id, sender, body, reply, about) values ($1, $2, 'seller', $3, null, null), ($1, $2, 'assistant', $4, $5, $6)`,
    [who.storeId, who.userId, text, reply.text, JSON.stringify(reply), about ? JSON.stringify(about) : null]))
  log('assistant', { tool: about?.tool, asked: Boolean(reply.need), action: reply.action?.id })
  return reply
}

async function run(name: string, asked: Ask): Promise<Answer> {
  const tool = TOOLS[name]!, { who } = asked
  if (tool.kind === 'read') return tool.run(asked)
  const plan: Plan | Reply = await withStore(who.storeId, db => tool.plan(db, asked), true)
  if ('text' in plan) return plan
  const id = await withStore(who.storeId, async db => {
    // A new proposal replaces the one still waiting, so an old button cannot surprise anyone.
    await db.query(`update assistant_actions set status = 'cancelled', decided_at = now() where user_id = $1 and status = 'waiting'`, [who.userId])
    return (await db.query(`insert into assistant_actions (store_id, user_id, tool, summary, input, before, after) values ($1, $2, $3, $4, $5, $6, $7) returning id`,
      [who.storeId, who.userId, name, plan.summary, plan.input, JSON.stringify(plan.before), JSON.stringify(plan.after)])).rows[0].id as string
  })
  return { text: 'Please check this change.', slots: plan.slots, action: { id, summary: plan.summary, show: plan.show, note: plan.note, warning: plan.warning, final: Boolean(tool.final), status: 'waiting' } }
}

const SAID: Record<string, string> = { CHANGED: 'Something changed since I showed you this, so I did nothing. Please ask again.', TOO_OLD: 'That was too long ago, so I did nothing. Please ask again.', CANNOT_UNDO: 'This one cannot be undone.', ACTION_CLOSED: 'That is already decided. I did nothing.', OWNER_ONLY: 'Only the shop owner can do this.' }
const DONE: Record<string, (what: string) => string> = { done: w => `Done. ${w}.`, cancelled: () => 'Cancelled. Nothing changed.', undone: w => `Undone, everything is back as it was. (${w})` }

/** Confirm, cancel or undo one proposal. The row is locked, so a double tap does it once. */
export async function decide(who: Member, id: string, step: 'confirm' | 'cancel' | 'undo'): Promise<{ id: string; status: string; summary: string }> {
  if (!isUuid(id)) throw new AppError('ACTION_NOT_FOUND', 404)
  return withStore(who.storeId, async db => {
    const a = (await db.query(`select *, created_at < now() - make_interval(mins => $3) old, decided_at < now() - make_interval(hours => $4) "oldUndo" from assistant_actions where id = $1 and user_id = $2 for update`, [id, who.userId, CONFIRM_MINUTES, UNDO_HOURS])).rows[0], tool = a && TOOLS[a.tool]
    if (!a || tool?.kind !== 'write') throw new AppError('ACTION_NOT_FOUND', 404)
    allow(who, tool.may)                                       // asked again: a role may have changed since
    const status = { confirm: 'done', cancel: 'cancelled', undo: 'undone' }[step]
    if (a.status === status) return { id, status, summary: a.summary }                  // a double tap
    if (a.status !== (step === 'undo' ? 'done' : 'waiting')) throw new AppError('ACTION_CLOSED', 409)
    if (step === 'undo' && tool.final) throw new AppError('CANNOT_UNDO', 409)
    if (step === 'confirm' ? a.old : step === 'undo' && a.oldUndo) throw new AppError('TOO_OLD', 409)
    if (step !== 'cancel') {
      const [from, to] = step === 'confirm' ? [a.before, a.after] : [a.after, a.before]
      if (!await tool.set(db, a.input, from, to, who.storeId)) throw new AppError('CHANGED', 409)
    }
    await db.query('update assistant_actions set status = $2, decided_at = now() where id = $1', [id, status])
    log('assistant_action', { action: id, tool: a.tool, status })
    return { id, status, summary: a.summary }
  })
}

/** The talk so far, and every change made through the assistant. */
export async function openAssistant(who: Member) {
  const talk = (await history(who, 40)).reverse().map(m => ({ sender: m.sender, body: m.body, reply: m.reply }))
  const changes = await withStore(who.storeId, async db => (await db.query(`select a.id, a.tool, a.summary, a.before, a.after, a.status, a.decided_at "at", u.name "by" from assistant_actions a join users u on u.id = a.user_id
    where a.store_id = $1 and a.status in ('done','undone') and ($2 or a.user_id = $3) order by a.decided_at desc limit 50`, [who.storeId, who.role === 'owner', who.userId])).rows, true)
  return { talk, changes: changes.map(c => { const t = TOOLS[c.tool]; return { ...c, canUndo: c.status === 'done' && t?.kind === 'write' && !t.final && Date.now() - c.at < UNDO_HOURS * 3600_000 } }) }
}
