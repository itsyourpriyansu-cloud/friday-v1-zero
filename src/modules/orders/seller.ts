// What a seller does with an order: see it, move it along, change the price, hand it over, cancel it.
import type { PoolClient } from 'pg'
import { actAs, AppError, tell, withStore } from '../../db.ts'
import { type Body, date, india, int, maybe, oneOf, paise, text, time, uuid } from '../../input.ts'
import { may, type Member } from '../../permissions.ts'
import { pickupCode } from '../../secret.ts'
import { SHOP_TYPES, stage } from '../../shop-types.ts'
import { cancelAndRefund } from '../payments/index.ts'
import { usePhotos } from '../shop/index.ts'
import { readSizes, rebook, WITH } from './place.ts'

const LEFT = '(o.total_paise - o.paid_paise - o.cash_paise)::float8'
const TIMED = `exists (select from reservations where order_id = o.id and slot is not null)`
const note = (db: PoolClient, storeId: string, id: string, kind: string, data: object = {}, photo: string | null = null) =>
  db.query(`insert into order_events (store_id, order_id, kind, actor, data, media_id) values ($1, $2, $3, 'creator', $4, $5)`, [storeId, id, kind, data, photo])
/** Locks the order, so the buyer and the seller can never change it at the same moment.
 *  `seen` is the newest line of the order's history on the seller's screen. If more happened since, another tab or person was first, so nothing is overwritten. */
async function lock(db: PoolClient, id: string, states: string[], seen?: unknown) {
  const o = (await db.query(`select o.*, ${LEFT} left_paise, s.vertical from orders o join stores s on s.id = o.store_id where o.id = $1 for update of o`, [id])).rows[0]
  if (!o) throw new AppError('ORDER_NOT_FOUND', 404)
  if (!states.includes(o.state)) throw new AppError('BAD_ORDER_STEP', 409, { state: o.state })
  if (seen !== undefined && seen !== await newest(db, id)) throw new AppError('ORDER_CHANGED', 409)
  return o
}
const newest = async (db: PoolClient, id: string): Promise<number> => (await db.query('select coalesce(max(id), 0)::float8 n from order_events where order_id = $1', [id])).rows[0].n
const OPEN = ['confirmed', 'in_progress', 'ready'], UNCOLLECTED = 15 * 86_400_000

const GROUPS = { open: OPEN, unpaid: ['pending_payment'], done: ['handed_over', 'completed'], ended: ['cancelled', 'expired'] }
export const orderList = (who: Member, url: URL) => withStore(who.storeId, async db => {
  const group = oneOf(url.searchParams.get('show') ?? 'open', 'show', ['open', 'unpaid', 'done', 'ended']), page = int(Number(url.searchParams.get('page') ?? 1), 'page', 1, 1000)
  return (await db.query(`select o.id, o.public_ref "ref", c.name "buyer", o.state, o.due_at "due", o.fulfilment "handover", ${LEFT} "leftPaise", ${may(who, 'see_money') ? 'o.total_paise::float8' : 'null'} "totalPaise",
      (select string_agg(title || case when quantity > 1 then ' × ' || quantity else '' end, ', ' order by title) from order_items where order_id = o.id) "items", chat_of(o.id, null) "chatId"
    from orders o join customers c on c.id = o.customer_id where o.state = any($1) order by case when $2 then o.due_at end, o.due_at desc limit 50 offset $3`, [GROUPS[group], group === 'open' || group === 'unpaid', (page - 1) * 50])).rows
}, true)

/** Everything about one order, except the pickup code. The seller has to hear that from the buyer. */
export const orderDetail = (who: Member, id: string) => withStore(who.storeId, async db => {
  const o = (await db.query(`select o.*, ${LEFT} left_paise, ${WITH} booked_with, ${TIMED} timed, s.vertical, c.name buyer, c.phone, chat_of(o.id, null) chat_id, (select coalesce(brief->'photos', '[]') from quotes where id = o.quote_id) brief_photos,
      (select jsonb_build_object('source', source, 'sizes', sizes, 'confirmed', confirmed_at is not null) from measurements where order_id = o.id) sizes from orders o join stores s on s.id = o.store_id join customers c on c.id = o.customer_id where o.id = $1`, [id])).rows[0]
  if (!o) throw new AppError('ORDER_NOT_FOUND', 404)
  const rows = async (sql: string) => (await db.query(sql, [id])).rows, owner = may(who, 'see_money')
  return {
    id, seen: await newest(db, id), ref: o.public_ref, state: o.state, stage: stage(o.vertical, o.state).order_status, buyer: { name: o.buyer, phone: o.phone }, chatId: o.chat_id, due: o.due_at, timed: o.timed || SHOP_TYPES[o.vertical]!.kind === 'service', bookedWith: o.booked_with, handover: o.fulfilment, shipTo: o.ship_to, notes: o.notes, photos: o.brief_photos ?? [], tracking: o.tracking_number,
    items: (await rows(`select title, quantity, personalisation "choices"${owner ? ', unit_price_paise::float8 "pricePaise"' : ''} from order_items where order_id = $1 order by title`)),
    leftPaise: o.left_paise, money: owner ? { totalPaise: Number(o.total_paise), advancePaise: Number(o.advance_paise), paidPaise: Number(o.paid_paise), cashPaise: Number(o.cash_paise) } : null,
    payments: owner ? await rows(`select p.id, p.purpose, p.amount_paise::float8 "amountPaise", p.status, p.mode "how", p.buyer_utr "reference", p.captured_at "at", (select jsonb_build_object('id', r.id, 'status', r.status) from refunds r where r.payment_id = p.id) "refund" from payments p where p.order_id = $1 order by p.created_at`) : null,
    measurements: o.sizes, needs: { measurements: o.needs_measurements && !o.sizes?.confirmed, fabric: o.needs_fabric && !o.fabric_received_at, trial: o.needs_trial && !o.trial_done_at },
    codeLocked: o.pin_attempts >= 5, closeFrom: o.state === 'ready' && o.left_paise > 0 ? new Date(o.state_at.getTime() + UNCOLLECTED) : null, priceChange: (await rows(`select id, new_total_paise::float8 "newTotalPaise", reason, status from price_changes where order_id = $1 order by created_at desc limit 1`))[0] ?? null,
    changes: { included: o.revisions_included, asked: await rows(`select round, request, is_paid_extra "extra", status from revisions where order_id = $1 order by round`) },
    files: await rows(`select id, media_id "photo", link, is_preview "preview" from deliverables where order_id = $1 order by created_at`),
    review: (await rows(`select rating "stars", body "words", creator_reply "reply" from reviews where order_id = $1`))[0] ?? null,
    history: await rows(`select kind, actor, ${owner ? 'data' : `data - 'amount_paise' - 'new_total_paise' "data"`}, media_id "photo", created_at "at" from order_events where order_id = $1 order by id`),
  }
}, true)

/** Today's work and everything waiting for the seller, for the first screen. */
export const today = (who: Member) => withStore(who.storeId, async db => {
  const rows = async (sql: string) => (await db.query(sql)).rows, order = `o.id, o.public_ref "ref", c.name "buyer", o.state, o.due_at "due", ${LEFT} "leftPaise", (select string_agg(title, ', ' order by title) from order_items where order_id = o.id) "items"`
  const from = 'from orders o join customers c on c.id = o.customer_id where'
  const end = `(date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata'`
  return {
    due: await rows(`select ${order} ${from} o.state in ('confirmed','in_progress') and o.due_at < ${end} order by o.due_at limit 50`),
    next: await rows(`select ${order} ${from} o.state in ('confirmed','in_progress') and o.due_at >= ${end} order by o.due_at limit 10`),
    toHandOver: await rows(`select ${order} ${from} o.state = 'ready' order by o.state_at limit 50`),
    requests: await rows(`select q.id, chat_of(null, q.id) "chatId", c.name "buyer", q.brief->>'item' "item", q.wanted_on::text "wantedOn", q.created_at "at" from quotes q join customers c on c.id = q.customer_id where q.status = 'requested' order by q.created_at limit 50`),
    changes: await rows(`select ${order}, r.round, r.request, r.is_paid_extra "extra" from revisions r join orders o on o.id = r.order_id join customers c on c.id = o.customer_id where r.status = 'open' limit 50`),
    waitingChats: (await rows('select count(*)::int n from chats where waiting_since is not null'))[0].n,
    ...(may(who, 'handle_money') ? {
      checkYourBank: await rows(`select p.id "paymentId", ${order}, p.amount_paise::float8 "amountPaise", p.buyer_utr "reference" from payments p join orders o on o.id = p.order_id join customers c on c.id = o.customer_id where p.status = 'claimed' order by p.created_at`),
      returnByHand: await rows(`select r.id "refundId", o.public_ref "ref", c.name "buyer", c.phone, r.amount_paise::float8 "amountPaise" from refunds r join payments p on p.id = r.payment_id join orders o on o.id = p.order_id join customers c on c.id = o.customer_id where r.status = 'manual'`),
    } : {}),
  }
}, true)
/** What happened lately, newest first. */
export const updates = (who: Member) => withStore(who.storeId, async db => (await db.query(`select * from (
    (select e.kind, o.public_ref "ref", o.id "orderId", null::uuid "quoteId", c.name "buyer", e.created_at "at" from order_events e join orders o on o.id = e.order_id join customers c on c.id = o.customer_id where e.actor in ('buyer','system') order by e.id desc limit 50)
    union all (select 'quote.requested', null, null, q.id, c.name, q.created_at from quotes q join customers c on c.id = q.customer_id order by q.created_at desc limit 50)) x order by "at" desc limit 50`)).rows, true)

export const step = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const to = oneOf(b.to, 'to', ['in_progress', 'ready']), photo = b.photo == null ? null : uuid(b.photo, 'photo'), o = await lock(db, id, to === 'ready' ? ['confirmed', 'in_progress'] : ['confirmed'])
  if (to === 'ready' && o.fulfilment === 'online' && !(await hasFiles(db, id))) throw new AppError('FILES_NEEDED', 409)
  if (photo) await usePhotos(db, [photo], 'proof')
  await actAs(db, 'creator')
  await db.query('update orders set state = $2 where id = $1', [id, to])                              // the database refuses if sizes or fabric are missing
  if (photo) await note(db, who.storeId, id, 'photo.added', {}, photo)
  return { state: to }
})
/** A call is booked by time and has no files. Everything else sent online needs at least one. */
const hasFiles = async (db: PoolClient, id: string, finals = false) => (await db.query(`select from reservations where order_id = $1 and slot is not null union all select from deliverables where order_id = $1 and (not $2 or not is_preview) limit 1`, [id, finals])).rowCount! > 0

export const confirmSizes = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const o = await lock(db, id, ['confirmed'], b.seen)
  if (!o.needs_measurements) throw new AppError('NOT_NEEDED', 409)
  const sizes = b.sizes == null ? null : readSizes(b.sizes)
  const saved = (await db.query(`update measurements set sizes = coalesce($2, sizes), confirmed_at = now() where order_id = $1 and coalesce($2, sizes) <> '{}' returning sizes`, [id, sizes && Object.keys(sizes).length ? sizes : null])).rows[0]
  if (!saved) throw new AppError('BAD_INPUT', 400, { field: 'sizes' })
  await note(db, who.storeId, id, 'sizes.confirmed')
  return { sizes: saved.sizes }
})
export const mark = (who: Member, id: string, what: 'fabric' | 'trial') => withStore(who.storeId, async db => {
  await lock(db, id, OPEN)
  const [needs, at] = what === 'fabric' ? ['needs_fabric', 'fabric_received_at'] : ['needs_trial', 'trial_done_at']
  if (!(await db.query(`update orders set ${at} = now() where id = $1 and ${needs} and ${at} is null`, [id])).rowCount) throw new AppError('NOT_NEEDED', 409)
  await note(db, who.storeId, id, what === 'fabric' ? 'fabric.received' : 'trial.done')
  return { ok: true }
})
export const recordCash = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const o = await lock(db, id, OPEN, b.seen), amount = paise(b.amountPaise, 'amountPaise')
  if (amount > o.left_paise) throw new AppError('MORE_THAN_LEFT', 409, { leftPaise: o.left_paise })
  await db.query('update orders set cash_paise = cash_paise + $2 where id = $1', [id, amount])
  await note(db, who.storeId, id, 'cash.recorded', { amount_paise: amount })
  return { leftPaise: o.left_paise - amount }
})
/** Work runs late, or a visit moves. The new day must have room. The buyer is told, and gets the same extra time to cancel. */
export const moveDate = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const day = date(b.date), at = maybe(b.time, time), reason = maybe(b.reason, v => text(v, 'reason', 300)), o = await lock(db, id, ['confirmed', 'in_progress'], b.seen)
  const shop = (await db.query(`select id, vertical "type", to_char(opens_at, 'HH24:MI') "opens", to_char(closes_at, 'HH24:MI') "closes", closed_weekdays "closedWeekdays", default_cap "limit" from stores where id = $1`, [who.storeId])).rows[0]
  const timed = SHOP_TYPES[o.vertical]!.kind === 'service' || (await db.query(`select ${TIMED} timed from orders o where id = $1`, [id])).rows[0].timed
  if (timed && !at) throw new AppError('BAD_INPUT', 400, { field: 'time' })
  const due = india(day, timed ? at! : shop.closes)
  if (due.getTime() < Date.now() || due.getTime() > Date.now() + 400 * 86_400_000) throw new AppError('BAD_INPUT', 400, { field: 'date' })
  if (due.getTime() === o.due_at.getTime()) throw new AppError('SAME_DATE', 409)
  await rebook(db, shop, id, due)
  await db.query('update orders set due_at = $2, cancel_cutoff_at = greatest(cancel_cutoff_at, cancel_cutoff_at + ($2::timestamptz - due_at)) where id = $1', [id, due])
  await note(db, who.storeId, id, 'date.changed', { from: o.due_at, to: due, reason })
  await tell(db, who.storeId, 'order.moved', `moved:${id}:${await newest(db, id)}`, { order: id })
  return { due }
})
/** The seller asks, the buyer decides. Nothing changes until then. */
export const askPrice = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const o = await lock(db, id, OPEN, b.seen), total = paise(b.newTotalPaise, 'newTotalPaise')
  if (total === Number(o.total_paise)) throw new AppError('SAME_PRICE', 409)
  if (total < Number(o.paid_paise) + Number(o.cash_paise) || total < Number(o.advance_paise)) throw new AppError('BELOW_PAID', 409)
  await db.query(`update price_changes set status = 'refused', decided_at = now() where order_id = $1 and status = 'proposed'`, [id])      // a newer question replaces the old one
  const change = (await db.query('insert into price_changes (store_id, order_id, new_total_paise, reason) values ($1, $2, $3, $4) returning id', [who.storeId, id, total, text(b.reason, 'reason', 300)])).rows[0].id
  await note(db, who.storeId, id, 'price.asked', { new_total_paise: total })
  await tell(db, who.storeId, 'price.asked', `price:${change}`, { order: id })
  return { id: change }
})

export const sellerCancels = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  await lock(db, id, ['pending_payment', ...OPEN], b.seen)
  await actAs(db, 'creator')
  return cancelAndRefund(db, who.storeId, id, text(b.reason, 'reason', 300))
})
/** Finished work that nobody paid for or collected in 15 days. The seller keeps the advance, and anything above it goes back. */
export const closeUncollected = (who: Member, id: string) => withStore(who.storeId, async db => {
  const o = await lock(db, id, ['ready'])
  if (o.left_paise === 0) throw new AppError('FULLY_PAID', 409)
  if (Date.now() - o.state_at.getTime() < UNCOLLECTED) throw new AppError('TOO_EARLY', 409, { from: new Date(o.state_at.getTime() + UNCOLLECTED) })
  await actAs(db, 'creator')
  return cancelAndRefund(db, who.storeId, id, 'not_collected', true)
})

/** In person: the buyer reads out four digits. Courier: a tracking number. Online: the files must be there. */
export async function handOver(who: Member, id: string, b: Body) {
  // A wrong try must stay counted, so it is returned and thrown only after saving.
  const wrong = await withStore(who.storeId, async (db): Promise<AppError | undefined> => {
    const o = await lock(db, id, ['ready'])
    if (o.left_paise > 0) throw new AppError('BALANCE_DUE', 409, { leftPaise: o.left_paise })
    if (o.fulfilment === 'courier') {
      const tracking = text(b.tracking, 'tracking', 60)
      if (!/^[A-Za-z0-9 -]{5,60}$/.test(tracking)) throw new AppError('BAD_INPUT', 400, { field: 'tracking' })
      await db.query('update orders set tracking_number = $2 where id = $1', [id, tracking])
      await tell(db, who.storeId, 'order.sent', `sent:${id}`, { order: id })
    } else if (o.fulfilment === 'online') {
      if (!await hasFiles(db, id, true)) throw new AppError('FILES_NEEDED', 409)
      if ((await db.query(`select from revisions where order_id = $1 and status = 'open'`, [id])).rowCount) throw new AppError('CHANGE_ALREADY_OPEN', 409)
    } else {
      if (o.pin_attempts >= 5) return new AppError('CODE_LOCKED', 429)
      if (String(b.code ?? '').trim() !== pickupCode(id)) {
        await db.query('update orders set pin_attempts = pin_attempts + 1 where id = $1', [id])
        return new AppError('WRONG_CODE', 422, { triesLeft: 4 - o.pin_attempts })
      }
    }
    await actAs(db, 'creator')
    await db.query(`update orders set state = 'handed_over' where id = $1`, [id])
    await tell(db, who.storeId, 'order.handed_over', `review-ask:${id}`, { order: id })
  })
  if (wrong) throw wrong
  return { state: 'handed_over' }
}

// ───────── project work: files and rounds of changes ─────────
export const addFile = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const o = await lock(db, id, OPEN), photo = b.photo == null ? null : uuid(b.photo, 'photo'), link = b.link == null ? null : text(b.link, 'link', 500)
  if (SHOP_TYPES[o.vertical]!.kind !== 'project') throw new AppError('NOT_NEEDED', 409)
  if ((photo === null) === (link === null) || (link && !/^https:\/\/[^\s]+$/.test(link))) throw new AppError('BAD_INPUT', 400, { field: 'link' })
  if (photo) await usePhotos(db, [photo], 'deliverable')
  if ((await db.query('select count(*)::int n from deliverables where order_id = $1', [id])).rows[0].n >= 50) throw new AppError('TOO_MANY_FILES', 409)
  await db.query('insert into deliverables (store_id, order_id, media_id, link, is_preview) values ($1, $2, $3, $4, $5)', [who.storeId, id, photo, link, b.preview !== false])
  return { ok: true }
})
export const changeDone = (who: Member, id: string, round: number) => withStore(who.storeId, async db => {
  await lock(db, id, OPEN)
  if (!(await db.query(`update revisions set status = 'done' where order_id = $1 and round = $2 and status = 'open'`, [id, round])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
  await tell(db, who.storeId, 'change.done', `change-done:${id}:${round}`, { order: id })
  return { ok: true }
})
export const replyReview = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  if (!(await db.query('update reviews set creator_reply = $2 where order_id = $1', [id, text(b.reply, 'reply', 500)])).rowCount) throw new AppError('NOT_FOUND', 404)
  return { ok: true }
})
