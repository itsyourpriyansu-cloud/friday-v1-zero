// Makes an order and holds its date or time, all in one step. If any part fails, nothing is saved.
import { randomBytes, randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { AppError, pool, sha256, withStore } from '../../db.ts'
import { type Body, answers, india, int, maybe, name, object, oneOf, phone, text } from '../../input.ts'
import { limit } from '../../limit.ts'
import { buyerLink, readPersonLink } from '../../secret.ts'
import { type Handover, SHOP_TYPES } from '../../shop-types.ts'
import type { Shop } from '../shop/index.ts'

const HOLD_MINUTES = 5, UPI_HOLD_MINUTES = 20                   // with direct UPI the buyer has to leave, pay and come back

export type Line = { variantId: string | null; title: string; pricePaise: number; quantity: number; choices: Record<string, string> }
export type NewOrder = {
  screenKey: string; customerId: string; personId?: string | null; quoteId?: string; lines: Line[]; advancePaise: number; courierPaise: number
  handover: Handover; shipTo: object | null; due: Date; places: number; minutes?: number; cleanup?: number; bookedWith?: string | null
  needsMeasurements: boolean; needsFabric: boolean; needsTrial: boolean; revisions: number | null; measurements: { source: string; sizes: object } | null; notes: string | null
}

/** The buyer's own row in this shop. The row stays locked, so one person's orders are made one after the other. */
export async function customer(db: PoolClient, storeId: string, b: Body): Promise<string> {
  const p = phone(b.phone), n = name(b.name, 'name', 60)
  limit(`buyer:${storeId}:${p}`, 10, 60)
  // Once a number is proven, a stranger who types it cannot change the name on it.
  return (await db.query(`insert into customers (store_id, phone, name) values ($1, $2, $3) on conflict (store_id, phone) do update set name = case when customers.phone_proven_at is null or customers.name is null then excluded.name else customers.name end returning id`, [storeId, p, n])).rows[0].id
}
export const linkTyped = async (db: PoolClient, personId: string, customerId: string) => (await db.query(`update channel_people p set customer_id = coalesce(p.customer_id, $2), linked_by = coalesce(p.linked_by, case when p.handle = (select phone from customers where id = $2) then 'phone' else 'typed' end) where id = $1`, [personId, customerId])).rowCount! > 0
/** Someone who came through the link in their Instagram, Facebook or WhatsApp talk. What they ask or buy then stays in that talk. */
export async function fromTalk(db: PoolClient, storeId: string, link: unknown, customerId: string): Promise<string | null> {
  const personId = readPersonLink(link)
  // The number was only typed, so it does not open older orders made with that number. On WhatsApp the number itself is the proof.
  if (!personId || !await linkTyped(db, personId, customerId)) return null
  await db.query(`insert into chats (store_id, person_id, delete_after) values ($1, $2, now() + interval '30 days') on conflict (person_id) do nothing`, [storeId, personId])
  return personId
}
/** One more private link for a chat, its quote or its order. `sellerSaw`: it is posted in the talk, where the seller reads it too. */
export async function newLink(db: PoolClient, storeId: string, chatId: string, about: { quote?: string | null; order?: string | null }, sellerSaw = false): Promise<string> {
  const token = randomBytes(18).toString('base64url')
  await db.query(`insert into chat_links (token_hash, store_id, chat_id, quote_id, order_id, seller_saw, expires_at) values ($1, $2, $3, $4, $5, $6, now() + interval '90 days')`, [sha256(token), storeId, chatId, about.quote ?? null, about.order ?? null, sellerSaw])
  return token
}
export function readHandover(b: Body, shop: Shop): { handover: Handover; shipTo: object | null } {
  const allowed = SHOP_TYPES[shop.type]!.handover, handover = oneOf(b.handover ?? allowed[0], 'handover', allowed)
  if (handover !== 'courier') return { handover, shipTo: null }
  const a = object(b.shipTo, 'shipTo'), pin = text(a.pincode, 'shipTo.pincode', 6)
  if (!/^[1-9]\d{5}$/.test(pin)) throw new AppError('BAD_INPUT', 400, { field: 'shipTo.pincode' })
  return { handover, shipTo: { name: maybe(a.name ?? b.name, v => name(v, 'shipTo.name', 60)), address: text(a.address, 'shipTo.address', 300), city: name(a.city, 'shipTo.city', 60), pincode: pin } }
}
const SIZE = ['bust', 'waist', 'hip', 'shoulder', 'sleeve', 'armhole', 'neck_front', 'neck_back', 'blouse_length', 'kurta_length', 'bottom_length', 'thigh', 'height', 'other']
/** In inches, or a short note. "At the shop" needs no numbers yet. */
export function readSizes(v: unknown): Record<string, string> { return answers(v, 'sizes', SIZE, 40) }
export function readMeasurements(v: unknown): NewOrder['measurements'] {
  return maybe(v, m => { const o = object(m, 'measurements'), source = oneOf(o.source, 'measurements.source', ['typed', 'at_boutique'])
    const sizes = source === 'typed' ? readSizes(o.sizes) : {}
    if (source === 'typed' && !Object.keys(sizes).length) throw new AppError('BAD_INPUT', 400, { field: 'sizes' })
    return { source, sizes } })
}
/** Whole rupees, rounded up, never more than the total. */
export const advanceOf = (total: number, percent: number) => Math.min(total, Math.ceil(total * percent / 10_000) * 100)

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const reference = () => 'TZ-' + [...randomBytes(6)].map(b => LETTERS[b % LETTERS.length]).join('')

export type Placed = { orderId: string; link: string }
/** The same screen key always gives the same order, however many times it is sent. */
export async function already(db: PoolClient, screenKey: string): Promise<Placed | undefined> {
  const o = (await db.query('select id from orders where checkout_key = $1', [screenKey])).rows[0]
  return o && { orderId: o.id, link: buyerLink('order', screenKey) }
}
export async function placeOrder(db: PoolClient, shop: Shop, o: NewOrder): Promise<Placed> {
  if (o.due.getTime() < Date.now() + shop.leadTimeHours * 3_600_000) throw new AppError('TOO_SOON', 409, { leadTimeHours: shop.leadTimeHours })
  if (o.due.getTime() > Date.now() + 400 * 86_400_000) throw new AppError('BAD_INPUT', 400, { field: 'date' })
  const mode = (await db.query(`select mode from payment_connections where status = 'active'`)).rows[0]?.mode
  if (!mode) throw new AppError('STORE_NOT_TAKING_ORDERS', 409)
  if ((await db.query(`select count(*)::int n from orders where customer_id = $1 and state = 'pending_payment' and id <> all(select id from orders where quote_id = $2)`, [o.customerId, o.quoteId ?? null])).rows[0].n >= 2) throw new AppError('TOO_MANY_UNPAID', 409)

  const id = randomUUID(), link = buyerLink('order', o.screenKey), total = o.lines.reduce((n, l) => n + l.pricePaise * l.quantity, 0) + o.courierPaise
  await db.query(`insert into orders (id, public_ref, store_id, customer_id, person_id, quote_id, checkout_key, access_token_hash, fulfilment, due_at, total_paise, advance_paise, courier_paise, ship_to, cancel_cutoff_at, refund_rule,
      needs_measurements, needs_fabric, needs_trial, revisions_included, notes) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $9::timestamptz - make_interval(hours => $14), $15, $16, $17, $18, $19, $20)`.replace('($1, $2, $3, $4, $5,', '($1, $2, $3, $4, $21, $5,'),
    [id, reference(), shop.id, o.customerId, o.quoteId ?? null, o.screenKey, sha256(link), o.handover, o.due, total, o.advancePaise, o.courierPaise, o.shipTo, shop.cancelCutoffHours, SHOP_TYPES[shop.type]!.tailored ? 'until_cutting' : 'until_cutoff',
      o.needsMeasurements, o.needsFabric, o.needsTrial, o.revisions, o.notes, o.personId ?? null])
  // Always in the same order, so two buyers of the same two things never wait for each other forever.
  for (const l of [...o.lines].sort((a, b) => (a.variantId ?? '').localeCompare(b.variantId ?? ''))) await db.query('insert into order_items (store_id, order_id, variant_id, title, unit_price_paise, quantity, personalisation) values ($1, $2, $3, $4, $5, $6, $7)',
    [shop.id, id, l.variantId, l.title, l.pricePaise, l.quantity, l.choices])
  if (o.needsMeasurements) await db.query('insert into measurements (order_id, store_id, source, sizes) values ($1, $2, $3, $4)', [id, shop.id, o.measurements?.source ?? 'at_boutique', o.measurements?.sizes ?? {}])
  await hold(db, shop, id, o, `${mode === 'upi_direct' ? UPI_HOLD_MINUTES : HOLD_MINUTES} minutes`)
  return { orderId: id, link }
}

/** Gives the order's old day or time back and takes the new one, or fails and changes nothing. */
export async function rebook(db: PoolClient, shop: HoldShop, orderId: string, due: Date) {
  const old = (await db.query(`update reservations r set state = 'released' where order_id = $1 and state <> 'released' returning bucket_id, quantity, resource_id, extract(epoch from upper(slot) - lower(slot))::int / 60 long,
      coalesce((select max(v.buffer_minutes) from order_items i join offering_variants v on v.id = i.variant_id where i.order_id = r.order_id), 0) cleanup`, [orderId])).rows[0]
  if (!old) return
  await db.query('update capacity_buckets set reserved = reserved - $2 where id = $1', [old.bucket_id, old.quantity])
  await hold(db, shop, orderId, { due, places: old.quantity, bookedWith: old.resource_id, ...(old.long ? { minutes: old.long - old.cleanup, cleanup: old.cleanup } : {}) }, '1 minute')
  await db.query(`update reservations set state = 'confirmed', expires_at = null where order_id = $1 and state = 'held'`, [orderId])
}
type HoldShop = Pick<Shop, 'id' | 'type' | 'opens' | 'closes' | 'closedWeekdays' | 'limit'>
async function hold(db: PoolClient, shop: HoldShop, orderId: string, o: Pick<NewOrder, 'due' | 'places' | 'minutes' | 'cleanup' | 'bookedWith'>, long: string) {
  const [day, at] = new Date(o.due.getTime() + 5.5 * 3_600_000).toJSON().split('T') as [string, string], clock = at.slice(0, 5)
  const shut = shop.closedWeekdays.includes(new Date(day + 'T00:00:00Z').getUTCDay()) || (await db.query(`select from capacity_buckets where kind = 'day' and starts_on = $1 and drop_id is null and blocked`, [day])).rowCount
  if (shut) throw new AppError('CLOSED_THAT_DAY', 409)
  if (clock < shop.opens || india(day, clock).getTime() + (o.minutes ?? 0) * 60_000 > india(day, shop.closes).getTime()) throw new AppError('OUTSIDE_HOURS', 409, { opens: shop.opens, closes: shop.closes })
  if (o.minutes) {
    const chairs = (await db.query('select id from resources where is_active and ($1::uuid is null or id = $1) order by id', [o.bookedWith ?? null])).rows
    for (const c of chairs) {
      await db.query('savepoint chair')
      try { return await db.query('select hold_slot($1, $2, $3, tstzrange($4::timestamptz, $4::timestamptz + make_interval(mins => $5)), $6::interval)', [shop.id, orderId, c.id, o.due, o.minutes + (o.cleanup ?? 0), long]) }
      catch (err) { if ((err as Error).message !== 'CAPACITY_FULL') throw err; await db.query('rollback to savepoint chair') }
    }
    throw new AppError('CAPACITY_FULL', 409)
  }
  const kind = SHOP_TYPES[shop.type]!.books, starts = kind === 'month' ? day.slice(0, 8) + '01' : day
  await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap) values ($1, $2, $3, $4) on conflict (store_id, kind, starts_on) where drop_id is null do nothing`, [shop.id, kind, starts, shop.limit])
  await db.query(`select hold_bucket($1, $2, (select id from capacity_buckets where kind = $3 and starts_on = $4 and drop_id is null), $5, $6::interval)`, [shop.id, orderId, kind, starts, o.places, long])
}

/** Everything one private link may open. The order link, the quote link and a link from WhatsApp all work the same way. */
/** `sellerSaw`: the seller can read this link too, so it shows the quote and nothing that proves who the buyer is. */
export type Buyer = { storeId: string; hash: string; orderId: string | null; quoteId: string | null; sellerSaw: boolean }
export async function buyer(link: string): Promise<Buyer> {
  const hash = sha256(link)
  const storeId = (await pool.query(`select coalesce(find_store('order_token', $1), find_store('quote_token', $1), find_store('chat_link', $1)) s`, [hash])).rows[0].s
  if (!storeId) throw new AppError('LINK_NOT_FOUND', 404)
  const r = await withStore(storeId, async db => (await db.query(`with l as (select coalesce(k.order_id, c.order_id) order_id, coalesce(k.quote_id, c.quote_id) quote_id, k.seller_saw from chat_links k join chats c on c.id = k.chat_id where k.token_hash = $1 and k.expires_at > now()),
      o as (select id, quote_id from orders where access_token_hash = $1 or id = (select order_id from l) or quote_id = (select id from quotes where token_hash = $1) or quote_id = (select quote_id from l) limit 1)
    select (select id from o) "orderId", coalesce((select id from quotes where token_hash = $1), (select quote_id from l), (select quote_id from o)) "quoteId", coalesce((select seller_saw from l), false) "sellerSaw"`, [hash])).rows[0], true)
  return { storeId, hash, ...r }
}
export async function buyerOrder(link: string): Promise<Buyer & { orderId: string }> {
  const b = await buyer(link)
  if (!b.orderId) throw new AppError('ORDER_NOT_FOUND', 404)
  if (b.sellerSaw) throw new AppError('PROVE_PHONE', 403, await withStore(b.storeId, async db => (await db.query('select o.public_ref "ref", right(c.phone, 4) "phoneEnds" from orders o join customers c on c.id = o.customer_id where o.id = $1', [b.orderId])).rows[0], true))
  return { ...b, orderId: b.orderId }
}
/** Who the visit is with. Only when the shop has more than one chair or person, or it says nothing useful. */
export const WITH = `(select r.name from reservations v join resources r on r.id = v.resource_id where v.order_id = o.id and v.state in ('held','confirmed') and (select count(*) from resources where is_active) > 1 limit 1)`
export const quantity = (v: unknown) => int(v ?? 1, 'quantity', 1, 50)
