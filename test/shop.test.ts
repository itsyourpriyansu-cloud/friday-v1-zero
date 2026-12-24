// Buying and selling in all four types of shop, through the real server and the real database. Then money accidents and attacks.
import assert from 'node:assert/strict'
import { type ChildProcess, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { after, before, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import pg from 'pg'
import { PORT, reset, start as startDatabase } from '../db/local.ts'
import { SHOP_TYPES } from '../src/shop-types.ts'

const folder = mkdtempSync(`${tmpdir()}/zero-`), phoneFile = `${folder}/whatsapp.jsonl`
Object.assign(process.env, { DATABASE_URL: `postgres://app_user@127.0.0.1:${PORT}/thezeroapp_test_shop`, WHATSAPP_FILE: phoneFile, PHOTO_FOLDER: `${folder}/photos`, LIMIT_TIMES: '50', DEMO: '1' })
const app = await import('../server.ts'), { pool } = await import('../src/db.ts'), { alertOne } = await import('../src/modules/notify/index.ts')
const { askBank, refundOne } = await import('../src/modules/payments/index.ts'), { findRoute } = await import('../src/routes.ts'), { clean } = await import('../src/modules/shop/photos.ts')

let owner: pg.Client, server: Awaited<ReturnType<typeof app.start>>, base = '', admin = '', worker: ChildProcess | undefined
before(async () => {
  startDatabase()
  await reset('thezeroapp_test_shop')
  owner = new pg.Client(process.env.DATABASE_URL!.replace('app_user', 'postgres'))
  await owner.connect()
  server = await app.start(0)
  base = `http://127.0.0.1:${server.port}`
  await owner.query(`insert into users (phone, name, is_admin) values ('+919111111111', 'Founder', true) on conflict (phone) do update set is_admin = true`)
  admin = await signIn('91111 11111')
})
after(async () => { worker?.kill(); await server?.close(); await owner?.end(); await pool.end(); rmSync(folder, { recursive: true, force: true }) })

type Answer = { status: number; data: any; cookie?: string; text: string }
async function call(method: string, path: string, body?: unknown, session?: string, type = 'application/json'): Promise<Answer> {
  const res = await fetch(base + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': type }), ...(session ? { cookie: `session=${session}` } : {}) }, body: body === undefined ? undefined : body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body) })
  const text = await res.text()
  let data: any
  try { data = JSON.parse(text) } catch { data = null }
  return { status: res.status, data, text, cookie: /session=([^;]*)/.exec(res.headers.get('set-cookie') ?? '')?.[1] }
}
const ok = async (...a: Parameters<typeof call>) => { const r = await call(...a); assert.equal(r.status, 200, `${a[0]} ${a[1]}: ${r.text.slice(0, 300)}`); return r.data }
const no = async (code: string, ...a: Parameters<typeof call>) => { const r = await call(...a); assert.equal(r.data?.code, code, `${a[0]} ${a[1]}: ${r.text.slice(0, 300)}`); assert.ok(r.status >= 400 && r.status < 500); return r.data }
const messages = (): { to: string; text: string; link?: string }[] => { try { return readFileSync(phoneFile, 'utf8').trim().split('\n').map(l => JSON.parse(l)) } catch { return [] } }
const codeFor = (phone: string) => /^\d{6}/.exec(messages().filter(m => m.to === phone && /^\d{6} is/.test(m.text)).at(-1)!.text)![0]
async function signIn(phone: string) {
  await ok('POST', '/api/login/code', { phone })
  const r = await call('POST', '/api/login', { phone, code: codeFor('+91' + phone.replace(/\D/g, '')) })
  assert.equal(r.status, 200, r.text)
  return r.cookie!
}
const day = (n: number) => new Date(Date.now() + (n * 24 + 5.5) * 3_600_000).toJSON().slice(0, 10)
/** The next day from n on that is not a Sunday, because some test shops close then. */
const workday = (n: number) => { while (new Date(day(n) + 'T00:00:00Z').getUTCDay() === 0) n++; return day(n) }
const bank = (paymentId: string, result = 'pay') => ok('POST', '/demo/bank', { paymentId, result })
const drain = async () => { await owner.query('update outbox set run_at = now() where done_at is null'); while (await alertOne() || await refundOne()); }
const count = async (sql: string, values: unknown[] = []) => Number((await owner.query(`select count(*) n from ${sql}`, values)).rows[0].n)
/** The smallest real photo: one grey dot. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNoAAAAggCBd81ytgAAAABJRU5ErkJggg==', 'base64')

type S = { id: string; handle: string; session: string; phone: string; at: (rest: string) => string }
const TYPES = ['bakery', 'boutique', 'salon', 'services', 'electronics', 'general'] as const
const made: Record<string, S> = {}
let nextPhone = 9_200_000_000
const buyerPhone = () => String(++nextPhone)
async function openShop(type: typeof TYPES[number], handle = `test_${type}`): Promise<S> {
  const phone = String(++nextPhone), session = await signIn(phone)
  const { id } = await ok('POST', '/api/shops', { type, handle, name: `Test ${type}`, city: 'Hyderabad', area: 'Jubilee Hills', instagram: `https://www.instagram.com/${handle}/?hl=en`, yourName: 'Asha' }, session)
  return { id, handle, session, phone, at: rest => `/api/studio/${id}/${rest}` }
}
const SECRET_PLACE = 'Flat 7, Lotus Residency'
const PLAIN = { title: 'Simple thing', live: true, sizes: [{ label: 'Standard', pricePaise: 100_000, minutes: 60, cleanupMinutes: 15 }] }

async function goLive(s: S, type: typeof TYPES[number]) {
  await ok('POST', s.at('items'), { ...PLAIN, sizes: [{ ...PLAIN.sizes[0], minutes: type === 'salon' ? 60 : null }] }, s.session)
  await ok('PUT', s.at('shop'), { whatsapp: s.phone, address: { text: SECRET_PLACE, map: 'https://maps.example/x' }, leadTimeHours: 0, cancelCutoffHours: 24, limit: 100, opens: '09:00', closes: '20:00', ...(type === 'bakery' ? { fssai: '12345678901234' } : {}) }, s.session)
  await ok('PUT', s.at('money'), { mode: 'demo' }, s.session)
  await ok('POST', s.at('go-live'), {}, s.session)
  await ok('POST', `/api/admin/shops/${s.id}/decide`, { decision: 'approve', reason: 'Checked their Instagram and called' }, admin)
}
const addItem = async (s: S, item: object) => {
  const { id } = await ok('POST', s.at('items'), item, s.session)
  return (await ok('GET', s.at('items'), undefined, s.session)).find((i: any) => i.id === id)
}
const basket = (sizeId: string, date: string, more: object = {}) => ({ screenKey: randomUUID(), name: 'Ananya Rao', phone: buyerPhone(), date, items: [{ sizeId }], ...more })
const buy = async (s: S, sizeId: string, date: string, more: object = {}) => ok('POST', `/api/shops/${s.handle}/checkout`, basket(sizeId, date, more))
const see = (link: string) => ok('GET', `/api/orders/${link}`)
const idOf = async (link: string) => (await owner.query(`select id from orders where public_ref = $1`, [(await see(link)).ref])).rows[0].id as string
const paidOrder = async (s: S, sizeId: string, date: string, more: object = {}) => { const o = await buy(s, sizeId, date, more); await bank(o.bill.paymentId); return { link: o.link as string, id: await idOf(o.link), paymentId: o.bill.paymentId as string } }

test('signing in: a code works once, wrong guesses run out, and numbers are read in any form', async () => {
  const phone = '+919300000001'
  await ok('POST', '/api/login/code', { phone: '093000 00001' })
  const code = codeFor(phone), wrong = String((Number(code) + 1) % 1_000_000).padStart(6, '0')
  assert.equal((await no('WRONG_CODE', 'POST', '/api/login', { phone, code: wrong })).triesLeft, 4)
  for (let i = 0; i < 4; i++) await no('WRONG_CODE', 'POST', '/api/login', { phone, code: wrong })
  await no('CODE_ENDED', 'POST', '/api/login', { phone, code })            // the right one no longer helps
  const session = await signIn('9300000001')
  await no('CODE_ENDED', 'POST', '/api/login', { phone, code: codeFor(phone) })
  assert.deepEqual((await ok('GET', '/api/me', undefined, session)).shops, [])
  await ok('POST', '/api/logout', {}, session)
  await no('LOGIN_NEEDED', 'GET', '/api/me', undefined, session)
  await no('BAD_INPUT', 'POST', '/api/login/code', { phone: '12' })
  await no('NOT_FOUND', 'GET', '/api/admin/shops', undefined, await signIn('9300000002'))
  assert.equal(await count('phone_codes where code_hash = $1', [code]), 0, 'codes are never stored as they are')
})

test('joining: each type of shop is built from nothing, and goes live only after you say yes', async () => {
  for (const type of TYPES) {
    const s = made[type] = await openShop(type)
    await no('SHOP_NOT_FOUND', 'GET', `/api/shops/${s.handle}`)
    const need = (await no('NOT_READY', 'POST', s.at('go-live'), {}, s.session)).missing
    assert.equal(need.includes('your FSSAI number'), type === 'bakery'); assert.equal((await call('PUT', s.at('shop'), { fssai: '12345678901234' }, s.session)).status, type === 'bakery' ? 200 : 400)
    assert.equal(need.includes('the address for pickup or visits'), type !== 'services')
    await goLive(s, type)
    const page = await ok('GET', `/api/shops/${s.handle}`)
    assert.equal(page.instagram, s.handle); assert.equal(page.items.length, 1); assert.equal(page.takingOrders, true)
    assert.ok(!JSON.stringify(page).includes('Lotus'), 'the address is never public')
  }
  await no('HANDLE_TAKEN', 'POST', '/api/shops', { type: 'salon', handle: 'test_salon', name: 'X', city: 'H', area: 'J' }, made.salon!.session)
  await no('HANDLE_TAKEN', 'POST', '/api/shops', { type: 'salon', handle: 'admin', name: 'X', city: 'H', area: 'J' }, made.salon!.session)
  await no('BAD_INPUT', 'PUT', made.salon!.at('shop'), { fssai: '12345678901234' }, made.salon!.session)
  // The seller's other links: a real https site only, at most 10, and in the seller's own order.
  const shop = made.salon!, links = (urls: string[]) => ({ links: urls.map((url, i) => ({ title: `Link ${i}`, url })) })
  await ok('PUT', shop.at('shop'), links(['youtube.com/@me', 'https://maps.app.goo.gl/x?a=1']), shop.session)
  assert.deepEqual((await ok('GET', `/api/shops/${shop.handle}`)).links.map((l: { url: string }) => l.url), ['https://youtube.com/@me', 'https://maps.app.goo.gl/x?a=1'])
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'http://site.com', 'https://bank.com@evil.com', 'https://127.0.0.1/x', 'localhost', 'two words', '']) await no('BAD_INPUT', 'PUT', shop.at('shop'), links([bad]), shop.session)
  await no('BAD_INPUT', 'PUT', shop.at('shop'), links(Array(11).fill('site.com')), shop.session)
  await no('BAD_INPUT', 'PUT', shop.at('shop'), { links: [{ title: ' ', url: 'site.com' }] }, shop.session)
  await ok('PUT', shop.at('shop'), { links: [] }, shop.session)
  await no('MINUTES_NEEDED', 'POST', made.salon!.at('items'), { title: 'No length', live: true, sizes: [{ pricePaise: 5000 }] }, made.salon!.session)
})

test('a type is a set of rules: no other code names one, so a new kind of seller is one entry in one file', () => {
  assert.deepEqual(Object.keys(SHOP_TYPES).sort(), [...TYPES].sort(), 'every type goes through these tests')
  const names = new RegExp(`(?:type|vertical|shop)\\)?\\s*[=!]==?\\s*'(?:${TYPES.join('|')})'`)
  for (const file of [...globSync('src/**/*.ts'), 'server.ts', ...globSync('worker/*.ts')]) assert.doesNotMatch(readFileSync(file, 'utf8'), names, file)
})

test('electronics: counted stock, own details, paid in full, sent by courier, and never sold twice', async () => {
  const s = made.electronics!, on = workday(3)
  const buds = await addItem(s, { title: 'Wireless earbuds', live: true, courierFeePaise: 8_000, details: { warranty: '1 year', 'Battery life': '30 hours' }, sizes: [{ label: 'Black', pricePaise: 249_900, stock: 2 }, { label: 'White', pricePaise: 259_900, stock: 0 }] })
  assert.equal(buds.details.battery_life, '30 hours')
  await no('BAD_INPUT', 'POST', s.at('items'), { title: 'X', live: true, details: { '<b>': 'x' }, sizes: [{ pricePaise: 100 }] }, s.session)
  const [black, white] = buds.sizes, shipTo = { address: '12 Rose Street', city: 'Pune', pincode: '411001' }
  await no('OUT_OF_STOCK', 'POST', `/api/shops/${s.handle}/checkout`, basket(white.id, on))
  const o = await buy(s, black.id, on, { handover: 'courier', shipTo, items: [{ sizeId: black.id, choices: { use_with: 'iPhone 14' } }] })
  assert.equal(o.bill.amountPaise, 257_900, 'price and courier, all at once')
  const race = await Promise.all(Array.from({ length: 8 }, () => call('POST', `/api/shops/${s.handle}/checkout`, basket(black.id, on))))
  assert.equal(race.filter(r => r.status === 200).length, 1, 'eight people, one left')
  await bank(o.bill.paymentId)
  const id = await idOf(o.link)
  assert.equal((await see(o.link)).money.leftPaise, 0)
  assert.equal(await count('measurements where order_id = $1', [id]), 0, 'nobody is asked for body sizes')
  await no('NO_CHANGES_NOW', 'POST', `/api/orders/${o.link}/change`, { request: 'x' })
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  await ok('POST', s.at(`orders/${id}/handover`), { tracking: 'BLUEDART 551' }, s.session)
  assert.equal((await see(o.link)).state, 'handed_over')
})

test('any other shop: a home decor seller works with nothing built for them', async () => {
  const s = made.general!, vase = await addItem(s, { title: 'Clay vase', live: true, details: { material: 'clay', 'Holds water': 'no' }, sizes: [{ pricePaise: 125_000 }] })
  const { link, id } = await paidOrder(s, vase.sizes[0].id, workday(5), { items: [{ sizeId: vase.sizes[0].id, choices: { custom: 'Blue flowers' } }] })
  assert.equal((await see(link)).stage, 'booked')
  await ok('POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  assert.equal((await see(link)).stage, 'being prepared')
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  await bank((await ok('POST', `/api/orders/${link}/pay`, {})).paymentId)
  await ok('POST', s.at(`orders/${id}/handover`), { code: (await see(link)).code }, s.session)
})

test('bakery: a cake from the menu, a daily limit, pickup with a code, and a review', async () => {
  const s = made.bakery!, on = workday(4)
  const cake = await addItem(s, { title: 'Chocolate truffle', live: true, advancePercent: 50, details: { eggless: 'yes', serves: '8' }, sizes: [{ label: '500 g', pricePaise: 65_000 }, { label: '1 kg', pricePaise: 120_000, places: 2 }] })
  await ok('PUT', s.at(`dates/${on}`), { limit: 3 }, s.session)
  await no('PRICE_CHANGED', 'POST', `/api/shops/${s.handle}/checkout`, basket(cake.sizes[1].id, on, { expectedPaise: 1 }))
  const cart = basket(cake.sizes[1].id, on, { time: '17:30', expectedPaise: 120_000, items: [{ sizeId: cake.sizes[1].id, choices: { flavour: 'Chocolate', message_on_cake: 'Happy 5th, Aarav!', allergy_note: 'No nuts' } }] })
  const first = await ok('POST', `/api/shops/${s.handle}/checkout`, cart), again = await ok('POST', `/api/shops/${s.handle}/checkout`, cart)
  assert.equal(first.link, again.link, 'a double tap makes one order'); assert.equal(first.bill.paymentId, again.bill.paymentId); assert.equal(first.bill.amountPaise, 60_000)
  assert.equal((await ok('GET', `/api/shops/${s.handle}/dates?from=${on}&days=1`))[0].left, 1)
  await no('CAPACITY_FULL', 'POST', `/api/shops/${s.handle}/checkout`, basket(cake.sizes[1].id, on))
  await no('BAD_INPUT', 'POST', `/api/shops/${s.handle}/checkout`, { ...basket(cake.sizes[0].id, on), handover: 'courier' })
  let o = await see(first.link)
  assert.equal(o.address, null); assert.equal(o.code, null)
  await bank(first.bill.paymentId)
  o = await see(first.link)
  assert.equal(o.state, 'confirmed'); assert.equal(o.address.text, SECRET_PLACE); assert.equal(o.code, null, 'no code before the balance')
  const id = await idOf(first.link)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  const { id: photo } = await ok('POST', s.at('photos/proof'), PNG, s.session, 'image/png')
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready', photo }, s.session)
  assert.equal((await call('GET', `/api/orders/${first.link}/photos/${photo}`)).status, 200)
  assert.equal((await call('GET', `/api/photos/${photo}`)).status, 404, 'proof photos are private')
  await no('BALANCE_DUE', 'POST', s.at(`orders/${id}/handover`), { code: '0000' }, s.session)
  const { bill } = { bill: await ok('POST', `/api/orders/${first.link}/pay`, {}) }
  assert.equal(bill.amountPaise, 60_000)
  await bank(bill.paymentId)
  o = await see(first.link)
  assert.match(o.code, /^\d{4}$/)
  const wrong = String((Number(o.code) + 1) % 10_000).padStart(4, '0')
  assert.equal((await no('WRONG_CODE', 'POST', s.at(`orders/${id}/handover`), { code: wrong }, s.session)).triesLeft, 4)
  assert.ok(!(await call('GET', s.at(`orders/${id}`), undefined, s.session)).text.includes(o.code), 'the seller never sees the code')
  await ok('POST', s.at(`orders/${id}/handover`), { code: o.code }, s.session)
  o = await see(first.link)
  assert.equal(o.state, 'handed_over'); assert.equal(o.address, null, 'the address closes'); assert.equal(o.code, null)
  await ok('POST', `/api/orders/${first.link}/review`, { stars: 5, words: 'Lovely cake' })
  await no('ALREADY_REVIEWED', 'POST', `/api/orders/${first.link}/review`, { stars: 1 })
  await ok('POST', s.at(`orders/${id}/review`), { reply: 'Thank you!' }, s.session)
  const page = await ok('GET', `/api/shops/${s.handle}`)
  assert.deepEqual(page.reviews, { count: 1, average: 5 }); assert.equal(page.latestReviews[0].by, 'Ananya')
})

test('boutique: photos and sizes, two versions of a quote, fabric, a new price, balance and courier', async () => {
  const s = made.boutique!, blouse = await addItem(s, { title: 'Bridal blouse', live: true, startsFromPaise: 900_000, fabric: 'buyer_brings', trial: true, courierFeePaise: 15_000, sizes: [] })
  const { id: photo } = await ok('POST', `/api/shops/${s.handle}/photos`, PNG, undefined, 'image/png')
  const ask = { screenKey: randomUUID(), name: 'Divya', phone: buyerPhone(), itemId: blouse.id, wantedOn: workday(25), photos: [photo], notes: 'Like the photo', budgetPaise: 1_500_000, choices: { occasion: 'Wedding' }, measurements: { source: 'typed', sizes: { bust: 36, waist: '30' } } }
  const { link } = await ok('POST', `/api/shops/${s.handle}/quotes`, ask)
  assert.equal((await ok('POST', `/api/shops/${s.handle}/quotes`, ask)).link, link)
  const [q] = await ok('GET', s.at('quotes'), undefined, s.session)
  assert.equal(q.brief.measurements.sizes.bust, '36'); assert.equal((await call('GET', s.at(`photos/${photo}`), undefined, s.session)).status, 200)
  await no('QUOTE_CLOSED', 'POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID() })
  const offer = { totalPaise: 1_450_000, readyOn: workday(20), included: 'Stitching, lining, maggam work' }
  await no('SIMPLE_MUST_COST_LESS', 'POST', s.at(`quotes/${q.id}/send`), { ...offer, simple: { ...offer } }, s.session)
  await ok('POST', s.at(`quotes/${q.id}/send`), { ...offer, simple: { totalPaise: 1_000_000, included: 'Stitching and lining' } }, s.session)
  await no('QUOTE_FROZEN', 'POST', s.at(`quotes/${q.id}/send`), offer, s.session)

  // They choose the full version, leave without paying, and come back for the simpler one.
  const shipTo = { address: '12 Rose Street', city: 'Pune', pincode: '411001' }
  const left = await ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID() })
  assert.deepEqual((await ok('GET', `/api/quotes/${link}`)).handover, ['pickup', 'courier'])
  const key = randomUUID(), yes = await ok('POST', `/api/quotes/${link}/accept`, { screenKey: key, version: 'simple', handover: 'courier', shipTo })
  assert.equal((await ok('GET', `/api/orders/${link}`)).ref, (await ok('GET', `/api/orders/${yes.link}`)).ref, 'the price link opens the same order on any phone')
  assert.equal((await ok('POST', `/api/quotes/${link}/accept`, { screenKey: key, version: 'simple', handover: 'courier', shipTo })).link, yes.link)
  assert.equal(yes.bill.amountPaise, 500_000)
  await bank(yes.bill.paymentId); await bank(left.bill.paymentId); await drain()
  assert.equal((await see(left.link)).state, 'cancelled'); assert.deepEqual((await see(left.link)).refunds.map((r: any) => [r.amountPaise, r.status]), [[725_000, 'processed']], 'the old link was paid by mistake, so the money goes back')
  const id = await idOf(yes.link)
  assert.equal((await see(link)).ref, (await see(yes.link)).ref, 'the quote link now opens the order')

  await no('MEASUREMENTS_NOT_CONFIRMED', 'POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  await ok('POST', s.at(`orders/${id}/sizes`), { sizes: { bust: 36.5, waist: 30 } }, s.session)
  await no('FABRIC_NOT_RECEIVED', 'POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  await ok('POST', s.at(`orders/${id}/fabric`), {}, s.session)
  assert.equal((await see(yes.link)).can.cancel, true)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  await no('TOO_LATE_TO_CANCEL', 'POST', `/api/orders/${yes.link}/cancel`, {})

  await no('BELOW_PAID', 'POST', s.at(`orders/${id}/price`), { newTotalPaise: 100_000, reason: 'x' }, s.session)
  await ok('POST', s.at(`orders/${id}/price`), { newTotalPaise: 1_200_000, reason: 'Extra beads' }, s.session)
  let o = await see(yes.link)
  assert.equal(o.money.totalPaise, 1_015_000, 'nothing changes until the buyer says yes')
  o = await ok('POST', `/api/orders/${yes.link}/price`, { changeId: o.priceChange.id, accept: true })
  assert.equal(o.money.totalPaise, 1_200_000)
  await no('PRICE_CHANGE_CLOSED', 'POST', `/api/orders/${yes.link}/price`, { changeId: randomUUID(), accept: true })
  await ok('POST', s.at(`orders/${id}/trial`), {}, s.session)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  await no('MORE_THAN_LEFT', 'POST', s.at(`orders/${id}/cash`), { amountPaise: 800_000 }, s.session)
  assert.equal((await ok('POST', s.at(`orders/${id}/cash`), { amountPaise: 200_000 }, s.session)).leftPaise, 500_000)
  await bank((await ok('POST', `/api/orders/${yes.link}/pay`, {})).paymentId)
  await no('BAD_INPUT', 'POST', s.at(`orders/${id}/handover`), {}, s.session)
  await ok('POST', s.at(`orders/${id}/handover`), { tracking: 'DTDC 88123' }, s.session)
  assert.equal((await see(yes.link)).tracking, 'DTDC 88123')
})

test('salon: only free times are shown, one chair takes one person, and a second chair doubles the room', async () => {
  const s = made.salon!, on = workday(5), nails = await addItem(s, { title: 'Gel nails', live: true, sizes: [{ pricePaise: 180_000, minutes: 90, cleanupMinutes: 15 }] }), size = nails.sizes[0].id
  await ok('PUT', s.at('shop'), { closedWeekdays: [0] }, s.session)
  const times = async () => (await ok('GET', `/api/shops/${s.handle}/dates?from=${on}&days=1&minutes=90&cleanup=15`))[0].times as string[]
  assert.equal((await times())[0], '09:00'); assert.equal((await times()).at(-1), '18:30', 'the last one ends at closing time')
  await no('BAD_INPUT', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, on))
  const first = await buy(s, size, on, { time: '12:00' })
  assert.equal(first.bill.amountPaise, 54_000, '30% advance')
  assert.deepEqual((await times()).filter(t => t > '10:00' && t < '14:00'), ['14:00'].filter(t => t < '14:00'), '10:30 to 13:30 would touch the booking')
  for (const time of ['12:00', '10:30', '13:30']) await no('CAPACITY_FULL', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, on, { time }))
  await no('OUTSIDE_HOURS', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, on, { time: '19:30' }))
  let sunday = 1; while (new Date(day(sunday) + 'T00:00:00Z').getUTCDay()) sunday++
  await no('CLOSED_THAT_DAY', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, day(sunday + 7), { time: '12:00' }))
  await ok('PUT', s.at('shop'), { bookedWith: [{ name: 'Chair 2' }] }, s.session)
  // The buyer picks a person: only their free times, only their chair, and both sides see the name.
  const people = (await ok('GET', `/api/shops/${s.handle}`)).people as { id: string; name: string }[], [one, two] = people as [typeof people[0], typeof people[0]]
  assert.deepEqual(people.map(p => p.name), ['Chair 1', 'Chair 2'])
  const free = async (id: string) => ((await ok('GET', `/api/shops/${s.handle}/dates?from=${on}&days=1&minutes=90&cleanup=15&with=${id}`))[0].times as string[]).includes('12:00')
  assert.deepEqual([await free(one.id), await free(two.id)], [false, true])
  await no('CAPACITY_FULL', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, on, { time: '12:00', bookedWith: one.id }))
  const chosen = await buy(s, size, on, { time: '12:00', bookedWith: two.id })
  assert.equal((await see(chosen.link)).bookedWith, 'Chair 2'); assert.equal((await ok('GET', s.at(`orders/${await idOf(chosen.link)}`), undefined, s.session)).bookedWith, 'Chair 2')
  await no('CAPACITY_FULL', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, on, { time: '12:00' }))
  const race = await Promise.all(Array.from({ length: 12 }, () => call('POST', `/api/shops/${s.handle}/checkout`, basket(size, on, { time: '16:00' }))))
  assert.equal(race.filter(r => r.status === 200).length, 2, 'twelve people, two chairs'); assert.ok(race.every(r => r.status === 200 || r.data.code === 'CAPACITY_FULL'))

  await bank(first.bill.paymentId)
  const id = await idOf(first.link)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  await ok('POST', s.at(`orders/${id}/cash`), { amountPaise: 126_000 }, s.session)
  await ok('POST', s.at(`orders/${id}/handover`), { code: (await see(first.link)).code }, s.session)

  // Bridal makeup is quoted, with a time.
  const { link } = await ok('POST', `/api/shops/${s.handle}/quotes`, { screenKey: randomUUID(), name: 'Pooja', phone: buyerPhone(), item: 'Bridal makeup', wantedOn: workday(12) })
  const [q] = await ok('GET', s.at('quotes'), undefined, s.session)
  await no('BAD_INPUT', 'POST', s.at(`quotes/${q.id}/send`), { totalPaise: 1_800_000, readyOn: workday(12), included: 'Makeup, hair' }, s.session)
  await ok('POST', s.at(`quotes/${q.id}/send`), { totalPaise: 1_800_000, readyOn: workday(12), time: '09:00', minutes: 180, included: 'Makeup, hair' }, s.session)
  await bank((await ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID() })).bill.paymentId)
  assert.equal(await count(`reservations r join orders o on o.id = r.order_id where o.quote_id = $1 and r.state = 'confirmed' and upper(r.slot) - lower(r.slot) = interval '3 hours'`, [q.id]), 1)
})

test('services: a monthly limit, previews, final files only after full payment, and rounds of changes', async () => {
  const s = made.services!, logo = await addItem(s, { title: 'Logo design', live: true, details: { revisions: '1 round' }, sizes: [{ pricePaise: 600_000 }] }), size = logo.sizes[0].id
  const next = new Date(day(0).slice(0, 8) + '01T00:00:00Z'); next.setUTCMonth(next.getUTCMonth() + 2)
  const month = (d: number) => next.toJSON().slice(0, 8) + String(d).padStart(2, '0')
  await ok('PUT', s.at(`dates/${month(5)}`), { limit: 1 }, s.session)
  const { link, id } = await paidOrder(s, size, month(3))
  await no('CAPACITY_FULL', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, month(27)))
  await ok('POST', s.at(`orders/${id}/step`), { to: 'in_progress' }, s.session)
  await no('FILES_NEEDED', 'POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  const { id: photo } = await ok('POST', s.at('photos/deliverable'), PNG, s.session, 'image/png')
  await ok('POST', s.at(`orders/${id}/files`), { photo, preview: true }, s.session)
  await ok('POST', s.at(`orders/${id}/files`), { link: 'https://drive.example/final-secret', preview: false }, s.session)
  await no('BAD_INPUT', 'POST', s.at(`orders/${id}/files`), { link: 'javascript:alert(1)' }, s.session)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session)
  assert.deepEqual(await ok('POST', `/api/orders/${link}/change`, { request: 'Please make it blue' }), { round: 1, extra: false })
  await no('CHANGE_ALREADY_OPEN', 'POST', `/api/orders/${link}/change`, { request: 'And bigger' })
  await ok('POST', s.at(`orders/${id}/changes/1/done`), {}, s.session)
  assert.equal((await ok('POST', `/api/orders/${link}/change`, { request: 'And bigger' })).extra, true, 'only one round is in the price')
  const before = await call('GET', `/api/orders/${link}`)
  assert.ok(!before.text.includes('final-secret'), 'the final file stays locked'); assert.equal(before.data.files.length, 2)
  await bank((await ok('POST', `/api/orders/${link}/pay`, {})).paymentId)
  assert.ok((await call('GET', `/api/orders/${link}`)).text.includes('final-secret'))
  await no('CHANGE_ALREADY_OPEN', 'POST', s.at(`orders/${id}/handover`), {}, s.session)
  await ok('POST', s.at(`orders/${id}/changes/2/done`), {}, s.session)
  await ok('POST', s.at(`orders/${id}/handover`), {}, s.session)
  assert.equal((await see(link)).state, 'handed_over')
})

test('a new date: it takes a free place, gives the old one back, tells the buyer, and gives them the same extra time to cancel', async () => {
  const s = made.bakery!, on = workday(30), later = workday(33), full = workday(36), cake = await addItem(s, { title: 'Plum cake', live: true, sizes: [{ pricePaise: 90_000 }] }), size = cake.sizes[0].id
  const left = async (d: string) => (await ok('GET', `/api/shops/${s.handle}/dates?from=${d}&days=1`))[0].left as number, places = await left(on), o = await paidOrder(s, size, on), before = await see(o.link)
  const move = s.at(`orders/${o.id}/date`), blocked = await left(full)
  await ok('PUT', s.at(`dates/${full}`), { limit: 1 }, s.session); await paidOrder(s, size, full)
  await no('CAPACITY_FULL', 'POST', move, { date: full }, s.session)
  assert.equal(await left(on), places - 1, 'a refused move keeps the old place'); assert.equal((await see(o.link)).due, before.due); assert.ok(blocked > 0)
  for (const date of ['2020-01-01', day(500), 'soon']) await no('BAD_INPUT', 'POST', move, { date }, s.session)
  await no('SAME_DATE', 'POST', move, { date: on }, s.session)
  await ok('POST', move, { date: later, reason: 'The oven broke' }, s.session)
  assert.equal(await left(on), places); assert.equal(await left(later), places - 1)
  const after = await see(o.link), told = after.history.find((e: any) => e.kind === 'date.changed').data
  assert.equal(new Date(told.from).getTime(), new Date(before.due).getTime()); assert.equal(told.to.slice(0, 10), later); assert.equal(told.reason, 'The oven broke')
  assert.equal(new Date(after.cancelBy).getTime() - new Date(before.cancelBy).getTime(), new Date(after.due).getTime() - new Date(before.due).getTime())
  assert.equal(await count(`outbox where topic = 'order.moved' and payload->>'order_id' = $1`, [o.id]), 1)
  await ok('POST', move, { date: on }, s.session)
  assert.equal((await see(o.link)).cancelBy, after.cancelBy, 'moving it earlier never takes time away from the buyer')
  // Three orders want the last free place on one day.
  const tight = workday(40), three = await Promise.all([1, 2, 3].map(() => paidOrder(s, size, workday(42))))
  await ok('PUT', s.at(`dates/${tight}`), { limit: 1 }, s.session)
  assert.deepEqual((await Promise.all(three.map(t => call('POST', s.at(`orders/${t.id}/date`), { date: tight }, s.session)))).map(r => r.status).sort(), [200, 409, 409])
  await ok('POST', s.at(`orders/${o.id}/step`), { to: 'ready' }, s.session)
  await no('BAD_ORDER_STEP', 'POST', move, { date: later }, s.session)

  // A visit keeps its length and its chair. It may move half an hour, into its own old time.
  const salon = made.salon!, nails = await addItem(salon, { title: 'Nail art', live: true, sizes: [{ pricePaise: 100_000, minutes: 90, cleanupMinutes: 15 }] }), visit = await paidOrder(salon, nails.sizes[0].id, on, { time: '12:00' }), chair = (await see(visit.link)).bookedWith
  await no('BAD_INPUT', 'POST', salon.at(`orders/${visit.id}/date`), { date: on }, salon.session)
  await no('OUTSIDE_HOURS', 'POST', salon.at(`orders/${visit.id}/date`), { date: on, time: '19:00' }, salon.session)
  for (const time of ['12:30', '18:30']) await ok('POST', salon.at(`orders/${visit.id}/date`), { date: on, time }, salon.session)      // 18:30 ends exactly at closing time
  assert.equal((await see(visit.link)).bookedWith, chair)
  assert.equal(await count(`reservations where order_id = $1 and state = 'confirmed' and upper(slot) - lower(slot) = interval '105 minutes'`, [visit.id]), 1)
})

test('two tabs on one order: the older one is told, and nothing is saved over', async () => {
  const s = made.bakery!, o = await paidOrder(s, (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id, workday(31)), look = () => ok('GET', s.at(`orders/${o.id}`), undefined, s.session)
  const { seen, leftPaise } = await look()
  await ok('POST', s.at(`orders/${o.id}/cash`), { amountPaise: 1_000, seen }, s.session)
  for (const [what, body] of [['cash', { amountPaise: 1_000 }], ['price', { newTotalPaise: 9_900_000, reason: 'x' }], ['date', { date: workday(32) }], ['cancel', { reason: 'x' }]] as const) await no('ORDER_CHANGED', 'POST', s.at(`orders/${o.id}/${what}`), { ...body, seen }, s.session)
  const now = await look()
  assert.equal(now.leftPaise, leftPaise - 1_000, 'the same cash is not counted twice'); assert.equal(now.state, 'confirmed'); assert.equal(now.priceChange, null)
  const both = await Promise.all([1, 2].map(() => call('POST', s.at(`orders/${o.id}/cash`), { amountPaise: 1_000, seen: now.seen }, s.session)))
  assert.deepEqual(both.map(r => r.status).sort(), [200, 409], 'even at the same moment')
})

test('your switch: written replies stop for one shop or for all, waiting ones disappear, and marked ones reach your desk', async () => {
  const { queueDrafts, workOnce } = await import('../src/modules/ai/index.ts'), s = made.bakery!, size = (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id
  const o = await paidOrder(s, size, workday(34)), other = made.boutique!, chats = async () => await ok('GET', s.at('chats'), undefined, s.session) as any[]
  const write = async (body: string) => { const r = await call('POST', `/api/chat/${o.link}/messages`, { clientId: randomUUID(), body }); assert.ok(r.status < 300, r.text) }
  const wait = async () => { await owner.query(`alter table messages disable trigger user; update messages set created_at = created_at - interval '5 seconds'; alter table messages enable trigger user`); while (await queueDrafts()) while (await workOnce(90)); }     // 200 chats at a time, as in the worker
  await write('When will it be ready? 98765 43210'); await wait()
  const chat = (await chats()).find(c => c.draft), draftUrl = s.at(`chats/${chat.chatId}/drafts`)
  assert.ok(chat, 'a reply is written')
  assert.ok((await call('POST', `${draftUrl}/${chat.draft.id}/report`, { report: 'wrong_fact' }, s.session)).status < 300)

  const one = `/api/admin/shops/${s.id}/replies`, all = '/api/admin/replies'
  for (const path of [one, all]) { await no('NOT_FOUND', 'POST', path, { off: true, reason: 'x' }, s.session); await no('BAD_INPUT', 'POST', path, { off: true }, admin); await no('BAD_INPUT', 'POST', path, { off: 'yes', reason: 'x' }, admin) }
  for (const path of [one, all]) {
    await ok('POST', path, { off: true, reason: 'Wrong dates' }, admin); await no('NOTHING_TO_DECIDE', 'POST', path, { off: true, reason: 'x' }, admin)
    await wait()
    const c = (await chats()).find(c => c.chatId === chat.chatId)
    assert.equal(c.draft, null, 'the written one is gone'); assert.equal(c.group, 'needs_you'); assert.equal(c.why, 'AI_OFF')
    await no('AI_OFF', 'POST', draftUrl, {}, s.session)
    assert.deepEqual((await ok('POST', s.at('drafts/send'), { draftIds: [chat.draft.id] }, s.session)).map((r: any) => r.sent), [false])
    assert.equal((await owner.query('select ai_on($1) "on"', [other.id])).rows[0].on, path === one, 'one shop only, or all')
    await write('Hello?')                                          // the chat itself keeps working
    await ok('POST', path, { off: false, reason: 'Fixed' }, admin); await wait()
    assert.notEqual((await chats()).find(c => c.chatId === chat.chatId).why, 'AI_OFF')
  }
  assert.equal(await count(`audit_log where action in ('replies.stopped','replies.started') and actor_user_id is not null`), 4)

  await no('NOT_FOUND', 'GET', '/api/admin/replies', undefined, s.session)
  const page = await call('GET', '/api/admin/replies', undefined, admin), r = page.data.reported[0]
  assert.equal(page.data.off, false); assert.equal(r.report, 'wrong_fact'); assert.match(r.question, /When will it be ready\? \[phone\]/); assert.ok(r.reply.includes('{{'), 'names of facts, not the facts')
  for (const secret of ['98765', 'Ananya', o.link]) assert.ok(!page.text.includes(secret), secret)
})

test('money accidents: failed, lost message, paid twice, paid late, wrong amount, forged and repeated messages', async () => {
  const s = made.bakery!, item = await addItem(s, { title: 'Brownie box', live: true, sizes: [{ pricePaise: 50_000, stock: 40 }] }), size = item.sizes[0].id, on = workday(9)
  // Fails, then works.
  const a = await buy(s, size, on)
  await bank(a.bill.paymentId, 'fail'); assert.equal((await see(a.link)).state, 'pending_payment')
  assert.equal((await ok('POST', `/api/orders/${a.link}/pay`, {})).paymentId, a.bill.paymentId)
  await bank(a.bill.paymentId); assert.equal((await see(a.link)).state, 'confirmed')
  // The bank's message is lost. The buyer's screen, or the worker, asks.
  const b = await buy(s, size, on)
  await bank(b.bill.paymentId, 'silent'); assert.equal((await see(b.link)).state, 'pending_payment')
  assert.equal((await ok('POST', `/api/orders/${b.link}/check`, {})).state, 'confirmed')
  const c = await buy(s, size, on)
  await bank(c.bill.paymentId, 'silent')
  await owner.query(`update payments set created_at = now() - interval '3 minutes' where id = $1`, [c.bill.paymentId]); await askBank()
  assert.equal((await see(c.link)).state, 'confirmed')
  // The same bill paid three times: one is kept and two go back, once each.
  await bank(c.bill.paymentId); await bank(c.bill.paymentId, 'silent'); await askBank(); await askBank(); await drain(); await drain()
  let o = await see(c.link)
  assert.equal(o.money.paidPaise, 25_000); assert.deepEqual(o.refunds.map((r: any) => r.status), ['processed', 'processed'])
  // Late, and the place is still free.
  const lapse = async (link: string) => { const id = await idOf(link); await owner.query(`update reservations set expires_at = now() - interval '1 second' where order_id = $1 and state = 'held'`, [id]); await owner.query(`update orders set created_at = now() - interval '10 minutes' where id = $1`, [id])
    await owner.query('select release_all_holds()'); await owner.query('select expire_unpaid_orders()') }
  const d = await buy(s, size, on); await lapse(d.link)
  assert.equal((await see(d.link)).state, 'expired'); await no('HOLD_ENDED', 'POST', `/api/orders/${d.link}/pay`, {})
  await bank(d.bill.paymentId); assert.equal((await see(d.link)).state, 'confirmed')
  // Late, and the day is full.
  const full = workday(14); await ok('PUT', s.at(`dates/${full}`), { limit: 1 }, s.session)
  const e = await buy(s, size, full); await lapse(e.link)
  const f = await buy(s, size, full); await bank(f.bill.paymentId); await bank(e.bill.paymentId); await drain()
  o = await see(e.link)
  assert.equal(o.state, 'cancelled'); assert.equal(o.cancelReason, 'paid_after_full'); assert.equal(o.refunds[0].status, 'processed'); assert.equal((await see(f.link)).state, 'confirmed')
  // The bank reports another amount: never counted, and you are told.
  const g = await buy(s, size, on)
  await owner.query('update demo_bank set amount_paise = 100 where order_id = $1', [g.bill.paymentId]); await bank(g.bill.paymentId)
  assert.equal((await see(g.link)).state, 'pending_payment')
  assert.ok((await ok('GET', '/api/admin/needs-you', undefined, admin)).some((r: any) => r.kind === 'payment does not match'))
  // Forged.
  const forged = await fetch(`${base}/api/payments/news`, { method: 'POST', headers: { 'x-webhook-timestamp': '1', 'x-webhook-signature': 'bm8=', 'x-idempotency-key': 'z' }, body: JSON.stringify({ data: { order: { order_id: g.bill.paymentId }, payment: { payment_status: 'SUCCESS' } } }) })
  assert.equal(forged.status, 401); assert.equal((await see(g.link)).state, 'pending_payment')
  // Cancelling gives the money, the date and the stock back.
  const stock = async () => Number((await owner.query('select stock from offering_variants where id = $1', [size])).rows[0].stock), had = await stock()
  await ok('POST', `/api/orders/${a.link}/cancel`, { reason: 'Plan changed' }); await drain()
  o = await see(a.link)
  assert.equal(o.state, 'cancelled'); assert.deepEqual(o.refunds.map((r: any) => [r.amountPaise, r.status]), [[25_000, 'processed']]); assert.equal(await stock(), had + 1)
  await no('TOO_LATE_TO_CANCEL', 'POST', `/api/orders/${a.link}/cancel`, {})
  // What we say about money matches the bank, to the paisa.
  const { rows } = await owner.query(`select (select coalesce(sum(jsonb_array_length(jsonb_path_query_array(payments, '$[*] ? (@.status == "SUCCESS")')) * amount_paise), 0) from demo_bank where amount_paise <> 100) in_bank, (select sum(amount_paise) from payments where status = 'captured' and provider_payment_id like 'pretend%') in_app,
    (select count(*) from refunds r join payments p on p.id = r.payment_id where p.provider_payment_id like 'pretend%') refunds, (select sum(jsonb_array_length(refunds)) from demo_bank) sent_back`)
  assert.equal(rows[0].in_bank, rows[0].in_app); assert.equal(rows[0].refunds, rows[0].sent_back)
})

test('40 buyers fight for 10 places through the real server, and every payment message comes twice', async t => {
  const s = made.bakery!, on = workday(17), size = (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id
  await ok('PUT', s.at(`dates/${on}`), { limit: 10 }, s.session)
  const tries = await Promise.all(Array.from({ length: 40 }, () => call('POST', `/api/shops/${s.handle}/checkout`, basket(size, on)))), won = tries.filter(r => r.status === 200)
  assert.equal(won.length, 10); assert.ok(tries.every(r => r.status === 200 || r.data.code === 'CAPACITY_FULL'))
  await Promise.all(won.flatMap(r => [bank(r.data.bill.paymentId), ok('POST', `/api/orders/${r.data.link}/check`, {})]))
  const { rows } = await owner.query(`select cap, reserved, (select count(*)::int from reservations r where r.bucket_id = b.id and r.state = 'confirmed') confirmed from capacity_buckets b where store_id = $1 and kind = 'day' and starts_on = $2`, [s.id, on])
  assert.deepEqual(rows[0], { cap: 10, reserved: 10, confirmed: 10 })
  t.diagnostic(`${won.length} of 40 got a place`)
})

test('direct UPI: only the seller can say the money came, and refunds are sent by hand', async () => {
  const s = await openShop('bakery', 'upi_bakes'); await goLive(s, 'bakery')
  await ok('PUT', s.at('money'), { mode: 'upi_direct', upi: 'asha@okaxis' }, s.session)
  const size = (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id, o = await buy(s, size, workday(6))
  assert.match(o.bill.upiLink, /^upi:\/\/pay\?pa=asha%40okaxis&pn=Test%20bakery&am=500\.00&cu=INR/)
  await ok('POST', `/api/orders/${o.link}/claim-upi`, { reference: '412345678901' })
  assert.equal((await see(o.link)).address, null, 'saying it is not proof'); assert.equal((await see(o.link)).can.pay, false)
  await owner.query('select release_all_holds()'); await owner.query(`update orders set created_at = now() - interval '1 hour' where state = 'pending_payment' and store_id = $1`, [s.id]); await owner.query('select expire_unpaid_orders()')
  assert.equal((await see(o.link)).state, 'pending_payment', 'the date waits for the seller')
  await no('PAYMENT_BEING_CHECKED', 'POST', `/api/orders/${o.link}/cancel`, {})
  const [check] = (await ok('GET', s.at('today'), undefined, s.session)).checkYourBank
  assert.equal(check.reference, '412345678901')
  assert.ok((await ok('GET', s.at('home'), undefined, s.session)).tasks[0].key.startsWith('bank:'), 'a buyer who says they paid comes first')
  assert.equal((await see(o.link)).paymentNotFound, false)
  await ok('POST', s.at(`payments/${check.paymentId}/answer`), { received: false }, s.session)
  let told = await see(o.link); assert.deepEqual([told.paymentNotFound, told.paymentBeingChecked, told.can.pay], [true, false, true], 'the buyer is told, and can try again')
  await ok('POST', `/api/orders/${o.link}/claim-upi`, { reference: '412345678902' })
  told = await see(o.link); assert.deepEqual([told.paymentNotFound, told.paymentBeingChecked, told.can.pay], [false, true, false])
  await ok('POST', s.at(`payments/${check.paymentId}/answer`), { received: true }, s.session)
  assert.equal((await see(o.link)).state, 'confirmed')
  await ok('POST', s.at(`orders/${await idOf(o.link)}/cancel`), { reason: 'Oven broke' }, s.session); await drain()
  const [back] = (await ok('GET', s.at('today'), undefined, s.session)).returnByHand
  assert.equal(back.amountPaise, 50_000)
  await ok('POST', s.at(`refunds/${back.refundId}/sent`), {}, s.session)
  assert.equal((await see(o.link)).refunds[0].status, 'processed')
})

test('attacks: another seller, a helper, a stranger with a link, and leaks of the address or the code', async () => {
  const s = made.bakery!, thief = made.boutique!, size = (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id
  const { link, id } = await paidOrder(s, size, workday(8)); const itemId = (await ok('GET', s.at('items'), undefined, s.session))[0].id
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session); await bank((await ok('POST', `/api/orders/${link}/pay`, {})).paymentId)
  const { code } = await see(link)
  // Every seller address there is, first with another shop's login, then with this shop's ID inside the thief's own shop.
  const source = readFileSync('src/routes.ts', 'utf8'), routes = [...source.matchAll(/^seller\('(\w+) ([^']+)'/gm)].map(m => [m[1]!, m[2]!] as const)
  assert.ok(routes.length >= 35, `only ${routes.length} found`)
  const body = { clientId: randomUUID(), publicReply: 'x', to: 'ready', reason: 'x', newTotalPaise: 500_000, amountPaise: 100, code, received: true, totalPaise: 100_000, readyOn: workday(9), date: workday(9), included: 'x', title: 'Stolen', reply: 'x', closed: true, name: 'X', phone: '9000000099', mode: 'demo', link: 'https://x.example' }
  for (const [method, path] of routes) {
    const real = path.replace('orders/:id', `orders/${id}`).replace('items/:id', `items/${itemId}`).replace(':round', '1').replace(':day', workday(9)).replace(':purpose', 'proof').replace(/:id/, id), send = method === 'GET' ? undefined : path.startsWith('photos/') ? PNG : body
    assert.equal((await call(method, s.at(real), send, thief.session, path.startsWith('photos/') ? 'image/png' : undefined)).status, 403, `${method} ${path} with a stranger's login`)
    assert.equal((await call(method, s.at(real), send, undefined, path.startsWith('photos/') ? 'image/png' : undefined)).status, 401, `${method} ${path} with no login`)
    if (/:id/.test(path)) { const r = await call(method, thief.at(real), send, thief.session); assert.ok(r.status === 404 || r.data.code === 'NOTHING_TO_DECIDE', `${method} ${path} with another shop's ID: ${r.text}`) }
  }
  // A helper runs the day but sees no earnings and changes nothing about the shop.
  await ok('POST', s.at('helpers'), { phone: '93000 00077', name: 'Ravi' }, s.session)
  const helper = await signIn('9300000077')
  for (const [method, path] of [['GET', 'customers.csv'], ['PUT', 'shop'], ['PUT', 'money'], ['POST', 'items'], ['GET', 'quotes'], ['GET', 'helpers'], ['POST', `orders/${id}/cancel`], ['POST', `orders/${id}/cash`], ['POST', `orders/${id}/price`]] as const)
    await no('OWNER_ONLY', method, s.at(path), method === 'GET' ? undefined : body, helper)
  const seen = await call('GET', s.at(`orders/${id}`), undefined, helper)
  assert.equal(seen.status, 200); assert.equal(seen.data.money, null); assert.ok(!seen.text.includes('100000'), 'no total for a helper'); assert.ok(!seen.text.includes('amount_paise'))
  // The code and the address, searched for in every answer a seller or the public can get.
  for (const path of ['today', 'updates', 'orders', `orders/${id}`, 'quotes', 'items', 'helpers']) assert.ok(!(await call('GET', s.at(path), undefined, s.session)).text.includes(`"${code}"`), path)
  for (const path of [`/api/shops/${s.handle}`, `/api/shops/${s.handle}/dates`]) assert.ok(!(await call('GET', path)).text.includes('Lotus'), path)
  // Five wrong codes lock the order, even all at once. Only you can open it.
  const wrong = String((Number(code) + 1) % 10_000).padStart(4, '0')
  await Promise.all(Array.from({ length: 12 }, () => call('POST', s.at(`orders/${id}/handover`), { code: wrong }, s.session)))
  assert.equal((await owner.query('select pin_attempts n from orders where id = $1', [id])).rows[0].n, 5)
  await no('CODE_LOCKED', 'POST', s.at(`orders/${id}/handover`), { code }, s.session)
  const ref = (await see(link)).ref
  await no('BAD_INPUT', 'POST', `/api/admin/orders/${ref}/unlock`, {}, admin); await ok('POST', `/api/admin/orders/${ref}/unlock`, { reason: 'Spoke to the buyer' }, admin)
  await ok('POST', s.at(`orders/${id}/handover`), { code }, s.session)
  // Links, prices and odd input.
  await no('LINK_NOT_FOUND', 'GET', '/api/orders/guess'); await no('ORDER_NOT_FOUND', 'GET', `/api/orders/${(await ok('POST', `/api/shops/${s.handle}/quotes`, { screenKey: randomUUID(), name: 'Neha', phone: buyerPhone(), item: 'Cake', wantedOn: workday(9) })).link}`)
  await no('ITEM_NOT_FOUND', 'POST', `/api/shops/${thief.handle}/checkout`, basket(size, workday(9)))
  for (const bad of [{ items: [] }, { items: [{ sizeId: size, quantity: -1 }] }, { items: [{ sizeId: size, quantity: 0.5 }] }, { date: '2026-02-30' }, { date: 5 }, { phone: 'x' }, { name: '{{balance}}' }, { screenKey: '1' }, { items: [{ sizeId: size, choices: { is_admin: 'yes' } }] }]) await no('BAD_INPUT', 'POST', `/api/shops/${s.handle}/checkout`, { ...basket(size, workday(9)), ...bad })
  assert.equal((await call('POST', `/api/shops/${s.handle}/checkout`, basket(size, workday(9)), undefined, 'text/plain')).status, 415)
  assert.equal(findRoute('GET', ['demo', 'bank']), undefined)
  // Two unpaid dates at most for one phone.
  const phone = buyerPhone(); for (let i = 0; i < 2; i++) await buy(s, size, workday(20), { phone })
  await no('TOO_MANY_UNPAID', 'POST', `/api/shops/${s.handle}/checkout`, basket(size, workday(20), { phone }))
  // A name that Excel would run.
  await paidOrder(s, size, workday(21), { name: '=HYPERLINK("http://x")' })
  assert.match((await call('GET', s.at('customers.csv'), undefined, s.session)).text, /"'=HYPERLINK\(""http/)
})

test('updates: the number is proven first, each message is sent once, and a lost link comes back', async () => {
  const s = made.bakery!, size = (await ok('GET', `/api/shops/${s.handle}`)).items[0].sizes[0].id, phone = buyerPhone(), to = `+91${phone}`
  await drain()
  const o = await buy(s, size, workday(10), { phone }); await bank(o.bill.paymentId); await drain()
  assert.ok(!messages().some(m => m.to === to), 'nothing goes to a number nobody has proven')
  assert.ok(messages().some(m => m.to === `+91${s.phone}` && m.text.includes('new order')), 'the seller is told')
  assert.equal((await ok('POST', `/api/orders/${o.link}/updates/code`, {})).sentTo, phone.slice(-4))
  await no('WRONG_CODE', 'POST', `/api/orders/${o.link}/updates`, { code: 'x' }); await ok('POST', `/api/orders/${o.link}/updates`, { code: codeFor(to) })
  const id = await idOf(o.link)
  await ok('POST', s.at(`orders/${id}/step`), { to: 'ready' }, s.session); await drain(); await drain()
  const mine = messages().filter(m => m.to === to && m.link)
  assert.equal(mine.length, 1); assert.match(mine[0]!.text, /Your order is ready/); assert.ok(!mine[0]!.text.includes('Lotus'))
  assert.equal((await see(mine[0]!.link!.split('/').at(-1)!)).ref, (await see(o.link)).ref, 'the link in the message opens the order')
  const { ref } = await see(o.link)
  assert.deepEqual(await ok('POST', '/api/orders/recover', { ref, phone }), await ok('POST', '/api/orders/recover', { ref: 'TZ-NOPE22', phone: buyerPhone() }), 'the answer never says which orders exist')
  await drain(); assert.equal(messages().filter(m => m.to === to && /here is the link/.test(m.text)).length, 1)
  // Every message kind has words, and none shows money.
  for (const m of messages()) assert.ok(!/₹|undefined|null/.test(m.text), m.text)
  assert.equal(await count(`outbox where outcome in ('NO_TEXT','FAILED','UNKNOWN')`), 0)
})

test('timers in the real worker: old quotes end, reminders go once, finished orders close', async () => {
  const s = made.salon!, { link } = await ok('POST', `/api/shops/${s.handle}/quotes`, { screenKey: randomUUID(), name: 'Lakshmi', phone: buyerPhone(), item: 'Party makeup', wantedOn: workday(15) })
  const [q] = await ok('GET', s.at('quotes'), undefined, s.session)
  await ok('POST', s.at(`quotes/${q.id}/send`), { totalPaise: 350_000, readyOn: workday(15), time: '10:00', minutes: 60, included: 'Makeup' }, s.session)
  await owner.query(`update quotes set expires_at = now() + interval '20 hours' where id = $1`, [q.id])
  const b = made.bakery!, size = (await ok('GET', `/api/shops/${b.handle}`)).items[0].sizes[0].id, ready = await paidOrder(b, size, workday(11)), lost = await buy(b, size, workday(11))
  await ok('POST', b.at(`orders/${ready.id}/step`), { to: 'ready' }, b.session)
  await owner.query(`alter table orders disable trigger user; update orders set state_at = now() - interval '26 hours' where id = '${ready.id}' or state = 'handed_over'; update orders set created_at = now() - interval '9 minutes' where id = '${await idOf(lost.link)}'; alter table orders enable trigger user`)
  await owner.query(`update reservations set expires_at = now() - interval '4 minutes' where order_id = $1`, [await idOf(lost.link)])
  worker = spawn(process.execPath, ['worker/index.ts'], { stdio: 'ignore', env: { ...process.env, AUTO_DRAFTS: '0', TIMER_MS: '300', ALERT_MS: '3600000' } })
  for (let i = 0; i < 60 && (await see(lost.link)).state !== 'expired'; i++) await sleep(200)
  await sleep(1200)
  assert.equal((await see(lost.link)).state, 'expired')
  assert.equal(await count('outbox where dedupe_key = $1', [`ending:${q.id}`]), 1); assert.equal(await count('outbox where dedupe_key like $1', [`collect:${ready.id}:%`]), 1)
  assert.equal(await count(`orders where state = 'handed_over' and state_at < now() - interval '24 hours'`), 0)
  await owner.query(`update quotes set expires_at = now() - interval '1 second' where id = $1`, [q.id])
  await sleep(900)
  const old = await ok('GET', `/api/quotes/${link}`)
  assert.equal(old.status, 'expired')
  assert.ok(!old.handover.includes('courier'), 'courier is offered only when it has a price')
  await no('QUOTE_EXPIRED', 'POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID() })
  assert.notEqual((await ok('POST', `/api/quotes/${link}/ask-again`, { screenKey: randomUUID() })).link, link)
  await no('TOO_EARLY', 'POST', b.at(`orders/${ready.id}/close`), {}, b.session)
  assert.ok(new Date((await ok('GET', b.at(`orders/${ready.id}`), undefined, b.session)).closeFrom) > new Date(), 'the screen says from which day it can be closed')
  await owner.query(`alter table orders disable trigger user; update orders set state_at = now() - interval '16 days' where id = '${ready.id}'; alter table orders enable trigger user`)
  assert.equal((await ok('POST', b.at(`orders/${ready.id}/close`), {}, b.session)).refundPaise, 0, 'the advance is kept')
})

test('usage numbers: only fixed names and numbers get in, and only the founder reads them', async () => {
  const e = (more = {}) => ({ events: [{ event: 'pay_s', value: 9, screen: 'check', place: 'instagram', wide: false, ...more }] })
  await ok('POST', '/api/usage', { events: [...Array(20)].map((_, i) => ({ ...e().events[0], value: i + 1 })) })
  await ok('POST', '/api/usage', e({ event: 'error', value: 1, detail: 'BAD_INPUT.phone' }))
  for (const bad of [{ event: 'phone' }, { event: 'toString' }, { value: 'x' }, { value: -1 }, { value: 1e9 }, { screen: '9000000001' }, { screen: 'Kavya Rao' }, { place: 'me@x.in' }, { detail: '9000000001' }, { detail: 'BAD_INPUT.9000000001' }, { detail: 'Kavya Rao' }]) await no('BAD_INPUT', 'POST', '/api/usage', e(bad))
  assert.notEqual((await call('GET', '/api/admin/numbers', undefined, made.salon!.session)).status, 200)
  const n = await ok('GET', '/api/admin/numbers', undefined, admin), pay = n.times.find((t: { name: string }) => t.name === 'From paid to confirmed')
  assert.deepEqual([pay.count, pay.middle, pay.mostPeople, pay.ok], [20, 10, 15, true]); assert.deepEqual(n.refusals, [{ code: 'BAD_INPUT.phone', screen: 'check', n: 1 }])
  assert.equal(n.times.find((t: { name: string }) => t.name === 'Filling in an order').ok, null, 'too few to judge')
  assert.deepEqual((await owner.query(`select column_name from information_schema.columns where table_name = 'ux_events' order by 1`)).rows.map((r: { column_name: string }) => r.column_name), ['at', 'detail', 'event', 'id', 'place', 'screen', 'value', 'wide'])
})
test('photos: the place a photo was taken is removed, and it does not turn sideways', () => {
  const exif = Buffer.concat([Buffer.from('Exif\0\0II*\0\x08\0\0\0\x02\0', 'latin1'), Buffer.from([0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0]), Buffer.from([0x25, 0x88, 4, 0, 1, 0, 0, 0, 40, 0, 0, 0]), Buffer.alloc(4), Buffer.from('GPS 17.4326N 78.4071E')])
  const part = (kind: number, body: Buffer) => Buffer.concat([Buffer.from([0xff, kind, (body.length + 2) >> 8, (body.length + 2) & 255]), body])
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), part(0xe1, exif), part(0xfe, Buffer.from('my home')), part(0xdb, Buffer.alloc(65, 1)), part(0xda, Buffer.alloc(10)), Buffer.from([1, 0xff, 0, 2, 0xff, 0xd0, 3, 0xff, 0xd9]), Buffer.from('second picture 17.4326N')])
  const out = clean(jpeg).body
  assert.ok(!/GPS|17\.43|my home|second/.test(out.toString('latin1'))); assert.ok(out.includes(Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6])), 'still says which way is up')
  assert.ok(out.includes(Buffer.from([1, 0xff, 0, 2, 0xff, 0xd0, 3, 0xff, 0xd9])), 'the picture itself is untouched'); assert.deepEqual(clean(out).body, out)
  assert.deepEqual(clean(PNG).body, PNG)
  for (const bad of ['<svg onload=alert(1)>', 'GIF89a', '\xff\xd8\xff']) assert.throws(() => clean(Buffer.from(bad, 'latin1')), /NOT_A_PHOTO/)
})
