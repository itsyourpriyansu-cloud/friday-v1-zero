// Everything the seller's assistant can do. Each tool names the permission it needs.
// "read" tools run in a database transaction that cannot write. "write" tools only propose: index.ts saves the proposal and waits for the seller's yes.
import { randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { withStore } from '../../db.ts'
import type { Action, Member } from '../../permissions.ts'
import { SHOP_TYPES, stage } from '../../shop-types.ts'
import { day, rupees } from '../ai/facts.ts'
import { missingDetails, saveAnswerIn } from '../ai/index.ts'
import { matches } from '../ai/listings.ts'
import { inbox } from '../chat/index.ts'
import { answerParts, answerTopic, change, newItem, orderRef, type Period, period } from './understand.ts'

/** What the seller picked or what "it" means: always an ID that the shop's own rows are checked against. */
export type Slots = { itemId?: string; variantId?: string; orderId?: string }
export type Choice = { label: string; pick?: Slots; say?: string }
export type Reply = { text: string; sections?: { title: string; lines: string[] }[]; choices?: Choice[]; need?: boolean; slots?: Slots }
export type Ask = { who: Member; shop: string; text: string; slots: Slots }
export type Plan = { summary: string; input: Record<string, unknown>; before: unknown; after: unknown; show: [string, string]; note?: string; warning?: string; slots?: Slots }
type Db = PoolClient
type Read = { kind: 'read'; may: Action; run: (ask: Ask) => Promise<Reply> }
type Write = { kind: 'write'; may: Action; final?: true; plan: (db: Db, ask: Ask) => Promise<Plan | Reply>
  /** Changes the value only if it is still "from". Undo calls it the other way round. */
  set: (db: Db, input: any, from: any, to: any, storeId: string) => Promise<boolean> }

const look = <T>(ask: Ask, work: (db: Db) => Promise<T>) => withStore(ask.who.storeId, work, true)
const capital = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const short = (list: string[], most = 8) => list.length > most ? [...list.slice(0, most), `and ${list.length - most} more`] : list
const need = (text: string, choices?: Choice[], slots?: Slots): Reply => ({ text, choices, need: true, slots })

// ───────── finding what the seller means ─────────
type Item = { id: string; title: string; live: boolean; from: number | null; variants: { id: string; label: string; price: number; stock: number | null }[] }
const items = async (db: Db): Promise<Item[]> => (await db.query(`select o.id, o.title, o.is_live live, o.starts_from_paise::float8 "from",
    coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'label', v.label, 'price', v.price_paise, 'stock', v.stock) order by v.price_paise) filter (where v.id is not null), '[]') variants
  from offerings o left join offering_variants v on v.offering_id = o.id group by o.id order by o.sort_order, o.title`)).rows

function pickItem(ask: Ask, all: Item[]): Item | Reply {
  const picked = all.find(i => i.id === ask.slots.itemId)
  if (picked) return picked
  const { found } = matches(ask.text, all), options = found.length ? found : all
  if (found.length === 1) return found[0]!
  if (!all.length) return { text: 'You have no items yet. Say: add chocolate cake for 900.' }
  return need(found.length ? 'Which one do you mean?' : 'Which item? I could not find that name in your shop.', options.slice(0, 8).map(i => ({ label: i.title, pick: { itemId: i.id } })))
}
function pickSize(ask: Ask, item: Item): Item['variants'][number] | Reply {
  const flat = (s: string) => s.toLowerCase().replace(/\s+/g, '')
  const found = item.variants.find(v => v.id === ask.slots.variantId) ?? (item.variants.length === 1 ? item.variants[0] : item.variants.find(v => flat(ask.text).includes(flat(v.label))))
  return found ?? need(`Which size of ${item.title}?`, item.variants.map(v => ({ label: `${v.label}, ${rupees(v.price)}`, pick: { itemId: item.id, variantId: v.id } })), { itemId: item.id })
}

type Order = { id: string; ref: string; state: string; due: Date; buyer: string; customer: string; item: string; total: number; paid: number; cash: number; balance: number; sizesMissing: boolean; fabricMissing: boolean }
const orders = async (db: Db, where: string, values: unknown[] = []): Promise<Order[]> => (await db.query(`select * from (select o.id, o.public_ref ref, o.state, o.due_at due, coalesce(nullif(btrim(u.name), ''), 'Buyer') buyer, u.id customer,
    coalesce((select string_agg(title, ', ' order by title) from order_items where order_id = o.id), 'Order') item, o.total_paise::float8 total, o.paid_paise::float8 paid, o.cash_paise::float8 cash,
    (o.total_paise - o.paid_paise - o.cash_paise)::float8 balance, o.created_at, o.needs_fabric and o.fabric_received_at is null "fabricMissing",
    o.needs_measurements and not exists (select from measurements m where m.order_id = o.id and m.confirmed_at is not null) "sizesMissing"
  from orders o join customers u on u.id = o.customer_id) o where ${where} order by due, ref`, values)).rows
/** Customers whose first name is in the sentence. */
const people = async (db: Db, text: string): Promise<{ id: string; name: string }[]> => {
  const words = (text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).flatMap(w => [w, w.replace(/s$/, '')])
  return (await db.query(`select id, name from customers where lower(split_part(btrim(name), ' ', 1)) = any($1) order by name, id`, [words])).rows
}
const OPEN = ['confirmed', 'in_progress', 'ready']
const line = (shop: string, o: Order, money = true) => `${o.ref}, ${o.buyer}: ${o.item}, ${stage(shop, o.state).order_status}, due ${day(o.due)}${money && o.balance && OPEN.includes(o.state) ? `, ${rupees(o.balance)} left` : ''}`

async function pickOrder(db: Db, ask: Ask, states: string[]): Promise<Order | Reply> {
  const ref = orderRef(ask.text)
  if (ref && !ask.slots.orderId) {
    const [o] = await orders(db, 'ref = $1', [ref])
    return o ?? { text: `I could not find order ${ref} in your shop.` }
  }
  if (ask.slots.orderId) { const [o] = await orders(db, 'id = $1', [ask.slots.orderId]); if (o) return o }
  const who = await people(db, ask.text)
  let found = await orders(db, who.length ? 'state = any($1) and customer = any($2)' : 'state = any($1)', who.length ? [states, who.map(p => p.id)] : [states])
  const { found: fits, best } = matches(ask.text, found.map(o => ({ title: o.item, o })))
  if (best >= 0.5 || (who.length && fits.length)) found = fits.map(f => f.o)
  if (found.length === 1 && (who.length || fits.length)) return found[0]!
  if (!found.length) return { text: who.length ? `${who[0]!.name} has no order that fits.` : 'No order fits that right now.' }
  return need('Which order do you mean?', found.slice(0, 8).map(o => ({ label: `${o.ref}, ${o.buyer}, ${o.item}`, pick: { orderId: o.id } })))
}
const isReply = (x: object): x is Reply => 'text' in x

// ───────── small shared changes ─────────
const event = (db: Db, storeId: string, order: string, kind: string, data: object) =>
  db.query(`insert into order_events (store_id, order_id, kind, actor, data) values ($1, $2, $3, 'creator', $4)`, [storeId, order, kind, data])
const changed = (r: { rowCount: number | null }) => r.rowCount === 1

const showing = (live: boolean): Write => ({ kind: 'write', may: 'edit_shop',
  async plan(db, ask) {
    const item = pickItem(ask, await items(db))
    if (isReply(item)) return item
    if (item.live === live) return { text: `${item.title} is already ${live ? 'on your page' : 'hidden'}.`, slots: { itemId: item.id } }
    if (live && !item.variants.length && !item.from) return { text: `${item.title} has no price yet. Set the price first.`, slots: { itemId: item.id } }
    return { summary: `${live ? 'Show' : 'Hide'} ${item.title}`, input: { itemId: item.id }, before: item.live, after: live, show: item.live ? ['On your page', 'Hidden'] : ['Hidden', 'On your page'], slots: { itemId: item.id },
      note: live ? 'Buyers can see and order it.' : 'Buyers cannot see or order it. Nothing is deleted, and current orders stay.' }
  },
  set: async (db, { itemId }, from, to) => changed(await db.query('update offerings set is_live = $3 where id = $1 and is_live = $2', [itemId, from, to])),
})

const moving = (to: 'in_progress' | 'ready'): Write => ({ kind: 'write', may: 'move_orders', final: true,
  async plan(db, ask) {
    const o = await pickOrder(db, ask, to === 'ready' ? ['confirmed', 'in_progress'] : ['confirmed'])
    if (isReply(o)) return o
    const slots = { orderId: o.id }, now = stage(ask.shop, o.state).order_status, next = stage(ask.shop, to).order_status
    if (!(to === 'ready' ? ['confirmed', 'in_progress'] : ['confirmed']).includes(o.state)) return { text: `${o.ref} for ${o.buyer} is ${now}. It cannot move to "${next}".`, slots }
    if (o.state === 'confirmed' && o.sizesMissing) return { text: `Please confirm the measurements for ${o.ref} first. Work cannot start without them.`, slots }
    if (o.state === 'confirmed' && o.fabricMissing) return { text: `The fabric for ${o.ref} is not marked as received. If you have it, say: fabric received for ${o.ref}.`, slots }
    return { summary: `${o.ref}: ${next}`, input: { orderId: o.id }, before: o.state, after: to, show: [now, next], slots,
      note: `${o.item} for ${o.buyer}. ${to === 'ready' ? 'The buyer gets an alert with a link to the chat. ' : ''}This cannot be undone.` }
  },
  async set(db, { orderId }, from, next, storeId) {
    if (!changed(await db.query('update orders set state = $3 where id = $1 and state = $2', [orderId, from, next]))) return false
    await event(db, storeId, orderId, 'state.changed', { from, to: next })
    return true
  },
})

const STOCK_WORDS = /stock|inventory|left|remain|sold|\bout\b|have|\bhas\b|piece|count|quantity|qty|kha?tam|bach[ae]|unnayi|ayipo|gone|finish|over|made|baked|prepared|\bgot\b|more|pack/i
const RECENT = `status = 'captured' and captured_at >= $1 and captured_at < $2`
export const TOOLS: Record<string, Read | Write> = {
  // ───────── reading ─────────
  today: { kind: 'read', may: 'see_orders', async run(ask) {
    const { shop } = ask, today = period('today')!, soon = new Date(today.to.getTime() + 2 * 86_400_000)
    const { open, quotes, low } = await look(ask, async db => ({
      open: await orders(db, 'state = any($1)', [OPEN]),
      quotes: (await db.query(`select count(*)::int n from quotes where status = 'requested'`)).rows[0].n as number,
      low: (await db.query(`select o.title, v.label, v.stock from offering_variants v join offerings o on o.id = v.offering_id where o.is_live and v.stock <= 2 order by v.stock, o.title`)).rows,
    }))
    const chats = await inbox(ask.who.storeId), group = (g: string) => chats.filter(c => c.group === g)
    const work = open.filter(o => o.state !== 'ready'), late = work.filter(o => o.due < (shop === 'salon' ? new Date() : today.from)), due = work.filter(o => !late.includes(o) && o.due < today.to)
    const next = work.filter(o => o.due >= today.to && o.due < soon), stuck = work.filter(o => o.state === 'confirmed' && (o.sizesMissing || o.fabricMissing) && !late.includes(o)), waiting = open.filter(o => o.state === 'ready')
    const sections = [
      { title: 'Late', lines: late.map(o => line(shop, o)) },
      { title: shop === 'salon' ? 'Appointments today' : 'Due today', lines: due.map(o => shop === 'salon' ? `${o.due.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}, ${o.buyer}: ${o.item}` : line(shop, o)) },
      { title: 'Buyers waiting', lines: [group('needs_you').length && `${plural(group('needs_you').length, 'buyer needs', 'buyers need')} your own reply`, group('ready').length && `${plural(group('ready').length, 'reply is', 'replies are')} ready to approve`, quotes && `${plural(quotes, 'quote request needs', 'quote requests need')} a price`].filter(x => typeof x === 'string') },
      { title: 'Cannot start yet', lines: stuck.map(o => `${o.ref}, ${o.buyer}: ${[o.sizesMissing && 'measurements not confirmed', o.fabricMissing && 'fabric not received'].filter(Boolean).join(', ')}`) },
      { title: 'Next two days', lines: next.map(o => line(shop, o)) },
      { title: capital(stage(shop, 'ready').order_status), lines: waiting.map(o => `${o.ref}, ${o.buyer}: ${o.item}${o.balance ? `, collect ${rupees(o.balance)}` : ', fully paid'}`) },
      { title: 'Low stock', lines: low.map(l => `${l.title}${l.label === 'Standard' ? '' : `, ${l.label}`}: ${l.stock ? `${l.stock} left` : 'sold out'}`) },
    ].filter(s => s.lines.length).map(s => ({ ...s, lines: short(s.lines, 5) }))
    const first = late.length ? `${plural(late.length, 'order is', 'orders are')} late. Start there.` : due.length ? `${plural(due.length, shop === 'salon' ? 'appointment' : 'order')} due today.` : 'Nothing is late or due today.', buyers = sections.find(s => s.title === 'Buyers waiting')?.lines[0], quick = [...late, ...due].slice(0, 2).map(o => ({ label: `Mark ${o.ref} ready`, say: `mark ${o.ref} ready` }))
    return { text: !sections.length ? 'All clear. Nothing needs you right now.' : late.length || due.length || !buyers ? first : `${first} But ${buyers}.`, sections, choices: quick.length ? quick : undefined }
  } },
  orders: { kind: 'read', may: 'see_orders', async run(ask) {
    const when = period(ask.text), list = await look(ask, db => when ? orders(db, `state not in ('expired','cancelled','pending_payment') and due >= $1 and due < $2`, [when.from, when.to]) : orders(db, 'state = any($1)', [OPEN]))
    if (when) return { text: list.length ? `${plural(list.length, 'order')} due ${when.label}.` : `No orders are due ${when.label}.`, sections: list.length ? [{ title: `Due ${when.label}`, lines: short(list.map(o => line(ask.shop, o))) }] : undefined }
    const by = Object.groupBy(list, o => o.state)
    return { text: list.length ? `You have ${plural(list.length, 'open order')}.` : 'You have no open orders.', sections: OPEN.filter(s => by[s]).map(s => ({ title: `${stage(ask.shop, s).order_status} (${by[s]!.length})`, lines: short(by[s]!.map(o => `${o.ref}, ${o.buyer}: ${o.item}, due ${day(o.due)}`), 5) })) }
  } },
  order_status: { kind: 'read', may: 'see_orders', run: ask => look(ask, async db => {
    const o = await pickOrder(db, ask, OPEN)
    if (isReply(o)) return o
    const lines = [`Stage: ${stage(ask.shop, o.state).order_status}`, `Due: ${day(o.due)}`, `Total ${rupees(o.total)}, paid ${rupees(o.total - o.balance)}, left ${rupees(o.balance)}`, o.sizesMissing && 'Measurements are not confirmed', o.fabricMissing && 'Fabric is not received'].filter(x => typeof x === 'string')
    return { text: `${o.ref} for ${o.buyer}: ${o.item}.`, sections: [{ title: 'Order', lines }], slots: { orderId: o.id } }
  }) },
  customer: { kind: 'read', may: 'see_money', run: ask => look(ask, async db => {
    const who = await people(db, ask.text)
    const { rows } = await db.query(`select u.id, u.name, count(o.id)::int orders, coalesce(sum(o.paid_paise + o.cash_paise), 0)::float8 spent, max(o.created_at) last from customers u
      left join orders o on o.customer_id = u.id and o.state not in ('expired','cancelled','pending_payment') where $1::uuid[] is null or u.id = any($1) group by u.id order by spent desc, u.name limit 200`, [who.length ? who.map(p => p.id) : null])
    const say = (r: any) => `${r.name ?? 'No name'}: ${plural(r.orders, 'order')}, paid ${rupees(r.spent)}${r.last ? `, last order ${day(r.last)}` : ''}`
    if (!who.length) { const total = (await db.query('select count(*)::int n from customers')).rows[0].n; return { text: `You have ${plural(total, 'customer')}.`, sections: [{ title: 'Spent the most', lines: rows.filter(r => r.orders).slice(0, 5).map(say) }] } }
    const open = await orders(db, 'customer = any($1) and state = any($2)', [who.map(p => p.id), OPEN])
    return { text: rows.length > 1 ? `${rows.length} customers have the name ${who[0]!.name}.` : say(rows[0]) + '.', sections: [...(rows.length > 1 ? [{ title: 'Customers', lines: rows.map(say) }] : []), ...(open.length ? [{ title: 'Open orders', lines: short(open.map(o => line(ask.shop, o))) }] : [])], slots: open.length === 1 ? { orderId: open[0]!.id } : undefined }
  }) },
  money: { kind: 'read', may: 'see_money', run: ask => look(ask, async db => {
    const when = period(ask.text, true) ?? period('this month', true)!, span = [when.from, when.to]
    const { rows: [r] } = await db.query(`select (select count(*)::int from payments where ${RECENT}) n, (select coalesce(sum(amount_paise), 0)::float8 from payments where ${RECENT}) online,
      (select coalesce(sum((data->>'amount_paise')::bigint), 0)::float8 from order_events where kind = 'cash.recorded' and created_at >= $1 and created_at < $2) cash,
      (select coalesce(sum(amount_paise), 0)::float8 from refunds where status <> 'failed' and created_at >= $1 and created_at < $2) refunds`, span)
    return { text: `You received ${rupees(r.online + r.cash - r.refunds)} ${when.label}.`, sections: [{ title: when.label[0]!.toUpperCase() + when.label.slice(1), lines: [`Online: ${rupees(r.online)} in ${plural(r.n, 'payment')}`, `Cash you recorded: ${rupees(r.cash)}`, ...(r.refunds ? [`Refunds: ${rupees(r.refunds)}`] : [])] }] }
  }) },
  owed: { kind: 'read', may: 'see_money', run: ask => look(ask, async db => {
    const list = (await orders(db, 'state = any($1) and balance > 0', [OPEN])), ready = list.filter(o => o.state === 'ready'), later = list.filter(o => o.state !== 'ready'), sum = (l: Order[]) => rupees(l.reduce((s, o) => s + o.balance, 0))
    const say = (o: Order) => `${o.ref}, ${o.buyer}: ${rupees(o.balance)}`
    return { text: list.length ? `${sum(list)} is still to come from ${plural(list.length, 'order')}.` : 'Nobody owes you anything right now.', sections: [{ title: `Ready, collect now (${sum(ready)})`, lines: short(ready.map(say)) }, { title: `Still being made (${sum(later)})`, lines: short(later.map(say), 5) }].filter(s => s.lines.length) }
  }) },
  items: { kind: 'read', may: 'see_orders', run: ask => look(ask, async db => {
    const all = await items(db), { found } = matches(ask.text, all), list = found.length ? found : all
    const say = (i: Item) => `${i.title}: ${i.from ? `from ${rupees(i.from)}` : i.variants.map(v => `${v.label === 'Standard' ? '' : `${v.label} `}${rupees(v.price)}`).join(', ') || 'no price'}${i.variants.some(v => v.stock !== null) ? `, ${i.variants.map(v => v.stock === null ? 'made to order' : `${v.stock} left`).join(' / ')}` : ''}${i.live ? '' : ' (hidden)'}`
    return { text: list.length === 1 ? say(list[0]!) : `${plural(list.length, 'item')}, ${list.filter(i => !i.live).length} hidden.`, sections: list.length > 1 ? [{ title: 'Your items', lines: short(list.map(say), 20) }] : undefined, slots: list.length === 1 ? { itemId: list[0]!.id } : undefined }
  }) },
  stock: { kind: 'read', may: 'see_orders', run: ask => look(ask, async db => {
    const all = await items(db), { found } = matches(ask.text, all), list = found.length ? found : all, counted = list.flatMap(i => i.variants.filter(v => v.stock !== null).map(v => `${i.title}${v.label === 'Standard' ? '' : `, ${v.label}`}: ${v.stock ? `${v.stock} left` : 'sold out'}`))
    return { text: counted.length ? `${plural(counted.length, 'item')} with a stock count.` : `${found.length === 1 ? found[0]!.title : 'Everything'} is made to order, so there is no stock count. To start counting, say: set stock of ${list[0]?.title ?? 'an item'} to 10.`, sections: counted.length ? [{ title: 'Stock', lines: short(counted, 20) }] : undefined, slots: found.length === 1 ? { itemId: found[0]!.id } : undefined }
  }) },
  capacity: { kind: 'read', may: 'see_orders', run: ask => look(ask, async db => {
    const when: Period = period(ask.text) ?? period('this week')!, booked = await orders(db, 'state = any($1) and due >= $2 and due < $3', [OPEN, when.from, when.to])
    const { rows } = await db.query(`select starts_on::text d, cap, reserved, blocked from capacity_buckets where kind = 'day' and starts_on >= ($1::timestamptz at time zone 'Asia/Kolkata')::date and starts_on < ($2::timestamptz at time zone 'Asia/Kolkata')::date order by starts_on`, [when.from, when.to])
    return { text: `${plural(booked.length, 'booking')} for ${when.label}.${rows.length ? '' : ' You have not set a limit for these days, so nothing is full.'}`, sections: [...(rows.length ? [{ title: 'Places', lines: short(rows.map(r => `${day(new Date(r.d))}: ${r.blocked ? 'closed' : `${r.cap - r.reserved} of ${r.cap} free`}`)) }] : []), ...(booked.length ? [{ title: 'Booked', lines: short(booked.map(o => line(ask.shop, o, false))) }] : [])] }
  }) },
  waiting: { kind: 'read', may: 'reply', async run(ask) {
    const chats = await inbox(ask.who.storeId), mine = chats.filter(c => c.group === 'needs_you'), ready = chats.filter(c => c.group === 'ready'), say = (c: any) => `${c.buyer ?? 'Buyer'}: ${String(c.lastMessage ?? '').slice(0, 80)}`
    return { text: mine.length || ready.length ? `${plural(ready.length, 'reply', 'replies')} ready to approve, ${plural(mine.length, 'buyer needs', 'buyers need')} you.` : 'Every buyer has an answer.', sections: [{ title: 'Needs you', lines: short(mine.map(say), 5) }, { title: 'Ready to approve', lines: short(ready.map(say), 5) }].filter(s => s.lines.length) }
  } },
  insights: { kind: 'read', may: 'see_money', run: ask => look(ask, async db => {
    const { rows } = await db.query(`select o.title, o.is_live live, o.created_at < now() - interval '30 days' old, o.attributes,
        (select coalesce(sum(i.quantity), 0)::int from order_items i join offering_variants v on v.id = i.variant_id join orders r on r.id = i.order_id where v.offering_id = o.id and r.created_at > now() - interval '90 days' and r.state not in ('expired','cancelled','pending_payment')) sold,
        (select count(*)::int from ai_drafts d where d.item = o.title and d.created_at > now() - interval '30 days') asked
      from offerings o order by sold desc, asked desc, o.title`)
    const asked = rows.filter(r => r.asked).sort((a, b) => b.asked - a.asked).slice(0, 5), quiet = rows.filter(r => r.live && !r.sold), gaps = rows.map(r => ({ title: r.title, n: Object.keys(SHOP_TYPES[ask.shop]!.item).filter(k => !r.attributes[k]).length })).filter(r => r.n)
    return { text: rows[0]?.sold ? `${rows[0].title} sells the most: ${rows[0].sold} in the last 90 days.` : 'No sales in the last 90 days yet.', sections: [
      { title: 'Sold in 90 days', lines: rows.filter(r => r.sold).slice(0, 5).map(r => `${r.title}: ${r.sold}`) }, { title: 'Buyers asked about, 30 days', lines: asked.map(r => `${r.title}: ${plural(r.asked, 'time')}${r.sold ? '' : ', none sold'}`) },
      { title: 'On your page, none sold', lines: short(quiet.map(r => r.title), 5) }, { title: 'Details to fill in', lines: short(gaps.map(g => `${g.title}: ${g.n} missing`), 5) }].filter(s => s.lines.length) }
  }) },
  answers: { kind: 'read', may: 'reply', run: ask => look(ask, async db => {
    const topic = answerTopic(ask.text, ask.shop), { rows } = await db.query(`select topic, body from store_answers where topic !~ '_(hi|te)$' and ($1::text is null or topic = $1) order by topic`, [topic]), name = (t: string) => capital(t.replaceAll('_', ' '))
    return topic ? { text: rows[0] ? `${name(topic)}: ${rows[0].body}` : `You have no saved answer for ${name(topic).toLowerCase()} yet.` } : { text: `${plural(rows.length, 'saved answer')}. Buyers get these exact words.`, sections: [{ title: 'Saved answers', lines: rows.map(r => `${name(r.topic)}: ${r.body}`) }] }
  }) },
  ai_report: { kind: 'read', may: 'see_orders', run: ask => look(ask, async db => {
    const { rows: [r] } = await db.query(`select count(*) filter (where status = 'ready' or outcome is not null)::int ready, count(*) filter (where outcome = 'sent')::int sent, count(*) filter (where outcome = 'edited')::int edited, count(*) filter (where outcome = 'ignored')::int ignored,
      count(*) filter (where status in ('needs_seller','blocked','failed'))::int yours, count(*) filter (where report is not null)::int wrong from ai_drafts where created_at > now() - interval '30 days'`)
    const top = (await db.query(`select note, count(*)::int n from ai_drafts where reason = 'UNKNOWN_FACT' and note = any($1) and created_at > now() - interval '30 days' group by note order by n desc limit 3`, [Object.keys(SHOP_TYPES[ask.shop]!.answers)])).rows
    const total = r.ready + r.yours
    return { text: total ? `In 30 days the AI prepared ${r.ready} of ${total} replies. ${plural(r.yours, 'was', 'were')} left for you.` : 'The AI has not prepared any replies in the last 30 days.', sections: total ? [{ title: 'What you did with them', lines: [`Sent as written: ${r.sent}`, `Changed by you: ${r.edited}`, `Not used: ${r.ignored}`, `Reported wrong: ${r.wrong}`] }, { title: 'Fill these to need you less', lines: top.map(t => `${capital(String(t.note).replaceAll('_', ' '))}: asked ${plural(t.n, 'time')}`) }].filter(s => s.lines.length) : undefined }
  }) },
  missing: { kind: 'read', may: 'see_orders', async run(ask) {
    const { answers, items: list } = await missingDetails(ask.who.storeId), n = answers.length + list.reduce((s, i) => s + i.missing.length, 0)
    return { text: n ? `${plural(n, 'detail is', 'details are')} missing. Fill these and more questions answer themselves.` : 'Nothing is missing. Every detail is filled in.', sections: [{ title: 'About your shop', lines: answers.map(a => a.question) }, ...list.map(i => ({ title: i.title, lines: i.missing.map(m => m.label) }))].filter(s => s.lines.length) }
  } },

  // ───────── changing, always after the seller's yes ─────────
  set_price: { kind: 'write', may: 'edit_shop',
    async plan(db, ask) {
      const item = pickItem(ask, await items(db))
      if (isReply(item)) return item
      const size = item.from ? undefined : pickSize(ask, item)
      if (size && isReply(size)) return size
      const now = item.from ?? size!.price, asked = change(ask.text, now / 100), to = asked && Math.round(asked * 100), slots = { itemId: item.id, variantId: size?.id }, name = `${item.title}${size && item.variants.length > 1 ? `, ${size.label}` : ''}`
      if (!to) return need(`${name} is ${rupees(now)} now. What should the new price be?`, undefined, slots)
      if (to < 100 || to > 100_000_000) return { text: 'A price must be between ₹1 and ₹10,00,000.', slots }
      if (to === now) return { text: `${name} is already ${rupees(now)}.`, slots }
      const gap = Math.round(Math.abs(to - now) / now * 100)
      return { summary: `Price of ${name}`, input: { itemId: item.id, variantId: size?.id ?? null }, before: now, after: to, show: [rupees(now), rupees(to)], slots, note: 'For new orders. Orders and quotes already made keep their price.',
        warning: gap >= 40 ? `This is ${gap}% ${to < now ? 'lower' : 'higher'} than now. Please check the number.` : undefined }
    },
    async set(db, { itemId, variantId }, from, to) {
      if (variantId) return changed(await db.query('update offering_variants set price_paise = $3 where id = $1 and price_paise = $2', [variantId, from, to]))
      return changed(await db.query('update offerings set starts_from_paise = $3 where id = $1 and starts_from_paise = $2', [itemId, from, to]))
    } },
  hide_item: showing(false),
  show_item: showing(true),
  add_item: { kind: 'write', may: 'edit_shop',
    async plan(db, ask) {
      const { title, price } = newItem(ask.text), all = await items(db)
      if (!title) return need('What is the item called, and what does it cost? For example: add red velvet cake for 900.')
      if (all.some(i => i.title.toLowerCase() === title.toLowerCase())) return { text: `You already have ${title}. To change it, say: change the price of ${title}.` }
      if (!price) return need(`What is the price of ${title}?`)
      if (price < 1 || price > 1_000_000) return { text: 'A price must be between ₹1 and ₹10,00,000.' }
      const id = randomUUID()
      return { summary: `New item: ${title}`, input: { itemId: id, variantId: randomUUID(), kind: { salon: 'service', services: 'project' }[ask.shop] ?? 'product' }, before: null, after: { title, price: Math.round(price * 100) }, show: ['Not in your shop', `${title}, ${rupees(price * 100)}`], slots: { itemId: id },
        note: `It stays hidden until you say "show ${title}". First fill in: ${Object.values(SHOP_TYPES[ask.shop]!.item).slice(0, 3).join(', ')}.` }
    },
    async set(db, { itemId, variantId, kind }, from, to, storeId) {
      if (to) {
        await db.query('insert into offerings (id, store_id, title, kind, sort_order) values ($1, $2, $3, $4, 999)', [itemId, storeId, to.title, kind])
        return changed(await db.query(`insert into offering_variants (id, store_id, offering_id, label, price_paise) values ($1, $2, $3, 'Standard', $4)`, [variantId, storeId, itemId, to.price]))
      }
      // Undo removes it only if nobody ordered it and nothing was changed since.
      if (!changed(await db.query('delete from offering_variants where id = $1 and price_paise = $2 and not exists (select from order_items where variant_id = $1)', [variantId, from.price]))) return false
      return changed(await db.query('delete from offerings where id = $1 and title = $2 and not is_live', [itemId, from.title]))
    } },
  set_stock: { kind: 'write', may: 'edit_shop',
    async plan(db, ask) {
      const item = pickItem(ask, await items(db))
      if (isReply(item)) return item
      const size = pickSize(ask, item)
      if (isReply(size)) return size
      const slots = { itemId: item.id, variantId: size.id }, gone = /\b(?:sold ?out|out of stock|finished|over|khat[ah]?m|ayipoyi\w*)\b/i.test(ask.text), n = gone ? 0 : change(ask.text, size.stock, size.stock !== null), name = `${item.title}${item.variants.length > 1 ? `, ${size.label}` : ''}`
      // "Set cupcakes to 800" may mean either, so it is asked, never guessed.
      if (n !== undefined && size.stock === null && !STOCK_WORDS.test(ask.text)) return { text: `Do you mean the price or the stock of ${name}?`, slots, choices: [{ label: `Price ${rupees(n * 100)}`, say: `change the price of ${name} to ${n}`, pick: slots }, { label: `Stock ${n}`, say: `set stock of ${name} to ${n}`, pick: slots }] }
      if (n === undefined) return need(`How many ${name} do you have?`, undefined, slots)
      if (!Number.isInteger(n) || n < 0 || n > 100_000) return { text: 'Stock must be a whole number, zero or more.', slots }
      if (n === size.stock) return { text: `Stock of ${name} is already ${n}.`, slots }
      return { summary: `Stock of ${name}`, input: { variantId: size.id }, before: size.stock, after: n, show: [size.stock === null ? 'Made to order' : `${size.stock} left`, n ? `${n} left` : 'Sold out'], slots, note: 'It goes down by itself with each new order.' }
    },
    set: async (db, { variantId }, from, to) => changed(await db.query('update offering_variants set stock = $3 where id = $1 and stock is not distinct from $2', [variantId, from, to])) },
  order_start: moving('in_progress'),
  order_ready: moving('ready'),
  fabric_in: { kind: 'write', may: 'move_orders',
    async plan(db, ask) {
      const o = await pickOrder(db, ask, ['confirmed'])
      if (isReply(o)) return o
      if (!o.fabricMissing) return { text: `${o.ref} for ${o.buyer} is not waiting for fabric.`, slots: { orderId: o.id } }
      return { summary: `${o.ref}: fabric received`, input: { orderId: o.id }, before: false, after: true, show: ['Not received', 'Received'], slots: { orderId: o.id }, note: `${o.item} for ${o.buyer}.` }
    },
    async set(db, { orderId }, from, to, storeId) {
      if (!changed(await db.query(`update orders set fabric_received_at = case when $3 then now() end where id = $1 and (fabric_received_at is not null) = $2 and ($3 or state = 'confirmed')`, [orderId, from, to]))) return false
      await event(db, storeId, orderId, to ? 'fabric.received' : 'fabric.undone', {})
      return true
    } },
  cash: { kind: 'write', may: 'record_cash',
    async plan(db, ask) {
      const o = await pickOrder(db, ask, OPEN)
      if (isReply(o)) return o
      const slots = { orderId: o.id }, amount = /\b(?:full|all|balance|poora|motham)\b/i.test(ask.text) && !change(ask.text, null) ? o.balance / 100 : change(ask.text, null), paise = amount && Math.round(amount * 100)
      if (!OPEN.includes(o.state)) return { text: `${o.ref} is ${stage(ask.shop, o.state).order_status}, so cash cannot be added.`, slots }
      if (!o.balance) return { text: `${o.ref} is fully paid.`, slots }
      if (!paise) return need(`How much cash did ${o.buyer} pay for ${o.ref}? ${rupees(o.balance)} is left.`, undefined, slots)
      if (paise > o.balance) return { text: `Only ${rupees(o.balance)} is left on ${o.ref}, so ${rupees(paise)} is too much.`, slots }
      return { summary: `Cash for ${o.ref}`, input: { orderId: o.id }, before: o.cash, after: o.cash + paise, show: [`${rupees(o.balance)} left`, o.balance === paise ? 'Fully paid' : `${rupees(o.balance - paise)} left`], slots, note: `${rupees(paise)} in cash from ${o.buyer}. Confirm only if you have the money in your hand.` }
    },
    async set(db, { orderId }, from, to, storeId) {
      if (!changed(await db.query(`update orders set cash_paise = $3 where id = $1 and cash_paise = $2 and state in ('confirmed','in_progress','ready') and paid_paise + $3::bigint <= total_paise`, [orderId, from, to]))) return false
      await event(db, storeId, orderId, 'cash.recorded', { amount_paise: to - from })
      return true
    } },
  remind: { kind: 'write', may: 'see_money', final: true,
    async plan(db, ask) {
      const o = await pickOrder(db, ask, OPEN)
      if (isReply(o)) return o
      const slots = { orderId: o.id }, chat = (await db.query('select id, last_seq from chats where order_id = $1', [o.id])).rows[0]
      if (!o.balance || !OPEN.includes(o.state)) return { text: `${o.ref} has nothing left to pay.`, slots }
      if (!chat) return { text: `${o.ref} has no chat.`, slots }
      const name = /^\p{L}{2,20}(?=\s|$)/u.exec(o.buyer)?.[0], body = `Hi${name && name !== 'Buyer' ? ` ${name}` : ''}! ${o.state === 'ready' ? `Your order (${o.item}) is ready. ` : ''}A gentle reminder: ${rupees(o.balance)} is left to pay for order ${o.ref}.`
      return { summary: `Payment reminder to ${o.buyer}`, input: { chatId: chat.id, orderId: o.id, messageId: randomUUID(), balance: o.balance }, before: chat.last_seq, after: body, show: ['Not sent', body], slots, note: 'It goes into the order chat, and the buyer gets a WhatsApp alert with the link.' }
    },
    async set(db, { chatId, orderId, messageId, balance }, from, body) {
      // If the buyer wrote or paid meanwhile, a reminder would be rude.
      if (!(await db.query('select from chats c join orders o on o.id = c.order_id where c.id = $1 and c.last_seq = $2 and o.id = $3 and o.total_paise - o.paid_paise - o.cash_paise = $4 for update', [chatId, from, orderId, balance])).rowCount) return false
      await db.query(`select post_message($1, 'seller', $2, $3)`, [chatId, messageId, body])
      return true
    } },
  set_answer: { kind: 'write', may: 'edit_shop',
    async plan(db, ask) {
      const { topic, body } = answerParts(ask.text, ask.shop), questions = SHOP_TYPES[ask.shop]!.answers
      if (!topic) return { text: `Which answer? You can change: ${Object.keys(questions).map(t => t.replaceAll('_', ' ')).join(', ')}. For example: change timings to 10 AM to 7 PM.` }
      const name = topic.replaceAll('_', ' '), now = (await db.query('select body from store_answers where topic = $1', [topic])).rows[0]?.body ?? null
      if (!body) return need(`${now ? `Your ${name} answer is: ${now} ` : ''}Tell me the new one like this: change ${name} to ...`)
      if (body.length > 500 || /[{}\0]/.test(body)) return { text: 'Please keep the answer under 500 letters, without { or }.' }
      if (body === now) return { text: `Your ${name} answer already says that.` }
      return { summary: `Your ${name} answer`, input: { topic }, before: now, after: body, show: [now ?? 'Nothing saved', body], note: 'Buyers will read these exact words.' }
    },
    async set(db, { topic }, from, to, storeId) {
      const now = (await db.query('select body from store_answers where topic = $1 for update', [topic])).rows[0]?.body ?? null
      if (now !== from) return false
      if (to === null) return changed(await db.query('delete from store_answers where topic = $1', [topic]))
      await saveAnswerIn(db, storeId, topic, to)
      return true
    } },
}
