import { existsSync, readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { ask, decide, openAssistant } from './src/modules/assistant/index.ts'
import { AppError, listen, log, pool, requireWall, withStore } from './src/db.ts'
import { deleteAnswer, latestDraft, missingDetails, reportDraft, requestDraft, saveAnswer, saveItemDetail, sendReady } from './src/modules/ai/index.ts'
import { proveAddress, whatsappNews } from './src/modules/notify/index.ts'
import { type Access, buyerAccess, inbox, messagesAfter, sellerAccess, sellerMember, sellerStore, send } from './src/modules/chat/index.ts'

const DEMO = process.env.DEMO === '1' && process.env.NODE_ENV !== 'production'
const FROM_DATABASE: Record<string, number> = { CHAT_NOT_FOUND: 404, DRAFT_OUT_OF_DATE: 409 }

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
        const [messages, draft] = await withStore(who.storeId, async db =>
          [await messagesAfter(db, chatId, seen), who.side === 'seller' ? await latestDraft(db, chatId) : null] as const)
        for (const m of messages) { res.write(`id: ${m.seq}\nevent: message\ndata: ${JSON.stringify(m)}\n\n`); seen = m.seq }
        // Seen on the buyer's screen, so WhatsApp stays quiet.
        if (who.side === 'buyer' && messages.some(m => m.sender === 'seller')) await withStore(who.storeId, db => db.query('update chats set buyer_seen_seq = $2 where id = $1 and buyer_seen_seq < $2', [chatId, seen]))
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

// ───────── addresses ─────────
async function route(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://local')
  const path = url.pathname.split('/').slice(1), is = (method: string, ...rest: string[]) => req.method === method && path.slice(-rest.length).join('/') === rest.join('/')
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

  if (DEMO && req.method === 'GET' && url.pathname === '/demo') {
    const demo = JSON.parse(readFileSync('.local/demo.json', 'utf8')), seller = demo.sellers[Number(url.searchParams.get('shop') ?? 0)]
    if (!seller) throw new AppError('NOT_FOUND', 404)
    const chats = demo.chats.filter((c: { storeId: string }) => c.storeId === seller.storeId)
    res.writeHead(200, { ...HEADERS, 'content-type': 'text/html; charset=utf-8', 'set-cookie': `session=${seller.session}; HttpOnly; SameSite=Lax; Path=/` })
    return void res.end(readFileSync('test/playground.html', 'utf8').replace('/*DATA*/{}', () => JSON.stringify({ chats, shops: demo.sellers.map((s: { name: string; type: string }) => `${s.name} (${s.type})`), shop: demo.sellers.indexOf(seller) }).replaceAll('<', '\\u003c')))
  }
  if (DEMO && req.method === 'GET' && url.pathname === '/demo/whatsapp') return reply(res, 200, existsSync('.local/whatsapp.jsonl') ? readFileSync('.local/whatsapp.jsonl', 'utf8').trim().split('\n').slice(-8).reverse().map(l => JSON.parse(l)) : [])
  if (DEMO && req.method === 'GET' && path[0] === 'c' && path.length === 2) return void res.writeHead(200, { ...HEADERS, 'content-type': 'text/html; charset=utf-8' }).end(readFileSync('test/buyer.html'))
  throw new AppError('NOT_FOUND', 404)
}

export async function start(port: number) {
  await requireWall()
  const stopListening = await listen('chat', id => { for (const pump of watching.get(id) ?? []) pump() }, wakeAll)
  const server = createServer((req, res) => {
    route(req, res).catch(err => {
      const status = err instanceof AppError ? err.status : FROM_DATABASE[err?.message]
      if (!status) log('server_error', { code: err?.code, name: err?.name })
      if (res.headersSent) return void res.end()
      if (!req.complete) res.setHeader('connection', 'close')
      reply(res, status ?? 500, { code: status ? err.message : 'SOMETHING_BROKE' })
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
