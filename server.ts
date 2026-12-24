import { existsSync, readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { ask, decide, openAssistant } from './src/modules/assistant/index.ts'
import { AppError, listen, log, pool, requireWall, withStore } from './src/db.ts'
import { deleteAnswer, latestDraft, missingDetails, reportDraft, requestDraft, saveAnswer, saveItemDetail, sendReady } from './src/modules/ai/index.ts'
import { isUuid } from './src/modules/chat/index.ts'
import { Cookie, File_, findRoute, Go } from './src/routes.ts'
import { publicShop } from './src/modules/shop/index.ts'
import { PRETEND_FILE, proveAddress, whatsappNews } from './src/modules/notify/index.ts'
import { type Access, buyerAccess, inbox, messageNews, messagesAfter, sellerAccess, sellerMember, sellerStore, send } from './src/modules/chat/index.ts'

const DEMO = process.env.DEMO === '1' && process.env.NODE_ENV !== 'production'
/** Rules the database itself refuses to break, and what the screen is told. */
const FROM_DATABASE: Record<string, number> = { CHAT_NOT_FOUND: 404, DRAFT_OUT_OF_DATE: 409, CAPACITY_FULL: 409, OUT_OF_STOCK: 409, MEASUREMENTS_NOT_CONFIRMED: 409, FABRIC_NOT_RECEIVED: 409, BAD_ORDER_STEP: 409, PRICE_CHANGE_CLOSED: 409, QUOTE_FROZEN: 409, NOTHING_TO_DECIDE: 409, REPLY_TIME_OVER: 409, CHANNEL_OFF: 409, TOO_LONG_FOR_INSTAGRAM: 409 }

/** Who is calling, for the limits. shortcut: trusts the last address added by our own front door, so set BEHIND_PROXY only on AWS. */
const address = (req: IncomingMessage) => (process.env.BEHIND_PROXY === '1' ? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim() : '') || req.socket.remoteAddress || 'unknown'
/** The demo signs in whoever opens it, so it stays on this PC. A tunnel, needed for Meta's news, shows only the buyers' pages. */
const fromThisPc = (req: IncomingMessage) => /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(req.headers.host ?? '') && !req.headers['x-forwarded-for']
const cookie = (req: IncomingMessage) => /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]
const HEADERS = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff' }

function reply(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json' }).end(JSON.stringify(data))
}

async function readBody(req: IncomingMessage, most = 16_384): Promise<Buffer> {
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req) {
    if ((size += part.length) > most) throw new AppError('TOO_BIG', 413)
    parts.push(part)
  }
  return Buffer.concat(parts)
}
async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  // Other websites cannot send this type with a seller's cookie, which stops forged requests.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new AppError('JSON_ONLY', 415)
  const body = await readBody(req)
  try {
    const data = JSON.parse(body.toString() || '{}')
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch { /* falls through */ }
  throw new AppError('BAD_JSON', 400)
}

// ───────── live updates ─────────
const watching = new Map<string, Set<() => void>>()
const wakeAll = () => { for (const set of watching.values()) for (const pump of set) pump() }

/** Keeps a line open to one screen and sends what it has not seen yet. Asks for permission again every time. */
async function stream(req: IncomingMessage, res: ServerResponse, url: URL, authorise: () => Promise<Access>) {
  const { chatId } = await authorise()
  let lastNews = ''
  let seen = Number(req.headers['last-event-id'] ?? url.searchParams.get('after') ?? 0)
  if (!Number.isInteger(seen) || seen < 0 || seen > 2 ** 31 - 1) seen = 0
  let busy = false, again = false, lastDraft = 'null'

  const pump = async () => {
    if (busy) { again = true; return }
    busy = true
    try {
      do {
        again = false
        const who = await authorise()
        const [messages, draft, news] = await withStore(who.storeId, async db =>
          [await messagesAfter(db, who, seen), who.side === 'seller' ? await latestDraft(db, chatId) : null, JSON.stringify(await messageNews(db, who))] as const)
        for (const m of messages) { res.write(`id: ${m.seq}\nevent: message\ndata: ${JSON.stringify(m)}\n\n`); seen = m.seq }
        // Seen on the buyer's screen, so WhatsApp stays quiet.
        if (who.side === 'buyer' && messages.some(m => m.sender === 'seller')) await withStore(who.storeId, db => db.query('update chats set buyer_seen_seq = $2 where id = $1 and buyer_seen_seq < $2', [chatId, seen]))
        // Taken back, delivered or refused after it was shown.
        if (news !== lastNews) { res.write(`event: news\ndata: ${news}\n\n`); lastNews = news }
        const now = JSON.stringify(draft)
        if (now !== lastDraft) { res.write(`event: draft\ndata: ${now}\n\n`); lastDraft = now }
        if (messages.length === 200) again = true
        if (res.writableLength > 1_000_000) res.destroy()      // too slow. The screen reconnects and catches up
      } while (again && !res.destroyed)
    } catch (err) {
      if (!(err instanceof AppError)) log('stream_error', { code: (err as { code?: string }).code })
      res.end()                                                // the screen reconnects by itself
    } finally { busy = false }
  }

  res.writeHead(200, { ...HEADERS, 'content-type': 'text/event-stream', 'x-accel-buffering': 'no' })
  res.write('retry: 1000\n\n')
  const set = watching.get(chatId) ?? new Set()
  watching.set(chatId, set.add(pump))
  const beat = setInterval(() => { res.write(': still here\n\n'); pump() }, 25_000)
  res.on('close', () => { clearInterval(beat); set.delete(pump); if (!set.size && watching.get(chatId) === set) watching.delete(chatId) })
  await pump()
}

// ───────── screens ─────────
const TYPES: Record<string, string> = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', json: 'application/manifest+json', ttf: 'font/ttf' }
/** Only our own files may run or be loaded, so a script hidden in someone's words has nowhere to go. */
const STRICT = { 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self'; font-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'", 'permissions-policy': 'camera=(), microphone=(), geolocation=()' }
const html = (t: string) => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
/** Every screen is one small page that loads its own script. The script asks the same addresses as the tests do. */
async function screen(address: string, path: string[]): Promise<{ head: Record<string, string>; body: string | Buffer } | undefined> {
  const file = /^\/app\/([a-z]+\.(js|css|svg|json|ttf))$/.exec(address)
  // shortcut: asked again on every visit. Behind CloudFront, give the files names that change with their content and keep them for a year.
  if (file) return existsSync(`web/${file[1]}`) ? { head: { ...HEADERS, 'cache-control': file[2] === 'ttf' ? 'public, max-age=31536000, immutable' : 'no-cache', 'content-type': TYPES[file[2]!]! }, body: readFileSync(`web/${file[1]}`) } : undefined
  const first = path[0]!, script = first.startsWith('@') || ['', 'o', 'q', 'c', 'orders', 'delete-data'].includes(first) ? 'buyer' : first === 'studio' ? 'studio' : first === 'admin' ? 'admin' : DEMO && first === 'phone' ? 'phone' : undefined
  if (!script) return
  let title = 'TheZeroApp', about = 'Your shop link, chats, orders and payments in one place.'
  // Instagram and WhatsApp show this name when someone shares the link.
  if (first.startsWith('@')) { const s = await publicShop(decodeURIComponent(first).slice(1)).catch(() => undefined); if (s) { title = s.name; about = `Order from ${s.name}, ${s.area}, ${s.city}.` } }
  return { head: { ...HEADERS, ...STRICT, 'content-type': 'text/html; charset=utf-8' }, body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${html(title)}</title><meta name="description" content="${html(about)}"><meta property="og:title" content="${html(title)}"><meta property="og:description" content="${html(about)}"><meta name="theme-color" content="#feeaff"><link rel="icon" href="/app/icon.svg"><link rel="manifest" href="/app/manifest.json"><link rel="preload" href="/app/manrope.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/app/app.css"><script type="module" src="/app/${script}.js"></script></head><body><div id="app"></div><noscript>Please turn on JavaScript to use TheZeroApp.</noscript></body></html>` }
}

// ───────── addresses ─────────
async function route(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://local')
  const path = url.pathname.split('/').slice(1), is = (method: string, ...rest: string[]) => req.method === method && path.slice(-rest.length).join('/') === rest.join('/')
  // Meta sends the seller back to the public address, but the demo's studio lives on this PC.
  if (DEMO && !fromThisPc(req) && url.pathname === '/api/meta/back') return void res.writeHead(302, { ...HEADERS, location: `http://localhost:${req.socket.localPort}${url.pathname}${url.search}` }).end()
  if (DEMO && !fromThisPc(req) && !/^\/(?:app\/[^/]+|@[^/]+(?:\/.*)?|[oqc]\/.+|orders|delete-data|health|api\/(?:meta|whatsapp|shop-types|photos\/.+|shops\/.+|orders\/.+|quotes\/.+|chat\/.+))$/.test(url.pathname)) throw new AppError('NOT_FOUND', 404)
  if (url.pathname === '/health') { await pool.query('select 1'); return reply(res, 200, { ok: true }) }

  if (url.pathname === '/api/whatsapp') {
    if (req.method === 'GET') return void res.writeHead(200, { ...HEADERS, 'content-type': 'text/plain' }).end(proveAddress(url))
    if (req.method === 'POST') { await whatsappNews(await readBody(req, 1_000_000), String(req.headers['x-hub-signature-256'] ?? '')); return reply(res, 200, { ok: true }) }
  }

  if (path[0] === 'api' && path[1] === 'chat' && path.length === 4) {
    const who = () => buyerAccess(path[2]!)
    if (is('GET', 'events')) return stream(req, res, url, who)
    if (is('POST', 'messages')) { const w = await who(); return reply(res, 201, await send(w, { ...await readJson(req), draftId: undefined })) }
  }

  if (path[0] === 'api' && path[1] === 'studio' && path[2]) {
    const session = cookie(req), storeId = path[2]
    if (is('GET', 'chats') && path.length === 4) return reply(res, 200, await inbox(await sellerStore(session, storeId)))
    if (is('GET', 'missing') && path.length === 4) return reply(res, 200, await missingDetails(await sellerStore(session, storeId)))
    if (is('POST', 'drafts', 'send') && path.length === 5) { const store = await sellerStore(session, storeId); return reply(res, 200, await sendReady(store, (await readJson(req)).draftIds)) }
    if (path[3] === 'assistant') {
      const who = await sellerMember(session, storeId), step = path[6]
      if (is('GET', 'assistant') && path.length === 4) return reply(res, 200, await openAssistant(who))
      if (is('POST', 'assistant') && path.length === 4) return reply(res, 200, await ask(who, await readJson(req)))
      if (req.method === 'POST' && path[4] === 'actions' && path.length === 7 && (step === 'confirm' || step === 'cancel' || step === 'undo')) { await readJson(req); return reply(res, 200, await decide(who, path[5]!, step)) }
    }
    if (req.method === 'PUT' && path[3] === 'items' && path.length === 6) {
      const store = await sellerStore(session, storeId, 'edit_shop')
      await saveItemDetail(store, path[4]!, path[5]!, (await readJson(req)).value)
      return reply(res, 200, { ok: true })
    }
    if (req.method === 'DELETE' && path[3] === 'answers' && path[4] && path.length === 5) {
      if (req.headers['sec-fetch-site'] === 'cross-site') throw new AppError('NOT_YOUR_STORE', 403)
      await deleteAnswer(await sellerStore(session, storeId, 'edit_shop'), path[4])
      return reply(res, 200, { ok: true })
    }
    if (req.method === 'PUT' && path[3] === 'answers' && path[4] && path.length === 5) {
      const store = await sellerStore(session, storeId, 'edit_shop')
      await saveAnswer(store, path[4], (await readJson(req)).body)
      return reply(res, 200, { ok: true })
    }
    if (path[3] === 'chats' && path[4]) {
      const who = () => sellerAccess(session, storeId, path[4]!)
      if (path.length === 6 && is('GET', 'events')) return stream(req, res, url, who)
      if (path.length === 6 && is('POST', 'messages')) { const w = await who(); return reply(res, 201, await send(w, await readJson(req))) }
      if (path.length === 6 && is('POST', 'drafts')) { const w = await who(); await readJson(req); return reply(res, 202, await requestDraft(w)) }
      if (path.length === 8 && path[5] === 'drafts' && is('POST', 'report')) {
        const w = await who()
        await reportDraft(w, path[6]!, (await readJson(req)).report)
        return reply(res, 200, { ok: true })
      }
    }
  }

  const found = findRoute(req.method ?? '', path)
  if (found) {
    let words: string[]
    try { words = found.given.map(decodeURIComponent) } catch { throw new AppError('NOT_FOUND', 404) }
    const word = (n: number) => words[n]!, id = (n: number) => { if (!isUuid(words[n])) throw new AppError('NOT_FOUND', 404); return words[n]!.toLowerCase() }
    const out = await found.run({ url, req, session: cookie(req), ip: address(req), word, id, json: () => readJson(req), bytes: most => readBody(req, most) })
    if (out instanceof File_) return void res.writeHead(200, { ...HEADERS, 'content-type': out.type, 'cache-control': out.cache, ...(out.name ? { 'content-disposition': `attachment; filename="${out.name}"` } : {}) }).end(out.body)
    if (out instanceof Go) return void res.writeHead(302, { ...HEADERS, location: out.to }).end()
    if (out instanceof Cookie) { res.setHeader('set-cookie', `session=${out.session}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${out.session ? 2_592_000 : 0}${DEMO || process.env.NODE_ENV !== 'production' ? '' : '; Secure'}`); return reply(res, 200, { ok: true }) }
    return reply(res, 200, out ?? { ok: true })
  }

  if (DEMO && req.method === 'GET' && url.pathname === '/demo') {
    const demo = JSON.parse(readFileSync('.local/demo.json', 'utf8')), seller = demo.sellers[Number(url.searchParams.get('shop') ?? 0)]
    if (!seller) throw new AppError('NOT_FOUND', 404)
    const chats = demo.chats.filter((c: { storeId: string }) => c.storeId === seller.storeId)
    res.writeHead(200, { ...HEADERS, 'content-type': 'text/html; charset=utf-8', 'set-cookie': `session=${seller.session}; HttpOnly; SameSite=Lax; Path=/` })
    return void res.end(readFileSync('test/playground.html', 'utf8').replace('/*DATA*/{}', () => JSON.stringify({ chats, shops: demo.sellers.map((s: { name: string; type: string }) => `${s.name} (${s.type})`), shop: demo.sellers.indexOf(seller) }).replaceAll('<', '\\u003c')))
  }
  if (DEMO && req.method === 'GET' && url.pathname === '/demo/whatsapp') return reply(res, 200, existsSync(PRETEND_FILE) ? readFileSync(PRETEND_FILE, 'utf8').trim().split('\n').slice(-8).reverse().map(l => JSON.parse(l)) : [])
  if (req.method === 'GET') { const page = await screen(url.pathname, path); if (page) return void res.writeHead(200, page.head).end(page.body) }
  throw new AppError('NOT_FOUND', 404)
}

export async function start(port: number) {
  await requireWall()
  const stopListening = await listen('chat', id => { for (const pump of watching.get(id) ?? []) pump() }, wakeAll)
  const server = createServer((req, res) => {
    route(req, res).catch(err => {
      const code = err instanceof AppError ? err.message : String(err?.message).split(' ')[0]!, status = err instanceof AppError ? err.status : FROM_DATABASE[code]
      if (!status) log('server_error', { code: err?.code, name: err?.name, ...(DEMO ? { message: err?.message, where: String(err?.stack).split('\n').find(l => /pv2|src/.test(l))?.trim() } : {}) })
      if (res.headersSent) return void res.end()
      if (!req.complete) res.setHeader('connection', 'close')
      reply(res, status ?? 500, { ...(err instanceof AppError ? err.data : {}), code: status ? code : 'SOMETHING_BROKE' })
    })
  })
  // shortcut: only this PC can connect. AWS will put CloudFront in front.
  await new Promise<void>((ok, bad) => { server.once('error', bad); server.listen(port, '127.0.0.1', ok) })
  return {
    port: (server.address() as AddressInfo).port,
    close: async () => { await stopListening(); server.closeAllConnections(); await new Promise(done => server.close(done)) },
  }
}

if (import.meta.main) {
  const { port } = await start(Number(process.env.PORT ?? 8787))
  log('server_started', { port, demo: DEMO })
}
