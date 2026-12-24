// One inbox: Instagram, Facebook and WhatsApp through the real door, the real database and the pretend Meta. First the full story, then everything that could go wrong.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { PORT, reset, start as startDatabase } from '../db/local.ts'

const folder = mkdtempSync(`${tmpdir()}/zero-inbox-`), phoneFile = `${folder}/whatsapp.jsonl`
Object.assign(process.env, { DATABASE_URL: `postgres://app_user@127.0.0.1:${PORT}/thezeroapp_test_inbox`, WHATSAPP_FILE: phoneFile, PHOTO_FOLDER: `${folder}/photos`, LIMIT_TIMES: '50', DEMO: '1' })
const app = await import('../server.ts'), { pool } = await import('../src/db.ts'), { alertOne } = await import('../src/modules/notify/index.ts'), { queueDrafts, workOnce } = await import('../src/modules/ai/index.ts')
const { believed, checkKeys, pretendNews, receive, receiveOne, sendOne } = await import('../src/modules/channels/index.ts')

let owner: pg.Client, server: Awaited<ReturnType<typeof app.start>>, base = '', shops: { storeId: string; handle: string; session: string; type: string }[] = []
before(async () => {
  startDatabase()
  shops = (await reset('thezeroapp_test_inbox')).sellers
  owner = new pg.Client(process.env.DATABASE_URL!.replace('app_user', 'postgres')); await owner.connect()
  await owner.query('update stores set lead_time_hours = 0; update chats set waiting_since = null')
  server = await app.start(0); base = `http://127.0.0.1:${server.port}`
  for (const s of shops) for (const channel of ['instagram', 'facebook', 'whatsapp']) await ok('POST', at(s, 'channels'), { channel }, s.session)
})
after(async () => { await server?.close(); await owner?.end(); await pool.end(); rmSync(folder, { recursive: true, force: true }) })

type Shop = typeof shops[number]
const at = (s: Shop, rest: string) => `/api/studio/${s.storeId}/${rest}`, shopOf = (type: string) => shops.find(s => s.type === type)!
async function call(method: string, path: string, body?: unknown, session?: string, type = 'application/json', more: Record<string, string> = {}) {
  const res = await fetch(base + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': type }), ...(session ? { cookie: `session=${session}` } : {}), ...more }, body: body === undefined ? undefined : body instanceof Uint8Array ? new Uint8Array(body) : JSON.stringify(body) })
  const text = await res.text(); let data: any
  try { data = JSON.parse(text) } catch { data = null }
  return { status: res.status, data, text }
}
const ok = async (...a: Parameters<typeof call>) => { const r = await call(...a); assert.ok(r.status < 300, `${a[0]} ${a[1]}: ${r.status} ${r.text.slice(0, 300)}`); return r.data }
const no = async (code: string, ...a: Parameters<typeof call>) => { const r = await call(...a); assert.equal(r.data?.code, code, `${a[0]} ${a[1]}: ${r.text.slice(0, 300)}`); return r.data }
/** Everything the worker would do, until nothing is left. */
async function settle() { for (let i = 0; i < 200; i++) {
  // The AI waits three seconds, in case the buyer is still typing. Here the clock is moved instead.
  await owner.query(`update messages set created_at = created_at - interval '4 seconds' where sender = 'buyer' and created_at > now() - interval '3 seconds'`)
  const did = [await receiveOne(), await sendOne(), await workOnce(90)]; if (!did.some(Boolean) && !await queueDrafts()) return } throw new Error('never settles') }
const alerts = async () => { await owner.query(`update outbox set run_at = now() where done_at is null and topic not like 'channel.%'`); while (await alertOne()); await settle() }

let people = 0
type Person = { channel: string; account: string; person: string; name?: string }
const someone = (s: Shop, channel = 'instagram', name = 'Sana', person = channel === 'whatsapp' ? `9195${String(10_000_000 + ++people)}` : `sana_${++people}`): Person => ({ channel, account: `${channel}_${s.handle}`, person, name })
const act = async (p: Person, kind: string, text = '', more: object = {}) => { await ok('POST', '/demo/phone', { ...p, kind, text, ...more }); await settle() }
const phone = (p: Person): Promise<any[]> => ok('GET', `/demo/phone?channel=${p.channel}&account=${p.account}&person=${p.person}`)
const got = async (p: Person) => (await phone(p)).filter(m => m.fromShop && m.kind === 'dm').map(m => m.body as string)
const inbox = async (s: Shop): Promise<any[]> => ok('GET', at(s, 'chats'), undefined, s.session)
const row = async (s: Shop, p: Person) => { const id = (await owner.query('select c.id from chats c join channel_people p on p.id = c.person_id where p.external_id = $1', [p.person])).rows[0]?.id; return (await inbox(s)).find(c => c.chatId === id) }
const comments = async (s: Shop): Promise<any[]> => ok('GET', at(s, 'comments'), undefined, s.session)
const say = (s: Shop, chatId: string, body: string, more: object = {}) => call('POST', at(s, `chats/${chatId}/messages`), { clientId: randomUUID(), body, ...more }, s.session)
const linkIn = (text: string, page: string) => new RegExp(`/${page}/([\\w-]+)`).exec(text)?.[1]
const day = (n: number) => { const d = new Date(Date.now() + (n * 24 + 5.5) * 3_600_000); while (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toJSON().slice(0, 10) }
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNoAAAAggCBd81ytgAAAABJRU5ErkJggg==', 'base64')
const sendPhoto = async (p: Person, text = '') => { const { id } = await ok('POST', '/demo/photos', PNG, undefined, 'image/png'); await act(p, 'dm', text, { photo: id }) }
const price = (s: Shop, more: object = {}) => ({ clientId: randomUUID(), item: 'Blouse like the photo', totalPaise: 900_000, included: 'Stitching and lining', readyOn: day(12), ...(s.type === 'salon' ? { time: '12:00', minutes: 60 } : {}), ...more })

test('20 full stories: comment, private answer, photo, quote, yes, paid advance. One chat each, no mix-ups', async () => {
  const titles: Record<string, string> = {}
  for (const s of shops) titles[s.handle] = (await ok('GET', `/api/shops/${s.handle}`)).items[0].title
  const paid = new Set<string>()
  for (let i = 0; i < 20; i++) {
    const s = shops[i % shops.length]!, channel = i % 3 === 2 ? 'facebook' : 'instagram', p = someone(s, channel, 'Sana'), post = titles[s.handle]!
    await act(p, 'comment', i % 2 ? 'price?' : 'How much is this?', { post })
    const c = (await comments(s)).find(c => c.channel === channel && c.post === post && c.status === 'waiting')
    assert.ok(c, `comment ${i} is waiting`); assert.ok(c.suggestion.ready && c.suggestion.body.includes('₹'), `${post}: ${c.suggestion.body}`)
    await ok('POST', at(s, `comments/${c.id}/answer`), { clientId: randomUUID(), body: c.suggestion.body, suggested: true, publicReply: c.suggestion.publicReply }, s.session)
    await settle()
    const seen = await phone(p)
    assert.equal(seen.filter(m => m.person === p.person && m.fromShop && m.kind === 'dm').length, 1, 'one private answer')
    assert.equal(seen.filter(m => m.person === p.person && m.kind === 'public_reply').length, 1, 'one public answer')
    await sendPhoto(p, 'I want one like this')
    const chat = await row(s, p)
    const t = await ok('GET', at(s, `chats/${chat.chatId}`), undefined, s.session)
    assert.equal(t.comments.length, 1)
    const photos = (await owner.query('select unnest(photo_ids) id from messages where chat_id = $1', [chat.chatId])).rows.map(r => r.id)
    assert.equal(photos.length, 1, 'the photo came with the message'); assert.equal((await call('GET', at(s, `photos/${photos[0]}`), undefined, s.session)).status, 200)
    const q = await ok('POST', at(s, `chats/${chat.chatId}/quote`), price(s, { photos, readyOn: day(12 + i) }), s.session)
    assert.equal(q.chatId, chat.chatId); await settle()
    const link = linkIn((await got(p)).at(-1)!, 'q')!; assert.ok(link, `${i} ${s.handle} ${channel}: ${JSON.stringify([q, await got(p), (await owner.query('select s.*, m.body from channel_sends s join messages m using (chat_id, seq) where chat_id = $1', [chat.chatId])).rows])}`)
    const page = await ok('GET', `/api/quotes/${link}`)
    assert.equal(page.status, 'sent'); assert.equal(page.needsYourNumber, true); assert.equal(page.totalPaise, 900_000)
    assert.equal((await call('GET', `/api/quotes/${link}/photos/${photos[0]}`)).status, 200, 'their photo is on the quote')
    const o = await ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID(), version: 'main', name: 'Sana Khan', phone: String(9_400_000_000 + i) })
    await ok('POST', '/demo/bank', { paymentId: o.bill.paymentId, result: 'pay' })
    const order = await ok('GET', `/api/orders/${o.link}`)
    assert.equal(order.state, 'confirmed'); assert.ok(order.money.paidPaise > 0); paid.add(order.ref)
    // The seller still has one talk with this buyer, now with the order beside it.
    const mine = (await owner.query('select id, person_id from orders where public_ref = $1', [order.ref])).rows[0]
    const sees = await ok('GET', at(s, `orders/${mine.id}`), undefined, s.session)
    assert.equal(sees.chatId, chat.chatId); assert.deepEqual(sees.photos, photos, 'the photo from the talk is on the seller\'s order')
    assert.equal(Number((await owner.query('select count(*) n from chats where order_id = $1 or person_id = $2', [mine.id, mine.person_id])).rows[0].n), 1)
    // On their own page they see only what was said from the quote on.
    const words = await events(o.link)
    assert.ok(!words.some(m => m.body === 'I want one like this'), 'older words stay on Instagram'); assert.ok(words.length >= 1)
  }
  assert.equal(paid.size, 20)
  assert.equal(Number((await owner.query('select count(distinct customer_id) n from orders where person_id is not null')).rows[0].n), 20)
})
test('the screens: strict safety headers, a shop name can never run as code, and nothing outside the web folder opens', async () => {
  const s = shopOf('boutique'), page = async (path: string) => { const r = await fetch(base + path); return { status: r.status, text: await r.text(), safe: r.headers.get('content-security-policy') ?? '' } }
  const old = (await owner.query('select name from stores where id = $1', [s.storeId])).rows[0].name
  await owner.query('update stores set name = $2 where id = $1', [s.storeId, '"><script>alert(1)</script>'])
  const shop = await page(`/@${s.handle}`); await owner.query('update stores set name = $2 where id = $1', [s.storeId, old])
  assert.equal(shop.status, 200); assert.ok(!shop.text.includes('<script>alert')); assert.match(shop.text, /&#60;script/)
  for (const [path, script] of [['/', 'buyer'], ['/o/x', 'buyer'], ['/q/x', 'buyer'], ['/c/x', 'buyer'], ['/orders', 'buyer'], ['/studio', 'studio'], ['/studio/x/home', 'studio'], ['/admin', 'admin'], ['/phone', 'phone']] as const) {
    const p = await page(path)
    assert.equal(p.status, 200, path); assert.ok(p.text.includes(`/app/${script}.js`), path)
    assert.match(p.safe, /default-src 'none'; script-src 'self'/); assert.ok(!p.safe.includes('unsafe'))
    assert.equal((await page(`/app/${script}.js`)).status, 200)
  }
  assert.equal((await page('/app/manrope.ttf')).status, 200)
  for (const path of ['/app/nothing.js', '/app/..%2fserver.ts', '/app/../server.ts', '/app/ui.js.map', '/app/package.json', '/app/manrope-licence.ttf']) assert.equal((await page(path)).status, 404, path)
})
/** What a chat page shows at once, read from the live line. */
async function events(link: string, session?: string, s?: Shop) {
  const stop = new AbortController(), res = await fetch(base + (s ? at(s, `chats/${link}/events`) : `/api/chat/${link}/events`), { signal: stop.signal, headers: session ? { cookie: `session=${session}` } : {} })
  if (res.status !== 200) return [{ body: (await res.json() as any).code, seq: -1 } as any]
  const reader = res.body!.getReader(); let text = ''
  while (!text.includes('event: news')) text += Buffer.from((await reader.read()).value!).toString()
  stop.abort()
  return [...text.matchAll(/event: message\ndata: (.*)\n/g)].map(m => JSON.parse(m[1]!))
}

test('the door: unsigned news is refused, news that comes twice counts once, and other apps\' accounts are ignored', async () => {
  const s = shopOf('bakery'), p = someone(s), n = await pretendNews({ ...p, kind: 'dm', text: 'Hello, are you open?' })
  await no('NOT_META', 'POST', '/api/meta', n.raw); await no('NOT_META', 'POST', '/api/meta', n.raw, undefined, undefined, { 'x-hub-signature-256': n.signature.replace(/.$/, c => c === '0' ? '1' : '0') })
  assert.equal(believed(n.raw, n.signature), true)
  for (let i = 0; i < 5; i++) await ok('POST', '/api/meta', n.raw, undefined, undefined, { 'x-hub-signature-256': n.signature })
  await settle()
  assert.equal((await events((await row(s, p)).chatId, s.session, s)).length, 1)
  // The words are not kept a second time in the list of news.
  assert.equal(Number((await owner.query(`select count(*) n from webhook_events where provider = 'meta' and processed_at is not null and payload::text <> '{}'`)).rows[0].n), 0)
  await act({ ...p, account: 'someone_else' }, 'dm', 'hi'); assert.equal((await owner.query(`select outcome from webhook_events order by received_at desc limit 1`)).rows[0].outcome, 'NOT_CONNECTED')
  for (const odd of [{}, { entry: 5 }, { object: 'instagram', entry: [{ messaging: [{ read: {} }, null, { message: { mid: 'x' } }] }] }, []]) assert.equal(await receive(odd).catch(() => 'broke'), 0, JSON.stringify(odd))
})

test('who is it: two people with one name stay two, a stranger learns nothing about an order, a known WhatsApp number is known', async () => {
  const s = shopOf('bakery'), a = someone(s, 'instagram', 'Neha'), b = someone(s, 'instagram', 'Neha')
  await act(a, 'dm', 'Where is my order?'); await act(b, 'dm', 'Kitna balance hai?')
  const [ra, rb] = [await row(s, a), await row(s, b)]
  assert.notEqual(ra.chatId, rb.chatId); assert.equal(ra.group, 'needs_you'); assert.equal(rb.group, 'needs_you'); assert.equal(ra.stage, null)
  // The demo bakery has a proven customer with an order.
  const known = (await owner.query(`select c.phone, c.name, o.public_ref ref from customers c join orders o on o.customer_id = c.id where c.store_id = $1 and o.state = 'ready'`, [s.storeId])).rows[0]
  const w = someone(s, 'whatsapp', 'Some Name', known.phone.slice(1)); await act(w, 'dm', 'Hi')
  assert.equal((await row(s, w)).buyer, known.name)
  // Linking is the seller's own choice, by order number, and can be undone.
  await no('ORDER_NOT_FOUND', 'POST', at(s, `chats/${ra.chatId}/person`), { ref: 'TZ-NOPE' }, s.session)
  await ok('POST', at(s, `chats/${ra.chatId}/person`), { ref: known.ref }, s.session); assert.equal((await row(s, a)).buyer, known.name)
  await ok('POST', at(s, `chats/${ra.chatId}/person`), {}, s.session); assert.equal((await row(s, a)).buyer, 'Neha')
  await no('CHAT_NOT_FOUND', 'GET', at(shopOf('salon'), `chats/${ra.chatId}`), undefined, shopOf('salon').session)
})

test('a number typed through a link opens no older order of that number', async () => {
  const s = shopOf('bakery'), p = someone(s), victim = (await owner.query(`select phone from customers where store_id = $1 limit 1`, [s.storeId])).rows[0].phone
  await act(p, 'comment', 'price?', { post: 'Chocolate truffle cake, 2 kg' })
  const c = (await comments(s)).find(c => c.buyer === 'Sana' && c.status === 'waiting'), from = /from=([\w.-]+)/.exec(c.suggestion.body)![1]!
  await ok('POST', `/api/shops/${s.handle}/quotes`, { screenKey: randomUUID(), name: 'Sana', phone: victim, item: 'A cake', wantedOn: day(9), from })
  await act(p, 'dm', 'Where is my order?')
  const r = await row(s, p); assert.equal(r.item, 'A cake', 'only what this person asked for'); assert.equal(r.group, 'needs_you')
  assert.equal((await ok('GET', at(s, `chats/${r.chatId}`), undefined, s.session)).orders.length, 0)
  assert.equal((await call('GET', `/api/shops/${s.handle}/talk?from=${from}`)).data.name, 'Sana')
  for (const bad of ['', 'x', from.replace(/.$/, 'A') + 'B', `${randomUUID()}.99999.xxxxxxxxxxxxxxxxxxxxxx`]) await no('LINK_NOT_FOUND', 'GET', `/api/shops/${s.handle}/talk?from=${bad}`)
  await no('LINK_NOT_FOUND', 'GET', `/api/shops/${shopOf('salon').handle}/talk?from=${from}`)
})

test('the seller answers in the Instagram app: it shows here, and the waiting draft is gone', async () => {
  const s = shopOf('bakery'), p = someone(s)
  await act(p, 'dm', 'What time do you open?')
  const r = await row(s, p); assert.equal(r.group, 'ready'); assert.equal(r.channel, 'instagram')
  await act(p, 'seller_app', 'We open at 10')
  assert.equal((await row(s, p)).group, 'answered')
  assert.deepEqual((await events(r.chatId, s.session, s)).map(m => m.sender), ['buyer', 'seller'])
  const sent = (await ok('POST', at(s, 'drafts/send'), { draftIds: [r.draft.id] }, s.session))[0]
  assert.equal(sent.sent, false); await settle(); assert.deepEqual(await got(p), ['We open at 10'], 'no second answer')
  // Our own replies come back too, and are not shown twice.
  await act(p, 'dm', 'ok'); await say(s, r.chatId, 'See you'); await settle()
  const id = (await owner.query('select external_id from channel_sends where chat_id = $1', [r.chatId])).rows[0].external_id
  await receive({ object: 'instagram', entry: [{ id: p.account, messaging: [{ sender: { id: p.account }, recipient: { id: p.person }, message: { mid: id, is_echo: true, text: 'See you' } }] }] }); await settle()
  assert.equal((await events(r.chatId, s.session, s)).filter(m => m.body === 'See you').length, 1)
})

test('24 hours: a late reply is refused before Meta sees it, and a buyer with a page gets it there', async () => {
  const s = shopOf('bakery'), p = someone(s)
  await act(p, 'dm', 'What time do you open?'); const r = await row(s, p)
  assert.ok(r.replyUntil)
  await owner.query(`update chats set reply_until = now() - interval '1 minute' where id = $1`, [r.chatId])
  assert.deepEqual((await ok('POST', at(s, 'drafts/send'), { draftIds: [r.draft.id] }, s.session))[0], { draftId: r.draft.id, sent: false, reason: 'REPLY_TIME_OVER' })
  assert.equal((await say(s, r.chatId, 'Hello')).data.code, 'REPLY_TIME_OVER'); await settle(); assert.deepEqual(await got(p), [])
  // A quote still works: the words are given to paste in Instagram, where a person may always write.
  const q = await ok('POST', at(s, `chats/${r.chatId}/quote`), price(s), s.session)
  const link = linkIn(q.copy, 'q')!; assert.ok(link)
  const o = await ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID(), version: 'main', name: 'Sana', phone: '9400001001' })
  assert.equal((await say(s, r.chatId, 'Thank you!')).status, 201, 'now they have a page'); await settle(); assert.deepEqual(await got(p), [])
  assert.ok((await events(o.link)).some(m => m.body === 'Thank you!' && m.via === 'app'))
  // They write on the page, so the answer stays on the page. They write on Instagram again, so it goes there.
  await ok('POST', `/api/chat/${o.link}/messages`, { clientId: randomUUID(), body: 'Can you add candles?' }); await say(s, r.chatId, 'Yes'); await settle(); assert.deepEqual(await got(p), [])
  await act(p, 'dm', 'And a knife?'); await say(s, r.chatId, 'Knife too'); await settle(); assert.deepEqual(await got(p), ['Knife too'])
})

test('the switch: by itself, always Instagram, or only in the app, and never to a place the seller did not see', async () => {
  const s = shopOf('bakery'), p = someone(s), other = shopOf('boutique')
  await act(p, 'dm', 'Do you make plum cake?'); const { chatId } = await row(s, p), switchTo = (to: string) => ok('PUT', at(s, `chats/${chatId}/place`), { to }, s.session)
  // No page here yet, so "only in the app" would reach nobody. It waits, and Instagram is used.
  assert.deepEqual((await switchTo('page')).can, { page: false, channel: true }); await say(s, chatId, 'Yes we do'); await settle(); assert.deepEqual(await got(p), ['Yes we do'])
  await switchTo('auto')
  await ok('POST', at(s, `chats/${chatId}/quote`), price(s), s.session); await settle()
  const link = linkIn((await got(p)).at(-1)!, 'q')!, o = await ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID(), version: 'main', name: 'Sana', phone: '9400001055' }), before = (await got(p)).length
  const page = async () => (await events(o.link)).map(m => m.body), fresh = async () => (await got(p)).slice(before), ask = (body: string) => ok('POST', `/api/chat/${o.link}/messages`, { clientId: randomUUID(), body })
  // By itself: a DM is answered on Instagram and shows on their page. A question in the app never reaches Instagram.
  await act(p, 'dm', 'Is it eggless?'); assert.equal((await say(s, chatId, 'Eggless, yes', { to: 'channel' })).status, 201); await settle()
  assert.deepEqual(await fresh(), ['Eggless, yes']); assert.ok((await page()).includes('Eggless, yes'))
  await ask('My address changed'); assert.equal((await say(s, chatId, 'Noted', { to: 'page' })).status, 201); await settle()
  assert.deepEqual(await fresh(), ['Eggless, yes']); assert.ok((await page()).includes('Noted'))
  // The seller read "goes to Instagram", and the buyer wrote in the app meanwhile. Nothing is sent to a place the seller did not see.
  assert.equal((await say(s, chatId, 'Your flat number is 7?', { to: 'channel' })).data.code, 'PLACE_CHANGED'); await settle(); assert.deepEqual(await fresh(), ['Eggless, yes'])
  // The seller decides, both ways.
  assert.equal((await switchTo('channel')).goes, 'channel'); await say(s, chatId, 'See you Friday'); await settle(); assert.deepEqual(await fresh(), ['Eggless, yes', 'See you Friday'])
  assert.equal((await switchTo('page')).goes, 'page'); await act(p, 'dm', 'Thanks'); await say(s, chatId, 'Only here'); await settle()
  assert.equal((await fresh()).length, 2); assert.ok((await page()).includes('Only here'))
  // Meta's 24 hours end: "always Instagram" cannot work, so the page is used and the screen says so.
  await switchTo('channel'); await owner.query(`update chats set reply_until = now() - interval '1 minute' where id = $1`, [chatId])
  const now = await switchTo('channel'); assert.equal(now.goes, 'page'); assert.equal(now.can.channel, false)
  await no('BAD_INPUT', 'PUT', at(s, `chats/${chatId}/place`), { to: 'everyone' }, s.session)
  await no('CHAT_NOT_FOUND', 'PUT', at(other, `chats/${chatId}/place`), { to: 'auto' }, other.session)
})

test('the AI answers from what this buyer agreed on, never from the page item that sounds nearest', async () => {
  const s = shopOf('boutique'), ask = async (p: Person, text: string): Promise<string> => {
    await act(p, 'dm', text); const r = await row(s, p)
    await say(s, r.chatId, 'Let me check'); await settle(); return r.draft?.body ?? r.group         // the seller answers, so each question stands alone
  }
  const send = async (p: Person, more: object) => { const { chatId } = await row(s, p); await ok('POST', at(s, `chats/${chatId}/quote`), price(s, more), s.session); await settle(); return linkIn((await got(p)).at(-1)!, 'q')! }
  const accept = (link: string, version: string, n: number) => ok('POST', `/api/quotes/${link}/accept`, { screenKey: randomUUID(), version, name: 'Sana', phone: `94000020${n}` })
  const page = (await ok('GET', `/api/shops/${s.handle}`)).items.map((i: any) => i.title) as string[]
  assert.ok(page.some(t => /blouse/i.test(t)) && !page.includes('Wedding blouse'), 'the page has another blouse, so mixing up is possible')

  // The real mistake of 24 December: before the yes, and after it.
  const p = someone(s); await act(p, 'dm', 'Can you stitch a blouse like this for a wedding?')
  const link = await send(p, { item: 'Wedding blouse', included: 'Stitching and\n lining' })
  assert.match(await ask(p, 'Is lining included?'), /Wedding blouse: Stitching and lining\./)
  await accept(link, 'main', 11)
  assert.match(await ask(p, 'What all is included?'), /Wedding blouse: Stitching and lining\./)
  // The agreement does not say, so the seller is asked. Another item, by its name, is still answered from the page.
  assert.equal(await ask(p, 'What work is on the blouse?'), 'needs_you')
  const other = page.find(t => /anarkali/i.test(t))!; assert.ok((await ask(p, `What is included in the ${other}?`)).includes(other))
  // Nothing in the list of what we sell comes from one buyer's order.
  assert.ok(!(await ask(p, 'Please send your rate card')).includes('Wedding blouse'))

  // Two versions are open, so nobody knows which one they mean. After the yes, it is the one they chose.
  const two = someone(s); await act(two, 'dm', 'Hi, I need a party blouse')
  const both = await send(two, { item: 'Party blouse', included: 'Stitching, lining and handwork', simple: { totalPaise: 500_000, included: 'Stitching only' } })
  assert.equal(await ask(two, 'Is lining included?'), 'needs_you')
  await accept(both, 'simple', 12); assert.match(await ask(two, 'Is lining included?'), /Party blouse: Stitching only\./)

  // An item from the page, with other terms: the agreement wins over the page.
  const blouse = page.find(t => /blouse/i.test(t))!, three = someone(s); await act(three, 'dm', 'Hi, I need a blouse')
  await send(three, { item: blouse, included: 'Stitching without lining' })
  const said = await ask(three, 'Is lining included?'); assert.ok(said.includes(`${blouse}: Stitching without lining.`), said)
})

test('comments: praise makes no work, one private answer each, old ones public only, a changed price is shown again', async () => {
  const s = shopOf('general'), post = 'Hand-painted vase'
  for (const nice of ['So pretty 😍', '❤️❤️', 'beautiful work akka', 'Nice']) await act(someone(s), 'comment', nice, { post })
  assert.equal((await comments(s)).length, 0)
  const p = someone(s); await act(p, 'comment', 'price?', { post }); await act(p, 'comment', 'PP', { post })
  let [one, two] = await comments(s); assert.ok(one && two); assert.match(one.suggestion.body, /1,250/)
  const press = (c: any, more: object = {}) => call('POST', at(s, `comments/${c.id}/answer`), { clientId: randomUUID(), body: c.suggestion.body, suggested: true, publicReply: 'Sent!', ...more }, s.session)
  // The price changes while the list is open.
  await owner.query(`update offering_variants set price_paise = 150000 where offering_id = (select id from offerings where store_id = $1 and title = $2)`, [s.storeId, post])
  assert.equal((await press(one)).data.code, 'ANSWER_CHANGED'); [one, two] = await comments(s); assert.match(one.suggestion.body, /1,500/)
  const both = await Promise.all([press(one), press(one)]); assert.deepEqual(both.map(r => r.status).sort(), [200, 409], 'a double tap sends once')
  await press(two); await settle(); assert.equal((await got(p)).length, 2, 'one private answer for each comment')
  // Private information never goes under a post.
  assert.ok((await phone(p)).filter(m => m.kind === 'public_reply').every(m => !/₹|\d{4}/.test(m.body)))
  // Too old for a private answer. A public one still works.
  await act(p, 'comment', 'how much?', { post }); await owner.query(`update comments set created_at = now() - interval '8 days' where status = 'waiting' and store_id = $1`, [s.storeId])
  const old = (await comments(s)).find(c => c.tooOld); assert.equal((await press(old)).data.code, 'COMMENT_TOO_OLD')
  await ok('POST', at(s, `comments/${old.id}/answer`), { publicReply: 'Please message us' }, s.session); await settle()
  assert.ok((await phone(p)).some(m => m.kind === 'public_reply' && m.body === 'Please message us'))
  await act(someone(s), 'comment', 'worst service, you cheated me', { post }); const rude = (await comments(s))[0]; assert.equal(rude.suggestion.ready, false, 'a complaint is never answered for the seller')
  await ok('POST', at(s, `comments/${rude.id}/skip`), {}, s.session); assert.equal((await comments(s)).length, 0)
})

test('when Meta says no: closed messages, an ended key, and a worker that stopped halfway', async () => {
  const s = shopOf('general'), shut = someone(s, 'instagram', 'Shy', `closed_${++people}`)
  await act(shut, 'comment', 'price?', { post: 'Hand-painted vase' }); const c = (await comments(s))[0]
  await ok('POST', at(s, `comments/${c.id}/answer`), { clientId: randomUUID(), body: c.suggestion.body, suggested: true, publicReply: 'We sent you a message' }, s.session); await settle()
  assert.equal((await phone(shut)).filter(m => m.fromShop && m.person === shut.person).length, 0, 'nothing public claims a message that never came')
  const back = (await comments(s))[0]; assert.equal(back.id, c.id); assert.equal(back.problem, '551'); await ok('POST', at(s, `comments/${c.id}/skip`), {}, s.session)
  // The key ended: the seller is told, nothing more is sent there, and their own page chat still works.
  const e = shopOf('salon'); await owner.query(`update channel_accounts set external_id = 'instagram_expired' where store_id = $1 and channel = 'instagram'`, [e.storeId])
  const p = { ...someone(e), account: 'instagram_expired' }; await act(p, 'dm', 'Hi, a question about my skin'); const r = await row(e, p)
  await say(e, r.chatId, 'Tell me'); await settle(); assert.equal((await row(e, p)).notDelivered, true)
  assert.equal((await say(e, r.chatId, 'Hello?')).data.code, 'CHANNEL_OFF')
  const home = await ok('GET', at(e, 'home'), undefined, e.session); assert.ok(home.tasks.some((t: any) => t.key === 'channel:instagram'))
  const page = (await inbox(e)).find(c => !c.channel); assert.equal((await say(e, page.chatId, 'Still here')).status, 201)
  // It may have arrived before the worker stopped, so it is never sent twice.
  const w = someone(s); await act(w, 'dm', 'Tell me about your vases please'); const rw = await row(s, w); await say(s, rw.chatId, 'Sure'); await owner.query(`update channel_sends set status = 'sending' where chat_id = $1`, [rw.chatId]); await settle()
  assert.deepEqual(await got(w), []); assert.equal((await row(s, w)).notDelivered, true)
})

test('one story on Instagram, Facebook and WhatsApp: ask, answer, photo and price, all in the same chat', async () => {
  const s = shopOf('boutique')
  for (const channel of ['instagram', 'facebook', 'whatsapp']) {
    const p = someone(s, channel, 'Asha'); await act(p, 'dm', 'Do you stitch blouses?')
    const id = (await row(s, p)).chatId; assert.equal((await say(s, id, 'Yes, we do')).status, 201); await settle(); assert.deepEqual(await got(p), ['Yes, we do'], channel)
    await sendPhoto(p, 'Like this one'); await ok('POST', at(s, `chats/${id}/quote`), price(s), s.session); await settle()
    const link = linkIn((await got(p)).at(-1)!, 'q'); assert.ok(link, `${channel}: the price came as a link in the same chat`)
    assert.equal((await inbox(s)).filter(c => c.chatId === id).length, 1)
    await act(p, 'seller_app', 'I answered on my phone'); assert.ok((await events(id, s.session, s)).some((m: any) => m.body === 'I answered on my phone'), `${channel}: typed in the app itself`)
  }
})

test('the real Meta, played by a stand-in: connect, names, photo, hidden number, late failure, and what each refusal means', async () => {
  const real = globalThis.fetch, open = async (handle: string): Promise<Shop> => ({ ...shopOf('services'), handle, storeId: (await ok('POST', '/api/shops', { type: 'services', handle, name: 'Real test', area: 'Kondapur', city: 'Hyderabad' }, shopOf('services').session)).id })
  const s = await open('real_one'), other = await open('real_two'), sent: { url: string; body: any }[] = []; let answer: { status: number; body: unknown } | undefined
  Object.assign(process.env, { META_INSTAGRAM_TOKEN: 'i', META_FACEBOOK_TOKEN: 'f', META_WHATSAPP_TOKEN: 'w', META_WHATSAPP_PHONE_ID: '333', META_WHATSAPP_BUSINESS_ID: '444', META_VERIFY_TOKEN: 'ours' })
  globalThis.fetch = (async (to: any, init: any) => {
    const url = String(to); if (url.startsWith(base)) return real(to, init)
    if (init?.method === 'POST') sent.push({ url, body: JSON.parse(init.body) })
    if (answer && /messages$/.test(url)) return new Response(JSON.stringify(answer.body), { status: answer.status })
    if (url === 'https://lookaside.fbsbx.com/p') return new Response(new Uint8Array(PNG))
    return Response.json(/me\?fields=user_id/.test(url) ? { data: [{ user_id: '111', username: 'shop' }] } : /me\?/.test(url) ? { id: '222', name: 'Page' } : /333\?/.test(url) ? { verified_name: 'Shop' } : /\/901\?/.test(url) ? { name: 'Ravi K', username: 'ravi' }
      : /\/700$/.test(url) ? { url: 'https://lookaside.fbsbx.com/p' } : /messages$/.test(url) ? (url.includes('/333/') ? { messages: [{ id: `wamid.${sent.length}` }] } : { message_id: `m.${sent.length}` }) : { success: true })
  }) as typeof fetch
  try {
    const wa = (value: object) => ({ object: 'whatsapp_business_account', entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '333' }, ...value } }] }] }), news = async (n: object) => { await receive(n); await settle() }
    const dm = (object: string, id: string, person: string, mid: string) => ({ object, entry: [{ id, messaging: [{ sender: { id: person }, message: { mid, text: 'Are you free on Friday?' } }] }] })
    const chat = async (person: string) => (await owner.query('select c.id, p.name, p.handle from chats c join channel_people p on p.id = c.person_id where $1 in (p.external_id, p.hidden_id)', [person])).rows
    for (const channel of ['instagram', 'facebook', 'whatsapp']) await ok('POST', at(s, 'channels'), { channel }, s.session)
    assert.deepEqual((await owner.query('select external_id e from channel_accounts where store_id = $1 order by 1', [s.storeId])).rows.map(r => r.e), ['111', '222', '333'])
    await act(someone(shopOf('general')), 'dm', 'Hi')
    await no('ACCOUNT_IN_USE', 'POST', at(other, 'channels'), { channel: 'facebook' }, other.session); await no('OTHER_ACCOUNT', 'POST', at(shopOf('general'), 'channels'), { channel: 'instagram' }, shopOf('general').session)
    await news(dm('instagram', '111', '901', 'a1')); await news(dm('page', '222', '902', 'a2'))
    await news(wa({ contacts: [{ wa_id: '919000000001', user_id: 'IN.77', profile: { name: 'Meena' } }], messages: [{ from: '919000000001', from_user_id: 'IN.77', id: 'w1', type: 'image', image: { id: '700' } }] }))
    assert.equal((await chat('901'))[0].name, 'Ravi K')
    // Today the number is hidden. It is still the same person and the same chat.
    await news(wa({ contacts: [{ user_id: 'IN.77', profile: { username: 'meena' } }], messages: [{ from_user_id: 'IN.77', id: 'w2', type: 'text', text: { body: 'hello' } }] })); assert.equal((await chat('IN.77')).length, 1)
    await news(wa({ messages: [{ from_user_id: 'IN.88', id: 'w3', type: 'text', text: { body: 'hello' } }] }))
    assert.equal((await owner.query(`select from messages m where chat_id = $1 and cardinality(photo_ids) = 1`, [(await chat('IN.77'))[0].id])).rowCount, 1, 'the photo was fetched')
    const last = async (person: string, text = 'Yes') => { sent.length = 0; assert.equal((await say(s, (await chat(person))[0].id, text)).status, 201); await settle(); return sent.at(-1)! }
    const status = async (person: string) => (await owner.query('select status, error_code from channel_sends where chat_id = $1 order by seq desc limit 1', [(await chat(person))[0].id])).rows[0]
    assert.deepEqual((await last('901')).body, { recipient: { id: '901' }, message: { text: 'Yes' } }); assert.equal((await last('902')).body.messaging_type, 'RESPONSE')
    assert.equal((await last('IN.88')).body.recipient, 'IN.88'); const w = await last('IN.77'); assert.equal(w.body.to, '919000000001'); assert.equal(w.body.text.body, 'Yes')
    const id = (await owner.query('select external_id e from channel_sends where chat_id = $1', [(await chat('IN.77'))[0].id])).rows[0].e
    await news(wa({ statuses: [{ id, status: 'failed', errors: [{ code: 131042 }] }] })); assert.deepEqual(await status('IN.77'), { status: 'failed', error_code: '131042' }, 'WhatsApp said no later')
    for (const [error, code, as] of [[{ code: 10, error_subcode: 2018278 }, 'failed', '10'], [{ code: 551 }, 'failed', '551'], [{ code: 1 }, 'unknown', null]] as const) { answer = { status: 400, body: { error } }; await last('902'); assert.deepEqual(await status('902'), { status: code, error_code: as }) }
    answer = undefined
    // Meta asks if the address is ours. Through a tunnel nobody reaches the demo's open doors.
    assert.equal((await call('GET', '/api/meta?hub.verify_token=ours&hub.challenge=42')).text, '42'); assert.equal((await call('GET', '/api/meta?hub.verify_token=x&hub.challenge=42')).status, 404)
    for (const [path, want] of [['/demo', 404], ['/demo/whatsapp', 404], ['/studio', 404], ['/phone', 404], ['/admin', 404], [`/@${shopOf('general').handle}`, 200], ['/delete-data', 200], ['/health', 200]] as const) assert.equal((await call('GET', path, undefined, undefined, undefined, { 'x-forwarded-for': '1.2.3.4' })).status, want, path)
  } finally { globalThis.fetch = real; for (const k of Object.keys(process.env)) if (k.startsWith('META_')) delete process.env[k] }
})

test('a seller connects by signing in at Meta: a locked key for each shop, tried daily, gone when turned off', async () => {
  const real = globalThis.fetch, owns = shopOf('services'), open = async (handle: string, instagram: string | null = null): Promise<Shop> => ({ ...owns, handle, storeId: (await ok('POST', '/api/shops', { type: 'services', handle, name: 'Sign in', area: 'Kondapur', city: 'Hyderabad', instagram }, owns.session)).id })
  // One number may open only a few shops, so the older test's shops are lent to nobody here.
  await owner.query(`delete from store_members where store_id in (select id from stores where handle in ('real_one', 'real_two'))`)
  const a = await open('sign_one', 'my.studio'), b = await open('sign_two'), asked: { method: string; path: string; key: string; body: any }[] = []
  const world = { insta: [{ id: '5001', username: 'My.Studio' }], pages: [{ id: '6001', name: 'My Page', access_token: 'PAGE-KEY' }], phones: [{ id: '7001', verified_name: 'My WhatsApp', is_on_biz_app: true }], refuse: 0, photo: undefined as Promise<void> | undefined }
  Object.assign(process.env, { META_APP_ID: '99', META_APP_SECRET: 'app-secret', META_INSTAGRAM_LOGIN: 'cfg-i', META_FACEBOOK_LOGIN: 'cfg-f', META_WHATSAPP_LOGIN: 'cfg-w' })
  globalThis.fetch = (async (to: any, init: any) => {
    const url = new URL(String(to)); if (String(to).startsWith(base)) return real(to, init)
    if (url.hostname === 'lookaside.fbsbx.com') { await world.photo; return new Response(new Uint8Array(PNG)) }
    assert.equal(url.hostname, 'graph.facebook.com', 'a shop key goes only to this address')
    const path = url.pathname.slice('/v27.0/'.length); asked.push({ method: init.method, path, key: String(init.headers.authorization ?? '').slice(7), body: init.body && JSON.parse(init.body) })
    if (path === 'oauth/access_token') return url.searchParams.get('code') === 'good' && url.searchParams.get('client_secret') === 'app-secret' && url.searchParams.get('redirect_uri')?.endsWith('/api/meta/back') ? Response.json({ access_token: 'SHOP-KEY' }) : new Response(JSON.stringify({ error: { code: 100 } }), { status: 400 })
    if (world.refuse) return new Response(JSON.stringify({ error: { code: world.refuse } }), { status: 400 })
    return Response.json(path === 'me/assigned_instagram_accounts' ? { data: world.insta } : path === 'me/accounts' ? { data: world.pages } : path === 'debug_token' ? { data: { granular_scopes: [{ scope: 'whatsapp_business_management', target_ids: ['8001'] }] } } : path === '8001/phone_numbers' ? { data: world.phones } : /messages$/.test(path) ? { message_id: `mid.${asked.length}` } : { success: true })
  }) as typeof fetch
  const start = async (s: Shop, channel: string) => new URL((await ok('POST', at(s, 'channels'), { channel }, s.session)).go)
  const returns = async (query: string, session?: string) => { const r = await real(`${base}/api/meta/back?${query}`, { redirect: 'manual', headers: session ? { cookie: `session=${session}` } : {} }); assert.equal(r.status, 302); return r.headers.get('location')! }
  const signIn = async (s: Shop, channel: string) => (await returns(`code=good&state=${(await start(s, channel)).searchParams.get('state')}`, s.session)).split('?')[1]
  const saved = async (s: Shop, channel: string) => (await owner.query('select * from channel_accounts where store_id = $1 and channel = $2', [s.storeId, channel])).rows[0]
  const status = async (s: Shop, channel: string) => (await saved(s, channel))?.status
  try {
    const page = await start(a, 'instagram'), state = page.searchParams.get('state')!
    assert.equal(page.origin + page.pathname, 'https://www.facebook.com/v27.0/dialog/oauth'); assert.deepEqual(['client_id', 'config_id', 'response_type'].map(k => page.searchParams.get(k)), ['99', 'cfg-i', 'code'])
    // Nobody can finish another person's sign-in, move it to another shop, or come without a login.
    for (const [q, session] of [[`code=good&state=${state}`, undefined], [`code=good&state=${state}`, shopOf('bakery').session], [`code=good&state=${state.replace(a.storeId, b.storeId)}`, a.session], [`code=good&state=${state.replace('instagram', 'facebook')}`, a.session], ['code=good', a.session]] as const) assert.equal(await returns(q, session), '/studio')
    assert.equal(await saved(a, 'instagram'), undefined); assert.equal(asked.length, 0, 'Meta was not even asked')
    // Stopped halfway, an old code, nothing chosen, too much chosen.
    assert.equal((await returns(`error=access_denied&state=${state}`, a.session)).split('?')[1], 'problem=SIGN_IN_STOPPED'); assert.equal((await returns(`code=old&state=${state}`, a.session)).split('?')[1], 'problem=KEY_REFUSED')
    world.insta = []; assert.equal(await signIn(a, 'instagram'), 'problem=NOTHING_SHARED')
    world.insta = [{ id: '5009', username: 'other' }, { id: '5001', username: 'My.Studio' }]; assert.equal(await signIn(b, 'instagram'), 'problem=SHARE_ONE')
    // Two were chosen, and one is the name on the shop's page.
    assert.equal(await signIn(a, 'instagram'), 'connected=instagram'); assert.equal((await saved(a, 'instagram')).external_id, '5001')
    assert.equal(await signIn(a, 'facebook'), 'connected=facebook'); assert.equal(await signIn(a, 'whatsapp'), 'connected=whatsapp')
    assert.deepEqual(asked.filter(x => /smb_app_data$/.test(x.path)).map(x => x.body.sync_type), ['smb_app_state_sync', 'history'], 'or Meta ends it after a day')
    // The keys are not readable in the database, not on the screen, and do not open in another row.
    const rows = (await owner.query('select * from channel_accounts')).rows, screen = await call('GET', at(a, 'channels'), undefined, a.session)
    assert.ok(!/SHOP-KEY|PAGE-KEY/.test(JSON.stringify(rows) + screen.text) && !/key/i.test(Object.keys(screen.data[0]).join()))
    const locked = (await saved(a, 'instagram')).key_locked; assert.ok(locked)
    // Another shop cannot take the same account, and a refusal leaves nothing behind.
    world.insta = [{ id: '5001', username: 'My.Studio' }]; assert.equal(await signIn(b, 'instagram'), 'problem=ACCOUNT_IN_USE'); assert.equal(await saved(b, 'instagram'), undefined)
    world.phones = [{ id: '7002', verified_name: 'x', is_on_biz_app: false }]; assert.equal(await signIn(b, 'whatsapp'), 'problem=WHATSAPP_APP_NEEDED')

    // Messages: each channel answers with its own key.
    const dm = (object: string, id: string, person: string, mid: string, more: object = {}) => ({ object, entry: [{ id, messaging: [{ sender: { id: person }, timestamp: Date.now(), message: { mid, text: 'Are you free on Friday?' }, ...more }] }] })
    const chat = async (person: string) => (await owner.query('select c.* from chats c join channel_people p on p.id = c.person_id where p.external_id = $1', [person])).rows[0]
    const answer = async (person: string) => { assert.equal((await say(a, (await chat(person)).id, 'Yes')).status, 201); await settle(); return (await owner.query('select status, error_code from channel_sends where chat_id = $1 order by seq desc limit 1', [(await chat(person)).id])).rows[0] }
    await receive(dm('instagram', '5001', '9101', 'n1')); await receive(dm('page', '6001', '9102', 'n2')); await settle()
    asked.length = 0; await answer('9101'); await answer('9102'); assert.deepEqual(asked.filter(x => /messages$/.test(x.path)).map(x => [x.path, x.key]), [['5001/messages', 'SHOP-KEY'], ['6001/messages', 'PAGE-KEY']])
    // The seller switched off "Allow access to messages". The connection itself is fine.
    world.refuse = 200; assert.deepEqual(await answer('9101'), { status: 'failed', error_code: 'ACCESS_OFF' }); world.refuse = 0; assert.equal(await status(a, 'instagram'), 'on')

    // The 24 hours start when the buyer wrote, even when we read it three hours later. An older message never makes them shorter.
    const left = async (person: string) => Math.round((+(await chat(person)).reply_until - Date.now()) / 3_600_000)
    await receive(dm('instagram', '5001', '9103', 'n3', { timestamp: Date.now() - 3 * 3_600_000 })); await settle(); assert.equal(await left('9103'), 21)
    await receive(dm('instagram', '5001', '9103', 'n4')); await receive(dm('instagram', '5001', '9103', 'n5', { timestamp: Date.now() - 5 * 3_600_000 })); await settle(); assert.equal(await left('9103'), 24)
    // Old WhatsApp chats come as "history" after connecting. None of them becomes a message.
    const wa = (field: string, value: object, id = '8001') => ({ object: 'whatsapp_business_account', entry: [{ id, time: Math.floor(Date.now() / 1000) + 5, changes: [{ field, value: { metadata: { phone_number_id: '7001' }, ...value } }] }] })
    const old = { message_echoes: [{ to: '919000000009', id: 'h1', type: 'image', image: { id: '1' } }], messages: [{ from: '919000000009', id: 'h2', type: 'text', text: { body: 'old' } }] }
    assert.equal(await receive(wa('history', old)), 0); assert.equal(await receive(wa('messages', { messages: old.messages })), 1); await settle()

    // One slow photo holds up only the person who sent it, and their next message still comes after it.
    let done = () => {}; world.photo = new Promise(ok => { done = ok })
    await receive(dm('instagram', '5001', '9104', 's1', { message: { mid: 's1', attachments: [{ type: 'image', payload: { url: 'https://lookaside.fbsbx.com/p' } }] } })); await receive(dm('instagram', '5001', '9104', 's2')); await receive(dm('instagram', '5001', '9105', 's3'))
    const slow = receiveOne(); while (!(await owner.query(`select from pg_stat_activity where datname = current_database() and state = 'idle in transaction'`)).rowCount) await new Promise(ok => setTimeout(ok, 10))
    assert.equal(await receiveOne(), true); assert.ok(await chat('9105')); assert.equal(await receiveOne(), false, 'the same person waits'); assert.equal(await chat('9104'), undefined)
    done(); await slow; await settle(); assert.deepEqual((await owner.query('select cardinality(photo_ids) n from messages where chat_id = $1 order by seq', [(await chat('9104')).id])).rows.map(r => r.n), [1, 0])
    // Our reply comes back from Meta before Meta told us its ID. It is still ours, and is not shown twice.
    const id = (await chat('9105')).id; await say(a, id, 'Friday is fine'); let arrived = () => {}
    const sending = sendOne(async () => { await new Promise<void>(ok => { arrived = ok }); return { result: 'ok', id: 'echo1' } }); while (!(await owner.query(`select from channel_sends where chat_id = $1 and status = 'sending'`, [id])).rowCount) await new Promise(ok => setTimeout(ok, 10))
    await receive({ object: 'instagram', entry: [{ id: '5001', messaging: [{ sender: { id: '5001' }, recipient: { id: '9105' }, message: { mid: 'echo1', is_echo: true, text: 'Friday is fine' } }] }] }); await receiveOne(); arrived(); await sending
    await owner.query(`update webhook_events set not_before = now() where processed_at is null`); await settle()
    assert.equal((await owner.query(`select from messages where chat_id = $1 and body = 'Friday is fine'`, [id])).rowCount, 1)

    // Once a day every key is tried. Silence from Meta changes nothing, a no does.
    const due = () => owner.query(`update channel_accounts set checked_at = now() - interval '25 hours' where key_locked is not null and channel <> 'whatsapp'`)
    asked.length = 0; await checkKeys(); assert.equal(asked.length, 0, 'not twice a day'); await due(); await checkKeys(); assert.equal(await status(a, 'instagram'), 'on'); assert.equal(asked.length, 2)
    await due(); world.refuse = 2; await checkKeys(); assert.equal(await status(a, 'instagram'), 'on'); world.refuse = 190; await checkKeys(); world.refuse = 0
    assert.deepEqual([await status(a, 'instagram'), await status(a, 'facebook')], ['reconnect', 'reconnect']); assert.equal((await say(a, id, 'x')).data.code, 'CHANNEL_OFF')
    assert.ok((await owner.query('select * from needs_admin()')).rows.some(r => r.kind === 'connection ended' && r.store === 'sign_one' && r.ref === 'facebook'))
    // Connecting again brings everything back, with the same chats. A key copied from another row does not open.
    world.insta = [{ id: '5001', username: 'My.Studio' }]; assert.equal(await signIn(a, 'instagram'), 'connected=instagram'); assert.equal((await answer('9105')).status, 'sent')
    await owner.query(`update channel_accounts set key_locked = (select key_locked from channel_accounts where store_id = $1 and channel = 'whatsapp') where store_id = $1 and channel = 'instagram'`, [a.storeId]); assert.deepEqual(await answer('9105'), { status: 'failed', error_code: '190' }); assert.equal(await status(a, 'instagram'), 'reconnect')

    // Removed inside WhatsApp. News from before the newest sign-in is too old to count.
    const gone = (time: number) => ({ object: 'whatsapp_business_account', entry: [{ id: 'x', time, changes: [{ field: 'account_update', value: { event: 'PARTNER_REMOVED', waba_info: { waba_id: '8001' } } }] }] }), now = Math.floor(Date.now() / 1000)
    await receive(gone(now - 3600)); await settle(); assert.equal(await status(a, 'whatsapp'), 'on'); await receive(gone(now + 5)); await settle(); assert.equal(await status(a, 'whatsapp'), 'reconnect'); assert.equal((await saved(a, 'whatsapp')).key_locked, null)
    // Turned off by the seller: our key is gone even when Meta does not answer, and Meta is told to stop.
    world.pages = [{ id: '6001', name: 'My Page', access_token: 'PAGE-KEY' }]; assert.equal(await signIn(a, 'facebook'), 'connected=facebook'); asked.length = 0; world.refuse = 2
    await ok('DELETE', at(a, `channels/${(await saved(a, 'facebook')).id}`), undefined, a.session); assert.equal((await saved(a, 'facebook')).key_locked, null); assert.deepEqual(asked.map(x => [x.method, x.path, x.key]), [['DELETE', '6001/subscribed_apps', 'PAGE-KEY']])
    // Through the tunnel Meta reaches this address, and the seller lands on this PC, where they are signed in.
    const jump = await real(`${base}/api/meta/back?code=1&state=2`, { redirect: 'manual', headers: { 'x-forwarded-for': '1.2.3.4' } }); assert.equal(jump.headers.get('location'), `http://localhost:${server.port}/api/meta/back?code=1&state=2`)
  } finally { globalThis.fetch = real; for (const k of Object.keys(process.env)) if (k.startsWith('META_')) delete process.env[k] }
})

test('taken back: words and photo are gone from the chat, the draft and the disk list', async () => {
  const s = shopOf('general'), p = someone(s); await sendPhoto(p, 'my private photo')
  const r = await row(s, p), id = (await phone(p)).find(m => m.body === 'my private photo').id, photo = (await events(r.chatId, s.session, s))[0].photos[0]
  assert.equal(r.why, 'PHOTO')
  await act(p, 'delete', '', { id })
  const [m] = await events(r.chatId, s.session, s); assert.equal(m.deleted, true); assert.equal(m.body, 'Message deleted'); assert.deepEqual(m.photos, [])
  assert.equal(Number((await owner.query(`select count(*) n from messages where body like '%private photo%'`)).rows[0].n), 0)
  assert.ok((await owner.query('select delete_after <= now() gone from media where id = $1', [photo])).rows[0].gone)
  assert.equal((await row(s, p)).group, 'answered', 'nothing left to answer')
})

test('links in a talk: the seller can read them, so they never show the pickup code or speak for the buyer', async () => {
  const s = shopOf('bakery'), p = someone(s); await act(p, 'dm', 'I want a big cake for Saturday'); const r = await row(s, p)
  await ok('POST', at(s, `chats/${r.chatId}/quote`), price(s, { item: 'Big cake' }), s.session); await settle()
  const shared = linkIn((await got(p)).at(-1)!, 'q')!
  assert.equal((await events(shared))[0].body, 'PROVE_PHONE'); await no('PROVE_PHONE', 'POST', `/api/chat/${shared}/messages`, { clientId: randomUUID(), body: 'I am the buyer' })
  await no('NO_PHONE_YET', 'POST', `/api/quotes/${shared}/updates/code`, {})
  const o = await ok('POST', `/api/quotes/${shared}/accept`, { screenKey: randomUUID(), version: 'main', name: 'Sana', phone: '9400002002' }); await ok('POST', '/demo/bank', { paymentId: o.bill.paymentId, result: 'pay' })
  const order = await ok('GET', `/api/orders/${o.link}`), { id } = (await owner.query('select id from orders where public_ref = $1', [order.ref])).rows[0]
  await ok('POST', at(s, `orders/${id}/step`), { to: 'ready' }, s.session); await alerts()
  await act(p, 'dm', 'thank you'); await say(s, r.chatId, 'Welcome'); await alerts()
  await ok('POST', '/demo/bank', { paymentId: (await ok('POST', `/api/orders/${o.link}/pay`, {})).paymentId, result: 'pay' }); await alerts()
  assert.ok((await ok('GET', `/api/orders/${o.link}`)).code, 'the buyer\'s own link has the code')
  const inTalk = (await got(p)).map(t => linkIn(t, 'o')).filter(Boolean); assert.ok(inTalk.length, 'order news came to Instagram')
  for (const link of [shared, ...inTalk as string[]]) for (const [method, path] of [['GET', ''], ['POST', '/cancel'], ['POST', '/review'], ['POST', '/pay']] as const) { const b = await no('PROVE_PHONE', method, `/api/orders/${link}${path}`, method === 'POST' ? { stars: 5 } : undefined); assert.equal(b.phoneEnds, '2002') }
  // The real buyer proves the number once and gets a link of their own.
  await ok('POST', `/api/orders/${shared}/updates/code`, {})
  const code = /^\d{6}/.exec(readFileSync(phoneFile, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(m => m.to === '+919400002002').at(-1).text)![0]
  const own = (await ok('POST', `/api/orders/${shared}/updates`, { code })).link; assert.ok(own && own !== shared); assert.ok((await ok('GET', `/api/orders/${own}`)).code)
})

test('photos: an app chat takes them too, and nobody else can open them', async () => {
  const s = shopOf('bakery'), demo = (await owner.query(`select c.id from chats c join orders o on o.id = c.order_id where o.store_id = $1 limit 1`, [s.storeId])).rows[0].id, link = 'demo-bakery-order-1', other = 'demo-bakery-order-2'
  const { id } = await ok('POST', `/api/chat/${link}/photos`, PNG, undefined, 'image/png')
  await ok('POST', `/api/chat/${link}/messages`, { clientId: randomUUID(), photos: [id] })
  assert.equal((await call('GET', `/api/chat/${link}/photos/${id}`)).status, 200); assert.equal((await call('GET', `/api/chat/${other}/photos/${id}`)).status, 404); assert.equal((await call('GET', `/api/photos/${id}`)).status, 404)
  await no('PHOTO_NOT_FOUND', 'POST', `/api/chat/${link}/messages`, { clientId: randomUUID(), photos: [randomUUID()] })
  assert.equal((await call('GET', at(shopOf('salon'), `photos/${id}`), undefined, shopOf('salon').session)).status, 404); assert.ok(demo)
  assert.ok(existsSync(`${folder}/photos/${id}`) && readdirSync(folder).length > 1)
})

test('Home: tasks appear and tick themselves off, own tasks stay until ticked', async () => {
  const s = shopOf('electronics'), home = () => ok('GET', at(s, 'home'), undefined, s.session), has = async (key: string) => (await home()).tasks.some((t: any) => t.key.startsWith(key))
  assert.ok(await has('work:')); assert.equal(await has('comments'), false)
  const p = someone(s); await act(p, 'comment', 'price?', { post: 'Smart watch' }); assert.ok(await has('comments'))
  await ok('POST', at(s, `comments/${(await comments(s))[0].id}/answer`), { publicReply: 'Please message us' }, s.session); assert.equal(await has('comments'), false)
  await act(p, 'dm', 'What time do you open?'); assert.ok(await has('replies')); await ok('POST', at(s, 'drafts/send'), { draftIds: [(await row(s, p)).draft.id] }, s.session); assert.equal(await has('replies'), false)
  const { link } = await ok('POST', `/api/shops/${s.handle}/quotes`, { screenKey: randomUUID(), name: 'Zoya', phone: '9400003003', item: 'Two laptops', wantedOn: day(9) }); assert.ok(link); assert.ok(await has('quote:'))
  const { id } = await ok('POST', at(s, 'tasks'), { title: 'Post a reel about the watch', dueOn: day(0) }, s.session); assert.equal((await home()).own.length, 1)
  await ok('PUT', at(s, `tasks/${id}`), { done: true }, s.session); assert.equal((await home()).own[0].done, true); await ok('PUT', at(s, `tasks/${id}`), { done: false }, s.session); assert.equal((await home()).own[0].done, false)
  await no('NOT_FOUND', 'PUT', at(shopOf('bakery'), `tasks/${id}`), { done: true }, shopOf('bakery').session)
  await ok('DELETE', at(s, `tasks/${id}`), undefined, s.session); assert.equal((await home()).own.length, 0)
  const n = await ok('GET', at(shopOf('bakery'), 'numbers'), undefined, shopOf('bakery').session)
  assert.ok(n.funnel.people >= n.funnel.gotAPrice && n.funnel.gotAPrice >= n.funnel.paid && n.funnel.paid > 0); assert.ok(n.posts.length)
})
