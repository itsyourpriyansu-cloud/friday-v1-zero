// Your own desk. Every change needs a reason and is written down for good.
import { AppError, pool, withStore } from '../../db.ts'
import { type Body, text } from '../../input.ts'
import { hidePrivate } from '../ai/checks.ts'

/** Everything stuck or waiting for you, oldest first. References only. */
export const needsYou = async () => (await pool.query('select * from needs_admin()')).rows
export const shops = async () => (await pool.query(`select s.id, s.handle, s.name, s.vertical "type", s.status, s.city, s.instagram, s.whatsapp_number "whatsapp", s.fssai_number "fssai", s.created_at "since", s.ai_off "repliesOff",
  (select jsonb_build_object('status', a.status, 'at', a.created_at) from creator_applications a where a.asked_store_id = s.id order by a.created_at desc limit 1) "application" from stores s order by s.created_at desc limit 200`)).rows

/** Written replies: are they stopped for everyone, and which ones did sellers call wrong. Numbers, addresses and links in a buyer's words are hidden. */
export const replies = async () => ({
  off: (await pool.query('select ai_off from controls')).rows[0].ai_off as boolean,
  reported: (await pool.query('select * from reported_replies()')).rows.map(r => ({ ...r, question: r.question && hidePrivate(r.question) })),
})
/** Stops or starts written replies for one shop, or for all of them. Chats keep working, and the sellers answer by hand. */
export async function switchReplies(adminId: string, storeId: string | null, b: Body) {
  if (typeof b.off !== 'boolean') throw new AppError('BAD_INPUT', 400, { field: 'off' })
  await pool.query('select switch_replies($1, $2, $3, $4)', [adminId, storeId, b.off, text(b.reason, 'reason', 500)])
  return { ok: true }
}

async function find(ref: string) {
  const storeId = (await pool.query(`select find_store('order_ref', $1) s`, [ref.toUpperCase()])).rows[0].s
  if (!storeId) throw new AppError('ORDER_NOT_FOUND', 404)
  return storeId as string
}
/** For a buyer or seller who asks you for help. No chat, address, sizes or full phone number. */
export async function order(ref: string) {
  const storeId = await find(ref)
  return withStore(storeId, async db => (await db.query(`select o.public_ref "ref", s.handle "shop", o.state, o.due_at "due", o.total_paise::float8 "totalPaise", o.paid_paise::float8 "paidPaise", o.cash_paise::float8 "cashPaise", o.pin_attempts >= 5 "codeLocked", right(c.phone, 4) "phoneEnds",
      (select jsonb_agg(jsonb_build_object('purpose', p.purpose, 'amountPaise', p.amount_paise, 'status', p.status, 'at', p.captured_at) order by p.created_at) from payments p where p.order_id = o.id) "payments",
      (select jsonb_agg(jsonb_build_object('amountPaise', r.amount_paise, 'status', r.status, 'reason', r.reason)) from refunds r join payments p on p.id = r.payment_id where p.order_id = o.id) "refunds",
      (select jsonb_agg(jsonb_build_object('kind', e.kind, 'by', e.actor, 'at', e.created_at) order by e.id) from order_events e where e.order_id = o.id) "history"
    from orders o join stores s on s.id = o.store_id join customers c on c.id = o.customer_id where o.public_ref = $1`, [ref.toUpperCase()])).rows[0], true)
}
/** After five wrong pickup codes. Speak to the buyer first. */
export async function unlock(adminId: string, ref: string, b: Body) {
  const storeId = await find(ref), reason = text(b.reason, 'reason', 500)
  await withStore(storeId, async db => {
    if (!(await db.query('update orders set pin_attempts = 0 where public_ref = $1 and pin_attempts >= 5', [ref.toUpperCase()])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
    await db.query(`insert into audit_log (actor_user_id, store_id, action, reason, data) values ($1, $2, 'order.unlocked', $3, $4)`, [adminId, storeId, reason, { ref }])
  })
  return { ok: true }
}
/** A refund that failed is tried again. */
export async function retryRefund(adminId: string, ref: string, b: Body) {
  const storeId = await find(ref), reason = text(b.reason, 'reason', 500)
  await withStore(storeId, async db => {
    const ids = (await db.query(`update refunds r set status = 'queued' from payments p join orders o on o.id = p.order_id where p.id = r.payment_id and o.public_ref = $1 and r.status in ('failed','on_hold') returning p.id`, [ref.toUpperCase()])).rows.map(r => r.id)
    if (!ids.length) throw new AppError('NOTHING_TO_DECIDE', 409)
    await db.query(`update outbox set done_at = null, attempts = 0, run_at = now() where topic = 'refund.requested' and payload->>'payment_id' = any($1)`, [ids])
    await db.query(`insert into audit_log (actor_user_id, store_id, action, reason, data) values ($1, $2, 'refund.retried', $3, $4)`, [adminId, storeId, reason, { ref }])
  })
  return { ok: true }
}
export async function hideReview(adminId: string, ref: string, b: Body) {
  const storeId = await find(ref), reason = text(b.reason, 'reason', 500)
  await withStore(storeId, async db => {
    if (!(await db.query('update reviews set hidden_reason = $2 where order_id = (select id from orders where public_ref = $1)', [ref.toUpperCase(), reason])).rowCount) throw new AppError('NOT_FOUND', 404)
    await db.query(`insert into audit_log (actor_user_id, store_id, action, reason, data) values ($1, $2, 'review.hidden', $3, $4)`, [adminId, storeId, reason, { ref }])
  })
  return { ok: true }
}
