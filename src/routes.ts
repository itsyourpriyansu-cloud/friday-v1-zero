// The list of addresses for buying, selling and running the site. Each line says who may use it and which module does the work.
// Live chat, AI drafts and the assistant are in server.ts.
import type { IncomingMessage } from 'node:http'
import { AppError, log, pool } from './db.ts'
import { type Body, int, uuid } from './input.ts'
import { limit } from './limit.ts'
import * as admin from './modules/admin/index.ts'
import * as usage from './modules/usage/index.ts'
import * as chat from './modules/chat/index.ts'
import { sellerMember } from './modules/chat/index.ts'
import * as channels from './modules/channels/index.ts'
import * as identity from './modules/identity/index.ts'
import { ownNumberNews, proveAddress } from './modules/notify/index.ts'
import * as orders from './modules/orders/index.ts'
import * as payments from './modules/payments/index.ts'
import * as quotes from './modules/quotes/index.ts'
import * as shop from './modules/shop/index.ts'
import * as tasks from './modules/tasks/index.ts'
import { type Action, allow, type Member } from './permissions.ts'
import { SHOP_TYPES } from './shop-types.ts'

export type Call = { url: URL; req: IncomingMessage; session: string | undefined; ip: string; id: (n: number) => string; word: (n: number) => string; json: () => Promise<Body>; bytes: (most: number) => Promise<Buffer> }
/** Plain data becomes JSON. These two are for everything else. */
export class File_ { readonly type: string; readonly body: Buffer | string; readonly cache: string; readonly name?: string
  constructor(type: string, body: Buffer | string, cache = 'no-store', name?: string) { this.type = type; this.body = body; this.cache = cache; this.name = name } }
/** Sends the browser to another page of ours. */
export class Go { readonly to: string; constructor(to: string) { this.to = to } }
export class Cookie { readonly session: string; constructor(session: string) { this.session = session } }

type Run = (c: Call) => unknown
const all: { method: string; parts: string[]; run: Run }[] = []
const on = (where: string, run: Run) => { const [method, path] = where.split(' ') as [string, string]; all.push({ method, parts: path.split('/').slice(1), run }) }
/** `:name` in an address stands for anything. Fixed words win, because they are listed first where both fit. */
export function findRoute(method: string, path: string[]) {
  const r = all.find(r => r.method === method && r.parts.length === path.length && r.parts.every((p, i) => p[0] === ':' || p === path[i]))
  return r && { run: r.run, given: path.filter((_, i) => r.parts[i]![0] === ':') }
}

// ───────── signing in ─────────
on('POST /api/login/code', async c => { await identity.askLogin(await c.json(), c.ip); return { ok: true } })
on('POST /api/login', async c => { limit(`login-ip:${c.ip}`, 60, 60); return new Cookie(await identity.login(await c.json())) })
on('POST /api/logout', async c => { await c.json(); await identity.logout(c.session); return new Cookie('') })
on('GET /api/me', c => identity.me(c.session))
on('POST /api/shops', async c => { const { id } = await identity.user(c.session); return shop.openShop(id, await c.json()) })

// ───────── anyone ─────────
// The kinds of shop, and what each one is asked. The setup and item screens are built from this.
on('GET /api/shop-types', () => SHOP_TYPES)
on('GET /api/shops/:handle', c => shop.shopPage(c.word(0)))
on('GET /api/shops/:handle/dates', c => shop.shopDates(c.word(0), c.url))
on('POST /api/shops/:handle/checkout', async c => orders.checkout(c.word(0), await c.json(), c.ip))
on('POST /api/shops/:handle/quotes', async c => quotes.askQuote(c.word(0), await c.json(), c.ip))
on('GET /api/shops/:handle/talk', async c => { const { name, channel, photos } = await quotes.talk(c.word(0), c.url.searchParams.get('from')); return { name: name?.split(' ')[0] ?? null, channel, photos } })
on('POST /api/shops/:handle/photos', async c => { photoOnly(c); limit(`photo-ip:${c.ip}`, 40, 60); const s = await shop.publicShop(c.word(0), true); return shop.savePhoto(s.id, 'brief', await c.bytes(shop.PHOTO_LIMIT)) })
on('GET /api/photos/:id', async c => photo(await shop.openPhoto(c.id(0))))
on('POST /api/orders/recover', async c => orders.recover(await c.json(), c.ip))

// Meta's news about Instagram, Facebook and WhatsApp talks. Only news signed with our secret is read. First Meta asks if this address is ours.
on('GET /api/meta', c => new File_('text/plain', proveAddress(c.url, process.env.META_VERIFY_TOKEN)))
on('POST /api/meta', async c => {
  const raw = await c.bytes(1_000_000)
  if (!channels.believed(raw, String(c.req.headers['x-hub-signature-256'] ?? ''))) throw new AppError('NOT_META', 401)
  let news: unknown
  try { news = JSON.parse(raw.toString()) } catch { throw new AppError('BAD_JSON', 400) }
  await channels.receive(news)
  await ownNumberNews(news)                                    // one Meta app may hold our alert number too
})
// A seller comes back from Meta's sign-in page. Whatever happened is said on the channels page.
on('GET /api/meta/back', async c => {
  const from = channels.readSignIn(c.url.searchParams.get('state'), c.session)
  if (!from) return new Go('/studio')
  const page = `/studio/${from.storeId}/more/channels`
  try {
    const who = await sellerMember(c.session, from.storeId); allow(who, 'edit_shop')
    await channels.finishSignIn(who, from.channel, c.url.searchParams.get('code'))
    return new Go(`${page}?connected=${from.channel}`)
  } catch (err) {
    log('connect_failed', { channel: from.channel, code: err instanceof AppError ? err.message : (err as Error).name, ...(err instanceof AppError ? err.data : {}) })
    return new Go(`${page}?problem=${err instanceof AppError ? err.message : 'SOMETHING_BROKE'}`)
  }
})

// ───────── a buyer with their private link ─────────
on('POST /api/chat/:link/photos', async c => { photoOnly(c); limit(`photo-ip:${c.ip}`, 40, 60); const w = await chat.buyerAccess(c.word(0)); return shop.savePhoto(w.storeId, 'chat', await c.bytes(shop.PHOTO_LIMIT)) })
on('GET /api/chat/:link/photos/:id', async c => { const w = await chat.buyerAccess(c.word(0)); return photo(await shop.openPhoto(c.id(1), w.storeId, await chat.chatPhotos(w))) })
on('GET /api/orders/:link', c => orders.orderPage(c.word(0)))
on('POST /api/orders/:link/pay', async c => { await c.json(); return orders.pay(c.word(0)) })
on('POST /api/orders/:link/check', async c => { await c.json(); return orders.checkPaid(c.word(0)) })
on('POST /api/orders/:link/claim-upi', async c => { const b = await orders.buyerOrder(c.word(0)); return payments.claimPaid(b.storeId, b.orderId, String((await c.json()).reference ?? '')) })
on('POST /api/orders/:link/cancel', async c => orders.buyerCancels(c.word(0), (await c.json()).reason))
on('POST /api/orders/:link/price', async c => orders.answerPrice(c.word(0), await c.json()))
on('POST /api/orders/:link/change', async c => orders.askChange(c.word(0), await c.json()))
on('POST /api/orders/:link/review', async c => orders.review(c.word(0), await c.json()))
on('GET /api/quotes/:link', c => quotes.quotePage(c.word(0)))
on('POST /api/quotes/:link/accept', async c => { limit(`checkout-ip:${c.ip}`, 60, 60); return quotes.acceptQuote(c.word(0), await c.json()) })
on('POST /api/quotes/:link/decline', async c => { await c.json(); return quotes.buyerDeclines(c.word(0)) })
on('POST /api/quotes/:link/ask-again', async c => quotes.askAgain(c.word(0), await c.json()))
for (const kind of ['orders', 'quotes']) {
  on(`GET /api/${kind}/:link/photos/:id`, async c => { const b = await orders.buyer(c.word(0)); return photo(await shop.openPhoto(c.id(1), b.storeId, await orders.orderPhotos(b))) })
  on(`POST /api/${kind}/:link/updates/code`, async c => { await c.json(); return orders.askUpdates(c.word(0), c.ip) })
  on(`POST /api/${kind}/:link/updates`, async c => orders.allowUpdates(c.word(0), (await c.json()).code))
}
on('POST /api/payments/news', async c => { await payments.bankNews(await c.bytes(100_000), c.req.headers); return { ok: true } })

// ───────── a seller, signed in ─────────
const seller = (where: string, may: Action, run: (who: Member, c: Call) => unknown) => on(where.replace(' ', ' /api/studio/:store/').replace(/\/$/, ''), async c => { const who = await sellerMember(c.session, c.word(0)); allow(who, may); return run(who, c) })
seller('GET home', 'see_orders', who => tasks.home(who))
seller('POST tasks', 'move_orders', async (who, c) => tasks.addTask(who, await c.json()))
seller('PUT tasks/:id', 'move_orders', async (who, c) => tasks.tickTask(who, c.id(1), await c.json()))
seller('DELETE tasks/:id', 'move_orders', (who, c) => { sameSite(c); return tasks.removeTask(who, c.id(1)) })
seller('GET chats/:id', 'reply', async (_, c) => chat.thread(await chat.sellerAccess(c.session, c.word(0), c.id(1))))
seller('PUT chats/:id/place', 'reply', async (_, c) => chat.setPlace(await chat.sellerAccess(c.session, c.word(0), c.id(1)), await c.json()))
seller('POST chats/:id/quote', 'handle_money', async (who, c) => quotes.quoteFromTalk(who, c.id(1), await c.json()))
seller('POST chats/:id/person', 'reply', async (who, c) => channels.linkPerson(who, c.id(1), await c.json()))
seller('GET comments', 'reply', (who, c) => channels.commentList(who, c.url.searchParams.get('show') === 'other' ? 'other' : 'waiting'))
seller('POST comments/:id/answer', 'reply', async (who, c) => channels.answerComment(who, c.id(1), await c.json()))
seller('POST comments/:id/skip', 'reply', async (who, c) => { await c.json(); return channels.skipComment(who, c.id(1)) })
seller('GET channels', 'edit_shop', who => channels.accounts(who))
seller('POST channels', 'edit_shop', async (who, c) => channels.connect(who, await c.json(), c.session))
seller('DELETE channels/:id', 'edit_shop', (who, c) => { sameSite(c); return channels.disconnect(who, c.id(1)) })
seller('GET numbers', 'see_money', who => channels.numbers(who))
seller('GET today', 'see_orders', who => orders.today(who))
seller('GET updates', 'see_orders', who => orders.updates(who))
seller('GET orders', 'see_orders', (who, c) => orders.orderList(who, c.url))
seller('GET orders/:id', 'see_orders', (who, c) => orders.orderDetail(who, c.id(1)))
seller('POST orders/:id/step', 'move_orders', async (who, c) => orders.step(who, c.id(1), await c.json()))
seller('POST orders/:id/sizes', 'move_orders', async (who, c) => orders.confirmSizes(who, c.id(1), await c.json()))
seller('POST orders/:id/fabric', 'move_orders', async (who, c) => { await c.json(); return orders.mark(who, c.id(1), 'fabric') })
seller('POST orders/:id/trial', 'move_orders', async (who, c) => { await c.json(); return orders.mark(who, c.id(1), 'trial') })
seller('POST orders/:id/handover', 'move_orders', async (who, c) => orders.handOver(who, c.id(1), await c.json()))
seller('POST orders/:id/files', 'move_orders', async (who, c) => orders.addFile(who, c.id(1), await c.json()))
seller('POST orders/:id/changes/:round/done', 'move_orders', async (who, c) => { await c.json(); return orders.changeDone(who, c.id(1), int(Number(c.word(2)), 'round', 1, 100)) })
seller('POST orders/:id/cash', 'record_cash', async (who, c) => orders.recordCash(who, c.id(1), await c.json()))
seller('POST orders/:id/date', 'edit_shop', async (who, c) => orders.moveDate(who, c.id(1), await c.json()))
seller('POST orders/:id/price', 'handle_money', async (who, c) => orders.askPrice(who, c.id(1), await c.json()))
seller('POST orders/:id/cancel', 'handle_money', async (who, c) => orders.sellerCancels(who, c.id(1), await c.json()))
seller('POST orders/:id/close', 'handle_money', async (who, c) => { await c.json(); return orders.closeUncollected(who, c.id(1)) })
seller('POST orders/:id/review', 'edit_shop', async (who, c) => orders.replyReview(who, c.id(1), await c.json()))
seller('POST payments/:id/answer', 'handle_money', async (who, c) => payments.answerClaim(who.storeId, c.id(1), (await c.json()).received === true))
seller('POST refunds/:id/sent', 'handle_money', async (who, c) => { await c.json(); return payments.refundedByHand(who.storeId, c.id(1)) })
seller('GET quotes', 'handle_money', who => quotes.quoteList(who))
seller('POST quotes/:id/send', 'handle_money', async (who, c) => quotes.sendQuote(who, c.id(1), await c.json()))
seller('POST quotes/:id/decline', 'handle_money', async (who, c) => { await c.json(); return quotes.declineQuote(who.storeId, c.id(1)) })
seller('GET shop', 'edit_shop', who => shop.settings(who))
seller('PUT shop', 'edit_shop', async (who, c) => shop.saveSettings(who, await c.json()))
seller('PUT money', 'edit_shop', async (who, c) => shop.connectMoney(who, await c.json()))
seller('POST go-live', 'edit_shop', async (who, c) => { await c.json(); return shop.askToGoLive(who) })
seller('GET items', 'see_orders', who => shop.items(who))
seller('POST items', 'edit_shop', async (who, c) => shop.saveItem(who, null, await c.json()))
seller('PUT items/:id', 'edit_shop', async (who, c) => shop.saveItem(who, c.id(1), await c.json()))
seller('DELETE items/:id', 'edit_shop', (who, c) => { sameSite(c); return shop.deleteItem(who, c.id(1)) })
seller('GET dates', 'see_orders', (who, c) => shop.studioDates(who, c.url))
seller('PUT dates/:day', 'edit_shop', async (who, c) => shop.setDay(who, c.word(1), await c.json()))
seller('GET helpers', 'edit_shop', who => shop.helpers(who))
seller('POST helpers', 'edit_shop', async (who, c) => shop.addHelper(who, await c.json()))
seller('DELETE helpers/:id', 'edit_shop', (who, c) => { sameSite(c); return shop.removeHelper(who, c.id(1)) })
seller('GET customers.csv', 'see_money', async who => new File_('text/csv; charset=utf-8', '\ufeff' + await shop.customersCsv(who), 'no-store', 'customers.csv'))
seller('POST photos/:purpose', 'move_orders', async (who, c) => {
  photoOnly(c)
  const purpose = c.word(1)
  if (!['offering', 'logo', 'proof', 'deliverable'].includes(purpose)) throw new AppError('NOT_FOUND', 404)
  if (purpose === 'offering' || purpose === 'logo') allow(who, 'edit_shop')
  limit(`photo:${who.storeId}`, 300, 60)
  return shop.savePhoto(who.storeId, purpose as shop.Purpose, await c.bytes(shop.PHOTO_LIMIT))
})
seller('GET photos/:id', 'see_orders', async (who, c) => photo(await shop.openPhoto(c.id(1), who.storeId)))

// ───────── you ─────────
const founder = (where: string, run: (you: string, c: Call) => unknown) => on(where.replace(' ', ' /api/admin/'), async c => run(await identity.admin(c.session), c))
founder('GET needs-you', () => admin.needsYou())
founder('GET shops', () => admin.shops())
founder('GET numbers', () => usage.report())
on('POST /api/usage', async c => { limit(`usage:${c.ip}`, 300, 10); await usage.keep(await c.json()) })
founder('POST shops/:id/decide', async (you, c) => shop.decideShop(you, c.id(0), await c.json()))
founder('GET replies', () => admin.replies())
founder('POST replies', async (you, c) => admin.switchReplies(you, null, await c.json()))
founder('POST shops/:id/replies', async (you, c) => admin.switchReplies(you, c.id(0), await c.json()))
founder('GET orders/:ref', (_, c) => admin.order(c.word(0)))
founder('POST orders/:ref/unlock', async (you, c) => admin.unlock(you, c.word(0), await c.json()))
founder('POST orders/:ref/refund-again', async (you, c) => admin.retryRefund(you, c.word(0), await c.json()))
founder('POST orders/:ref/hide-review', async (you, c) => admin.hideReview(you, c.word(0), await c.json()))

// ───────── pretend bank, only on this PC ─────────
const DEMO = process.env.DEMO === '1' && process.env.NODE_ENV !== 'production'
if (DEMO) on('POST /demo/bank', async c => {
  const b = await c.json(), bill = uuid(b.paymentId, 'paymentId')
  const news = await payments.pretendPay(bill, b.result === 'fail' ? 'fail' : 'pay')
  // "silent" is a lost message: the money moved, and nobody told us.
  if (b.result !== 'silent') await payments.bankNews(news.raw, news.headers)
  return { ok: true }
})

// ───────── pretend Instagram, Facebook and WhatsApp, only on this PC ─────────
if (DEMO) {
  on('GET /demo/accounts', async () => (await pool.query('select * from demo_accounts()')).rows)
  on('GET /demo/phone', c => channels.pretendPhone(c.url.searchParams.get('channel') ?? '', c.url.searchParams.get('account') ?? '', c.url.searchParams.get('person') ?? ''))
  // The pretend phone signs its news like Meta, and knocks on the same door.
  on('POST /demo/phone', async c => { const { raw, signature } = await channels.pretendNews(await c.json()); if (!channels.believed(raw, signature)) throw new AppError('NOT_META', 401); await channels.receive(JSON.parse(raw.toString())) })
  on('POST /demo/photos', async c => { photoOnly(c); return channels.pretendPhoto(await c.bytes(shop.PHOTO_LIMIT)) })
  on('GET /demo/photos/:id', async c => new File_('image/jpeg', await channels.photoOf(`pretend:${c.id(0)}`)))
}

const photo = (p: shop.Photo) => new File_(p.type, p.body, p.isPrivate ? 'private, no-store' : 'public, max-age=31536000, immutable')
/** Other websites cannot send this type with a seller's cookie. */
function photoOnly(c: Call) { if (!/^image\/(jpeg|png)$/.test(c.req.headers['content-type'] ?? '')) throw new AppError('NOT_A_PHOTO', 415) }
function sameSite(c: Call) { if (c.req.headers['sec-fetch-site'] === 'cross-site') throw new AppError('NOT_YOUR_STORE', 403) }
