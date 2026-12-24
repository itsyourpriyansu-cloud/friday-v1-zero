// What a buyer does with an order: place it, follow it, pay, cancel, ask for a change, review it.
import { actAs, AppError, pool, tell, withStore } from '../../db.ts'
import { type Body, answers, date, india, int, list, maybe, name, object, phone, text, time, uuid } from '../../input.ts'
import { limit } from '../../limit.ts'
import { pickupCode } from '../../secret.ts'
import { SHOP_TYPES, stage } from '../../shop-types.ts'
import { checkCode, sendCode } from '../identity/index.ts'
import { cancelAndRefund, openBill, settle } from '../payments/index.ts'
import { publicShop, refundRule } from '../shop/index.ts'
import { advanceOf, already, type Buyer, buyer, buyerOrder, customer, fromTalk, type Line, newLink, placeOrder, quantity, readHandover, readMeasurements, WITH } from './place.ts'

export * from './seller.ts'
export { advanceOf, already, type Buyer, buyer, buyerOrder, customer, fromTalk, type Line, linkTyped, newLink, placeOrder, readHandover, readMeasurements } from './place.ts'

const wholeNumber = (v: unknown) => { const n = /\d+/.exec(String(v ?? ''))?.[0]; return n ? Number(n) : null }

/** Buys items with a fixed price. Prices come from the database, never from the screen. */
export async function checkout(handle: string, b: Body, ip: string) {
  limit(`checkout-ip:${ip}`, 60, 60)                              // many phones in India share one address, so this is generous
  const shop = await publicShop(handle, true), type = SHOP_TYPES[shop.type]!, screenKey = uuid(b.screenKey, 'screenKey'), handover = readHandover(b, shop)
  const day = date(b.date), at = maybe(b.time, time), cart = list(b.items, 'items', 20, 1).map(i => object(i, 'items')).map(i => ({ id: uuid(i.sizeId, 'items.sizeId'), quantity: quantity(i.quantity), choices: answers(i.choices, 'choices', Object.keys(type.order)) }))
  const placed = await withStore(shop.id, async db => {
    const customerId = await customer(db, shop.id, b), before = await already(db, screenKey)
    if (before) return before
    const found = new Map((await db.query(`select v.id, v.label, v.price_paise::float8 price, v.capacity_units places, v.duration_minutes minutes, v.buffer_minutes cleanup, v.stock, o.id item, o.title, o.starts_from_paise, o.fabric, o.needs_trial, o.courier_fee_paise::float8 courier, o.advance_percent, o.attributes
      from offering_variants v join offerings o on o.id = v.offering_id where v.id = any($1) and o.is_live`, [cart.map(c => c.id)])).rows.map(r => [r.id, r]))
    const lines = cart.map(c => { const v = found.get(c.id); if (!v) throw new AppError('ITEM_NOT_FOUND', 404); if (v.starts_from_paise) throw new AppError('QUOTE_NEEDED', 409); return { ...v, ...c } })
    const minutes = lines.reduce((n, l) => n + (l.minutes ?? 0) * l.quantity, 0) || undefined
    if (minutes && !at) throw new AppError('BAD_INPUT', 400, { field: 'time' })
    if (handover.handover === 'courier' && lines.some(l => l.courier === null)) throw new AppError('NO_COURIER', 409)
    const courierPaise = handover.handover === 'courier' ? Math.max(...lines.map(l => l.courier)) : 0
    const items = lines.reduce((n, l) => n + l.price * l.quantity, 0), total = items + courierPaise
    if (b.expectedPaise !== undefined && b.expectedPaise !== total) throw new AppError('PRICE_CHANGED', 409, { totalPaise: total })
    if (total > 500_000_000) throw new AppError('BAD_INPUT', 400, { field: 'items' })
    const advancePaise = Math.min(total, lines.reduce((n, l) => n + advanceOf(l.price * l.quantity, l.advance_percent ?? shop.advancePercent), 0) + (courierPaise && advanceOf(courierPaise, shop.advancePercent)))
    return placeOrder(db, shop, {
      screenKey, customerId, personId: await fromTalk(db, shop.id, b.from, customerId), courierPaise, advancePaise, ...handover, due: india(day, at ?? shop.closes), minutes, cleanup: Math.max(...lines.map(l => l.cleanup)), bookedWith: maybe(b.bookedWith, v => uuid(v, 'bookedWith')),
      lines: lines.map((l): Line => ({ variantId: l.id, title: l.label === 'Standard' ? l.title : `${l.title}, ${l.label}`, pricePaise: l.price, quantity: l.quantity, choices: l.choices })),
      places: lines.reduce((n, l) => n + l.places * l.quantity, 0),
      needsMeasurements: Boolean(SHOP_TYPES[shop.type]!.tailored) && lines.some(l => l.stock === null), needsFabric: lines.some(l => l.fabric === 'buyer_brings'), needsTrial: lines.some(l => l.needs_trial),
      revisions: SHOP_TYPES[shop.type]!.kind === 'project' ? Math.max(0, ...lines.map(l => wholeNumber(l.attributes.revisions) ?? 0)) : null, measurements: readMeasurements(b.measurements), notes: maybe(b.notes, v => text(v, 'notes', 1000)),
    })
  })
  return { link: placed.link, ...await billOrState(shop.id, placed.orderId) }
}
/** A repeated tap after paying should show the order, not an error. */
export async function billOrState(storeId: string, orderId: string) {
  try { return { bill: await openBill(storeId, orderId) } }
  catch (err) { if (err instanceof AppError && ['ALREADY_PAID', 'NOTHING_TO_PAY_YET', 'HOLD_ENDED'].includes(err.message)) return { bill: null, why: err.message }; throw err }
}
export const pay = async (link: string) => { const b = await buyerOrder(link); return openBill(b.storeId, b.orderId) }
/** The screen says "I paid". That proves nothing, so we ask the bank. */
export async function checkPaid(link: string) {
  const b = await buyerOrder(link)
  limit(`check:${b.orderId}`, 60, 5)
  for (const p of await withStore(b.storeId, async db => (await db.query(`select id from payments where order_id = $1 and status in ('created','failed') and provider_order_id is not null order by created_at desc limit 3`, [b.orderId])).rows)) await settle(b.storeId, p.id)
  return orderPage(link)
}

type Row = { state: string; refund_rule: string; cancel_cutoff_at: Date }
const canCancel = (o: Row) => o.state === 'pending_payment' || (o.refund_rule === 'until_cutting' ? o.state === 'confirmed' : ['confirmed', 'in_progress'].includes(o.state) && o.cancel_cutoff_at.getTime() > Date.now())
const PAID = `(o.paid_paise + o.cash_paise = o.total_paise)`

export async function orderPage(link: string) {
  const b = await buyerOrder(link)
  return withStore(b.storeId, async db => {
    const o = (await db.query(`select o.*, ${PAID} paid, s.name shop, s.handle, s.vertical, s.whatsapp_number, s.cancel_cutoff_hours, c.name buyer, c.phone, c.whatsapp_allowed_at is not null and c.whatsapp_stopped_at is null updates,
        (select jsonb_build_object('source', source, 'sizes', sizes, 'confirmed', confirmed_at is not null) from measurements where order_id = o.id) sizes,
        (select jsonb_build_object('id', id, 'newTotalPaise', new_total_paise, 'reason', reason) from price_changes where order_id = o.id and status = 'proposed') asked,
        (select jsonb_build_object('stars', rating, 'words', body, 'reply', creator_reply) from reviews where order_id = o.id) review,
        (select max(expires_at) from reservations where order_id = o.id and state = 'held') held_until,
        exists (select from payments where order_id = o.id and status = 'claimed') claimed,
        exists (select from payments where order_id = o.id and mode = 'upi_direct' and buyer_utr is not null and status in ('created','failed') and purpose = case o.state when 'pending_payment' then 'advance' else 'balance' end) not_found,
        ${WITH} booked_with
      from orders o join stores s on s.id = o.store_id join customers c on c.id = o.customer_id where o.id = $1`, [b.orderId])).rows[0]
    const rows = async (sql: string) => (await db.query(sql, [b.orderId])).rows
    const left = o.total_paise - o.paid_paise - o.cash_paise, inPerson = ['pickup', 'buyer_cab', 'at_studio'].includes(o.fulfilment)
    const address = (await db.query('select * from pickup_address_for_buyer($1)', [b.hash])).rows[0]
    return {
      ref: o.public_ref, state: o.state, stage: stage(o.vertical, o.state).order_status, shop: { name: o.shop, handle: o.handle, type: o.vertical, whatsapp: o.whatsapp_number }, buyer: o.buyer,
      items: await rows(`select title, quantity, unit_price_paise::float8 "pricePaise", personalisation "choices" from order_items where order_id = $1 order by title`), due: o.due_at, handover: o.fulfilment,
      money: { totalPaise: Number(o.total_paise), advancePaise: Number(o.advance_paise), courierPaise: Number(o.courier_paise), paidPaise: Number(o.paid_paise), cashPaise: Number(o.cash_paise), leftPaise: left },
      heldUntil: o.state === 'pending_payment' ? o.held_until : null, paymentBeingChecked: o.claimed, paymentNotFound: o.not_found && !o.claimed, bookedWith: o.booked_with,
      refunds: await rows(`select r.amount_paise::float8 "amountPaise", r.status, r.reason, r.created_at "at" from refunds r join payments p on p.id = r.payment_id where p.order_id = $1 order by r.created_at`),
      measurements: o.sizes, fabric: o.needs_fabric ? (o.fabric_received_at ? 'received' : 'waiting') : null, trial: o.needs_trial ? (o.trial_done_at ? 'done' : 'to come') : null, tracking: o.tracking_number, cancelReason: o.cancel_reason,
      priceChange: o.asked, review: o.review, updatesOnWhatsapp: o.updates, phoneEnds: o.phone.slice(-4),
      address: address ? { text: address.address, map: address.map_url, note: address.gate_note } : null,
      // Shown only when everything is paid. The buyer reads it out, and the seller types it.
      code: o.state === 'ready' && o.paid && inPerson ? pickupCode(b.orderId) : null,
      files: (await rows(`select id, media_id "photo", link, is_preview "preview" from deliverables where order_id = $1 order by created_at`)).map(f => f.preview || o.paid ? f : { id: f.id, preview: false, locked: true }),
      changes: { included: o.revisions_included, asked: await rows(`select round, request, is_paid_extra "extra", status from revisions where order_id = $1 order by round`) },
      history: await rows(`select kind, data, media_id "photo", created_at "at" from order_events where order_id = $1 order by id`),
      refundRule: refundRule(o.refund_rule === 'until_cutting', o.cancel_cutoff_hours), cancelBy: o.refund_rule === 'until_cutoff' ? o.cancel_cutoff_at : null,
      can: { pay: !o.claimed && (o.state === 'pending_payment' || (o.state === 'ready' && left > 0)), cancel: canCancel(o) && !o.claimed, review: ['handed_over', 'completed'].includes(o.state) && !o.review, askChange: SHOP_TYPES[o.vertical]!.kind === 'project' && ['in_progress', 'ready'].includes(o.state) },
    }
  })
}
/** Photos this link may open: proof photos, previews, and the final files once everything is paid. */
export const orderPhotos = (b: Buyer) => withStore(b.storeId, async db => (await db.query(`select media_id id from order_events where order_id = $1 and media_id is not null
    union select d.media_id from deliverables d join orders o on o.id = d.order_id where o.id = $1 and d.media_id is not null and (d.is_preview or ${PAID})
    union select (jsonb_array_elements_text(q.brief->'photos'))::uuid from quotes q where q.id = $2 and q.brief ? 'photos'`, [b.orderId, b.quoteId])).rows.map(r => r.id as string))

export const buyerCancels = async (link: string, why: unknown) => { const b = await buyerOrder(link); return withStore(b.storeId, async db => {
  const o = (await db.query('select state, refund_rule, cancel_cutoff_at from orders where id = $1 for update', [b.orderId])).rows[0]
  if (!canCancel(o)) throw new AppError('TOO_LATE_TO_CANCEL', 409)
  await actAs(db, 'buyer')
  return cancelAndRefund(db, b.storeId, b.orderId, maybe(why, v => text(v, 'reason')) ?? 'buyer_changed_mind')
}) }

export const answerPrice = async (link: string, b: Body) => { const who = await buyerOrder(link); return withStore(who.storeId, async db => {
  const change = uuid(b.changeId, 'changeId'), yes = b.accept === true
  await db.query('select from orders where id = $1 for update', [who.orderId])
  if (!(await db.query('select from price_changes where id = $1 and order_id = $2', [change, who.orderId])).rowCount) throw new AppError('PRICE_CHANGE_CLOSED', 409)
  await db.query('select decide_price_change($1, $2)', [change, yes])
  await db.query(`insert into order_events (store_id, order_id, kind, actor, data) values ($1, $2, $3, 'buyer', '{}')`, [who.storeId, who.orderId, yes ? 'price.accepted' : 'price.refused'])
  await tell(db, who.storeId, 'seller.price_answer', `price-answer:${change}`, { order: who.orderId })
}).then(() => orderPage(link)) }

export const review = async (link: string, b: Body) => { const who = await buyerOrder(link); return withStore(who.storeId, async db => {
  if (!(await db.query(`select from orders where id = $1 and state in ('handed_over','completed')`, [who.orderId])).rowCount) throw new AppError('NOT_FINISHED_YET', 409)
  const done = await db.query('insert into reviews (order_id, store_id, rating, body) values ($1, $2, $3, $4) on conflict (order_id) do nothing', [who.orderId, who.storeId, int(b.stars, 'stars', 1, 5), maybe(b.words, v => text(v, 'words', 1000)) ?? ''])
  if (!done.rowCount) throw new AppError('ALREADY_REVIEWED', 409)
  await tell(db, who.storeId, 'seller.review', `review:${who.orderId}`, { order: who.orderId })
  return { ok: true }
}) }

/** Project work: one round of changes. Rounds beyond the ones in the price are marked, so the seller can ask for a new price. */
export const askChange = async (link: string, b: Body) => { const who = await buyerOrder(link); return withStore(who.storeId, async db => {
  const o = (await db.query('select o.state, o.revisions_included, s.vertical from orders o join stores s on s.id = o.store_id where o.id = $1 for update of o', [who.orderId])).rows[0]
  if (SHOP_TYPES[o.vertical]!.kind !== 'project' || !['in_progress', 'ready'].includes(o.state)) throw new AppError('NO_CHANGES_NOW', 409)
  const so_far = (await db.query(`select count(*)::int n, count(*) filter (where status = 'open')::int open from revisions where order_id = $1`, [who.orderId])).rows[0]
  if (so_far.open) throw new AppError('CHANGE_ALREADY_OPEN', 409)
  if (so_far.n >= 20) throw new AppError('TOO_MANY_TRIES', 429)
  const extra = so_far.n + 1 > (o.revisions_included ?? 0)
  await db.query('insert into revisions (store_id, order_id, round, request, is_paid_extra) values ($1, $2, $3, $4, $5)', [who.storeId, who.orderId, so_far.n + 1, text(b.request, 'request', 1000), extra])
  await tell(db, who.storeId, 'seller.change', `change:${who.orderId}:${so_far.n + 1}`, { order: who.orderId })
  return { round: so_far.n + 1, extra }
}) }

// ───────── WhatsApp updates and a lost link ─────────
export async function askUpdates(link: string, ip: string) {
  const { storeId, customerId } = await buyerCustomer(link)
  const p = await withStore(storeId, async db => (await db.query('select phone from customers where id = $1', [customerId])).rows[0].phone)
  await sendCode(p, 'updates', ip)
  return { sentTo: p.slice(-4) }
}
export async function allowUpdates(link: string, code: unknown) {
  const { storeId, customerId, orderId, sellerSaw } = await buyerCustomer(link)
  const p = await withStore(storeId, async db => (await db.query('select phone from customers where id = $1', [customerId])).rows[0].phone)
  await checkCode(p, 'updates', code)
  await withStore(storeId, db => db.query('update customers set phone_proven_at = coalesce(phone_proven_at, now()), whatsapp_allowed_at = now(), whatsapp_stopped_at = null where id = $1', [customerId]))
  // They proved it is their number, so they get a link of their own. This one never appears in the talk.
  return { ok: true, link: sellerSaw && orderId ? await withStore(storeId, async db => newLink(db, storeId, (await db.query('select chat_of($1, null) id', [orderId])).rows[0].id, { order: orderId })) : undefined }
}
async function buyerCustomer(link: string) {
  const b = await buyer(link)
  const customerId = await withStore(b.storeId, async db => (await db.query('select coalesce((select customer_id from orders where id = $1), (select customer_id from quotes where id = $2)) id', [b.orderId, b.quoteId])).rows[0].id as string | null)
  if (!customerId) throw new AppError('NO_PHONE_YET', 409)
  return { ...b, customerId }
}
/** Lost link: it goes to the proven number on the order. The screen always says the same, so nobody can test which orders exist. */
export async function recover(b: Body, ip: string) {
  const p = phone(b.phone), ref = text(b.ref, 'ref', 12).toUpperCase()
  limit(`recover:${p}`, 3, 1440); limit(`recover-ip:${ip}`, 20, 1440)
  const storeId = (await pool.query(`select find_store('order_ref', $1) s`, [ref])).rows[0].s
  if (storeId) await withStore(storeId, async db => {
    const o = (await db.query('select o.id from orders o join customers c on c.id = o.customer_id where o.public_ref = $1 and c.phone = $2 and c.phone_proven_at is not null', [ref, p])).rows[0]
    if (o) await tell(db, storeId, 'order.link', `link:${o.id}:${Date.now()}`, { order: o.id })
  })
  return { ok: true }
}
