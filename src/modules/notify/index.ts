// Tells the buyer on WhatsApp that something is waiting in the app, with one link that opens the same chat.
// The message itself, prices, sizes and addresses are never sent. They stay behind the link.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { appendFileSync, mkdirSync } from 'node:fs'
import { AppError, log, pool, sha256, uuidOf, withStore } from '../../db.ts'

/** The pretend WhatsApp keeps its messages here. */
export const PRETEND_FILE = process.env.WHATSAPP_FILE ?? '.local/whatsapp.jsonl'
const SITE = process.env.SITE_URL ?? 'http://localhost:8787'
const MONTH_LIMIT = Number(process.env.WHATSAPP_A_MONTH ?? 3000), TRIES = 5      // 3,000 messages cost about ₹420
const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN, WHATSAPP_API_VERSION = 'v23.0' } = process.env

type Alert = { to: string; template: string; words: string[]; path: string; button: string }
/** ok: sent. again: definitely not sent, try later. no: definitely not sent, do not try again. A thrown error means nobody knows. */
export type Sent = { result: 'ok' | 'again' | 'no'; id?: string; code?: string }
/** Every message the app can send. Words are the person's first name, the shop and the item. Never a price, a size, an address or a code. */
const TEXT: Record<string, { button: string; page: 'c' | 'o' | 'q' | 'studio'; say: (name: string, shop: string, item: string) => string; only?: string }> = {
  'chat.message':      { button: 'Open chat', page: 'c', say: (n, s) => `Hi ${n}, ${s} sent you a message.` },
  'quote.sent':        { button: 'See quote', page: 'q', only: 'sent', say: (n, s, i) => `Hi ${n}, ${s} sent your quote for ${i}. It is open for 48 hours.` },
  'quote.ending':      { button: 'See quote', page: 'q', only: 'sent', say: (n, s, i) => `Hi ${n}, your quote from ${s} for ${i} ends in less than 24 hours.` },
  'order.confirmed':   { button: 'Open my order', page: 'o', say: (n, s, i) => `Booked! ${s} has your order for ${i}, ${n}.` },
  'order.moved':       { button: 'See the new date', page: 'o', say: (n, s, i) => `Hi ${n}, ${s} moved the date of your order for ${i}. The new date is on your order page.` },
  'order.ready':       { button: 'Open my order', page: 'o', only: 'ready', say: (n, s) => `Hi ${n}, good news from ${s}. Your order is ready.` },
  'order.waiting':     { button: 'Open my order', page: 'o', only: 'ready', say: (n, s, i) => `Hi ${n}, your ${i} from ${s} is ready and waiting for you.` },
  'balance.paid':      { button: 'Open my order', page: 'o', say: (n, s) => `Payment received, ${n}. The next step with ${s} is on your order page.` },
  'order.sent':        { button: 'Track parcel', page: 'o', say: (n, s, i) => `Hi ${n}, your ${i} from ${s} is on the way.` },
  'order.handed_over': { button: 'Leave a review', page: 'o', say: (n, s, i) => `Hi ${n}, how was your ${i} from ${s}?` },
  'order.cancelled':   { button: 'Open my order', page: 'o', say: (n, s) => `Hi ${n}, your order with ${s} was cancelled. Refund details are on your order page.` },
  'order.link':        { button: 'Open my order', page: 'o', say: (n, s) => `Hi ${n}, here is the link to your order with ${s}.` },
  'price.asked':       { button: 'See the change', page: 'o', say: (n, s) => `Hi ${n}, ${s} suggests a new price for your order. Nothing changes until you say yes.` },
  'payment.returned':  { button: 'Open my order', page: 'o', say: (n, s) => `Hi ${n}, a payment to ${s} could not be used and is being returned. The reason is on your order page.` },
  'payment.not_found': { button: 'Open my order', page: 'o', say: (n, s) => `Hi ${n}, ${s} could not find your payment yet. Please check it on your order page.` },
  'change.done':       { button: 'See it', page: 'o', say: (n, s, i) => `Hi ${n}, ${s} made the changes you asked for on ${i}.` },
  'seller.waiting':        { button: 'Open inbox', page: 'studio', say: (n, s) => `${s}: buyers are waiting for a reply.` },
  'seller.quote':          { button: 'See request', page: 'studio', say: (n, s, i) => `${s}: new request for ${i} from ${n}.` },
  'seller.order':          { button: 'See order', page: 'studio', say: (n, s, i) => `${s}: new order for ${i} from ${n}. The advance is paid.` },
  'seller.balance':        { button: 'See order', page: 'studio', say: (n, s, i) => `${s}: ${n} paid the balance for ${i}. It is ready to hand over.` },
  'seller.claim':          { button: 'Check payment', page: 'studio', say: (n, s) => `${s}: ${n} says they paid by UPI. Check your bank app, not a screenshot.` },
  'seller.cancelled':      { button: 'See order', page: 'studio', say: (n, s, i) => `${s}: the order for ${i} from ${n} is cancelled. The date is free again.` },
  'seller.price_answer':   { button: 'See order', page: 'studio', say: (n, s) => `${s}: ${n} answered your new price.` },
  'seller.change':         { button: 'See request', page: 'studio', say: (n, s, i) => `${s}: ${n} asked for a change on ${i}.` },
  'seller.review':         { button: 'See review', page: 'studio', say: (n, s) => `${s}: ${n} left a review.` },
  'seller.refund_by_hand': { button: 'See refund', page: 'studio', say: (n, s) => `${s}: please send money back to ${n} from your UPI app.` },
  'seller.refund_waiting': { button: 'See refund', page: 'studio', say: (n, s) => `${s}: a refund to ${n} is waiting. Your payment account needs more money.` },
  'seller.live':           { button: 'Open my shop', page: 'studio', say: (n, s) => `${s} is live. Buyers can order now.` },
  'seller.shop_news':      { button: 'Open my shop', page: 'studio', say: (n, s) => `There is news about ${s}. Please open your shop.` },
}
const wording = (a: Alert) => TEXT[a.template]!.say(...a.words as [string, string, string])

/** Without a Meta account every message is printed here in the terminal and kept in a file for the pretend WhatsApp screen. Nothing leaves this PC. */
function pretendWhatsapp(to: string, text: string, button?: string, link?: string) {
  if (process.env.NODE_ENV === 'production') throw new AppError('WHATSAPP_NOT_CONNECTED', 503)
  mkdirSync('.local', { recursive: true })
  appendFileSync(PRETEND_FILE, JSON.stringify({ at: new Date().toISOString(), to, text, button, link }) + '\n')
  if (process.env.DEMO === '1') console.log(['', `  ┌─ WhatsApp to ${to} ${'─'.repeat(Math.max(0, 40 - to.length))}`, ...text.match(/.{1,56}(\s|$)/g)!.map(l => `  │ ${l}`), ...(link ? [`  │ [ ${button} ]  ${link}`] : []), `  └${'─'.repeat(56)}`, ''].join('\n'))
}
async function demoSender(a: Alert): Promise<Sent> {
  pretendWhatsapp(a.to, wording(a), a.button, `${SITE}/${a.path}`)
  return { result: 'ok' }
}
/** A code for signing in or for allowing updates. shortcut: only the pretend WhatsApp is connected, Meta needs an approved "authentication" template. */
export async function sendCodeMessage(phone: string, code: string) { pretendWhatsapp(phone, `${code} is your TheZeroApp code. It works for 10 minutes. Never share it with anyone.`) }
// Written from Meta's documents. Not yet run against the real service: it needs your Meta business account.
async function metaSender(a: Alert): Promise<Sent> {
  const res = await fetch(`https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST', signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: a.to.slice(1), type: 'template', template: { name: a.template.replace('.', '_'), language: { code: 'en' }, components: [
      { type: 'body', parameters: a.words.map(text => ({ type: 'text', text })) },
      { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: a.path.split('/')[1]! }] }] } }),
  })
  const data = await res.json().catch(() => ({})) as any
  if (res.ok) return { result: 'ok', id: data.messages?.[0]?.id }
  return { result: res.status === 429 || res.status >= 500 ? 'again' : 'no', code: String(data.error?.code ?? res.status) }
}
const sender = WHATSAPP_TOKEN && WHATSAPP_PHONE_ID ? metaSender : demoSender

/** Sends the next message that is due. Returns false when nothing is due. */
export async function alertOne(send: (a: Alert) => Promise<Sent> = sender): Promise<boolean> {
  const job = (await pool.query(`update outbox set attempts = attempts + 1, run_at = now() + make_interval(mins => 2 * (attempts + 1)) where id = (
    select id from outbox where done_at is null and run_at <= now() and topic <> 'refund.requested' and topic not like 'channel.%' order by run_at limit 1 for update skip locked) returning id, store_id, topic, payload, attempts`)).rows[0]
  if (!job) return false
  const t = TEXT[job.topic], token = randomBytes(18).toString('base64url')
  const ready = await withStore(job.store_id, async (db): Promise<string | { alert: Alert; row: string }> => {
    if (!t) return 'NO_TEXT'
    const toSeller = t.page === 'studio'
    const c = (await db.query(`select s.name shop, c.id, c.person_id, c.reply_until > now() and reply_goes(c.id) = 'channel' talking, c.waiting_since is not null waiting, q.id quote_id, c.buyer_seen_seq, u.id customer_id, u.name, u.phone, u.whatsapp_allowed_at is not null and u.whatsapp_stopped_at is null allowed, o.id order_id, o.state, q.status quote_status,
        (select max(seq) from messages where chat_id = c.id and sender = 'seller') last_seller, coalesce((select string_agg(title, ', ' order by title) from order_items where order_id = o.id), q.brief->>'item') item
      from stores s left join channel_people p on p.id = (select person_id from chats where id = $2) left join orders o on o.id = coalesce($3, (select id from orders where person_id = p.id order by created_at desc limit 1))
      left join quotes q on q.id = coalesce($4, o.quote_id, (select id from quotes where person_id = p.id order by created_at desc limit 1)) left join chats c on c.id = coalesce($2, chat_of(o.id, q.id))
      left join customers u on u.id = coalesce(o.customer_id, q.customer_id, c.customer_id, p.customer_id) where s.id = $1 limit 1`, [job.store_id, job.payload.chat_id ?? null, job.payload.order_id ?? null, job.payload.quote_id ?? null])).rows[0]
    let to: string
    if (toSeller) {
      if (job.topic === 'seller.waiting' && !(await db.query('select from chats where waiting_since is not null limit 1')).rowCount) return 'SEEN'
      const owner = (await db.query(`select u.phone from store_members m join users u on u.id = m.user_id where m.store_id = $1 and m.role = 'owner' and u.phone is not null and not u.alerts_off limit 1`, [job.store_id])).rows[0]
      if (!owner) return 'NO_PERMISSION'
      to = owner.phone
    } else {
      if (!c?.id) return 'GONE'
      // No WhatsApp permission, but they are talking to the shop on Instagram right now. The news goes there, and never over an unanswered question.
      if (!c.allowed && c.talking && t.page !== 'c' && (!t.only || t.only === (t.page === 'q' ? c.quote_status : c.state))) {
        if (c.waiting) return job.attempts < TRIES ? 'AGAIN' : 'NO_PERMISSION'
        await db.query('insert into chat_links (token_hash, store_id, chat_id, quote_id, order_id, seller_saw) values ($1, $2, $3, $4, $5, true)', [sha256(token), job.store_id, c.id, c.quote_id, c.order_id])
        const word = /^\p{L}{2,20}(?=\s|$)/u.exec(c.name?.trim() ?? '')?.[0] ?? 'there'
        await db.query(`select post_message($1, 'seller', $2, $3)`, [c.id, uuidOf(`outbox:${job.id}`), `${t.say(word, c.shop, String(c.item ?? 'your order').slice(0, 60))}\n\n${SITE}/${t.page}/${token}`])
        return 'IN_TALK'
      }
      if (!c.allowed) return 'NO_PERMISSION'
      if (job.topic === 'chat.message' && c.buyer_seen_seq >= c.last_seller) return 'SEEN'
      if (t.only && t.only !== (t.page === 'q' ? c.quote_status : c.state)) return 'GONE'
      to = c.phone
    }
    // An earlier try that never reported back may have arrived. One missing alert is better than two.
    if ((await db.query(`update whatsapp_messages set status = 'failed', error_code = 'UNKNOWN' where outbox_id = $1 and status = 'queued'`, [job.id])).rowCount) return 'UNKNOWN'
    const month = (await db.query(`select count(*)::int n from outbox where outcome = 'SENT' and done_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'`)).rows[0].n
    if (month >= MONTH_LIMIT) return 'MONTH_LIMIT'
    if (!toSeller) await db.query('insert into chat_links (token_hash, store_id, chat_id, quote_id, order_id) values ($1, $2, $3, $4, $5)', [sha256(token), job.store_id, c.id, c.person_id ? c.quote_id : null, c.person_id ? c.order_id : null])
    const row = (await db.query('insert into whatsapp_messages (store_id, customer_id, order_id, chat_id, outbox_id, template) values ($1, $2, $3, $4, $5, $6) returning id', [job.store_id, toSeller ? null : c.customer_id, c.order_id, c.id, job.id, job.topic])).rows[0].id
    // The buyer typed this name, so only one plain word of it is used.
    const words = [/^\p{L}{2,20}(?=\s|$)/u.exec(c.name?.trim() ?? '')?.[0] ?? (toSeller ? 'a buyer' : 'there'), c.shop, String(c.item ?? 'your order').slice(0, 60)]
    return { row, alert: { to, template: job.topic, words, path: `${t.page}/${toSeller ? job.store_id : token}`, button: t.button } }
  })
  let outcome = typeof ready === 'string' ? ready : 'UNKNOWN'
  if (typeof ready !== 'string') {
    const sent = await send(ready.alert).catch(() => undefined)
    if (sent) {
      outcome = sent.result === 'ok' ? 'SENT' : sent.result === 'again' && job.attempts < TRIES ? 'AGAIN' : 'FAILED'
      await withStore(job.store_id, db => db.query('update whatsapp_messages set status = $2, provider_id = $3, error_code = $4 where id = $1', [ready.row, outcome === 'SENT' ? 'sent' : 'failed', sent.id, sent.code]))
    }
  }
  if (outcome !== 'AGAIN') await pool.query('update outbox set done_at = now(), outcome = $2 where id = $1', [job.id, outcome])
  log('alert', { outbox: job.id, topic: job.topic, outcome, attempt: job.attempts })
  return true
}

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
/** Meta asks once whether this address is ours. */
export function proveAddress(url: URL, word = WHATSAPP_VERIFY_TOKEN): string {
  if (!word || !same(sha256(url.searchParams.get('hub.verify_token') ?? ''), sha256(word))) throw new AppError('NOT_FOUND', 404)
  return url.searchParams.get('hub.challenge') ?? ''
}
/** News about our own alert number: delivered, read, or a buyer who wrote STOP. A STOP to a seller's number is that seller's chat, not ours. */
export async function ownNumberNews(news: any) {
  for (const { value } of (Array.isArray(news?.entry) ? news.entry : []).flatMap((e: any) => Array.isArray(e?.changes) ? e.changes : [])) {
    if (!WHATSAPP_PHONE_ID || value?.metadata?.phone_number_id !== WHATSAPP_PHONE_ID) continue
    for (const s of value.statuses ?? []) await pool.query('select whatsapp_status($1, $2)', [String(s.id), String(s.status)])
    for (const m of value.messages ?? []) if (/^\W*(?:stop|unsubscribe|band karo|aapandi|aapeyandi)\W*$/i.test(m.text?.body ?? m.button?.text ?? '')) await pool.query('select whatsapp_stop($1)', [`+${m.from}`])
  }
}
/** Only messages signed with our secret are believed. */
export async function whatsappNews(raw: Buffer, signature: string | undefined) {
  if (!WHATSAPP_APP_SECRET || !same(signature ?? '', 'sha256=' + createHmac('sha256', WHATSAPP_APP_SECRET).update(raw).digest('hex'))) throw new AppError('BAD_SIGNATURE', 401)
  let news: any
  try { news = JSON.parse(raw.toString()) } catch { throw new AppError('BAD_JSON', 400) }
  await ownNumberNews(news)
}
