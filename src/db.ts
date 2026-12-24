import { createHash } from 'node:crypto'
import pg from 'pg'

const url = process.env.DATABASE_URL ?? 'postgres://app_user@127.0.0.1:55432/thezeroapp'
export const pool = new pg.Pool({ connectionString: url, max: 10 })
pool.on('error', err => log('db_connection_lost', { code: (err as { code?: string }).code }))

/** An error we expect, with a code the screen can act on. */
export class AppError extends Error {
  readonly status: number
  /** Extra details for the screen, such as the new price. */
  readonly data: object
  constructor(code: string, status: number, data: object = {}) { super(code); this.status = status; this.data = data }
}

export const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')
/** The same text always gives the same ID, so news that arrives twice is saved once. */
export const uuidOf = (text: string) => sha256(text).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*$/, '$1-$2-5$3-8$4-$5')

/** One JSON line. Never pass names, phones, tokens or message text here. */
export function log(event: string, data: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...data }))
}

/** Each shop is kept apart by the database, but only for a limited user. With a wrong login the wall is silently off, so we stop instead. */
export async function requireWall(db: { query: pg.Pool['query'] } = pool) {
  const { rows } = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relrowsecurity and not row_security_active(oid)`)
  if (rows.length) throw new Error('SHOPS_NOT_SEPARATED: this database user can read every shop. Connect as app_user.')
}

/** Runs work inside one transaction that can see only this store's rows. With readOnly, the database itself refuses any change. */
export async function withStore<T>(storeId: string, work: (db: pg.PoolClient) => Promise<T>, readOnly = false): Promise<T> {
  const db = await pool.connect()
  let broken: Error | undefined
  try {
    await db.query(`begin${readOnly ? ' read only' : ''}; select set_config('app.store_id', ${pg.escapeLiteral(storeId)}, true)`)   // one trip, not two
    const result = await work(db)
    await db.query('commit')
    return result
  } catch (err) {
    await db.query('rollback').catch(e => { broken = e })
    throw err
  } finally { db.release(broken) }
}

/** Says who is acting, so the order's history is right. Lasts until the transaction ends. */
export const actAs = (db: pg.PoolClient, who: 'buyer' | 'creator' | 'admin') => db.query(`select set_config('app.actor', $1, true)`, [who])
/** Asks the worker to send one message. The same key is never sent twice. */
export const tell = (db: pg.PoolClient, storeId: string, topic: string, key: string, about: { order?: string; quote?: string } = {}) =>
  db.query('select tell($1, $2, $3, $4, $5)', [storeId, topic, key, about.order ?? null, about.quote ?? null])

/** Calls back whenever PostgreSQL announces something. Reconnects by itself, then calls onReconnect to catch up. */
export async function listen(channel: 'chat' | 'draft', onNotice: (payload: string) => void, onReconnect: () => void) {
  let client: pg.Client | undefined, stopped = false, retry: NodeJS.Timeout | undefined
  const connect = async () => {
    const c = new pg.Client({ connectionString: url })
    let lost = false
    const again = () => {
      if (lost || stopped) return
      lost = true
      c.end().catch(() => {})
      log('listen_lost', { channel })
      retry = setTimeout(() => connect().then(onReconnect, () => {}), 500)
    }
    c.on('error', again)
    c.on('end', again)
    c.on('notification', n => onNotice(n.payload ?? ''))
    try {
      await c.connect()
      await c.query(`listen ${channel}`)
    } catch (err) { again(); throw err }
    client = c
  }
  await connect()
  return async () => { stopped = true; clearTimeout(retry); await client?.end().catch(() => {}) }
}
