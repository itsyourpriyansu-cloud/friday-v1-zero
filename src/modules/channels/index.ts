// One inbox for Instagram, Facebook and the seller's own WhatsApp.
// Meta calls one door. The door checks the signature and saves the news. The worker then reads it, one piece at a time.
// The rules Meta sets are kept by post_message() in the database: 24 hours to answer, and one private message for each comment.
import type { PoolClient } from 'pg'
import { AppError, log, pool, uuidOf, withStore } from '../../db.ts'
import { type Body, oneOf, text, uuid } from '../../input.ts'
import type { Member } from '../../permissions.ts'
import { personLink } from '../../secret.ts'
import { modelFor, think } from '../ai/index.ts'
import { type Context, shopFacts } from '../ai/facts.ts'
import type { Sent } from '../notify/index.ts'
import { PHOTO_LIMIT, savePhoto } from '../shop/index.ts'
import { type Channel, type Inbound, type Outgoing, photoOf, pretendSend, readNews } from './meta.ts'
import { isReal, keyFor, nameOf, realAccount, realPhoto, realSend, wordsOf } from './real.ts'

export { believed, type Channel, photoOf, pretendNews, pretendPhone, pretendPhoto } from './meta.ts'
export const SITE = process.env.SITE_URL ?? 'http://localhost:8787'
const TRIES = 5

// ───────── coming in ─────────
/** Saves every piece of news once and answers Meta at once. Meta repeats news when we are slow, and stops sending when we fail too often. */
export async function receive(news: unknown): Promise<number> {
  let saved = 0
  for (const n of readNews(news)) saved += (await pool.query(`insert into webhook_events (provider, event_id, payload) values ('meta', $1, $2) on conflict do nothing`, [`${n.channel}:${n.kind}:${n.id}`, n])).rowCount!
  return saved
}

/** Worker only: reads the oldest news. Returns false when there is none. */
export async function receiveOne(): Promise<boolean> {
  const db = await pool.connect()
  try {
    await db.query('begin')
    // shortcut: one after the other for all shops, so a person's messages stay in order. With many shops, take turns by person instead.
    if (!(await db.query(`select pg_try_advisory_xact_lock(hashtext('meta-news')) ok`)).rows[0].ok) { await db.query('rollback'); return false }
    const e = (await db.query(`select event_id, payload, attempts from webhook_events where provider = 'meta' and processed_at is null order by received_at limit 1`)).rows[0]
    if (!e) { await db.query('rollback'); return false }
    const storeId = (await db.query(`select find_store('channel', $1) s`, [`${e.payload.channel}:${e.payload.account}`])).rows[0].s as string | null
    let outcome: string | undefined
    try { outcome = storeId ? await take(storeId, e.payload) : 'NOT_CONNECTED' }
    catch (err) { outcome = e.attempts + 1 < TRIES ? undefined : `FAILED ${(err as Error).name}`; log('news_failed', { code: (err as { code?: string }).code, name: (err as Error).name, attempt: e.attempts + 1 }) }
    // Once read, the words are kept only in the chat, so deleting the chat deletes them everywhere.
    await db.query(`update webhook_events set attempts = attempts + 1, store_id = $2, outcome = $3, processed_at = case when $3::text is null then null else now() end, payload = case when $3::text is null then payload else '{}' end where provider = 'meta' and event_id = $1`, [e.event_id, storeId, outcome ?? null])
    await db.query('commit')
    if (outcome === undefined) await new Promise(ok => setTimeout(ok, 200))
    return true
  } catch (err) { await db.query('rollback').catch(() => {}); throw err } finally { db.release() }
}

const NO_WORDS: Record<string, string> = { audio: 'Voice note', video: 'Video', sticker: 'Sticker', share: 'Shared post', story: 'Story reply', file: 'File', other: 'Something this inbox cannot show' }
const APP: Record<Channel, string> = { instagram: 'Instagram', facebook: 'Messenger', whatsapp: 'WhatsApp' }

/** What Meta leaves out is asked for once: the person's name, and the words of the post under a comment. */
async function fillIn(storeId: string, n: Inbound): Promise<Inbound> {
  if (!isReal(n.account) || !keyFor(n.channel)) return n
  const known = await withStore(storeId, async db => (await db.query(`select (select coalesce(p.name, p.handle) from channel_people p where p.account_id = a.id and p.external_id = $3) who, (select post_title from comments where account_id = a.id and post_id = $4 and post_title <> '' limit 1) post
    from channel_accounts a where a.channel = $1 and a.external_id = $2`, [n.channel, n.account, n.person, n.post ?? ''])).rows[0])
  if (n.kind === 'comment' && n.post && !n.postTitle) return { ...n, postTitle: known?.post ?? await wordsOf(n.channel, n.post) }
  return n.kind === 'message' && n.channel !== 'whatsapp' && !n.name && !known?.who ? { ...n, ...await nameOf(n.channel, n.person) } : n
}

async function take(storeId: string, news: Inbound): Promise<string> {
  const n = await fillIn(storeId, news)
  // The photo is fetched first, because Meta's address for it soon stops working. It then lives in our app like any other photo.
  let photo: string | undefined, lost = false
  if (n.photo && n.kind !== 'deleted') try { photo = (await savePhoto(storeId, 'chat', await (n.photo.startsWith('pretend:') ? photoOf(n.photo) : realPhoto(n.channel, n.photo, PHOTO_LIMIT)))).id } catch (err) { if (!(err instanceof AppError)) throw err; lost = true }
  return withStore(storeId, async db => {
    const account = (await db.query('select id, status, name from channel_accounts where channel = $1 and external_id = $2', [n.channel, n.account])).rows[0]
    if (!account || account.status === 'off') return 'OFF'
    if (n.kind === 'failed') {
      const late = (await db.query(`update channel_sends set status = 'failed', error_code = $2 where external_id = $1 and status <> 'failed' returning chat_id`, [n.id, n.code])).rows[0]
      if (late) await db.query(`select pg_notify('chat', $1)`, [late.chat_id])
      return late ? 'NOT_DELIVERED' : 'NOT_OURS'
    }
    // Known by the ID that stays, even when the number is hidden today and was not last week.
    if (n.hiddenId) n.person = (await db.query('select external_id from channel_people where account_id = $1 and hidden_id = $2', [account.id, n.hiddenId])).rows[0]?.external_id ?? n.person
    if (n.kind === 'deleted') {
      const c = (await db.query('select c.id from chats c join channel_people p on p.id = c.person_id where p.account_id = $1 and p.external_id = $2', [account.id, n.person])).rows[0]
      if (c) await db.query('select unsend_message($1, $2)', [c.id, messageId(n)])
      return 'DELETED'
    }
    const personId = await person(db, storeId, account.id, n)
    if (n.kind === 'comment') {
      if (n.person === n.account || (n.handle && `@${n.handle}` === account.name)) return 'OWN_COMMENT'
      const id = (await db.query(`insert into comments (store_id, account_id, external_id, person_id, post_id, post_title, body) values ($1, $2, $3, $4, $5, $6, $7) on conflict (account_id, external_id) do nothing returning id`,
        [storeId, account.id, n.id, personId, n.post ?? '', (n.postTitle ?? '').slice(0, 200), clean(n.text) || 'Sticker'])).rows[0]?.id
      if (!id) return 'REPEATED'
      const c = await suggest(db, storeId, id)
      await db.query('update comments set topic = $2, status = $3 where id = $1', [id, c.topic, c.asks ? 'waiting' : 'skipped'])
      return c.asks ? 'COMMENT' : 'NO_QUESTION'
    }
    // Our own replies come back as echoes. A reply the seller typed in the Instagram app does too, and that one is new to us.
    if (n.kind === 'echo' && (n.ours || (await db.query('select from channel_sends where external_id = $1', [n.id])).rowCount)) return 'OURS'
    const chatId = await chatFor(db, storeId, personId), said = clean(n.text)
    const words = said || (photo ? 'Photo' : lost ? `Photo we could not open. Open ${APP[n.channel]} to see it.` : `${NO_WORDS[n.other ?? 'other'] ?? NO_WORDS.other}. Open ${APP[n.channel]} to see it.`)
    await db.query(`select post_message($1, $2, $3, $4, null, $5, null, true)`, [chatId, n.kind === 'echo' ? 'seller' : 'buyer', messageId(n), words, photo ? [photo] : []])
    return n.kind === 'echo' ? 'ECHO' : 'MESSAGE'
  })
}
const messageId = (n: Inbound) => uuidOf(`${n.channel}:${n.account}:${n.id}`)
const clean = (t?: string) => (t ?? '').replaceAll('\0', '').trim().slice(0, 2000)

/** The same person on the same account is always the same row. Two people with one name never are. */
async function person(db: PoolClient, storeId: string, accountId: string, n: Inbound): Promise<string> {
  const p = (await db.query(`insert into channel_people (store_id, account_id, external_id, name, handle, hidden_id) values ($1, $2, $3, $4, $5, $6) on conflict (account_id, external_id)
    do update set name = coalesce(excluded.name, channel_people.name), handle = coalesce(excluded.handle, channel_people.handle), hidden_id = coalesce(excluded.hidden_id, channel_people.hidden_id) returning id, customer_id`, [storeId, accountId, n.person, clean(n.name).slice(0, 60) || null, clean(n.handle).slice(0, 60) || null, n.hiddenId ?? null])).rows[0]
  // WhatsApp proves the number, so a buyer who ordered with it before is known at once. Instagram never tells us a number.
  if (n.channel === 'whatsapp' && !p.customer_id && n.kind === 'message' && n.handle?.startsWith('+')) {
    const c = (await db.query(`update customers set phone_proven_at = coalesce(phone_proven_at, now()) where phone = $1 returning id`, [n.handle])).rows[0]
    if (c) await db.query(`update channel_people set customer_id = $2, linked_by = 'phone' where id = $1`, [p.id, c.id])
  }
  return p.id
}
const chatFor = async (db: PoolClient, storeId: string, personId: string): Promise<string> =>
  (await db.query(`insert into chats (store_id, person_id, delete_after) values ($1, $2, now() + interval '30 days') on conflict (person_id) do update set person_id = excluded.person_id returning id`, [storeId, personId])).rows[0].id

// ───────── comments ─────────
const SHORT: Record<string, string> = { pp: 'price?', p: 'price?', price: 'price?', cost: 'price?', rate: 'price?', dm: 'price?', interested: 'price?' }
const ASKING = /\?|\b(?:want|need|price|cost|rate|charges?|how|when|where|which|available|avail|order|size|book|booking|dm|pm|link|details?|buy|interested|cod|courier|deliver\w*|ship\w*|stock|kitna|kitne|chahiye|milega|kaise|kab|kahan|entha|enta|kavali|undha|unda|ela|eppudu|ekkada)\b/i

/** Says if a comment asks something, and what the private answer would be. Worked out fresh every time (about 1 ms), so it never shows an old price. */
async function suggest(db: PoolClient, storeId: string, id: string) {
  const c = (await db.query('select c.body, c.post_title, c.person_id, p.name, p.handle, s.handle shop from comments c join channel_people p on p.id = c.person_id join stores s on s.id = c.store_id where c.id = $1', [id])).rows[0]
  const { facts, listings, shop } = await shopFacts(db, storeId), first = /^\p{L}{2,20}(?=\s|$)/u.exec(c.name ?? '')?.[0], asked = SHORT[c.body.toLowerCase().replace(/[^a-z]/g, '')] ?? c.body
  const model = await modelFor(db, storeId)
  // The post is what the talk is about, so "price?" under a blouse means that blouse.
  const context: Context = { lastSeq: 2, factsRev: 0, shop, facts, listings, unanswered: asked, history: [...(c.post_title ? [{ sender: 'seller' as const, text: c.post_title }] : []), { sender: 'buyer', text: asked }] }
  // shortcut: a big model would be too slow here, so then the seller writes these answers.
  const r = model?.kind === 'llama' ? undefined : await think(context, model)
  const asks = r?.reason === 'SELLER_TOPIC' || (r ? r.status !== 'no_reply' && (r.status === 'ready' || Boolean(r.note) || ASKING.test(asked)) : ASKING.test(asked))
  const item = r?.item ? listings.find(l => l.title === r.item) : undefined, itemId = item && (await db.query('select id from offerings where is_live and title = $1 limit 1', [item.title])).rows[0]?.id
  const link = `${SITE}/@${c.shop}${itemId ? `/item/${itemId}` : ''}?from=${personLink(c.person_id)}`, hi = `Hi${first ? ` ${first}` : ''}!`
  const answer = r?.status === 'ready' && r.note !== 'hello' ? r.body! : null
  return { asks, topic: r?.reason === 'SELLER_TOPIC' ? 's_complaint' : r?.note?.split(',')[0] || null, ready: answer !== null, why: r?.reason ?? null, item: item?.title ?? null,
    body: `${hi} ${answer ?? 'Thank you for asking. Tell us what you have in mind, and we will help you here.'}\n\nSee it here: ${link}`, publicReply: `${c.handle ? `@${c.handle} ` : ''}We have sent you the details in a message.` }
}

export const commentList = (who: Member, show: 'waiting' | 'other' = 'waiting') => withStore(who.storeId, async db => {
  const rows = (await db.query(`select c.id, a.channel, c.post_title "post", c.body, c.created_at "at", c.status, c.public_reply "publicReply", c.public_status "publicStatus", coalesce(p.name, p.handle, 'Someone') "buyer", p.handle,
      (select s.chat_id from channel_sends s where s.comment_id = c.id order by s.seq desc limit 1) "chatId",
      (select s.error_code from channel_sends s where s.comment_id = c.id and s.status = 'failed' order by s.seq desc limit 1) "problem", c.created_at < now() - interval '7 days' "tooOld"
    from comments c join channel_accounts a on a.id = c.account_id join channel_people p on p.id = c.person_id where (c.status = 'waiting') = $1 order by case when $1 then c.created_at end, c.created_at desc limit 100`, [show === 'waiting'])).rows
  if (show === 'waiting') for (const c of rows) c.suggestion = await suggest(db, who.storeId, c.id)
  return rows
})

/** One tap answers twice: the details privately, then a short line in public once the private message has arrived. */
export const answerComment = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  const c = (await db.query(`select c.*, c.created_at < now() - interval '7 days' too_old, a.status account from comments c join channel_accounts a on a.id = c.account_id where c.id = $1 for update of c`, [id])).rows[0]
  if (!c) throw new AppError('NOT_FOUND', 404)
  if (c.status !== 'waiting') throw new AppError('ALREADY_ANSWERED', 409)
  if (c.account !== 'on') throw new AppError('CHANNEL_OFF', 409)
  const secret = b.body == null ? null : text(b.body, 'body', 1000), open = b.publicReply == null ? null : text(b.publicReply, 'publicReply', 300)
  if (!secret && !open) throw new AppError('BAD_INPUT', 400, { field: 'body' })
  let chatId: string | null = null
  if (secret) {
    if (c.too_old) throw new AppError('COMMENT_TOO_OLD', 409)
    // The seller read this answer on the screen. If a price changed since, they must see the new one first.
    if (b.suggested === true && secret !== (await suggest(db, who.storeId, id)).body) throw new AppError('ANSWER_CHANGED', 409)
    chatId = await chatFor(db, who.storeId, c.person_id)
    // The private answer needs the question beside it, or the chat makes no sense.
    await db.query(`select post_message($1, 'seller', $2, $3, null, '{}', $4)`, [chatId, uuid(b.clientId, 'clientId'), secret, id])
  } else await queuePublic(db, who.storeId, id)
  await db.query(`update comments set status = 'answered', public_reply = $2, public_status = case when $2::text is not null then 'held' end where id = $1`, [id, open])
  return { chatId }
})
export const skipComment = (who: Member, id: string) => withStore(who.storeId, async db => {
  if (!(await db.query(`update comments set status = 'skipped' where id = $1 and status = 'waiting'`, [id])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
})
const queuePublic = (db: PoolClient, storeId: string, id: string) => db.query(`insert into outbox (store_id, topic, payload, dedupe_key) values ($1, 'channel.public', $2, $3) on conflict do nothing`, [storeId, { comment_id: id }, `public:${id}:${Date.now()}`])

// ───────── going out ─────────
/** Worker only: sends one reply to Instagram, Facebook or WhatsApp. Messages of one chat leave in order. Returns false when nothing is due. */
export async function sendOne(send: (m: Outgoing) => Promise<Sent> = m => isReal(m.account) ? realSend(m) : pretendSend(m)): Promise<boolean> {
  const job = (await pool.query(`update outbox set attempts = attempts + 1, run_at = now() + make_interval(mins => attempts + 1) where id = (
    select o.id from outbox o where done_at is null and run_at <= now() and topic in ('channel.message','channel.public')
      and not exists (select from outbox b where b.done_at is null and b.id < o.id and b.topic = 'channel.message' and b.payload->>'chat_id' = o.payload->>'chat_id')
    order by id limit 1 for update skip locked) returning id, store_id, topic, payload, attempts`)).rows[0]
  if (!job) return false
  const isPublic = job.topic === 'channel.public', at = [job.payload.chat_id, job.payload.seq]
  const ready = await withStore(job.store_id, async (db): Promise<Outgoing | string> => {
    if (isPublic) {
      const c = (await db.query(`select c.external_id, c.public_reply, a.channel, a.external_id account, p.external_id person from comments c join channel_accounts a on a.id = c.account_id join channel_people p on p.id = c.person_id where c.id = $1 and public_status = 'held'`, [job.payload.comment_id])).rows[0]
      if (!c) return 'GONE'
      await db.query(`update comments set public_status = 'unknown' where id = $1`, [job.payload.comment_id])
      return { channel: c.channel, account: c.account, person: c.person, text: c.public_reply, comment: c.external_id, open: true }
    }
    const m = (await db.query(`select s.status, m.body, a.channel, a.external_id account, a.status account_status, p.external_id person, c.external_id comment from channel_sends s join messages m using (chat_id, seq) join chats h on h.id = s.chat_id
      join channel_people p on p.id = h.person_id join channel_accounts a on a.id = p.account_id left join comments c on c.id = s.comment_id where s.chat_id = $1 and s.seq = $2 for update of s`, at)).rows[0]
    if (!m) return 'GONE'
    // It was being sent when the worker stopped. It may have arrived, so it is never sent twice.
    if (m.status !== 'queued') { await db.query(`update channel_sends set status = 'unknown' where chat_id = $1 and seq = $2 and status = 'sending'`, at); return 'UNKNOWN' }
    if (m.account_status !== 'on') { await db.query(`update channel_sends set status = 'failed', error_code = 'CHANNEL_OFF' where chat_id = $1 and seq = $2`, at); return 'CHANNEL_OFF' }
    await db.query(`update channel_sends set status = 'sending' where chat_id = $1 and seq = $2`, at)
    return { channel: m.channel, account: m.account, person: m.person, text: m.body, comment: m.comment ?? undefined }
  })
  let outcome = typeof ready === 'string' ? ready : 'UNKNOWN'
  if (typeof ready !== 'string') {
    const sent = await send(ready).catch(() => undefined)
    if (sent) outcome = sent.result === 'ok' ? 'SENT' : sent.result === 'again' && job.attempts < TRIES ? 'AGAIN' : 'FAILED'
    await withStore(job.store_id, async db => {
      // Meta says 190 when our key has ended, for example after a new password. Only the seller can connect again.
      if (sent?.code === '190') await db.query(`update channel_accounts set status = 'reconnect' where channel = $1 and external_id = $2 and status = 'on'`, [ready.channel, ready.account])
      const status = { SENT: 'sent', AGAIN: 'queued', FAILED: 'failed' }[outcome] ?? 'unknown'
      if (isPublic) return void await db.query('update comments set public_status = $2 where id = $1', [job.payload.comment_id, status === 'queued' ? 'held' : status])
      const row = (await db.query('update channel_sends set status = $3, external_id = $4, error_code = $5 where chat_id = $1 and seq = $2 returning comment_id', [...at, status, sent?.id ?? null, sent?.code ?? null])).rows[0]
      if (row?.comment_id && outcome === 'SENT') { if ((await db.query(`select from comments where id = $1 and public_status = 'held'`, [row.comment_id])).rowCount) await queuePublic(db, job.store_id, row.comment_id) }
      // The person does not accept messages. The comment comes back, so the seller can answer in public.
      if (row?.comment_id && outcome === 'FAILED') await db.query(`update comments set status = 'waiting', public_reply = null, public_status = null where id = $1`, [row.comment_id])
      await db.query(`select pg_notify('chat', $1)`, [at[0]])
    })
  }
  if (outcome !== 'AGAIN') await pool.query('update outbox set done_at = now(), outcome = $2 where id = $1', [job.id, outcome])
  log('channel_send', { outbox: job.id, topic: job.topic, outcome, attempt: job.attempts })
  return true
}

// ───────── connecting ─────────
export const accounts = (who: Member) => withStore(who.storeId, async db => (await db.query(`select id, channel, name, status, created_at "since" from channel_accounts order by channel`)).rows)
/** With a key in .env this connects your own real account. Without one it connects the pretend account. shortcut: not on the real site yet, see real.ts. */
export async function connect(who: Member, b: Body) {
  if (process.env.NODE_ENV === 'production') throw new AppError('CHANNEL_NOT_READY', 503)
  const channel = oneOf(b.channel, 'channel', ['instagram', 'facebook', 'whatsapp']) as Channel, real = keyFor(channel) ? await realAccount(channel) : undefined
  await withStore(who.storeId, async db => {
    const s = (await db.query('select handle, name, instagram from stores where id = $1', [who.storeId])).rows[0]
    const id = real?.id ?? `${channel}_${s.handle}`, name = real?.name ?? (channel === 'instagram' ? `@${s.instagram ?? s.handle}` : s.name)
    // The IDs of buyers belong to one account. Under another account they would mean nobody, or somebody else.
    if ((await db.query('select from channel_accounts a where channel = $1 and external_id <> $2 and exists (select from channel_people where account_id = a.id)', [channel, id])).rowCount) throw new AppError('OTHER_ACCOUNT', 409)
    await db.query(`insert into channel_accounts (store_id, channel, external_id, name) values ($1, $2, $3, $4) on conflict (store_id, channel) do update set status = 'on', external_id = excluded.external_id, name = excluded.name`, [who.storeId, channel, id, name])
  }).catch(err => { throw err.code === '23505' ? new AppError('ACCOUNT_IN_USE', 409) : err })
  return accounts(who)
}
export const disconnect = (who: Member, id: string) => withStore(who.storeId, async db => { if (!(await db.query(`update channel_accounts set status = 'off' where id = $1`, [id])).rowCount) throw new AppError('NOT_FOUND', 404) }).then(() => accounts(who))

// ───────── who is this? ─────────
/** The seller says that this Instagram person is the buyer of an order made elsewhere. A name alone never decides it. */
export const linkPerson = (who: Member, chatId: string, b: Body) => withStore(who.storeId, async db => {
  const ref = b.ref == null || b.ref === '' ? null : text(b.ref, 'ref', 12).toUpperCase(), o = ref && (await db.query('select customer_id from orders where public_ref = $1', [ref])).rows[0]
  if (ref && !o) throw new AppError('ORDER_NOT_FOUND', 404)
  const done = await db.query(`update channel_people p set customer_id = $2, linked_by = case when $2::uuid is null then null else 'seller' end from chats c where c.id = $1 and p.id = c.person_id returning p.id`, [chatId, o ? o.customer_id : null])
  if (!done.rowCount) throw new AppError('NOT_FOUND', 404)
  await db.query('update chats set facts_rev = facts_rev + 1 where id = $1', [chatId])
})

// ───────── numbers: plain counting, no AI ─────────
export const numbers = (who: Member) => withStore(who.storeId, async db => {
  const rows = async (sql: string) => (await db.query(sql)).rows, since = `now() - interval '30 days'`
  return {
    // Every step counts people, so one person asking five times is one.
    funnel: (await rows(`with p as (select id, customer_id from channel_people where id in (select person_id from comments where created_at > ${since} union select person_id from chats where person_id is not null))
      select (select count(*)::int from p) "people", (select count(distinct c.person_id)::int from chats c join messages m on m.chat_id = c.id where m.sender = 'buyer' and c.person_id in (select id from p)) "wroteToYou",
        (select count(distinct person_id)::int from quotes where person_id in (select id from p) and status <> 'requested') "gotAPrice", (select count(distinct person_id)::int from orders where person_id in (select id from p) and paid_paise > 0) "paid"`))[0],
    channels: await rows(`select a.channel, count(distinct p.id)::int "people", count(distinct o.id)::int "orders", coalesce(sum(o.paid_paise + o.cash_paise), 0)::float8 "paidPaise" from channel_accounts a left join channel_people p on p.account_id = a.id
      left join orders o on o.person_id = p.id and o.paid_paise > 0 and o.created_at > ${since} group by a.channel order by 4 desc`),
    asked: await rows(`select topic, count(*)::int n, count(*) filter (where answered)::int "ready" from (
        select split_part(note, ',', 1) topic, status = 'ready' or outcome is not null answered from ai_drafts where created_at > ${since} and note <> '' and status <> 'stale' union all select topic, true from comments where created_at > ${since} and topic is not null) x
      where topic !~ '^(hello|thanks|chat|info)$' group by topic order by n desc limit 8`),
    posts: await rows(`select c.post_title "post", count(distinct c.id)::int "comments", count(distinct o.id)::int "orders", coalesce(sum(distinct o.paid_paise), 0)::float8 "paidPaise" from comments c left join orders o on o.person_id = c.person_id and o.paid_paise > 0 and o.created_at > c.created_at
      where c.created_at > ${since} group by c.post_id, c.post_title order by 4 desc, 2 desc limit 5`),
    replies: (await rows(`select count(*) filter (where outcome = 'sent')::int "asWritten", count(*) filter (where outcome = 'edited')::int "edited", count(*) filter (where status in ('needs_seller','blocked','failed') and outcome is null)::int "yours" from ai_drafts where created_at > ${since}`))[0],
    // Each line opens the chats behind it.
    readyToBuy: await rows(`select q.id "quoteId", chat_of(null, q.id) "chatId", coalesce(u.name, p.name, p.handle) "buyer", q.brief->>'item' "item", q.total_paise::float8 "totalPaise", q.expires_at "openUntil" from quotes q left join customers u on u.id = q.customer_id left join channel_people p on p.id = q.person_id
      where q.status = 'sent' and q.expires_at > now() order by q.expires_at limit 20`),
  }
}, true)
