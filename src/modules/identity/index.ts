// Who is this? Sellers and you sign in with a phone number and a code. Buyers never sign in, they have a private link.
import { randomBytes, randomInt } from 'node:crypto'
import { AppError, pool, sha256 } from '../../db.ts'
import { type Body, phone as readPhone } from '../../input.ts'
import { limit } from '../../limit.ts'
import { signed } from '../../secret.ts'
import { sendCodeMessage } from '../notify/index.ts'

type Purpose = 'login' | 'updates'
const hash = (phone: string, purpose: Purpose, code: string) => signed('code', `${purpose}:${phone}:${code}`)

export async function sendCode(phone: string, purpose: Purpose, ip: string) {
  limit(`code:${phone}`, 5, 60)
  limit(`code-ip:${ip}`, 30, 60)
  const code = String(randomInt(1_000_000)).padStart(6, '0')
  await pool.query(`insert into phone_codes (phone, purpose, code_hash) values ($1, $2, $3)
    on conflict (phone, purpose) do update set code_hash = excluded.code_hash, tries = 0, expires_at = now() + interval '10 minutes'`, [phone, purpose, hash(phone, purpose, code)])
  await sendCodeMessage(phone, code)
}
export async function checkCode(phone: string, purpose: Purpose, code: unknown) {
  // The try is counted first, so guessing from many screens at once does not help.
  const row = (await pool.query('update phone_codes set tries = tries + 1 where phone = $1 and purpose = $2 and tries < 5 and expires_at > now() returning code_hash, tries', [phone, purpose])).rows[0]
  if (!row) throw new AppError('CODE_ENDED', 410)
  const given = hash(phone, purpose, typeof code === 'string' ? code.trim() : '')
  if (row.code_hash !== given) throw new AppError('WRONG_CODE', 422, { triesLeft: 5 - row.tries })
  if (!(await pool.query('delete from phone_codes where phone = $1 and purpose = $2 and code_hash = $3', [phone, purpose, given])).rowCount) throw new AppError('CODE_ENDED', 410)
}

export const askLogin = (b: Body, ip: string) => sendCode(readPhone(b.phone), 'login', ip)
/** Returns the secret for the seller's cookie. A new number becomes a new user. */
export async function login(b: Body): Promise<string> {
  const phone = readPhone(b.phone), session = randomBytes(32).toString('base64url')
  await checkCode(phone, 'login', b.code)
  await pool.query(`with u as (insert into users (phone) values ($1) on conflict (phone) do update set alerts_off = users.alerts_off returning id)
    insert into sessions select $2, id, now() + interval '30 days' from u`, [phone, sha256(session)])
  return session
}
export const logout = (session: string | undefined) => pool.query('delete from sessions where token_hash = $1', [sha256(session ?? '')])

export async function user(session: string | undefined): Promise<{ id: string; phone: string | null; name: string | null; isAdmin: boolean }> {
  const { rows } = await pool.query(`select u.id, u.phone, u.name, u.is_admin "isAdmin" from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha256(session ?? '')])
  if (!rows[0]) throw new AppError('LOGIN_NEEDED', 401)
  return rows[0]
}
export async function me(session: string | undefined) {
  const { id, ...who } = await user(session)
  return { ...who, shops: (await pool.query(`select s.id, s.handle, s.name, s.vertical "type", s.status, m.role from store_members m join stores s on s.id = m.store_id where m.user_id = $1 order by s.created_at`, [id])).rows }
}
/** You, the founder. shortcut: a phone code only, add an authenticator app before the site is public. */
export async function admin(session: string | undefined): Promise<string> {
  const u = await user(session)
  if (!u.isAdmin) throw new AppError('NOT_FOUND', 404)
  return u.id
}
