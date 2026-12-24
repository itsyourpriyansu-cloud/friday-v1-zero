// Made to order: the buyer asks, the seller names a price, the buyer says yes and pays the advance.
import { randomBytes, randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { actAs, AppError, sha256, tell, uuidOf, withStore } from '../../db.ts'
import { type Body, answers, date, india, int, list, maybe, name, object, paise, text, time, uuid } from '../../input.ts'
import { limit } from '../../limit.ts'
import type { Member } from '../../permissions.ts'
import { buyerLink, readPersonLink } from '../../secret.ts'
import { day, rupees } from '../ai/facts.ts'
import { SITE } from '../channels/index.ts'
import { SHOP_TYPES } from '../../shop-types.ts'
import { advanceOf, already, billOrState, buyer, customer, fromTalk, linkTyped, newLink, placeOrder, readHandover, readMeasurements } from '../orders/index.ts'
import { cancelAndRefund } from '../payments/index.ts'
import { publicShop, usePhotos } from '../shop/index.ts'

/** The date is only a wish here. Nothing is held until the advance is being paid. */
export async function askQuote(handle: string, b: Body, ip: string) {
  limit(`quote-ip:${ip}`, 30, 60)
  const shop = await publicShop(handle, true), link = buyerLink('quote', uuid(b.screenKey, 'screenKey')), wanted = date(b.wantedOn, 'wantedOn')
  if (india(wanted, '23:59').getTime() < Date.now()) throw new AppError('BAD_INPUT', 400, { field: 'wantedOn' })
  const photos = b.photos == null ? [] : list(b.photos, 'photos', 6).map(p => uuid(p, 'photos')), itemId = maybe(b.itemId, v => uuid(v, 'itemId'))
  return withStore(shop.id, async db => {
    const customerId = await customer(db, shop.id, b)
    if ((await db.query('select from quotes where token_hash = $1', [sha256(link)])).rowCount) return { link }
    if ((await db.query(`select count(*)::int n from quotes where customer_id = $1 and created_at > now() - interval '1 day'`, [customerId])).rows[0].n >= 5) throw new AppError('TOO_MANY_TRIES', 429)
    const item = itemId ? (await db.query('select title from offerings where id = $1 and is_live', [itemId])).rows[0]?.title : name(b.item, 'item')
    if (!item) throw new AppError('ITEM_NOT_FOUND', 404)
    const personId = await fromTalk(db, shop.id, b.from, customerId)
    await usePhotos(db, personId ? await notTheirs(db, personId, photos) : photos, 'brief')
    const brief = { item, itemId, photos, notes: maybe(b.notes, v => text(v, 'notes', 1000)), budgetPaise: maybe(b.budgetPaise, v => paise(v, 'budgetPaise')), choices: answers(b.choices, 'choices', Object.keys(SHOP_TYPES[shop.type]!.order)),
      measurements: SHOP_TYPES[shop.type]!.tailored ? readMeasurements(b.measurements) : null }
    const id = (await db.query('insert into quotes (store_id, customer_id, brief, wanted_on, token_hash, person_id) values ($1, $2, $3, $4, $5, $6) returning id', [shop.id, customerId, brief, wanted, sha256(link), personId])).rows[0].id
    await tell(db, shop.id, 'seller.quote', `quote:${id}`, { quote: id })
    return { link }
  })
}

/** Photos they already sent in the talk can be used again, so nobody uploads the same photo twice. The rest must be new uploads. */
async function notTheirs(db: PoolClient, personId: string, photos: string[]) {
  const sent = (await db.query('select unnest(m.photo_ids) id from messages m join chats c on c.id = m.chat_id where c.person_id = $1', [personId])).rows.map(r => r.id)
  return photos.filter(p => !sent.includes(p))
}
/** The private link in a talk knows who is asking, and which photos they sent there. */
export async function talk(handle: string, from: unknown) {
  const shop = await publicShop(handle), personId = readPersonLink(from)
  const t = personId && await withStore(shop.id, async db => (await db.query(`select p.name, p.handle, a.channel, coalesce((select array_agg(x.id order by x.at desc) from (select unnest(m.photo_ids) id, m.created_at at from messages m join chats c on c.id = m.chat_id where c.person_id = p.id and m.sender = 'buyer' order by m.created_at desc limit 6) x), '{}') photos
    from channel_people p join channel_accounts a on a.id = p.account_id where p.id = $1`, [personId])).rows[0], true)
  if (!t) throw new AppError('LINK_NOT_FOUND', 404)
  return { storeId: shop.id, ...t } as { storeId: string; name: string | null; handle: string | null; channel: string; photos: string[] }
}

const VIEW = `q.id, q.status, q.brief, q.wanted_on::text "wantedOn", q.terms, q.total_paise::float8 "totalPaise", q.advance_paise::float8 "advancePaise",
  q.simple_terms "simpleTerms", q.simple_total_paise::float8 "simpleTotalPaise", q.simple_advance_paise::float8 "simpleAdvancePaise", q.chosen, q.expires_at "openUntil", q.created_at "at"`
export async function quotePage(link: string) {
  const b = await buyer(link)
  if (!b.quoteId) throw new AppError('LINK_NOT_FOUND', 404)
  return withStore(b.storeId, async db => {
    const { id, ...q } = (await db.query(`select ${VIEW}, s.name "shop", s.handle, s.vertical "type", coalesce(c.name, p.name) "buyer", right(c.phone, 4) "phoneEnds", coalesce(c.whatsapp_allowed_at is not null and c.whatsapp_stopped_at is null, false) "updatesOnWhatsapp", o.state "orderState", o.public_ref "orderRef",
        a.channel, q.customer_id is null "needsYourNumber", case when a.channel = 'whatsapp' then p.handle end "knownPhone"
      from quotes q join stores s on s.id = q.store_id left join customers c on c.id = q.customer_id left join channel_people p on p.id = q.person_id left join channel_accounts a on a.id = p.account_id left join orders o on o.quote_id = q.id where q.id = $1`, [b.quoteId])).rows[0]
    return { ...q, canChat: !b.sellerSaw, handover: SHOP_TYPES[q.type]!.handover.filter(h => h !== 'courier' || q.terms?.courierPaise != null), status: q.status === 'sent' && q.openUntil < new Date() ? 'expired' : q.status }
  }, true)
}

/** What the seller sees: every request, newest first, with photos and sizes. */
export const quoteList = (who: Member) => withStore(who.storeId, async db => (await db.query(`select ${VIEW}, coalesce(c.name, p.name, p.handle) "buyer", chat_of(null, q.id) "chatId", a.channel from quotes q left join customers c on c.id = q.customer_id left join channel_people p on p.id = q.person_id left join channel_accounts a on a.id = p.account_id
  order by q.status <> 'requested', q.created_at desc limit 100`)).rows, true)

/** Price, ready date and what is included, with one simpler version if they like. Frozen for 48 hours once sent. */
export const sendQuote = (who: Member, id: string, b: Body) => withStore(who.storeId, db => priceQuote(db, who, id, b))
async function priceQuote(db: PoolClient, who: Member, id: string, b: Body): Promise<{ status: string; chatId?: string; copy?: string }> {
  const q = (await db.query('select q.status, q.brief, q.person_id, s.vertical, s.advance_percent, s.lead_time_hours, to_char(s.closes_at, \'HH24:MI\') closes from quotes q join stores s on s.id = q.store_id where q.id = $1 for update of q', [id])).rows[0]
  if (!q) throw new AppError('NOT_FOUND', 404)
  if (q.status !== 'requested') throw new AppError('QUOTE_FROZEN', 409)
  const item = q.brief.itemId ? (await db.query('select fabric, needs_trial, courier_fee_paise::float8 courier, advance_percent, attributes from offerings where id = $1', [q.brief.itemId])).rows[0] : undefined
  const readyOn = date(b.readyOn, 'readyOn'), at = maybe(b.time, time), minutes = maybe(b.minutes, v => int(v, 'minutes', 5, 720))
  if (SHOP_TYPES[q.vertical]!.kind === 'service' && !(at && minutes)) throw new AppError('BAD_INPUT', 400, { field: at ? 'minutes' : 'time' })      // a visit needs a time
  if (india(readyOn, at ?? q.closes).getTime() < Date.now() + q.lead_time_hours * 3_600_000) throw new AppError('TOO_SOON', 409)
  const percent = maybe(b.advancePercent, v => int(v, 'advancePercent', 25, 100)) ?? item?.advance_percent ?? q.advance_percent
  const version = (v: Body, field: string) => ({ total: paise(v.totalPaise, `${field}totalPaise`), terms: { included: text(v.included, `${field}included`, 500), readyOn, time: at, minutes, notes: maybe(v.notes, n => text(n, 'notes', 500)),
    revisions: SHOP_TYPES[q.vertical]!.kind === 'project' ? int(v.revisions ?? 1, 'revisions', 0, 20) : null, courierPaise: item?.courier ?? null, fabric: item?.fabric ?? null, trial: item?.needs_trial ?? false } })
  const main = version(b, ''), simple = maybe(b.simple, s => version(object(s, 'simple'), 'simple.'))
  if (simple && simple.total >= main.total) throw new AppError('SIMPLE_MUST_COST_LESS', 409)
  await db.query(`update quotes set status = 'sent', terms = $2, total_paise = $3, advance_paise = $4, simple_terms = $5, simple_total_paise = $6, simple_advance_paise = $7, expires_at = now() + interval '48 hours' where id = $1`,
    [id, main.terms, main.total, advanceOf(main.total, percent), simple?.terms ?? null, simple?.total ?? null, simple ? advanceOf(simple.total, percent) : null])
  if (!q.person_id) { await tell(db, who.storeId, 'quote.sent', `quote-sent:${id}`, { quote: id }); return { status: 'sent' } }
  // They asked on Instagram, so the quote goes there, with one link that opens it here.
  const { chat, goes } = (await db.query('select id chat, reply_goes(id) goes from chats where id = chat_of(null, $1)', [id])).rows[0], link = `${SITE}/q/${await newLink(db, who.storeId, chat, { quote: id }, true)}`
  const words = `Here is your quote for ${q.brief.item}: ${rupees(main.total)}, ready ${day(india(readyOn, '12:00'))}. ${rupees(advanceOf(main.total, percent))} books it.${simple ? ` There is also a simpler one for ${rupees(simple.total)}.` : ''}\n\nSee it and say yes here, within 48 hours: ${link}`
  // Meta's 24 hours are over. The seller can still paste it in the Instagram app, where no limit applies.
  if (goes === 'late' || goes === 'off') return { status: 'sent', chatId: chat, copy: words }
  await db.query(`select post_message($1, 'seller', $2, $3)`, [chat, uuidOf(`quote:${id}`), words])
  return { status: 'sent', chatId: chat }
}
/** Turns a talk into a quote. The seller checks what the buyer wrote and the photos they sent, adds the price, and sends. */
export const quoteFromTalk = (who: Member, chatId: string, b: Body) => withStore(who.storeId, async db => {
  const id = uuid(b.clientId, 'clientId'), c = (await db.query('select person_id from chats where id = $1 for update', [chatId])).rows[0]
  if (!c?.person_id) throw new AppError('NOT_FOUND', 404)
  if ((await db.query('select from quotes where id = $1', [id])).rowCount) return { status: 'sent', chatId }           // a double tap
  const { vertical } = (await db.query('select vertical from stores where id = $1', [who.storeId])).rows[0], itemId = maybe(b.itemId, v => uuid(v, 'itemId')), photos = b.photos == null ? [] : list(b.photos, 'photos', 6).map(p => uuid(p, 'photos'))
  const item = itemId ? (await db.query('select title from offerings where id = $1', [itemId])).rows[0]?.title : name(b.item, 'item')
  if (!item) throw new AppError('ITEM_NOT_FOUND', 404)
  if ((await notTheirs(db, c.person_id, photos)).length) throw new AppError('PHOTO_NOT_FOUND', 404)
  const brief = { item, itemId, photos, notes: maybe(b.notes, v => text(v, 'notes', 1000)), choices: answers(b.choices, 'choices', Object.keys(SHOP_TYPES[vertical]!.order)), measurements: null }
  await db.query('insert into quotes (id, store_id, person_id, brief, wanted_on, token_hash) values ($1, $2, $3, $4, $5, $6)', [id, who.storeId, c.person_id, brief, date(b.wantedOn ?? b.readyOn, 'wantedOn'), sha256(randomBytes(18).toString('base64url'))])
  return priceQuote(db, who, id, b)
})
export const declineQuote = (storeId: string, id: string) => withStore(storeId, async db => {
  if (!(await db.query(`update quotes set status = 'declined' where id = $1 and status in ('requested','sent')`, [id])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
  return { status: 'declined' }
})
export async function buyerDeclines(link: string) {
  const b = await buyer(link)
  if (!b.quoteId) throw new AppError('LINK_NOT_FOUND', 404)
  return declineQuote(b.storeId, b.quoteId)
}

/** Yes to one version. This makes the order and holds the date while the buyer pays the advance. */
export async function acceptQuote(link: string, b: Body) {
  const who = await buyer(link), screenKey = uuid(b.screenKey, 'screenKey')
  if (!who.quoteId) throw new AppError('LINK_NOT_FOUND', 404)
  const handle = await withStore(who.storeId, async db => (await db.query('select handle from stores where id = $1', [who.storeId])).rows[0].handle), shop = await publicShop(handle, true), given = readHandover(b, shop)
  const placed = await withStore(shop.id, async db => {
    const q = (await db.query('select *, total_paise::float8 total, advance_paise::float8 advance, simple_total_paise::float8 simple_total, simple_advance_paise::float8 simple_advance from quotes where id = $1 for update', [who.quoteId])).rows[0]
    const before = await already(db, screenKey)
    if (before) return before
    if (!['sent', 'accepted'].includes(q.status)) throw new AppError(q.status === 'expired' ? 'QUOTE_EXPIRED' : 'QUOTE_CLOSED', q.status === 'expired' ? 410 : 409)
    if (q.expires_at < new Date()) throw new AppError('QUOTE_EXPIRED', 410)
    // An Instagram buyer gives their name and number here, at the moment they say yes.
    q.customer_id ??= await customer(db, shop.id, b)
    if (q.person_id) await linkTyped(db, q.person_id, q.customer_id)
    const old = (await db.query('select id, state from orders where quote_id = $1 for update', [q.id])).rows[0]
    if (old) {
      // They said yes before and did not pay. That order ends, so a late payment on it is returned, not booked twice.
      if (!['pending_payment', 'expired'].includes(old.state)) throw new AppError('QUOTE_CLOSED', 409)
      await actAs(db, 'buyer')
      await cancelAndRefund(db, shop.id, old.id, 'started_again')
      await db.query('update orders set quote_id = null where id = $1', [old.id])
    }
    const simple = b.version === 'simple'
    if (simple && !q.simple_terms) throw new AppError('BAD_INPUT', 400, { field: 'version' })
    const t = simple ? q.simple_terms : q.terms, total = simple ? q.simple_total : q.total, courierPaise = given.handover === 'courier' ? t.courierPaise : 0
    if (courierPaise == null) throw new AppError('NO_COURIER', 409)
    await db.query(`update quotes set status = 'accepted', chosen = $2, customer_id = $3 where id = $1`, [q.id, simple ? 'simple' : 'main', q.customer_id])
    return placeOrder(db, shop, {
      screenKey, customerId: q.customer_id, personId: q.person_id, quoteId: q.id, lines: [{ variantId: null, title: q.brief.item, pricePaise: total, quantity: 1, choices: q.brief.choices ?? {} }], advancePaise: simple ? q.simple_advance : q.advance, courierPaise, ...given,
      due: india(t.readyOn, t.time ?? shop.closes), places: 1, minutes: t.minutes ?? undefined, needsMeasurements: Boolean(SHOP_TYPES[shop.type]!.tailored), needsFabric: t.fabric === 'buyer_brings', needsTrial: t.trial === true, revisions: t.revisions ?? null,
      measurements: q.brief.measurements ?? readMeasurements(b.measurements), notes: q.brief.notes ?? null,
    })
  })
  return { link: placed.link, ...await billOrState(shop.id, placed.orderId) }
}
/** The 48 hours ran out. The same request is sent again as a new one, so the seller can check the price. */
export async function askAgain(link: string, b: Body) {
  const who = await buyer(link), fresh = buyerLink('quote', uuid(b.screenKey, 'screenKey'))
  return withStore(who.storeId, async db => {
    const q = (await db.query('select *, wanted_on < current_date past from quotes where id = $1 for update', [who.quoteId])).rows[0]
    if ((await db.query('select from quotes where token_hash = $1', [sha256(fresh)])).rowCount) return { link: fresh }
    if (!q || !(q.status === 'expired' || (q.status === 'sent' && q.expires_at < new Date()))) throw new AppError('QUOTE_CLOSED', 409)
    if ((await db.query(`select count(*)::int n from quotes where (customer_id = $1 or person_id = $2) and created_at > now() - interval '1 day'`, [q.customer_id, q.person_id])).rows[0].n >= 5) throw new AppError('TOO_MANY_TRIES', 429)
    const wanted = b.wantedOn == null ? (q.past ? date(b.wantedOn, 'wantedOn') : q.wanted_on) : date(b.wantedOn, 'wantedOn'), id = randomUUID()
    await db.query('insert into quotes (id, store_id, customer_id, brief, wanted_on, token_hash, person_id) values ($1, $2, $3, $4, $5, $6, $7)', [id, who.storeId, q.customer_id, q.brief, wanted, sha256(fresh), q.person_id])
    await tell(db, who.storeId, 'seller.quote', `quote:${id}`, { quote: id })
    return { link: fresh }
  })
}
