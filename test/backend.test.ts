// Real server, real database, real worker program. Only the language model is replaced, by a small fake we control.
import assert from 'node:assert/strict'
import { type ChildProcess, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import pg from 'pg'
import type { Demo } from '../db/demo.ts'
import { PORT, reset, start as startDatabase } from '../db/local.ts'

const DB = `thezeroapp_test${process.env.PART ?? ''}` as const          // parts can run side by side, each in its own database
const APP_URL = `postgres://app_user@127.0.0.1:${PORT}/${DB}`
process.env.BUYER_MESSAGES_A_MINUTE = '130'                      // the speed test below writes faster than any person
process.env.DATABASE_URL = APP_URL                               // must be set before the app is loaded
const app = await import('../server.ts')
const { pool } = await import('../src/db.ts')

type Seen = { seq: number; sender: string; body: string; got: number }
type Draft = { id: string; status: string; body: string | null; reason: string | null; model: string | null } | null
let demo: Demo, owner: pg.Client, server: Awaited<ReturnType<typeof app.start>>, base = ''
let fakeAnswer: () => Promise<string> | string, fakeCalls: string[] = []
const fake = createServer(async (req, res) => {
  let body = ''
  for await (const part of req) body += part
  fakeCalls.push(body)
  const content = await fakeAnswer()
  res.setHeader('content-type', 'application/json').end(JSON.stringify({ choices: [{ message: { content } }] }))
})
const say = (reply: string, action = 'reply') => JSON.stringify({ action, reply, note: '' })
const workers = new Set<ChildProcess>()

before(async () => {
  startDatabase()
  demo = await reset(DB)
  owner = new pg.Client(APP_URL.replace('app_user', 'postgres'))
  await owner.connect()
  await owner.query(`insert into ai_models (id, kind, file_sha256) values ('fake-llm', 'llama', 'x')`)
  await new Promise<void>(ok => fake.listen(0, '127.0.0.1', ok))
  server = await app.start(0)
  base = `http://127.0.0.1:${server.port}`
})
after(async () => {
  for (const w of workers) w.kill()
  await server?.close(); await owner?.end(); await pool.end()
  fake.closeAllConnections(); fake.close()
})
beforeEach(() => { fakeCalls = []; fakeAnswer = () => say('Balance is {{balance}}.') })

const useModel = async (id: string) => { await owner.query('update ai_models set in_use = false'); await owner.query('update ai_models set in_use = true where id = $1', [id]) }
async function worker(env: Record<string, string> = {}) {
  const w = spawn(process.execPath, ['worker/index.ts'], { stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, AUTO_DRAFTS: '0', ALERT_MS: '3600000', DATABASE_URL: APP_URL, MODEL_URL: `http://127.0.0.1:${(fake.address() as AddressInfo).port}`, ...env } })
  workers.add(w)
  await new Promise<void>(ok => w.stdout!.on('data', d => { if (String(d).includes('worker_started')) ok() }))
  return { kill: async () => { if (w.exitCode === null && w.signalCode === null) { const gone = new Promise(ok => w.once('exit', ok)); w.kill('SIGKILL'); await gone } workers.delete(w) } }
}

const orderChat = (state: string, store = 0, nth = 0) => demo.chats.filter(c => c.storeId === demo.sellers[store]!.storeId && c.label.endsWith(state))[nth]!
const seller = (store = 0) => ({ cookie: `session=${demo.sellers[store]!.session}` })
const studio = (c: Demo['chats'][number], rest: string) => `/api/studio/${c.storeId}/chats/${c.chatId}/${rest}`
const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const res = await fetch(base + path, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: res.status, data: await res.json() as any }
}
const buyerSays = (c: Demo['chats'][number], body: string, clientId = randomUUID()) => call('POST', `/api/chat/${c.token}/messages`, { clientId, body })
const sellerSays = (c: Demo['chats'][number], body: string, draftId?: string) => call('POST', studio(c, 'messages'), { clientId: randomUUID(), body, draftId }, seller(demo.sellers.findIndex(s => s.storeId === c.storeId)))
const askDraft = (c: Demo['chats'][number]) => call('POST', studio(c, 'drafts'), {}, seller(demo.sellers.findIndex(s => s.storeId === c.storeId)))

function watch(path: string, headers: Record<string, string> = {}) {
  const stop = new AbortController(), messages: Seen[] = [], drafts: Draft[] = [], raw = { text: '' }
  const ready = fetch(base + path, { headers, signal: stop.signal }).then(res => {
    assert.equal(res.status, 200)
    ;(async () => {
      let rest = ''
      const decoder = new TextDecoder()
      for await (const part of res.body!) {
        const text = decoder.decode(part, { stream: true })
        raw.text += text; rest += text
        const events = rest.split('\n\n'); rest = events.pop()!
        for (const e of events) {
          const data = /^data: (.*)$/m.exec(e)?.[1]
          if (/^event: message$/m.test(e)) messages.push({ ...JSON.parse(data!), got: performance.now() })
          if (/^event: draft$/m.test(e)) drafts.push(JSON.parse(data!))
        }
      }
    })().catch(() => {})
  })
  return { ready, messages, drafts, raw, stop: () => stop.abort() }
}
async function until(what: string, ok: () => unknown, ms = 10_000) {
  const end = performance.now() + ms
  while (!ok()) { if (performance.now() > end) assert.fail(`Waited too long for: ${what}`); await sleep(15) }
}
/** Asks for a draft and waits for the worker's result. */
async function draftFor(c: Demo['chats'][number]) {
  const { data, status } = await askDraft(c)
  assert.equal(status, 202)
  for (let i = 0; i < 600; i++) {
    const d = (await owner.query('select * from ai_drafts where id = $1', [data.draftId])).rows[0]
    if (!['waiting', 'working'].includes(d.status)) return d
    await sleep(20)
  }
  assert.fail('draft never finished')
}

test('50 chats at once, 5,000 messages: none lost, none repeated, right order', async t => {
  const chats = demo.chats.filter(c => c.token.startsWith('demo-quote')).slice(0, 50), sentAt = new Map<string, number>(), took: number[] = []
  const screens = chats.map(c => [watch(`/api/chat/${c.token}/events`), watch(studio(c, 'events'), seller(demo.sellers.findIndex(s => s.storeId === c.storeId)))] as const)
  await Promise.all(screens.flat().map(s => s.ready))
  await until('first messages', () => screens.flat().every(s => s.messages.length === 1))
  const began = performance.now()
  await Promise.all(chats.flatMap((c, n) => [buyerSays, sellerSays].map(async (say, side) => {
    for (let i = 0; i < 50; i++) {
      const body = `${n}-${side}-${i}`
      sentAt.set(body, performance.now())
      assert.equal((await say(c, body)).status, 201)
    }
  })))
  const seconds = (performance.now() - began) / 1000
  await until('all messages on both screens', () => screens.flat().every(s => s.messages.length >= 101))
  for (const pair of screens) for (const [side, s] of pair.entries()) {
    assert.deepEqual(s.messages.map(m => m.seq), Array.from({ length: 101 }, (_, i) => i + 1))
    for (const from of [0, 1]) assert.deepEqual(s.messages.filter(m => m.body.split('-')[1] === String(from)).map(m => Number(m.body.split('-')[2])), Array.from({ length: 50 }, (_, i) => i))
    for (const m of s.messages.slice(1)) if (m.body.split('-')[1] !== String(side)) took.push(m.got - sentAt.get(m.body)!)
    s.stop()
  }
  took.sort((a, b) => a - b)
  t.diagnostic(`5,000 messages in ${seconds.toFixed(1)} s. To the other screen: middle ${took[2500]!.toFixed(0)} ms, 95 of 100 within ${took[4750]!.toFixed(0)} ms, slowest ${took.at(-1)!.toFixed(0)} ms`)
  assert.equal(took.length, 5000)
})

test('at a busy but realistic pace, 95 of 100 messages arrive within 0.3 s', async t => {
  const chats = demo.chats.filter(c => c.token.startsWith('demo-quote')).slice(0, 50), took: number[] = []
  const screens = chats.map(c => watch(studio(c, 'events') + '?after=101', seller(demo.sellers.findIndex(s => s.storeId === c.storeId))))
  await Promise.all(screens.map(s => s.ready))
  // Each of the 50 buyers writes every 2 seconds, not all at the same moment.
  await Promise.all(chats.map(async (c, n) => {
    await sleep(n * 40)
    for (let i = 0; i < 6; i++) {
      const body = `pace-${n}-${i}`, at = performance.now()
      await buyerSays(c, body)
      await until(body, () => screens[n]!.messages.some(m => m.body === body))
      took.push(screens[n]!.messages.find(m => m.body === body)!.got - at)
      await sleep(Math.max(0, 2000 - (performance.now() - at)))
    }
  }))
  screens.forEach(s => s.stop())
  took.sort((a, b) => a - b)
  const p95 = took[Math.floor(took.length * 0.95)]!
  t.diagnostic(`middle ${took[took.length >> 1]!.toFixed(0)} ms, 95 of 100 within ${p95.toFixed(0)} ms, slowest ${took.at(-1)!.toFixed(0)} ms`)
  assert.ok(p95 < 300, `${p95} ms`)
})

test('the same message sent 5 times is saved once', async () => {
  const c = orderChat('ready'), id = randomUUID()
  const all = await Promise.all(Array.from({ length: 5 }, () => buyerSays(c, 'only once', id)))
  assert.deepEqual(new Set(all.map(r => r.data.seq)).size, 1)
  assert.equal((await owner.query('select from messages where client_id = $1', [id])).rowCount, 1)
})

test('a screen that lost its connection catches up', async () => {
  const c = orderChat('ready'), first = watch(`/api/chat/${c.token}/events`)
  await first.ready; await until('history', () => first.messages.length >= 3)
  const last = first.messages.at(-1)!.seq
  first.stop()
  for (let i = 0; i < 205; i++) await sellerSays(c, `missed ${i}`)
  const back = watch(`/api/chat/${c.token}/events`, { 'last-event-id': String(last) })
  await back.ready; await until('205 missed messages', () => back.messages.length >= 205)
  assert.deepEqual(back.messages.map(m => m.seq), Array.from({ length: 205 }, (_, i) => last + 1 + i))
  back.stop()
})

test('live updates recover when the database line drops', async () => {
  const c = orderChat('ready'), s = watch(`/api/chat/${c.token}/events?after=1000000`), all = watch(`/api/chat/${c.token}/events`)
  await Promise.all([s.ready, all.ready]); await until('history', () => all.messages.length > 0)
  await owner.query(`select pg_terminate_backend(pid) from pg_stat_activity where query = 'listen chat' and datname = 'thezeroapp_test'`)
  await sellerSays(c, 'sent while the line was down')
  await until('message after reconnecting', () => all.messages.some(m => m.body === 'sent while the line was down'), 5_000)
  s.stop(); all.stop()
})

test('a draft uses real facts, appears live to the seller only, and is sent only by the seller', async () => {
  await useModel('templates-v1')
  const w = await worker(), c = orderChat('in progress')
  const kavya = watch(studio(c, 'events'), seller()), ananya = watch(`/api/chat/${c.token}/events`)
  await Promise.all([kavya.ready, ananya.ready])
  await buyerSays(c, 'How much balance do I have to pay?')
  const d = await draftFor(c)
  const { rows: [o] } = await owner.query('select (total_paise - paid_paise)::int / 100 balance from orders o join chats c on c.order_id = o.id where c.id = $1', [c.chatId])
  assert.equal(d.status, 'ready')
  assert.ok(d.body.includes(`₹${o.balance.toLocaleString('en-IN')}`), d.body)
  await until('draft on the seller screen', () => kavya.drafts.at(-1)?.status === 'ready')
  await sleep(200)
  assert.ok(!ananya.raw.text.includes('draft') && !ananya.raw.text.includes(d.body), 'the buyer must not see a draft')

  assert.equal((await sellerSays(c, d.body, d.id)).status, 201)
  await until('the sent reply', () => ananya.messages.some(m => m.sender === 'seller' && m.body === d.body))
  assert.equal((await owner.query('select outcome from ai_drafts where id = $1', [d.id])).rows[0].outcome, 'sent')
  assert.equal((await sellerSays(c, d.body, d.id)).data.code, 'DRAFT_OUT_OF_DATE', 'one draft is sent once')
  assert.equal((await draftFor(c)).status, 'no_reply')
  kavya.stop(); ananya.stop(); await w.kill()
})

test('our own model answers in Telugu with this order\'s facts, and says which detail is missing', async () => {
  await useModel('topics-v4')
  const w = await worker(), c = orderChat('in progress', 0, 2)
  await sellerSays(c, 'Cheppandi')
  await buyerSays(c, 'Inka entha kattali andi?')
  const { rows: [o] } = await owner.query('select (total_paise - paid_paise - cash_paise)::int / 100 balance from orders o join chats c on c.order_id = o.id where c.id = $1', [c.chatId])
  const d = await draftFor(c)
  assert.equal(d.status, 'ready')
  assert.match(d.body, new RegExp(`(?:Mee|Inka|Check chesanu andi,).*₹${o.balance.toLocaleString('en-IN')}.* (?:andi|undi)\\.$`))
  await sellerSays(c, d.body, d.id)
  await call('DELETE', `/api/studio/${c.storeId}/answers/delivery`, undefined, seller())
  await buyerSays(c, 'Do you deliver at home?')
  const missing = await draftFor(c)
  assert.deepEqual([missing.status, missing.reason, missing.note], ['needs_seller', 'UNKNOWN_FACT', 'delivery'])
  await w.kill()
})

test('a bakery, a salon and a freelancer each get drafts from their own order', async () => {
  await useModel('topics-v4')
  const w = await worker()
  for (const [shop, state, want] of [[3, 'confirmed', /baking not started yet.*ready by/], [4, 'confirmed', /appointment is on .*3:30 pm/], [5, 'confirmed', /work not started yet.*ready by/]] as const) {
    const d = await draftFor(orderChat(state, shop))
    assert.equal(d.status, 'ready'); assert.match(d.body, want)
  }
  await w.kill()
})

test('switching the model changes the very next draft, with no restart', async () => {
  const w = await worker(), c = orderChat('in progress')
  await buyerSays(c, 'balance?')
  await useModel('fake-llm'); assert.equal((await draftFor(c)).model_id, 'fake-llm')
  await useModel('templates-v1'); assert.equal((await draftFor(c)).model_id, 'templates-v1')
  await w.kill()
})

test('a misbehaving model never reaches the seller', async () => {
  await useModel('fake-llm')
  const w = await worker(), c = orderChat('in progress', 0, 1)
  await sellerSays(c, 'Yes, tell me')                            // answers the demo message, so only the next one counts
  await buyerSays(c, 'balance? call me on 98765 43210, flat 402, Lotus Towers')
  for (const [answer, status, reason] of [
    [say('Balance is ₹1'), 'blocked', 'OWN_NUMBER'], [say('Ready tomorrow'), 'blocked', 'OWN_DATE'], [say('Use {{secret}}'), 'needs_seller', 'UNKNOWN_FACT'],
    ['not json', 'failed', 'BAD_MODEL_ANSWER'], [JSON.stringify({ action: 'send_now', reply: 'x', note: '' }), 'failed', 'BAD_MODEL_ANSWER'],
  ] as const) {
    fakeAnswer = () => answer
    const d = await draftFor(c)
    assert.deepEqual([d.status, d.reason, d.body], [status, reason, null])
  }
  assert.ok(fakeCalls.length === 5 && !fakeCalls.some(b => /98765|Lotus|₹/.test(b)), 'private details and values must not reach the model')
  fakeCalls = []
  await buyerSays(c, 'I want a refund')
  assert.equal((await draftFor(c)).status, 'needs_seller')
  assert.equal(fakeCalls.length, 0, 'refunds never go to the model')
  await w.kill()
})

test('a new message during a draft throws the draft away', async () => {
  await useModel('fake-llm')
  const w = await worker(), c = orderChat('confirmed')
  await sellerSays(c, 'Yes, tell me')
  for (let i = 0; i < 5; i++) {
    let release = () => {}
    const held = new Promise<void>(ok => { release = ok })
    fakeAnswer = async () => { await held; return say('Balance is {{balance}}.') }
    await buyerSays(c, 'balance?')
    const before = fakeCalls.length, result = draftFor(c)
    await until('model to start', () => fakeCalls.length > before)
    await buyerSays(c, 'and the timings?')
    release()
    const d = await result
    assert.deepEqual([d.status, d.body], ['stale', null])
  }
  await w.kill()
})

test('when the seller changes something, no old fact can be sent', async () => {
  await useModel('fake-llm')
  const w = await worker(), c = orderChat('in progress', 0, 2), kavya = watch(studio(c, 'events'), seller())
  await kavya.ready
  await sellerSays(c, 'Yes, tell me'); await buyerSays(c, 'when and how much?')
  fakeAnswer = () => say('Ready by {{ready_date}}, balance {{balance}}. {{answer_timings}}')
  const answers = `/api/studio/${c.storeId}/answers/timings`
  const changes: [string, () => Promise<unknown>][] = [
    ['ready date moved', () => owner.query(`update orders set due_at = due_at + interval '3 days' where id = (select order_id from chats where id = $1)`, [c.chatId])],
    ['cash recorded', () => owner.query('update orders set cash_paise = 10000 where id = (select order_id from chats where id = $1)', [c.chatId])],
    ['saved answer edited', () => call('PUT', answers, { body: 'We are open 10 AM to 6 PM.' }, seller())],
    ['saved answer deleted', () => call('DELETE', answers, undefined, seller())],
  ]
  for (const [what, change] of changes) {
    const old = await draftFor(c)
    assert.equal(old.status, 'ready', what)
    await change()                                               // after the draft was shown
    await until(`${what}: screen is told`, () => (kavya.drafts.at(-1) as any)?.reason === 'FACTS_CHANGED')
    assert.equal((await sellerSays(c, old.body, old.id)).data.code, 'DRAFT_OUT_OF_DATE', what)
  }
  assert.deepEqual([(await draftFor(c)).reason], ['UNKNOWN_FACT'], 'a deleted answer is no longer a fact')

  let release = () => {}                                         // and a change while the AI is still writing
  const held = new Promise<void>(ok => { release = ok }), before = fakeCalls.length
  fakeAnswer = async () => { await held; return say('Balance is {{balance}}.') }
  const result = draftFor(c)
  await until('model to start', () => fakeCalls.length > before)
  await owner.query('update orders set cash_paise = 20000 where id = (select order_id from chats where id = $1)', [c.chatId])
  release()
  const d = await result
  assert.deepEqual([d.status, d.reason, d.body], ['stale', 'FACTS_CHANGED', null])
  kavya.stop(); await w.kill()
})

test('a worker killed in the middle: another one finishes the draft', async () => {
  await useModel('fake-llm')
  const c = orderChat('confirmed')
  await sellerSays(c, 'Yes, tell me')
  await buyerSays(c, 'balance?')
  fakeAnswer = () => new Promise(() => {})                       // hangs for ever
  const first = await worker({ LEASE_SECONDS: '1' }), result = draftFor(c)
  await until('model to start', () => fakeCalls.length === 1)
  await first.kill()
  fakeAnswer = () => say('Balance is {{balance}}.')
  const second = await worker({ LEASE_SECONDS: '5' }), d = await result
  assert.deepEqual([d.status, d.attempts], ['ready', 2])
  await second.kill()
})

test('model switched off or too slow: chat still works and the seller is told', async () => {
  await useModel('fake-llm')
  const c = orderChat('confirmed')
  await sellerSays(c, 'Yes, tell me')
  await buyerSays(c, 'balance?')
  let w = await worker({ MODEL_URL: 'http://127.0.0.1:9' })
  let d = await draftFor(c)
  assert.deepEqual([d.status, d.reason], ['failed', 'MODEL_OFF'])
  assert.equal((await sellerSays(c, 'I will check and tell you')).status, 201)
  await w.kill()
  await buyerSays(c, 'balance?')
  fakeAnswer = () => new Promise(() => {})
  w = await worker({ MODEL_TIMEOUT_MS: '300' })
  d = await draftFor(c)
  assert.deepEqual([d.status, d.reason], ['failed', 'MODEL_SLOW'])
  await w.kill()
})

test('a boutique cannot reach another boutique by any address', async () => {
  const mine = demo.sellers[0]!, theirs = orderChat('in progress', 1), body = { clientId: randomUUID(), body: 'hi' }
  const d = (await owner.query('insert into ai_drafts (store_id, chat_id, status) values ($1, $2, $3) returning id', [theirs.storeId, theirs.chatId, 'failed'])).rows[0].id
  for (const storeId of [theirs.storeId, mine.storeId]) {        // their address, then mine with their chat
    const chat = `/api/studio/${storeId}/chats/${theirs.chatId}`
    for (const [method, path, data] of [['GET', `${chat}/events`], ['POST', `${chat}/messages`, body], ['POST', `${chat}/drafts`, {}], ['POST', `${chat}/drafts/${d}/report`, { report: 'other' }]] as const) {
      const r = await call(method, path, data, seller(0))
      assert.ok([403, 404].includes(r.status), `${method} ${path}: ${r.status}`)
      assert.equal((await call(method, path, data)).status, 401)
    }
  }
  assert.equal((await call('GET', `/api/studio/${theirs.storeId}/chats`, undefined, seller(0))).status, 403)
  assert.equal((await call('PUT', `/api/studio/${theirs.storeId}/answers/timings`, { body: 'x' }, seller(0))).status, 403)
  const own = orderChat('in progress')
  assert.equal((await call('POST', studio(own, `drafts/${d}/report`), { report: 'other' }, seller(0))).status, 404)
  const { data } = await call('GET', `/api/studio/${mine.storeId}/chats`, undefined, seller(0))
  const { rows } = await owner.query('select distinct store_id from chats where id = any($1)', [data.map((x: any) => x.chatId)])
  assert.deepEqual(rows, [{ store_id: mine.storeId }])
})

test('the server refuses to start with a login that can read every shop', async () => {
  const { requireWall } = await import('../src/db.ts')
  await requireWall()
  await assert.rejects(requireWall(owner as never), /SHOPS_NOT_SEPARATED/)
})

test('a seller who loses access is cut off while watching', async () => {
  const c = orderChat('in progress', 2), s = watch(studio(c, 'events'), seller(2))
  await s.ready; await until('history', () => s.messages.length > 0)
  await owner.query('delete from store_members where store_id = $1', [c.storeId])
  await buyerSays(c, 'after removal')
  await sleep(300)
  assert.ok(!s.raw.text.includes('after removal'))
  s.stop()
})

test('bad input is refused with a clear code', async () => {
  const c = orderChat('ready'), path = `/api/chat/${c.token}/messages`, clientId = randomUUID()
  for (const [body, status] of [[{ clientId, body: '' }, 400], [{ clientId, body: 'x'.repeat(2001) }, 400], [{ clientId: 'x', body: 'hi' }, 400], [{ clientId, body: 'a\0b' }, 400],
    [{ clientId, body: 'x'.repeat(20_000) }, 413], [[], 400]] as const) assert.equal((await call('POST', path, body)).status, status)
  assert.equal((await fetch(base + path, { method: 'POST', body: '{}' })).status, 415)
  assert.equal((await call('POST', '/api/chat/wrong/messages', { clientId, body: 'hi' })).status, 404)
  assert.equal((await call('GET', '/demo')).status, 404, 'demo page is off unless asked for')
})

test('there is one plan, with no monthly limit on drafts', async () => {
  const c = orderChat('in progress', 1)
  await owner.query(`insert into usage_counters values ($1, date_trunc('month', now() at time zone 'Asia/Kolkata')::date, 'ai_drafts', 5000)`, [c.storeId])
  assert.equal((await askDraft(c)).status, 202)
})

test('a chat is deleted 14 days after its order ends', async () => {
  const c = orderChat('completed')
  await owner.query(`update chats set delete_after = delete_after - interval '14 days 1 minute' where id = $1`, [c.chatId])
  const w = await worker()                                       // cleans up when it starts
  const left = async () => (await owner.query('select from messages where chat_id = $1', [c.chatId])).rowCount
  for (let i = 0; i < 100 && await left(); i++) await sleep(100)
  assert.equal(await left(), 0)
  assert.equal((await buyerSays(c, 'hello')).status, 404)
  await w.kill()
})

const inboxOf = async (shop: number) => (await call('GET', `/api/studio/${demo.sellers[shop]!.storeId}/chats`, undefined, seller(shop))).data as any[]

test('replies prepare themselves, and many are approved together', async t => {
  await useModel('topics-v4')
  const w = await worker({ AUTO_DRAFTS: '1' }), shops = [3, 4, 5], began = performance.now()
  for (const shop of shops) for (let i = 0; (await inboxOf(shop)).some(c => c.group === 'preparing'); i++) { assert.ok(i < 100, 'still preparing'); await sleep(100) }
  t.diagnostic(`all waiting chats prepared in ${((performance.now() - began) / 1000).toFixed(1)} s`)
  for (const shop of shops) {
    const list = await inboxOf(shop), ready = list.filter(c => c.group === 'ready'), hard = list.filter(c => c.group === 'needs_you')
    assert.ok(ready.length >= 6 && hard.length >= 1, `${demo.sellers[shop]!.name}: ${ready.length} ready, ${hard.length} for the seller`)
    assert.ok(hard.every(c => !c.draft && c.why), 'a hard one has a reason and no ready text')
    const ids = ready.map(c => c.draft.id), send = (body: unknown, who = shop) => call('POST', `/api/studio/${demo.sellers[shop]!.storeId}/drafts/send`, body, seller(who))
    assert.equal((await send({ draftIds: ids }, 0)).status, 403, 'only this shop')
    assert.equal((await send({ draftIds: ['x'] })).status, 400)
    const both = await Promise.all([send({ draftIds: ids }), send({ draftIds: ids })])                   // a double tap
    assert.ok(both.every(r => r.data.every((d: any) => d.sent)), JSON.stringify(both.map(b => b.data)))
    const { rows } = await owner.query(`select count(*)::int n from messages where sender = 'seller' and chat_id = any($1)`, [ready.map(c => c.chatId)])
    assert.equal(rows[0].n, ready.length, 'one message each')
    assert.ok((await inboxOf(shop)).every(c => c.group !== 'ready'))
  }
  await w.kill()
})

test('a reply that is no longer true is not sent, and a new one is prepared', async () => {
  const w = await worker({ AUTO_DRAFTS: '1' }), c = orderChat('in progress', 3), send = async (id: string) => (await call('POST', `/api/studio/${c.storeId}/drafts/send`, { draftIds: [id] }, seller(3))).data[0]
  const ready = async () => { for (let i = 0; i < 200; i++) { const r = (await inboxOf(3)).find(x => x.chatId === c.chatId); if (r.group === 'ready') return r.draft; await sleep(50) } assert.fail('never ready') }
  await buyerSays(c, 'How much is the butterscotch cake?')
  const old = await ready()
  assert.match(old.body, /₹1,200 for 1 kg/)
  await owner.query(`update offering_variants set price_paise = 130000 where store_id = $1 and label = '1 kg' and price_paise = 120000`, [c.storeId])
  assert.deepEqual(await send(old.id), { draftId: old.id, sent: false, reason: 'CHANGED' })
  const now = await ready()
  assert.match(now.body, /₹1,300 for 1 kg/)
  await owner.query(`update ai_drafts set finished_at = now() - interval '5 hours' where id = $1`, [now.id])
  assert.equal((await send(now.id)).sent, true, 'an old draft that is still true can be sent')
  await w.kill()
})

test('a missing detail is listed once, and filling it lets the AI answer', async () => {
  const w = await worker(), c = orderChat('confirmed', 4), store = demo.sellers[4]!.storeId, missing = async () => (await call('GET', `/api/studio/${store}/missing`, undefined, seller(4))).data
  const { saved, ...left } = await missing()
  assert.deepEqual(left, { answers: [], items: [] }); assert.ok(saved.some((a: { topic: string; body: string }) => a.topic === 'timings' && a.body.includes('Tuesday')), 'saved answers are listed, so the seller can edit them')
  const { rows: [item] } = await owner.query(`update offerings set attributes = attributes - 'lasts_for' where store_id = $1 and title = 'Lash extensions' returning id`, [store])
  assert.deepEqual((await missing()).items, [{ id: item.id, title: 'Lash extensions', missing: [{ key: 'lasts_for', label: 'How long it lasts' }] }])
  await buyerSays(c, 'How long will the lash extensions last?')
  assert.equal((await draftFor(c)).status, 'needs_seller')
  const path = `/api/studio/${store}/items/${item.id}`
  assert.equal((await call('PUT', `${path}/lasts_for`, { value: '4 weeks' }, seller(3))).status, 403)
  for (const bad of ['skin_note', '__proto__', 'x', '%3Cb%3E']) assert.equal((await call('PUT', `${path}/${bad}`, { value: 'x' }, seller(4))).status, 400, bad)
  // A detail no shop type asks for. The seller names it, and the AI answers from it with no training.
  assert.equal((await call('PUT', `${path}/glue_brand`, { value: 'Sensitive glue from Korea' }, seller(4))).status, 200)
  assert.equal((await call('PUT', `/api/studio/${store}/items/${randomUUID()}/lasts_for`, { value: 'x' }, seller(4))).status, 404)
  assert.equal((await call('PUT', `${path}/lasts_for`, { value: '4 weeks' }, seller(4))).status, 200)
  assert.match((await draftFor(c)).body, /4 weeks/)
  const other = orderChat('in progress', 4)
  await buyerSays(other, 'Which glue do you use for the lash extensions?')
  assert.match((await draftFor(other)).body, /glue brand: Sensitive glue from Korea/)
  await w.kill()
})

test('private details are never even loaded for the AI', async () => {
  const { readContext } = await import('../src/modules/ai/facts.ts'), { withStore } = await import('../src/db.ts')
  const phones = (await owner.query('select phone from customers')).rows.map(r => r.phone)
  let read = 0
  for (const c of demo.chats) {
    const context = await withStore(c.storeId, db => readContext(db, c.chatId))
    if (!context) continue                                       // deleted by an earlier test
    read++
    const all = JSON.stringify(context.facts)
    for (const bad of [...phones, 'Sensitive eyes', 'cannot have nuts', 'bust', 'Demo Street', '@example.test']) assert.ok(!all.includes(bad), bad)
    const other = await withStore(demo.sellers.find(s => s.storeId !== c.storeId)!.storeId, db => readContext(db, c.chatId))
    assert.equal(other, undefined, 'another shop cannot load this chat')
  }
  assert.ok(read > 150)
})

test('a script that floods a chat is stopped', async () => {
  const c = demo.chats.filter(x => x.token.startsWith('demo-quote'))[60]!
  const codes = await Promise.all(Array.from({ length: 160 }, (_, i) => buyerSays(c, `flood ${i}`).then(r => r.status)))
  assert.ok(codes.includes(429) && codes.filter(x => x === 201).length <= 150, 'a few may pass at the same moment')
  assert.equal((await sellerSays(c, 'Please wait')).status, 201, 'the seller is not limited')
})
