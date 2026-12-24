import type { PoolClient } from 'pg'
import { AppError, log, pool, withStore } from '../../db.ts'
import type { Access } from '../chat/index.ts'
import { isUuid } from '../chat/index.ts'
import { detailKey, SHOP_TYPES } from '../../shop-types.ts'
import { checkAndFill, sellerOnly } from './checks.ts'
import { type Context, readContext } from './facts.ts'
import { MODELS } from './models.ts'

const REPORTS = ['wrong_fact', 'wrong_tone', 'misunderstood', 'other']
const month = `date_trunc('month', now() at time zone 'Asia/Kolkata')::date`

/** The model this shop's replies are written with. Nothing while you have stopped them, for this shop or for all. */
export const modelFor = async (db: Pick<PoolClient, 'query'>, storeId: string): Promise<{ id: string; kind: string } | undefined> => (await db.query('select id, kind from ai_models where in_use and ai_on($1)', [storeId])).rows[0]

function sellersOnly(who: Access) { if (who.side !== 'seller') throw new AppError('SELLERS_ONLY', 403) }

/** Puts a request in the queue. Asking twice returns the same request. */
export async function requestDraft(who: Access): Promise<{ draftId: string }> {
  sellersOnly(who)
  return withStore(who.storeId, async db => {
    if (!(await db.query('select ai_on($1) "on"', [who.storeId])).rows[0].on) throw new AppError('AI_OFF', 409)
    // "do update" changes nothing, but returns the open request, even one another tab made at this moment.
    const { rows } = await db.query(`insert into ai_drafts (store_id, chat_id) values ($1, $2)
      on conflict (chat_id) where status in ('waiting','working') do update set chat_id = excluded.chat_id returning id`, [who.storeId, who.chatId])
    return { draftId: rows[0].id }
  })
}

export async function reportDraft(who: Access, draftId: string, report: unknown) {
  sellersOnly(who)
  if (typeof report !== 'string' || !REPORTS.includes(report)) throw new AppError('BAD_REPORT', 400)
  await withStore(who.storeId, async db => {
    const { rowCount } = await db.query('update ai_drafts set report = $3 where id = $1 and chat_id = $2', [isUuid(draftId) ? draftId : null, who.chatId, report])
    if (!rowCount) throw new AppError('DRAFT_NOT_FOUND', 404)
  })
}

export async function saveAnswer(storeId: string, topic: string, body: unknown) {
  if (!/^[a-z][a-z_]{1,28}[a-z]$/.test(topic) || typeof body !== 'string' || !body.trim() || body.length > 500 || body.includes('\0')) throw new AppError('BAD_ANSWER', 400)
  await withStore(storeId, db => saveAnswerIn(db, storeId, topic, body.trim()))
}
export const saveAnswerIn = (db: PoolClient, storeId: string, topic: string, body: string) => db.query(`insert into store_answers (store_id, topic, body) values ($1, $2, $3)
    on conflict (store_id, topic) do update set body = excluded.body, updated_at = now()`, [storeId, topic, body])

/** Removes a saved answer. The AI then has no such fact, so that question goes to the seller. */
export const deleteAnswer = (storeId: string, topic: string) =>
  withStore(storeId, db => db.query('delete from store_answers where topic = $1', [topic]))

/** The newest draft for the seller's screen, or nothing once it has been used or ignored. */
export const latestDraft = async (db: PoolClient, chatId: string) => (await db.query(
  `select * from (select id, status, model_id "model", body, template, note, reason, took_ms "tookMs", outcome from ai_drafts
   where chat_id = $1 order by created_at desc limit 1) d where outcome is null`, [chatId])).rows[0] ?? null

/** Worker only: asks for a draft in every chat that is waiting without one. */
export const queueDrafts = async (): Promise<number> => (await pool.query('select queue_auto_drafts() n')).rows[0].n

/** The seller approved many drafts together. Each is worked out again first (about 1 ms), and is sent only if every word is still the same. */
export async function sendReady(storeId: string, draftIds: unknown): Promise<{ draftId: string; sent: boolean; reason?: string }[]> {
  if (!Array.isArray(draftIds) || !draftIds.length || draftIds.length > 50 || !draftIds.every(isUuid)) throw new AppError('BAD_DRAFTS', 400)
  const model = await modelFor(pool, storeId), results = []
  for (const draftId of new Set(draftIds as string[])) {
    // One that fails must not stop or undo the others, so each has its own transaction.
    results.push(await withStore(storeId, async db => {
      // The chat is locked first, as every other sender does, so a double tap waits and then sees "sent".
      await db.query('select 1 from chats where id = (select chat_id from ai_drafts where id = $1) for update', [draftId])
      const d = (await db.query('select chat_id, status, outcome, body, model_id from ai_drafts where id = $1', [draftId])).rows[0]
      if (d?.outcome === 'sent') return { draftId, sent: true }                           // a double tap
      const context = d?.status === 'ready' && !d.outcome && d.chat_id && d.model_id === model?.id ? await readContext(db, d.chat_id) : undefined
      // A big model words things differently each time, so its drafts cannot be compared and are approved one by one.
      const now = context && model && model.kind !== 'llama' ? await think(context, model) : undefined
      if (now?.status !== 'ready' || now.body !== d.body) {
        await db.query(`update ai_drafts set status = 'stale', reason = 'FACTS_CHANGED' where id = $1 and status = 'ready' and outcome is null`, [draftId])
        return { draftId, sent: false, reason: 'CHANGED' }
      }
      await db.query('update ai_drafts set in_bulk = true, for_seq = $2, facts_rev = $3, finished_at = now() where id = $1', [draftId, context!.lastSeq, context!.factsRev])
      // The draft's own ID is the message's ID, so sending twice still makes one message.
      await db.query(`select post_message($1, 'seller', $2, $3, $2)`, [d.chat_id, draftId, d.body])
      return { draftId, sent: true }
    }).catch(err => { if (['REPLY_TIME_OVER', 'CHANNEL_OFF', 'TOO_LONG_FOR_INSTAGRAM'].includes(err?.message)) return { draftId, sent: false, reason: err.message as string }
      if (err?.message !== 'DRAFT_OUT_OF_DATE' && err?.message !== 'CHAT_NOT_FOUND') throw err; return { draftId, sent: false, reason: 'CHANGED' } }))
  }
  return results
}

/** What the seller has not filled in yet. Every line here is a question the AI must otherwise hand over. Most asked first. */
export const missingDetails = (storeId: string) => withStore(storeId, async db => {
  const { vertical } = (await db.query('select vertical from stores where id = $1', [storeId])).rows[0], type = SHOP_TYPES[vertical]!
  const kept = (await db.query(`select topic, body from store_answers where topic !~ '_(hi|te)$' order by topic`)).rows, saved = kept.map(r => r.topic), items = (await db.query('select id, title, attributes from offerings where is_live order by sort_order, title')).rows
  const asked = new Map((await db.query(`select note, count(*)::int n from ai_drafts where status = 'needs_seller' and reason = 'UNKNOWN_FACT' and created_at > now() - interval '30 days' group by note`)).rows.map(r => [r.note, r.n]))
  return {
    saved: kept.map(k => ({ ...k, question: type.answers[k.topic] ?? null })),
    answers: Object.entries(type.answers).filter(([topic]) => !saved.includes(topic)).map(([topic, question]) => ({ topic, question, asked: asked.get(topic) ?? 0 })).sort((a, b) => b.asked - a.asked),
    items: items.map(i => ({ id: i.id, title: i.title, missing: Object.entries(type.item).filter(([k]) => i.attributes[k] === undefined || i.attributes[k] === '').map(([key, label]) => ({ key, label })) })).filter(i => i.missing.length),
  }
})

/** Fills one detail of one listing. */
export async function saveItemDetail(storeId: string, itemId: string, label: string, value: unknown) {
  const key = detailKey(label)
  if (!key || typeof value !== 'string' || !value.trim() || value.length > 200 || /[\0{}]/.test(value)) throw new AppError('BAD_ANSWER', 400)
  await withStore(storeId, async db => {
    const { rowCount } = await db.query('update offerings set attributes = attributes || jsonb_build_object($2::text, $3::text) where id = $1', [isUuid(itemId) ? itemId : null, key, value.trim()])
    if (!rowCount) throw new AppError('ITEM_NOT_FOUND', 404)
  })
}

export type Result = { status: string; model?: string; template?: string; body?: string; note?: string; reason?: string; item?: string }

/** Takes one waiting draft and finishes it. Returns false when nothing is waiting. */
export async function workOnce(leaseSeconds: number): Promise<boolean> {
  const job = (await pool.query('select * from claim_draft(make_interval(secs => $1))', [leaseSeconds])).rows[0]
  if (!job) return false
  const started = performance.now()
  const context = await withStore(job.store_id, db => readContext(db, job.chat_id))
  if (!context) return true                                    // the chat was deleted meanwhile

  const model = await modelFor(pool, job.store_id)
  const result = await think(context, model)
  const tookMs = Math.round(performance.now() - started)
  const status = await withStore(job.store_id, async db => {
    const chat = (await db.query(`select last_seq, facts_rev + (select facts_rev from stores where id = store_id) facts_rev
      from chats where id = $1 for update`, [job.chat_id])).rows[0]
    const reason = chat?.last_seq !== context.lastSeq ? 'NEW_MESSAGE' : chat.facts_rev !== context.factsRev ? 'FACTS_CHANGED' : undefined
    const final: Result = reason ? { status: 'stale', model: result.model, reason } : result
    // "attempts" makes sure a slow worker cannot overwrite the one that replaced it.
    const saved = await db.query(`update ai_drafts set status = $3, model_id = $4, template = $5, body = $6, note = $7, reason = $8,
        for_seq = $9, took_ms = $10, facts_rev = $11, item = $12, finished_at = now(), lease_until = null where id = $1 and attempts = $2 and status = 'working'`,
      [job.id, job.attempts, final.status, final.model, final.template, final.body, final.note, final.reason, context.lastSeq, tookMs, context.factsRev, final.item])
    if (saved.rowCount && final.status === 'ready') await db.query(`insert into usage_counters values ($1, ${month}, 'ai_drafts', 1)
      on conflict (store_id, period, metric) do update set used = usage_counters.used + 1`, [job.store_id])
    return saved.rowCount ? final.status : 'replaced'
  })
  log('draft_done', { draft: job.id, status, reason: result.reason, model: result.model, attempt: job.attempts, tookMs })
  return true
}

/** Rules first, then the model, then the checks. The test scorer runs this same function. */
export async function think(context: Context, model?: { id: string; kind: string }): Promise<Result> {
  if (!context.unanswered) return { status: 'no_reply', reason: 'NOTHING_TO_ANSWER' }
  if (context.photo) return { status: 'needs_seller', reason: 'PHOTO' }
  if (sellerOnly(context.unanswered)) return { status: 'needs_seller', reason: 'SELLER_TOPIC' }
  if (!model) return { status: 'failed', reason: 'NO_MODEL' }
  try {
    const answer = await MODELS[model.kind]!(context)
    if (answer.action === 'seller') return { status: 'needs_seller', model: model.id, note: answer.note, reason: 'MODEL_UNSURE' }
    if (answer.action === 'nothing') return { status: 'no_reply', model: model.id, reason: 'NOTHING_TO_ANSWER' }
    const checked = checkAndFill(answer.reply, { ...context.facts, ...answer.facts })
    return checked.ok
      ? { status: 'ready', model: model.id, template: answer.reply, body: checked.body, note: answer.note, item: answer.facts?.listing }
      // Reaching for a fact we do not have means the seller knows something the system does not.
      : { status: checked.reason === 'UNKNOWN_FACT' ? 'needs_seller' : 'blocked', model: model.id, note: answer.note, reason: checked.reason }
  } catch (err) {
    if (!(err instanceof AppError)) throw err
    return { status: 'failed', model: model.id, reason: err.message }
  }
}
