import type { PoolClient } from 'pg'
import { AppError, pool, sha256, withStore } from '../../db.ts'

export type Side = 'buyer' | 'seller'
/** Proof that this person may use this chat. Made only by the two functions below. */
export type Access = { side: Side; storeId: string; chatId: string }
export type Message = { seq: number; sender: Side; body: string; at: string }

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export const isUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

/** A buyer has no login. The secret link from their quote or order opens one chat only. */
export async function buyerAccess(token: string): Promise<Access> {
  const hash = sha256(token)
  const found = await pool.query(`select coalesce(find_store('order_token', $1), find_store('quote_token', $1)) store`, [hash])
  const storeId = found.rows[0].store
  if (!storeId) throw new AppError('LINK_NOT_FOUND', 404)
  return withStore(storeId, async db => {
    const { rows } = await db.query(`select id from chats where order_id = (select id from orders where access_token_hash = $1)
      or quote_id = (select id from quotes where token_hash = $1)`, [hash])
    if (!rows[0]) throw new AppError('CHAT_NOT_FOUND', 404)
    return { side: 'buyer', storeId, chatId: rows[0].id }
  })
}

/** A seller needs a valid login and must belong to this store. */
export async function sellerStore(session: string | undefined, storeId: string): Promise<string> {
  if (!session) throw new AppError('LOGIN_NEEDED', 401)
  const { rows } = await pool.query(`select exists (select from store_members m where m.user_id = s.user_id and m.store_id = $2) member
    from sessions s where s.token_hash = $1 and s.expires_at > now()`, [sha256(session), isUuid(storeId) ? storeId : null])
  if (!rows[0]) throw new AppError('LOGIN_NEEDED', 401)
  if (!rows[0].member) throw new AppError('NOT_YOUR_STORE', 403)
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
    const { rows } = await db.query('select * from post_message($1, $2, $3, $4, $5)', [who.chatId, who.side, clientId, body.trim(), draftId ?? null])
    return toMessage(rows[0])
  })
}

/** Messages after the one this screen saw last, 200 at a time. */
export const messagesAfter = (db: PoolClient, chatId: string, seq: number): Promise<Message[]> =>
  db.query('select seq, sender, body, created_at from messages where chat_id = $1 and seq > $2 order by seq limit 200', [chatId, seq])
    .then(r => r.rows.map(toMessage))

export const inbox = (storeId: string) => withStore(storeId, async db => (await db.query(
  `select c.id "chatId", u.name "buyer", coalesce(o.state, q.status) "stage", m.sender "lastSender", m.body "lastMessage", m.created_at "lastAt"
   from chats c join customers u on u.id = c.customer_id left join orders o on o.id = c.order_id left join quotes q on q.id = c.quote_id
   left join messages m on m.chat_id = c.id and m.seq = c.last_seq
   order by m.created_at desc nulls last limit 50`)).rows)
