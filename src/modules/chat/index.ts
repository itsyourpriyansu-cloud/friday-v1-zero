import type { PoolClient } from 'pg'
import { AppError, pool, sha256, withStore } from '../../db.ts'
import { type Body, list, oneOf, uuid } from '../../input.ts'
import { stage } from '../../shop-types.ts'
import { usePhotos } from '../shop/index.ts'
import { type Action, allow, type Member } from '../../permissions.ts'

export type Side = 'buyer' | 'seller'
/** Proof that this person may use this chat. Made only by the two functions below. */
/** `since`: a buyer's page shows a talk only from the moment they asked or ordered. What they wrote before on Instagram stays there. */
export type Access = { side: Side; storeId: string; chatId: string; since?: Date }
/** `via`: typed on our page, or on Instagram, Facebook or WhatsApp. */
export type Message = { seq: number; sender: Side; body: string; at: string; via: 'app' | 'channel'; photos: string[]; deleted: boolean }

/** A person cannot type faster than this. A script can. */
const BUYER_MESSAGES_A_MINUTE = Number(process.env.BUYER_MESSAGES_A_MINUTE ?? 20)
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/** A buyer has no login. The secret link from their quote or order opens one chat only. */
export async function buyerAccess(token: string): Promise<Access> {
  const hash = sha256(token)
  const found = await pool.query(`select coalesce(find_store('order_token', $1), find_store('quote_token', $1), find_store('chat_link', $1)) store`, [hash])
  const storeId = found.rows[0].store
  if (!storeId) throw new AppError('LINK_NOT_FOUND', 404)
  return withStore(storeId, async db => {
    const r = (await db.query(`select coalesce((select chat_id from k), chat_of((select id from o), (select id from q))) id, (select seller_saw from k) seller_saw, (select person_id from chats where id = (select chat_id from k)) is not null or (select person_id from o) is not null or (select person_id from q) is not null talk,
        least((select created_at from o), (select created_at from q)) since from (select 1) x`.replace(/^/, `with k as (select chat_id, order_id, quote_id, seller_saw from chat_links where token_hash = $1 and expires_at > now()), o as (select id, created_at, person_id, quote_id from orders where access_token_hash = $1 or id = (select order_id from k) limit 1),
        q as (select id, created_at, person_id from quotes where token_hash = $1 or id = (select quote_id from k) or id = (select quote_id from o) limit 1) `), [hash])).rows[0]
    if (!r.id) throw new AppError('CHAT_NOT_FOUND', 404)
    // The seller can read this link in the talk, so it must not let anyone write as the buyer.
    if (r.seller_saw) throw new AppError('PROVE_PHONE', 403)
    return { side: 'buyer', storeId, chatId: r.id, since: r.talk ? r.since ?? new Date() : undefined }
  })
}

/** A seller needs a valid login and must belong to this store. Their role decides what they may do there. */
export async function sellerMember(session: string | undefined, storeId: string): Promise<Member> {
  if (!session) throw new AppError('LOGIN_NEEDED', 401)
  const { rows } = await pool.query(`select s.user_id, (select m.role from store_members m where m.user_id = s.user_id and m.store_id = $2) "role"
    from sessions s where s.token_hash = $1 and s.expires_at > now()`, [sha256(session), isUuid(storeId) ? storeId : null])
  if (!rows[0]) throw new AppError('LOGIN_NEEDED', 401)
  if (!rows[0].role) throw new AppError('NOT_YOUR_STORE', 403)
  return { storeId, userId: rows[0].user_id, role: rows[0].role }
}
/** The same, for one kind of action. */
export async function sellerStore(session: string | undefined, storeId: string, action: Action = 'reply'): Promise<string> {
  allow(await sellerMember(session, storeId), action)
  return storeId
}

export async function sellerAccess(session: string | undefined, storeId: string, chatId: string): Promise<Access> {
  await sellerStore(session, storeId)
  if (!isUuid(chatId)) throw new AppError('CHAT_NOT_FOUND', 404)
  return withStore(storeId, async db => {
    const { rowCount } = await db.query('select from chats where id = $1', [chatId])
    if (!rowCount) throw new AppError('CHAT_NOT_FOUND', 404)
    return { side: 'seller', storeId, chatId }
  })
}

const toMessage = (r: { seq: number; sender: Side; body: string; created_at: Date; via: 'app' | 'channel'; photo_ids: string[]; is_deleted: boolean }): Message =>
  ({ seq: r.seq, sender: r.sender, body: r.body, at: r.created_at.toISOString(), via: r.via, photos: r.photo_ids, deleted: r.is_deleted })

export async function send(who: Access, input: { clientId?: unknown; body?: unknown; draftId?: unknown; photos?: unknown; to?: unknown }): Promise<Message> {
  const { clientId, draftId } = input, photos = who.side === 'buyer' ? list(input.photos ?? [], 'photos', 6).map(p => uuid(p, 'photos')) : [], body = photos.length && !input.body ? 'Photo' : input.body
  if (!isUuid(clientId)) throw new AppError('BAD_CLIENT_ID', 400)
  if (typeof body !== 'string' || !body.trim() || body.length > 2000 || body.includes('\0')) throw new AppError('BAD_MESSAGE', 400)
  if (draftId != null && (who.side !== 'seller' || !isUuid(draftId))) throw new AppError('BAD_DRAFT', 400)
  return withStore(who.storeId, async db => {
    if (who.side === 'buyer') {
      const { rows: [recent] } = await db.query(`select count(*)::int n from messages where chat_id = $1 and sender = 'buyer' and created_at > now() - interval '1 minute' and client_id <> $2`, [who.chatId, clientId])
      if (recent.n >= BUYER_MESSAGES_A_MINUTE) throw new AppError('TOO_FAST', 429)
    }
    // The seller's screen said where this would go. If the buyer wrote from another place meanwhile, it must not go there unseen.
    if (who.side === 'seller' && input.to !== undefined) {
      await db.query('select from chats where id = $1 for update', [who.chatId])
      if ((await db.query('select reply_goes($1) goes', [who.chatId])).rows[0].goes !== input.to) throw new AppError('PLACE_CHANGED', 409)
    }
    await usePhotos(db, photos, 'chat')
    const { rows } = await db.query('select * from post_message($1, $2, $3, $4, $5, $6)', [who.chatId, who.side, clientId, body.trim(), draftId ?? null, photos])
    return toMessage(rows[0])
  })
}

/** Messages after the one this screen saw last, 200 at a time. */
export const messagesAfter = (db: PoolClient, who: Access, seq: number): Promise<Message[]> =>
  db.query('select * from messages where chat_id = $1 and seq > $2 and created_at >= $3 order by seq limit 200', [who.chatId, seq, who.since ?? new Date(0)])
    .then(r => r.rows.map(toMessage))
/** What can change after a message was shown: it was taken back, or it did or did not reach Instagram. */
export const messageNews = async (db: PoolClient, who: Access) => (await db.query(`select (select coalesce(jsonb_agg(seq order by seq), '[]') from messages where chat_id = c.id and is_deleted) "deleted"${who.side === 'buyer' ? '' : `, reply_goes(c.id) "goes", c.send_to "sendTo", (select jsonb_build_object('channel', channel, 'page', page) from chat_places(c.id)) "can", c.reply_until "replyUntil",
    (select coalesce(jsonb_object_agg(seq, jsonb_build_object('status', status, 'code', error_code)), '{}') from channel_sends where chat_id = c.id) "sends"`} from chats c where id = $1`, [who.chatId])).rows[0]
/** A photo opens for the people in that chat only. */
export const chatPhotos = (who: Access) => withStore(who.storeId, async db => (await db.query('select unnest(photo_ids) id from messages where chat_id = $1 and created_at >= $2', [who.chatId, who.since ?? new Date(0)])).rows.map(r => r.id as string))

/** Everything beside the messages: who this is, where they write from, and every request and order they have with this shop. */
export const thread = (who: Access) => withStore(who.storeId, async db => {
  const c = (await db.query(`select c.id "chatId", coalesce(u.name, p.name, p.handle, 'Buyer') "buyer", a.channel, p.handle, p.linked_by "linkedBy", coalesce(c.customer_id, case when p.linked_by in ('phone','seller') then p.customer_id end) customer, c.person_id person, c.quote_id quote, c.order_id "order",
      (select vertical from stores where id = c.store_id) shop, ai_on(c.store_id) "writes", c.waiting_since "waitingSince" from chats c left join channel_people p on p.id = c.person_id left join channel_accounts a on a.id = p.account_id left join customers u on u.id = coalesce(c.customer_id, p.customer_id) where c.id = $1`, [who.chatId])).rows[0]
  const { customer, person, quote, order, shop, ...rest } = c
  return { ...rest,
    orders: (await db.query(`select o.id, o.public_ref "ref", o.state, o.due_at "due", (o.total_paise - o.paid_paise - o.cash_paise)::float8 "leftPaise", (select string_agg(title, ', ' order by title) from order_items where order_id = o.id) "item" from orders o where o.id = $1 or o.person_id = $2 or ($2::uuid is not null and o.customer_id = $3) order by o.created_at desc limit 10`, [order, person, customer])).rows.map(o => ({ ...o, stage: stage(shop, o.state).order_status })),
    quotes: (await db.query(`select q.id, q.status, q.brief->>'item' "item", q.total_paise::float8 "totalPaise", q.wanted_on::text "wantedOn" from quotes q where (q.id = $1 or q.person_id = $2) and q.status in ('requested','sent') order by q.created_at desc limit 5`, [quote, person])).rows,
    comments: person ? (await db.query(`select body, post_title "post", created_at "at", public_reply "publicReply" from comments where person_id = $1 and status = 'answered' order by created_at limit 20`, [person])).rows : [],
  }
}, true)

/** The seller's switch for one talk: by itself, always Instagram, or only the buyer's page here. */
export const setPlace = (who: Access, b: Body) => withStore(who.storeId, async db => {
  await db.query('update chats set send_to = $2 where id = $1', [who.chatId, oneOf(b.to, 'to', ['auto', 'channel', 'page'])])
  await db.query(`select pg_notify('chat', $1)`, [who.chatId])
  return messageNews(db, who)
})

/** Every chat, sorted by what the seller has to do. Longest waiting first, finished ones last. */
export const inbox = (storeId: string) => withStore(storeId, async db => (await db.query(
  `select c.id "chatId", coalesce(u.name, p.name, p.handle, 'Buyer') "buyer", a.channel, coalesce(o.state, q.status) "stage", coalesce((select string_agg(title, ', ' order by title) from order_items where order_id = o.id), q.brief->>'item') "item",
     case when c.person_id is not null and c.waiting_since is not null and reply_goes(c.id) = 'channel' then c.reply_until end "replyUntil", case when c.person_id is not null then reply_goes(c.id) end "goes",
     exists (select from channel_sends where chat_id = c.id and status in ('failed','unknown') and seq = c.last_seq) "notDelivered", m.sender "lastSender", m.body "lastMessage", m.created_at "lastAt", c.waiting_since "waitingSince",
     case when c.waiting_since is null or d.status = 'no_reply' then 'answered' when d.status = 'ready' then 'ready' when d.status in ('waiting','working') then 'preparing'
       when (d.status is null or d.status = 'stale') and s.auto_drafts and w.writes then 'preparing' else 'needs_you' end "group",
     nullif(d.note, '') "about", case when d.status in ('needs_seller','blocked','failed') then d.reason when not w.writes then 'AI_OFF' end "why", case when d.status = 'ready' then jsonb_build_object('id', d.id, 'body', d.body) end "draft"
   from chats c join stores s on s.id = c.store_id cross join lateral (select ai_on(s.id) writes) w left join channel_people p on p.id = c.person_id left join channel_accounts a on a.id = p.account_id left join lateral deal_of(c.person_id) k on true
   left join customers u on u.id = coalesce(c.customer_id, p.customer_id) left join orders o on o.id = coalesce(c.order_id, k.order_id) left join quotes q on q.id = coalesce(c.quote_id, k.quote_id)
   left join messages m on m.chat_id = c.id and m.seq = c.last_seq
   left join lateral (select id, status, note, reason, body, outcome from ai_drafts where chat_id = c.id and (for_seq = c.last_seq or for_seq is null) order by created_at desc limit 1) d on d.outcome is null
   order by c.waiting_since is null, c.waiting_since, m.created_at desc nulls last limit 200`)).rows)
