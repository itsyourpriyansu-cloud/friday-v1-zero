import type { PoolClient } from 'pg'
import { AppError, log, pool, withStore } from '../../db.ts'
import type { Access } from '../chat/index.ts'
import { isUuid } from '../chat/index.ts'
import { checkAndFill, sellerOnly } from './checks.ts'
import { type Context, readContext } from './facts.ts'
import { MODELS } from './models.ts'

const FREE_DRAFTS_A_MONTH = 20
const REPORTS = ['wrong_fact', 'wrong_tone', 'misunderstood', 'other']
const month = `date_trunc('month', now() at time zone 'Asia/Kolkata')::date`

function sellersOnly(who: Access) { if (who.side !== 'seller') throw new AppError('SELLERS_ONLY', 403) }

/** Puts a request in the queue. Asking twice returns the same request. */
export async function requestDraft(who: Access): Promise<{ draftId: string }> {
  sellersOnly(who)
  return withStore(who.storeId, async db => {
    const used = await db.query(`select 1 from stores s join usage_counters u on u.store_id = s.id and u.metric = 'ai_drafts' and u.period = ${month}
      where s.id = $1 and s.plan = 'free' and u.used >= $2`, [who.storeId, FREE_DRAFTS_A_MONTH])
    if (used.rowCount) throw new AppError('DRAFT_LIMIT', 429)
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
  await withStore(storeId, db => db.query(`insert into store_answers (store_id, topic, body) values ($1, $2, $3)
    on conflict (store_id, topic) do update set body = excluded.body, updated_at = now()`, [storeId, topic, body.trim()]))
}

/** Removes a saved answer. The AI then has no such fact, so that question goes to the seller. */
export const deleteAnswer = (storeId: string, topic: string) =>
  withStore(storeId, db => db.query('delete from store_answers where topic = $1', [topic]))

/** The newest draft for the seller's screen, or nothing once it has been used or ignored. */
export const latestDraft = async (db: PoolClient, chatId: string) => (await db.query(
  `select * from (select id, status, model_id "model", body, template, note, reason, took_ms "tookMs", outcome from ai_drafts
   where chat_id = $1 order by created_at desc limit 1) d where outcome is null`, [chatId])).rows[0] ?? null

export type Result = { status: string; model?: string; template?: string; body?: string; note?: string; reason?: string }

/** Takes one waiting draft and finishes it. Returns false when nothing is waiting. */
export async function workOnce(leaseSeconds: number): Promise<boolean> {
  const job = (await pool.query('select * from claim_draft(make_interval(secs => $1))', [leaseSeconds])).rows[0]
  if (!job) return false
  const started = performance.now()
  const context = await withStore(job.store_id, db => readContext(db, job.chat_id))
  if (!context) return true                                    // the chat was deleted meanwhile

  const model = (await pool.query('select id, kind from ai_models where in_use')).rows[0]
  const result = await think(context, model)
  const tookMs = Math.round(performance.now() - started)
  const status = await withStore(job.store_id, async db => {
    const chat = (await db.query(`select last_seq, facts_rev + (select facts_rev from stores where id = store_id) facts_rev
      from chats where id = $1 for update`, [job.chat_id])).rows[0]
    const reason = chat?.last_seq !== context.lastSeq ? 'NEW_MESSAGE' : chat.facts_rev !== context.factsRev ? 'FACTS_CHANGED' : undefined
    const final: Result = reason ? { status: 'stale', model: result.model, reason } : result
    // "attempts" makes sure a slow worker cannot overwrite the one that replaced it.
    const saved = await db.query(`update ai_drafts set status = $3, model_id = $4, template = $5, body = $6, note = $7, reason = $8,
        for_seq = $9, took_ms = $10, facts_rev = $11, finished_at = now(), lease_until = null where id = $1 and attempts = $2 and status = 'working'`,
      [job.id, job.attempts, final.status, final.model, final.template, final.body, final.note, final.reason, context.lastSeq, tookMs, context.factsRev])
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
  if (sellerOnly(context.unanswered)) return { status: 'needs_seller', reason: 'SELLER_TOPIC' }
  if (!model) return { status: 'failed', reason: 'NO_MODEL' }
  try {
    const answer = await MODELS[model.kind]!(context)
    if (answer.action === 'seller') return { status: 'needs_seller', model: model.id, note: answer.note, reason: 'MODEL_UNSURE' }
    if (answer.action === 'nothing') return { status: 'no_reply', model: model.id, reason: 'NOTHING_TO_ANSWER' }
    const checked = checkAndFill(answer.reply, context.facts)
    return checked.ok
      ? { status: 'ready', model: model.id, template: answer.reply, body: checked.body, note: answer.note }
      // Reaching for a fact we do not have means the seller knows something the system does not.
      : { status: checked.reason === 'UNKNOWN_FACT' ? 'needs_seller' : 'blocked', model: model.id, note: answer.note, reason: checked.reason }
  } catch (err) {
    if (!(err instanceof AppError)) throw err
    return { status: 'failed', model: model.id, reason: err.message }
  }
}
