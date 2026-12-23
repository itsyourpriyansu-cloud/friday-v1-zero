import type { PoolClient } from 'pg'
import { AppError, pool, sha256, withStore } from '../../db.ts'
import { type Action, allow, type Member } from '../../permissions.ts'

export type Side = 'buyer' | 'seller'
/** Proof that this person may use this chat. Made only by the two functions below. */
export type Access = { side: Side; storeId: string; chatId: string }
export type Message = { seq: number; sender: Side; body: string; at: string }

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
    const { rows } = await db.query(`select id from chats where order_id = (select id from orders where access_token_hash = $1)
      or quote_id = (select id from quotes where token_hash = $1) or id = (select chat_id from chat_links where token_hash = $1 and expires_at > now())`, [hash])
    if (!rows[0]) throw new AppError('CHAT_NOT_FOUND', 404)
    return { side: 'buyer', storeId, chatId: rows[0].id }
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

const toMessage = (r: { seq: number; sender: Side; body: string; created_at: Date }): Message =>
  ({ seq: r.seq, sender: r.sender, body: r.body, at: r.created_at.toISOString() })

export async function send(who: Access, input: { clientId?: unknown; body?: unknown; draftId?: unknown }): Promise<Message> {
  const { clientId, body, draftId } = input
  if (!isUuid(clientId)) throw new AppError('BAD_CLIENT_ID', 400)
  if (typeof body !== 'string' || !body.trim() || body.length > 2000 || body.includes('\0')) throw new AppError('BAD_MESSAGE', 400)
  if (draftId != null && (who.side !== 'seller' || !isUuid(draftId))) throw new AppError('BAD_DRAFT', 400)
  return withStore(who.storeId, async db => {
    if (who.side === 'buyer') {
      const { rows: [recent] } = await db.query(`select count(*)::int n from messages where chat_id = $1 and sender = 'buyer' and created_at > now() - interval '1 minute' and client_id <> $2`, [who.chatId, clientId])
      if (recent.n >= BUYER_MESSAGES_A_MINUTE) throw new AppError('TOO_FAST', 429)
    }
    const { rows } = await db.query('select * from post_message($1, $2, $3, $4, $5)', [who.chatId, who.side, clientId, body.trim(), draftId ?? null])
    return toMessage(rows[0])
  })
}

/** Messages after the one this screen saw last, 200 at a time. */
export const messagesAfter = (db: PoolClient, chatId: string, seq: number): Promise<Message[]> =>
  db.query('select seq, sender, body, created_at from messages where chat_id = $1 and seq > $2 order by seq limit 200', [chatId, seq])
    .then(r => r.rows.map(toMessage))

/** Every chat, sorted by what the seller has to do. Longest waiting first, finished ones last. */
export const inbox = (storeId: string) => withStore(storeId, async db => (await db.query(
  `select c.id "chatId", u.name "buyer", coalesce(o.state, q.status) "stage", m.sender "lastSender", m.body "lastMessage", m.created_at "lastAt", c.waiting_since "waitingSince",
     case when c.waiting_since is null or d.status = 'no_reply' then 'answered' when d.status = 'ready' then 'ready' when d.status in ('waiting','working') then 'preparing'
       when (d.status is null or d.status = 'stale') and s.auto_drafts then 'preparing' else 'needs_you' end "group",
     nullif(d.note, '') "about", case when d.status in ('needs_seller','blocked','failed') then d.reason end "why", case when d.status = 'ready' then jsonb_build_object('id', d.id, 'body', d.body) end "draft"
   from chats c join stores s on s.id = c.store_id join customers u on u.id = c.customer_id left join orders o on o.id = c.order_id left join quotes q on q.id = c.quote_id
   left join messages m on m.chat_id = c.id and m.seq = c.last_seq
   left join lateral (select id, status, note, reason, body, outcome from ai_drafts where chat_id = c.id and (for_seq = c.last_seq or for_seq is null) order by created_at desc limit 1) d on d.outcome is null
   order by c.waiting_since is null, c.waiting_since, m.created_at desc nulls last limit 200`)).rows)
