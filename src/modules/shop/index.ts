// The seller's shop: joining, settings, items, free dates and the page buyers open.
import { randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { AppError, pool, tell, withStore } from '../../db.ts'
import { type Body, answers, date, int, list, maybe, name, object, oneOf, paise, phone, text, time, uuid } from '../../input.ts'
import type { Member } from '../../permissions.ts'
import { detailKey, needsAddress, SHOP_TYPES } from '../../shop-types.ts'

export { clean, deletePhotoFiles, openPhoto, type Photo, PHOTO_LIMIT, type Purpose, savePhoto } from './photos.ts'

const TAKEN = /^(admin|api|demo|studio|login|app|help|support|about|terms|privacy|thezero\w*|www)$/
export const PRETEND_MONEY = process.env.NODE_ENV !== 'production'

// ───────── joining ─────────
export async function openShop(userId: string, b: Body): Promise<{ id: string }> {
  const type = oneOf(b.type, 'type', Object.keys(SHOP_TYPES)), rules = SHOP_TYPES[type]!, handle = text(b.handle, 'handle', 30).toLowerCase()
  if (!/^[a-z0-9_]{3,30}$/.test(handle)) throw new AppError('BAD_INPUT', 400, { field: 'handle' })
  if (TAKEN.test(handle)) throw new AppError('HANDLE_TAKEN', 409)
  const db = await pool.connect(), id = randomUUID()
  try {
    await db.query('begin')
    await db.query('select from users where id = $1 for update', [userId])
    if ((await db.query('select from store_members where user_id = $1', [userId])).rowCount! >= 5) throw new AppError('TOO_MANY_SHOPS', 409)
    await db.query(`select set_config('app.store_id', $1, true)`, [id])
    await db.query('update users set name = coalesce(name, $2) where id = $1', [userId, maybe(b.yourName, v => name(v, 'yourName'))])
    const made = await db.query(`insert into stores (id, handle, name, vertical, city, area_label, instagram, advance_percent, default_cap, needs_fssai, lead_time_hours, plan) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pro') on conflict (handle) do nothing`,
      [id, handle, name(b.name, 'name'), type, name(b.city, 'city', 60), name(b.area, 'area', 60), maybe(b.instagram, instagram), rules.start.advance, rules.start.perDay, Boolean(rules.food), rules.start.noticeHours])
    if (!made.rowCount) throw new AppError('HANDLE_TAKEN', 409)
    await db.query(`insert into store_members values ($1, $2, 'owner')`, [id, userId])
    await db.query('insert into resources (store_id, name) values ($1, $2)', [id, rules.kind === 'service' ? 'Chair 1' : 'Calendar'])
    await db.query('commit')
    return { id }
  } catch (err) { await db.query('rollback'); throw err } finally { db.release() }
}
const instagram = (v: unknown) => {
  const at = text(v, 'instagram', 80).replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '')
  if (!/^[A-Za-z0-9._]{1,30}$/.test(at)) throw new AppError('BAD_INPUT', 400, { field: 'instagram' })
  return at
}

/** What still stops the shop from going live. The setup screen shows this as a list. */
async function missing(db: PoolClient, storeId: string): Promise<string[]> {
  const s = (await db.query(`select vertical, whatsapp_number, instagram, needs_fssai, fssai_number, exists (select from offerings where is_live) item,
      exists (select from payment_connections where status = 'active') paid, exists (select from store_private_locations where store_id = s.id) address from stores s where id = $1`, [storeId])).rows[0]
  return [!s.item && 'one item on your page', !s.whatsapp_number && 'a WhatsApp number', !s.instagram && 'your Instagram name', !s.paid && 'a way to receive money',
    !s.address && needsAddress(SHOP_TYPES[s.vertical]!) && 'the address for pickup or visits', !s.fssai_number && s.needs_fssai && 'your FSSAI number'].filter(m => typeof m === 'string')
}
export const askToGoLive = (who: Member) => withStore(who.storeId, async db => {
  const { status } = (await db.query('select status from stores where id = $1 for update', [who.storeId])).rows[0]
  if (status !== 'draft') throw new AppError('ALREADY_LIVE', 409)
  const left = await missing(db, who.storeId)
  if (left.length) throw new AppError('NOT_READY', 409, { missing: left })
  await db.query(`insert into creator_applications (asked_store_id, user_id) values ($1, $2) on conflict (asked_store_id) where status = 'pending' do nothing`, [who.storeId, who.userId])
  return { status: 'waiting for approval' }
})

// ───────── settings ─────────
export const settings = (who: Member) => withStore(who.storeId, async db => {
  const s = (await db.query(`select id, handle, name, vertical "type", status, city, area_label "area", instagram, whatsapp_number "whatsapp", fssai_number "fssai", lead_time_hours "leadTimeHours",
      cancel_cutoff_hours "cancelCutoffHours", advance_percent "advancePercent", to_char(opens_at, 'HH24:MI') "opens", to_char(closes_at, 'HH24:MI') "closes", closed_weekdays "closedWeekdays", default_cap "limit",
      theme, links, auto_drafts "autoDrafts", ai_on(id) "repliesOn", (select jsonb_build_object('mode', mode, 'status', status, 'upi', upi_vpa) from payment_connections) "payments",
      (select jsonb_build_object('status', status, 'reason', reason) from creator_applications where asked_store_id = s.id order by created_at desc limit 1) "application",
      (select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'active', is_active) order by name) from resources) "bookedWith" from stores s where id = $1`, [who.storeId])).rows[0]
  const address = (await db.query('select * from address_for_member($1, $2)', [who.storeId, who.userId])).rows[0]
  return { ...s, address: address ? { text: address.address, map: address.map_url, note: address.gate_note } : null, missing: await missing(db, who.storeId) }
})
const http = (v: unknown) => { const t = text(v, 'map', 300); if (!t.startsWith('https://')) throw new AppError('BAD_INPUT', 400, { field: 'map' }); return t }

/** A link the seller shows to everyone. Only an https address of a real site: never code, a login inside the address, or a bare number. */
function webAddress(v: unknown): string {
  const t = text(v, 'link', 500), u = URL.parse(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`)
  if (u?.protocol !== 'https:' || u.username || u.password || !/\.[a-z][a-z0-9-]+$/i.test(u.hostname)) throw new AppError('BAD_INPUT', 400, { field: 'link' })
  return u.href
}
/** Changes only what was sent. */
export const saveSettings = (who: Member, b: Body) => withStore(who.storeId, async db => {
  const has = (k: string) => Object.hasOwn(b, k), set: [column: string, value: unknown][] = []
  const now = (await db.query(`select needs_fssai, status, to_char(opens_at, 'HH24:MI') opens, to_char(closes_at, 'HH24:MI') closes, theme from stores where id = $1 for update`, [who.storeId])).rows[0]
  if (has('name')) set.push(['name', name(b.name, 'name')])
  if (has('area')) set.push(['area_label', name(b.area, 'area', 60)])
  if (has('city')) set.push(['city', name(b.city, 'city', 60)])
  if (has('instagram')) set.push(['instagram', instagram(b.instagram)])
  if (has('whatsapp')) set.push(['whatsapp_number', phone(b.whatsapp, 'whatsapp')])
  if (has('fssai')) {
    if (!now.needs_fssai || !/^\d{14}$/.test(String(b.fssai))) throw new AppError('BAD_INPUT', 400, { field: 'fssai' })
    set.push(['fssai_number', b.fssai])
  }
  if (has('leadTimeHours')) set.push(['lead_time_hours', int(b.leadTimeHours, 'leadTimeHours', 0, 2160)])
  if (has('cancelCutoffHours')) set.push(['cancel_cutoff_hours', int(b.cancelCutoffHours, 'cancelCutoffHours', 0, 720)])
  if (has('advancePercent')) set.push(['advance_percent', int(b.advancePercent, 'advancePercent', 25, 100)])
  const opens = has('opens') ? time(b.opens, 'opens') : now.opens, closes = has('closes') ? time(b.closes, 'closes') : now.closes
  if (closes <= opens) throw new AppError('BAD_INPUT', 400, { field: 'closes' })
  set.push(['opens_at', opens], ['closes_at', closes])
  if (has('closedWeekdays')) set.push(['closed_weekdays', [...new Set(list(b.closedWeekdays, 'closedWeekdays', 7).map(d => int(d, 'closedWeekdays', 0, 6)))]])
  if (has('limit')) {
    set.push(['default_cap', int(b.limit, 'limit', 0, 1000)])
    await db.query('update capacity_buckets set cap = $1 where drop_id is null and not is_custom and starts_on >= current_date - 31', [b.limit])
  }
  if (has('autoDrafts')) set.push(['auto_drafts', b.autoDrafts === true])
  if (has('theme')) {
    const t = object(b.theme, 'theme')
    const color = maybe(t.color, v => { if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new AppError('BAD_INPUT', 400, { field: 'color' }); return v })
    const logo = maybe(t.logo, v => uuid(v, 'logo')), cover = maybe(t.cover, v => uuid(v, 'cover'))
    await usePhotos(db, [logo, cover].filter(p => p !== null), 'logo')
    set.push(['theme', { color, logo, cover }])
  }
  if (has('links')) set.push(['links', JSON.stringify(list(b.links, 'links', 10).map(l => object(l, 'links')).map(l => ({ title: text(l.title, 'linkTitle', 30), url: webAddress(l.url) })))])
  if (has('open')) {
    if (now.status !== 'live' && now.status !== 'paused') throw new AppError('NOT_LIVE_YET', 409)
    set.push(['status', b.open === true ? 'live' : 'paused'])
  }
  await db.query(`update stores set ${set.map(([c], i) => `${c} = $${i + 2}`).join(', ')} where id = $1`, [who.storeId, ...set.map(([, v]) => v)])
  if (has('address')) {
    const a = object(b.address, 'address')
    const row = [who.storeId, text(a.text, 'address', 300), maybe(a.map, http), maybe(a.note, v => text(v, 'note'))]
    // Two steps, because this login may write addresses but never read them back. The shop's row is locked above.
    if (!(await db.query('update store_private_locations set address = $2, map_url = $3, gate_note = $4 where store_id = $1', row)).rowCount) await db.query('insert into store_private_locations (store_id, address, map_url, gate_note) values ($1, $2, $3, $4)', row)
  }
  if (has('bookedWith')) for (const r of list(b.bookedWith, 'bookedWith', 20, 1).map(r => object(r, 'bookedWith'))) {
    const row = [who.storeId, name(r.name, 'bookedWith', 40), r.active !== false]
    if (r.id == null) await db.query('insert into resources (store_id, name, is_active) values ($1, $2, $3)', row)
    else if (!(await db.query('update resources set name = $2, is_active = $3 where store_id = $1 and id = $4', [...row, uuid(r.id, 'bookedWith')])).rowCount) throw new AppError('NOT_FOUND', 404)
  }
}).then(() => settings(who))

/** Until Cashfree approves a seller they can take direct UPI. "demo" is pretend money and never exists on the real site. */
export const connectMoney = (who: Member, b: Body) => withStore(who.storeId, async db => {
  const mode = oneOf(b.mode, 'mode', PRETEND_MONEY ? ['upi_direct', 'demo'] as const : ['upi_direct'] as const)
  const upi = mode === 'demo' ? null : text(b.upi, 'upi', 80)
  if (upi !== null && !/^[\w.-]{2,60}@[a-zA-Z]{2,20}$/.test(upi)) throw new AppError('BAD_INPUT', 400, { field: 'upi' })
  if ((await db.query(`select from payments where status in ('created','claimed') and created_at > now() - interval '1 day' limit 1`)).rowCount) throw new AppError('PAYMENT_UNDERWAY', 409)
  await db.query(`insert into payment_connections (store_id, mode, status, upi_vpa) values ($1, $2, 'active', $3) on conflict (store_id) do update set mode = excluded.mode, status = 'active', upi_vpa = excluded.upi_vpa`, [who.storeId, mode, upi])
  return { mode, status: 'active' }
})

// ───────── items ─────────
/** Marks photos as used, so the 30-day clean-up leaves them. Refuses photos of another shop or another kind. */
export async function usePhotos(db: PoolClient, ids: string[], ...purposes: string[]) {
  if (!ids.length) return
  if ((await db.query('update media set delete_after = null where id = any($1) and purpose = any($2)', [ids, purposes])).rowCount !== new Set(ids).size) throw new AppError('PHOTO_NOT_FOUND', 404)
}
export const items = (who: Member) => withStore(who.storeId, db => itemRows(db, true))
const itemRows = async (db: PoolClient, hidden: boolean) => (await db.query(`select o.id, o.title, o.description, o.kind, o.is_live "live", o.starts_from_paise::float8 "startsFromPaise", o.fabric, o.needs_trial "trial",
    o.courier_fee_paise::float8 "courierFeePaise", o.advance_percent "advancePercent", o.photos, o.attributes "details",
    coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'label', v.label, 'pricePaise', v.price_paise, 'places', v.capacity_units, 'minutes', v.duration_minutes, 'cleanupMinutes', v.buffer_minutes, 'stock', v.stock) order by v.price_paise)
      from offering_variants v where v.offering_id = o.id), '[]') "sizes" from offerings o where o.is_live or $1 order by o.sort_order, o.created_at`, [hidden])).rows

/** Any detail the seller wants to add, not only the ones their type is asked for. */
function details(v: unknown): Record<string, string> {
  const own = Object.entries(v == null ? {} : object(v, 'details')).map(([label, value]) => { const key = detailKey(label); if (!key) throw new AppError('BAD_INPUT', 400, { field: `details.${label.slice(0, 30)}` }); return [key, value] as const })
  if (own.length > 30) throw new AppError('BAD_INPUT', 400, { field: 'details' })
  return answers(Object.fromEntries(own), 'details', own.map(([key]) => key))
}
/** One item with its sizes. A size without `stock` in the message keeps its count, so an order placed meanwhile is not lost. */
export const saveItem = (who: Member, id: string | null, b: Body) => withStore(who.storeId, async db => {
  const { vertical, status } = (await db.query('select vertical, status from stores where id = $1', [who.storeId])).rows[0], type = SHOP_TYPES[vertical]!
  const startsFrom = maybe(b.startsFromPaise, v => paise(v, 'startsFromPaise')), photos = b.photos == null ? [] : list(b.photos, 'photos', 8).map(p => uuid(p, 'photos'))
  const sizes = list(b.sizes ?? [], 'sizes', 20).map(v => object(v, 'sizes')).map(v => ({
    id: maybe(v.id, i => uuid(i, 'sizes.id')), label: name(v.label ?? 'Standard', 'sizes.label', 40), price: paise(v.pricePaise, 'sizes.pricePaise'), places: int(v.places ?? 1, 'sizes.places', 1, 100),
    minutes: maybe(v.minutes, m => int(m, 'sizes.minutes', 5, 720)), cleanup: int(v.cleanupMinutes ?? 0, 'sizes.cleanupMinutes', 0, 240), stock: v.stock === undefined ? undefined : maybe(v.stock, s => int(s, 'sizes.stock', 0, 100_000)) }))
  const live = b.live === true
  if (live && !sizes.length && !startsFrom) throw new AppError('PRICE_NEEDED', 409)
  if (live && type.kind === 'service' && !startsFrom && sizes.some(s => !s.minutes)) throw new AppError('MINUTES_NEEDED', 409)      // a chair is booked by time
  const row = [name(b.title, 'title'), b.description ? text(b.description, 'description', 1000) : '', type.kind, live, startsFrom, type.tailored ? maybe(b.fabric, v => oneOf(v, 'fabric', ['included', 'buyer_brings'])) : null,
    b.trial === true, type.handover.includes('courier') ? maybe(b.courierFeePaise, v => paise(v, 'courierFeePaise', 0)) : null, maybe(b.advancePercent, v => int(v, 'advancePercent', 25, 100)), photos, details(b.details)]
  await usePhotos(db, photos, 'offering')
  const itemId = id ?? randomUUID()
  if (id === null) {
    if ((await db.query('select count(*)::int n from offerings')).rows[0].n >= 200) throw new AppError('TOO_MANY_ITEMS', 409)
    await db.query(`insert into offerings (id, store_id, title, description, kind, is_live, starts_from_paise, fabric, needs_trial, courier_fee_paise, advance_percent, photos, attributes)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`, [itemId, who.storeId, ...row])
  } else {
    if (!(await db.query('select from offerings where id = $1 for update', [id])).rowCount) throw new AppError('ITEM_NOT_FOUND', 404)
    await db.query(`update offerings set title = $2, description = $3, kind = $4, is_live = $5, starts_from_paise = $6, fabric = $7, needs_trial = $8, courier_fee_paise = $9, advance_percent = $10, photos = $11, attributes = $12 where id = $1`, [id, ...row])
  }
  const kept: string[] = []
  for (const s of sizes) {
    if (s.id) {
      const done = await db.query(`update offering_variants set label = $3, price_paise = $4, capacity_units = $5, duration_minutes = $6, buffer_minutes = $7${s.stock === undefined ? '' : ', stock = $8'} where id = $1 and offering_id = $2`,
        [s.id, itemId, s.label, s.price, s.places, s.minutes, s.cleanup, ...(s.stock === undefined ? [] : [s.stock])])
      if (!done.rowCount) throw new AppError('ITEM_NOT_FOUND', 404)
      kept.push(s.id)
    } else kept.push((await db.query('insert into offering_variants (store_id, offering_id, label, price_paise, capacity_units, duration_minutes, buffer_minutes, stock) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id',
      [who.storeId, itemId, s.label, s.price, s.places, s.minutes, s.cleanup, s.stock ?? null])).rows[0].id)
  }
  await db.query('delete from offering_variants where offering_id = $1 and not (id = any($2))', [itemId, kept])      // past orders keep their own copy of the name and price
  return { id: itemId, onPage: live && status === 'live' }
})
export const deleteItem = (who: Member, id: string) => withStore(who.storeId, async db => {
  await db.query('delete from offering_variants where offering_id = $1', [id])
  if (!(await db.query('delete from offerings where id = $1', [id])).rowCount) throw new AppError('ITEM_NOT_FOUND', 404)
  return { ok: true }
})

// ───────── dates ─────────
/** Sets one day by hand: another limit, or closed. For project work the limit belongs to the month. */
export const setDay = (who: Member, day: string, b: Body) => withStore(who.storeId, async db => {
  const on = date(day), { vertical, cap } = (await db.query('select vertical, default_cap cap from stores where id = $1', [who.storeId])).rows[0]
  if (Object.hasOwn(b, 'closed')) await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap, blocked) values ($1, 'day', $2, $3, $4)
    on conflict (store_id, kind, starts_on) where drop_id is null do update set blocked = excluded.blocked`, [who.storeId, on, cap, b.closed === true])
  if (Object.hasOwn(b, 'limit')) await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap, is_custom) values ($1, $2, case when $2 = 'month' then date_trunc('month', $3::date)::date else $3::date end, $4, true)
    on conflict (store_id, kind, starts_on) where drop_id is null do update set cap = excluded.cap, is_custom = true`, [who.storeId, SHOP_TYPES[vertical]!.books, on, int(b.limit, 'limit', 0, 1000)])
  return { ok: true }
})

/** Every day from a start, and why it can or cannot be booked. Times are for items that take minutes. */
export async function freeDates(db: PoolClient, storeId: string, from: string, days: number, need: { places?: number; minutes?: number; cleanup?: number; bookedWith?: string } = {}) {
  const s = (await db.query('select vertical, closed_weekdays, default_cap, lead_time_hours, opens_at::text opens, closes_at::text closes from stores where id = $1', [storeId])).rows[0]
  const rows = (await db.query(`select to_char(d, 'YYYY-MM-DD') "date", (extract(dow from d)::int = any($4) or coalesce(b.blocked, false)) "closed", (d::date + $8::time) at time zone 'Asia/Kolkata' < now() + make_interval(hours => $5) "tooSoon",
      greatest(coalesce(p.cap, $6) - coalesce(p.reserved, 0), 0) "left"
    from generate_series($2::date, $2::date + $3::int - 1, interval '1 day') d
    left join capacity_buckets b on b.store_id = $1 and b.kind = 'day' and b.starts_on = d::date and b.drop_id is null
    left join capacity_buckets p on p.store_id = $1 and p.kind = $7 and p.starts_on = case when $7 = 'month' then date_trunc('month', d)::date else d::date end and p.drop_id is null
    order by d`, [storeId, from, days, s.closed_weekdays, s.lead_time_hours, s.default_cap, SHOP_TYPES[s.vertical]!.books, s.closes])).rows as { date: string; closed: boolean; tooSoon: boolean; left: number }[]
  if (!need.minutes) return rows.map(r => ({ ...r, free: !r.closed && !r.tooSoon && r.left >= (need.places ?? 1) }))
  const times = new Map<string, string[]>()
  for (const t of (await db.query(`select to_char(t at time zone 'Asia/Kolkata', 'YYYY-MM-DD') d, to_char(t at time zone 'Asia/Kolkata', 'HH24:MI') h
    from unnest($1::date[]) x, lateral generate_series((x + $2::time) at time zone 'Asia/Kolkata', (x + $3::time) at time zone 'Asia/Kolkata' - make_interval(mins => $4), interval '30 minutes') t
    where t >= now() + make_interval(hours => $6) and exists (select from resources r where r.is_active and ($7::uuid is null or r.id = $7) and not exists (select from reservations v where v.resource_id = r.id and v.slot && tstzrange(t, t + make_interval(mins => $5))
      and (v.state = 'confirmed' or (v.state = 'held' and (v.expires_at is null or v.expires_at > now()))))) order by t`,
    [rows.filter(r => !r.closed).map(r => r.date), s.opens, s.closes, need.minutes, need.minutes + (need.cleanup ?? 0), s.lead_time_hours, need.bookedWith ?? null])).rows) times.set(t.d, [...times.get(t.d) ?? [], t.h])
  return rows.map(({ date, closed }) => ({ date, closed, times: times.get(date) ?? [], free: times.has(date) }))
}
export const studioDates = (who: Member, url: URL) => withStore(who.storeId, db => freeDates(db, who.storeId, date(url.searchParams.get('from'), 'from'), 62))

// ───────── what a buyer sees ─────────
export type Shop = { id: string; handle: string; name: string; type: string; status: string; advancePercent: number; leadTimeHours: number; cancelCutoffHours: number; opens: string; closes: string; closedWeekdays: number[]; limit: number }
/** A shop buyers may open. A closed one still shows, but takes no orders. */
export async function publicShop(handle: string, forOrder = false): Promise<Shop & Record<string, unknown>> {
  const s = (await pool.query(`select id, handle, name, vertical "type", status, city, area_label "area", instagram, whatsapp_number "whatsapp", fssai_number "fssai", theme, links, advance_percent "advancePercent", lead_time_hours "leadTimeHours",
      cancel_cutoff_hours "cancelCutoffHours", to_char(opens_at, 'HH24:MI') "opens", to_char(closes_at, 'HH24:MI') "closes", closed_weekdays "closedWeekdays", default_cap "limit", approved_at "since"
    from stores where handle = $1 and status in ('live','paused')`, [handle.toLowerCase()])).rows[0]
  if (!s) throw new AppError('SHOP_NOT_FOUND', 404)
  if (forOrder && s.status !== 'live') throw new AppError('STORE_NOT_TAKING_ORDERS', 409)
  return s
}
export const refundRule = (untilCutting: boolean, hours: number) => untilCutting ? 'Full refund if you cancel before cutting starts. After that the advance is kept.'
  : `Full refund if you cancel at least ${hours} hours before. After that the advance is kept.`

export async function shopPage(handle: string) {
  const { id, limit, ...shop } = await publicShop(handle)
  return withStore(id, async db => ({
    ...shop, takingOrders: shop.status === 'live', refundRule: refundRule(Boolean(SHOP_TYPES[shop.type]!.tailored), shop.cancelCutoffHours), handover: SHOP_TYPES[shop.type]!.handover, orderQuestions: SHOP_TYPES[shop.type]!.order, kind: SHOP_TYPES[shop.type]!.kind, tailored: Boolean(SHOP_TYPES[shop.type]!.tailored),
    people: SHOP_TYPES[shop.type]!.kind === 'service' ? (await db.query('select id, name from resources where is_active order by name')).rows : [],
    items: (await itemRows(db, false)).map(({ live, ...i }) => i),
    answers: Object.fromEntries((await db.query(`select topic, body from store_answers where topic !~ '_(hi|te)$'`)).rows.map(a => [a.topic, a.body])),
    reviews: (await db.query(`select count(*)::int "count", round(avg(rating), 1)::float8 "average" from reviews where hidden_reason is null`)).rows[0],
    latestReviews: (await db.query(`select r.rating, r.body, r.creator_reply "reply", r.created_at "at", split_part(c.name, ' ', 1) "by" from reviews r join orders o on o.id = r.order_id join customers c on c.id = o.customer_id where r.hidden_reason is null order by r.created_at desc limit 20`)).rows,
  }), true)
}
export async function shopDates(handle: string, url: URL) {
  const shop = await publicShop(handle), q = url.searchParams, from = date(q.get('from') ?? new Date(Date.now() + 5.5 * 3_600_000).toJSON().slice(0, 10), 'from')
  const number = (k: string, most: number) => q.has(k) ? int(Number(q.get(k)), k, 1, most) : undefined
  return withStore(shop.id, db => freeDates(db, shop.id, from, number('days', 62) ?? 31, { places: number('places', 100), minutes: number('minutes', 720), cleanup: number('cleanup', 240), bookedWith: q.has('with') ? uuid(q.get('with'), 'with') : undefined }), true)
}

// ───────── people and customers ─────────
export const helpers = async (who: Member) => (await pool.query(`select u.id, u.name, u.phone, m.role from store_members m join users u on u.id = m.user_id where m.store_id = $1 order by m.role desc, u.created_at`, [who.storeId])).rows
/** A helper signs in with their own number. They run orders and chats, and never see earnings. */
export async function addHelper(who: Member, b: Body) {
  if ((await pool.query('select from store_members where store_id = $1', [who.storeId])).rowCount! >= 10) throw new AppError('TOO_MANY_HELPERS', 409)
  const u = (await pool.query('insert into users (phone, name) values ($1, $2) on conflict (phone) do update set name = coalesce(users.name, excluded.name) returning id', [phone(b.phone), name(b.name, 'name')])).rows[0]
  await pool.query(`insert into store_members values ($1, $2, 'helper') on conflict do nothing`, [who.storeId, u.id])
  return helpers(who)
}
export async function removeHelper(who: Member, userId: string) {
  if (!(await pool.query(`delete from store_members where store_id = $1 and user_id = $2 and role = 'helper'`, [who.storeId, userId])).rowCount) throw new AppError('NOT_FOUND', 404)
  return helpers(who)
}
/** A cell that starts with = + - or @ would run as a formula in Excel, so it gets a quote in front. */
const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, `'$&`).replaceAll('"', '""')}"`
export const customersCsv = (who: Member) => withStore(who.storeId, async db => ['Name,Phone,Orders,Paid (₹),Last order',
  ...(await db.query(`select c.name, ltrim(c.phone, '+') phone, count(o.id)::int n, coalesce(sum(o.paid_paise + o.cash_paise), 0)::float8 / 100 paid, to_char(max(o.created_at) at time zone 'Asia/Kolkata', 'YYYY-MM-DD') last
    from customers c join orders o on o.customer_id = c.id and o.state not in ('expired','cancelled','pending_payment') group by c.id order by max(o.created_at) desc`)).rows.map(r => [r.name, r.phone, r.n, r.paid, r.last].map(cell).join(','))].join('\r\n'), true)

/** Approved, refused or stopped by you. */
export async function decideShop(adminId: string, storeId: string, b: Body) {
  const what = oneOf(b.decision, 'decision', ['approve', 'refuse', 'suspend', 'bring_back']), reason = text(b.reason, 'reason', 500)
  return withStore(storeId, async db => {
    const s = (await db.query('select status from stores where id = $1 for update', [storeId])).rows[0]
    if (!s) throw new AppError('NOT_FOUND', 404)
    if (what === 'approve' || what === 'refuse') {
      if (!(await db.query(`update creator_applications set status = $2, reason = $3, decided_by = $4, decided_at = now() where asked_store_id = $1 and status = 'pending'`, [storeId, what === 'approve' ? 'approved' : 'rejected', reason, adminId])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
      if (what === 'approve') await db.query(`update stores set approved_at = now(), approved_by = $2, status = 'live' where id = $1`, [storeId, adminId])
    } else {
      if ((what === 'suspend') === (s.status === 'suspended') || (what === 'suspend' && s.status === 'draft')) throw new AppError('NOTHING_TO_DECIDE', 409)
      await db.query('update stores set status = $2 where id = $1', [storeId, what === 'suspend' ? 'suspended' : 'paused'])
    }
    await db.query(`insert into audit_log (actor_user_id, store_id, action, reason) values ($1, $2, $3, $4)`, [adminId, storeId, `shop.${what}`, reason])
    await tell(db, storeId, `seller.${what === 'approve' ? 'live' : 'shop_news'}`, `shop:${what}:${storeId}:${Date.now()}`)
    return { ok: true }
  })
}
