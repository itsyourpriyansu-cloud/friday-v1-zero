// Tells the buyer on WhatsApp that something is waiting in the app, with one link that opens the same chat.
// The message itself, prices, sizes and addresses are never sent. They stay behind the link.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { appendFileSync, mkdirSync } from 'node:fs'
import { AppError, log, pool, sha256, withStore } from '../../db.ts'

const SITE = process.env.SITE_URL ?? 'http://localhost:8787'
const MONTH_LIMIT = Number(process.env.WHATSAPP_A_MONTH ?? 3000), TRIES = 5      // 3,000 messages cost about ₹420
const { WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN, WHATSAPP_API_VERSION = 'v23.0' } = process.env

type Alert = { to: string; template: string; words: string[]; token: string }
/** ok: sent. again: definitely not sent, try later. no: definitely not sent, do not try again. A thrown error means nobody knows. */
export type Sent = { result: 'ok' | 'again' | 'no'; id?: string; code?: string }
const TEXT: Record<string, (w: string[]) => string> = {
  'chat.message': ([name, shop]) => `Hi ${name}, ${shop} sent you a message.`,
  'order.ready': ([name, shop]) => `Hi ${name}, good news from ${shop}. Your order is ready.`,
}

/** Without a Meta account the alert is written to a file on this PC, so the whole path can be tried for free. */
async function demoSender(a: Alert): Promise<Sent> {
  mkdirSync('.local', { recursive: true })
  appendFileSync('.local/whatsapp.jsonl', JSON.stringify({ at: new Date().toISOString(), text: TEXT[a.template]!(a.words), button: 'Open chat', link: `${SITE}/c/${a.token}` }) + '\n')
  return { result: 'ok' }
}
// Written from Meta's documents. Not yet run against the real service: it needs your Meta business account.
async function metaSender(a: Alert): Promise<Sent> {
  const res = await fetch(`https://graph.facebook.com/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST', signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: a.to.slice(1), type: 'template', template: { name: a.template.replace('.', '_'), language: { code: 'en' }, components: [
      { type: 'body', parameters: a.words.map(text => ({ type: 'text', text })) },
      { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: a.token }] }] } }),
  })
  const data = await res.json().catch(() => ({})) as any
  if (res.ok) return { result: 'ok', id: data.messages?.[0]?.id }
  return { result: res.status === 429 || res.status >= 500 ? 'again' : 'no', code: String(data.error?.code ?? res.status) }
}
const sender = WHATSAPP_TOKEN && WHATSAPP_PHONE_ID ? metaSender : demoSender

/** Sends the next alert that is due. Returns false when nothing is due. */
export async function alertOne(send: (a: Alert) => Promise<Sent> = sender): Promise<boolean> {
  const job = (await pool.query(`update outbox set attempts = attempts + 1, run_at = now() + make_interval(mins => 2 * (attempts + 1)) where id = (
    select id from outbox where done_at is null and run_at <= now() and topic in ('chat.message','order.ready') order by run_at limit 1 for update skip locked) returning id, store_id, topic, payload, attempts`)).rows[0]
  if (!job) return false
  const token = randomBytes(18).toString('base64url')
  const ready = await withStore(job.store_id, async (db): Promise<string | { alert: Alert; row: string }> => {
    const c = (await db.query(`select c.id, c.store_id, c.customer_id, c.order_id, c.buyer_seen_seq, s.name shop, u.name, u.phone, u.whatsapp_allowed_at is not null and u.whatsapp_stopped_at is null allowed,
        (select max(seq) from messages where chat_id = c.id and sender = 'seller') last_seller, (select state from orders where id = c.order_id) state
      from chats c join stores s on s.id = c.store_id join customers u on u.id = c.customer_id where c.id = $1`, [job.payload.chat_id])).rows[0]
    if (!c) return 'GONE'
    if (!c.allowed) return 'NO_PERMISSION'
    if (job.topic === 'chat.message' && c.buyer_seen_seq >= c.last_seller) return 'SEEN'
    if (job.topic === 'order.ready' && c.state !== 'ready') return 'GONE'
    // An earlier try that never reported back may have arrived. One missing alert is better than two.
    if ((await db.query(`update whatsapp_messages set status = 'failed', error_code = 'UNKNOWN' where outbox_id = $1 and status = 'queued'`, [job.id])).rowCount) return 'UNKNOWN'
    const month = (await db.query(`select count(*)::int n from outbox where outcome = 'SENT' and done_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'`)).rows[0].n
    if (month >= MONTH_LIMIT) return 'MONTH_LIMIT'
    await db.query('insert into chat_links (token_hash, store_id, chat_id) values ($1, $2, $3)', [sha256(token), c.store_id, c.id])
    const row = (await db.query('insert into whatsapp_messages (store_id, customer_id, order_id, chat_id, outbox_id, template) values ($1, $2, $3, $4, $5, $6) returning id', [c.store_id, c.customer_id, c.order_id, c.id, job.id, job.topic])).rows[0].id
    // The buyer typed this name, so only one plain word of it is used.
    return { row, alert: { to: c.phone, template: job.topic, words: [/^\p{L}{2,20}(?=\s|$)/u.exec(c.name?.trim() ?? '')?.[0] ?? 'there', c.shop], token } }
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
export function proveAddress(url: URL): string {
  if (!WHATSAPP_VERIFY_TOKEN || !same(sha256(url.searchParams.get('hub.verify_token') ?? ''), sha256(WHATSAPP_VERIFY_TOKEN))) throw new AppError('NOT_FOUND', 404)
  return url.searchParams.get('hub.challenge') ?? ''
}
/** News from Meta: delivered, read, or a buyer who wrote STOP. Only messages signed with our secret are believed. */
export async function whatsappNews(raw: Buffer, signature: string | undefined) {
  if (!WHATSAPP_APP_SECRET || !same(signature ?? '', 'sha256=' + createHmac('sha256', WHATSAPP_APP_SECRET).update(raw).digest('hex'))) throw new AppError('BAD_SIGNATURE', 401)
  let news: any
  try { news = JSON.parse(raw.toString()) } catch { throw new AppError('BAD_JSON', 400) }
  for (const { value } of (news.entry ?? []).flatMap((e: any) => e.changes ?? [])) {
    for (const s of value?.statuses ?? []) await pool.query('select whatsapp_status($1, $2)', [String(s.id), String(s.status)])
    for (const m of value?.messages ?? []) if (/^\W*(?:stop|unsubscribe|band karo|aapandi|aapeyandi)\W*$/i.test(m.text?.body ?? m.button?.text ?? '')) await pool.query('select whatsapp_stop($1)', [`+${m.from}`])
  }
}
