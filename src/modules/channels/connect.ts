// How a seller connects their own Instagram, Facebook or WhatsApp. They sign in on Meta's page, so we never see a password.
// Meta gives a key for that one shop. It is kept locked, tried once a day, and deleted when they turn the channel off.
import { AppError, log, pool, sha256, withStore } from '../../db.ts'
import { type Body, oneOf } from '../../input.ts'
import type { Member } from '../../permissions.ts'
import { lock, signed, unlock } from '../../secret.ts'
import { isUuid } from '../chat/index.ts'
import type { Channel, Inbound } from './meta.ts'
import { type Account, ask, env, envAccount, envKey, isReal, type Key, newsOff, newsOn, VERSION } from './real.ts'

export const SITE = process.env.SITE_URL ?? 'http://localhost:8787'
const CHANNELS = ['instagram', 'facebook', 'whatsapp']
type Row = { id: string; store_id: string; channel: Channel; external_id: string; business_id: string | null; key_locked: string | null }

/** The shop's own key, or the one in .env. Nothing when the lock does not open, which counts as "connect again". */
export function keyOf(a: Pick<Row, 'store_id' | 'channel' | 'external_id' | 'key_locked'>): Key | undefined {
  if (!a.key_locked) return envKey(a.channel)
  const token = unlock(a.key_locked, `${a.store_id}:${a.channel}:${a.external_id}`)
  return token ? { token, host: 'facebook' } : undefined
}
export const accounts = (who: Member) => withStore(who.storeId, async db => (await db.query(`select id, channel, name, status, created_at "since" from channel_accounts order by channel`)).rows)

// ───────── signing in at Meta ─────────
const back = () => `${SITE}/api/meta/back`
/** The number of the sign-in window that you made on Meta's website. Without one, only your own key from .env or a pretend account connects. */
const loginOf = (channel: Channel) => env('APP_ID') && env('APP_SECRET') ? env(`${channel.toUpperCase()}_LOGIN`) : undefined

export async function connect(who: Member, b: Body, session = '') {
  const channel = oneOf(b.channel, 'channel', CHANNELS) as Channel, login = loginOf(channel)
  if (login) {
    // Good for 30 minutes, for this shop, and only in the browser that started it.
    const what = `${who.storeId}.${channel}.${Date.now() + 1_800_000}`, page = new URL(`https://www.facebook.com/${VERSION()}/dialog/oauth`)
    for (const [k, v] of Object.entries({ client_id: env('APP_ID')!, config_id: login, redirect_uri: back(), response_type: 'code', state: `${what}.${signed('connect', `${what}.${sha256(session)}`)}` })) page.searchParams.set(k, v)
    // Shows both "Log in with Instagram" and "with Facebook".
    if (channel === 'instagram') page.searchParams.set('prompt', 'login')
    // Keeps the seller's own WhatsApp Business app working. shortcut: Meta describes this only for its own script, not for a link. If a real sign-in ignores it, one page must load that script.
    if (channel === 'whatsapp') page.searchParams.set('extras', JSON.stringify({ setup: {}, featureType: 'whatsapp_business_app_onboarding' }))
    return { go: page.href }
  }
  if (process.env.NODE_ENV === 'production') throw new AppError('CHANNEL_NOT_READY', 503)
  const key = envKey(channel)
  await keep(who, channel, key && await envAccount(channel, key))
  return accounts(who)
}

/** Which shop and channel this answer from Meta belongs to. Nothing when it is too old, changed, or started in another browser. */
export function readSignIn(state: string | null, session = ''): { storeId: string; channel: Channel } | undefined {
  const [storeId = '', channel = '', until = '', given = ''] = (state ?? '').split('.')
  return isUuid(storeId) && CHANNELS.includes(channel) && Number(until) > Date.now() && given === signed('connect', `${storeId}.${channel}.${until}.${sha256(session)}`) ? { storeId, channel: channel as Channel } : undefined
}

/** Meta sent the seller back with a code that works once. It becomes the key. */
export async function finishSignIn(who: Member, channel: Channel, code: string | null): Promise<void> {
  if (!code) throw new AppError('SIGN_IN_STOPPED', 409)
  const { access_token: token } = await ask(undefined, `oauth/access_token?${new URLSearchParams({ client_id: env('APP_ID') ?? '', client_secret: env('APP_SECRET') ?? '', redirect_uri: back(), code })}`)
  if (typeof token !== 'string') throw new AppError('KEY_REFUSED', 409)
  const found = await shared(channel, { token, host: 'facebook' })
  if (!found.length) throw new AppError(channel === 'whatsapp' ? 'WHATSAPP_APP_NEEDED' : 'NOTHING_SHARED', 409)
  // Two accounts ticked: the one this shop already uses, or the one written on its page. Never a guess.
  const known = found.length > 1 && await withStore(who.storeId, async db => (await db.query(`select (select external_id from channel_accounts where channel = $2) id, lower('@' || instagram) name from stores where id = $1`, [who.storeId, channel])).rows[0])
  const one = known ? found.find(a => a.id === known.id) ?? found.find(a => channel === 'instagram' && a.name.toLowerCase() === known.name) : found[0]
  if (!one) throw new AppError('SHARE_ONE', 409)
  await keep(who, channel, one, true)
}

/** What the seller ticked on Meta's page. */
async function shared(channel: Channel, key: Key): Promise<Account[]> {
  if (channel === 'instagram') return ((await ask(key, 'me/assigned_instagram_accounts?fields=id,username')).data ?? []).map((a: any) => ({ id: String(a.id), name: `@${a.username}`, key }))
  // A Page has a key of its own, made from the seller's.
  if (channel === 'facebook') return ((await ask(key, 'me/accounts?fields=id,name,access_token')).data ?? []).filter((p: any) => p.access_token).map((p: any) => ({ id: String(p.id), name: p.name, key: { token: p.access_token, host: 'facebook' } }))
  const about = await ask({ token: `${env('APP_ID')}|${env('APP_SECRET')}`, host: 'facebook' }, `debug_token?input_token=${encodeURIComponent(key.token)}`)
  const business = about.data?.granular_scopes?.find((s: any) => s.scope === 'whatsapp_business_management')?.target_ids?.[0]      // the newest one comes first
  if (!business) return []
  // Only a number that stays in the seller's own WhatsApp Business app. Any other would stop working there.
  return ((await ask(key, `${business}/phone_numbers?fields=id,display_phone_number,verified_name,is_on_biz_app`)).data ?? []).filter((n: any) => n.is_on_biz_app).map((n: any) => ({ id: String(n.id), name: n.verified_name ?? n.display_phone_number, key, business: String(business) }))
}

/** Saves the account for this shop and switches its news on. When Meta refuses, nothing is saved. */
async function keep(who: Member, channel: Channel, real?: Account, own = false) {
  await withStore(who.storeId, async db => {
    const s = (await db.query('select handle, name, instagram from stores where id = $1', [who.storeId])).rows[0]
    const id = real?.id ?? `${channel}_${s.handle}`, name = real?.name ?? (channel === 'instagram' ? `@${s.instagram ?? s.handle}` : s.name)
    // The IDs of buyers belong to one account. Under another account they would mean nobody, or somebody else.
    if ((await db.query('select from channel_accounts a where channel = $1 and external_id <> $2 and exists (select from channel_people where account_id = a.id)', [channel, id])).rowCount) throw new AppError('OTHER_ACCOUNT', 409)
    await db.query(`insert into channel_accounts (store_id, channel, external_id, name, key_locked, business_id) values ($1, $2, $3, $4, $5, $6)
      on conflict (store_id, channel) do update set status = 'on', external_id = excluded.external_id, name = excluded.name, key_locked = excluded.key_locked, business_id = excluded.business_id, checked_at = now()`,
      [who.storeId, channel, id, name, real && own ? lock(real.key.token, `${who.storeId}:${channel}:${id}`) : null, real?.business ?? null])
    if (real) await newsOn(channel, real)
    // Meta ends the connection after 24 hours if we never ask for the old chats and contacts. We ask, and do not read them.
    if (own && channel === 'whatsapp') for (const sync_type of ['smb_app_state_sync', 'history']) await ask(real!.key, `${id}/smb_app_data`, { messaging_product: 'whatsapp', sync_type }).catch(err => { if (err.message !== 'KEY_REFUSED') throw err; log('whatsapp_sync_refused', { sync_type, meta: err.data.meta }) })
  }).catch(err => { throw err.code === '23505' ? new AppError('ACCOUNT_IN_USE', 409) : err })
}

// ───────── ending it ─────────
const ROW = 'select id, store_id, channel, external_id, business_id, key_locked from channel_accounts where id = $1'
const withKey = (a: Row) => { const key = isReal(a.external_id) ? keyOf(a) : undefined; return key && { id: a.external_id, key, business: a.business_id ?? undefined } }

/** The key is deleted here first. Then Meta is told to stop sending. */
export async function disconnect(who: Member, id: string) {
  const old = await withStore(who.storeId, async db => {
    const a = (await db.query(`${ROW} for update`, [id])).rows[0] as Row | undefined
    if (!a) throw new AppError('NOT_FOUND', 404)
    await db.query(`update channel_accounts set status = 'off', key_locked = null, business_id = null where id = $1`, [id])
    return a
  })
  const real = withKey(old)
  if (real) await newsOff(old.channel, real).catch(err => log('news_off_failed', { channel: old.channel, code: err.message }))
  return accounts(who)
}

/** Worker only: the seller removed us inside WhatsApp. News older than the newest sign-in changes nothing. */
export const removed = (storeId: string, n: Inbound) => withStore(storeId, async db => (await db.query(`update channel_accounts set status = 'reconnect', key_locked = null, checked_at = now() where business_id = $1 and status = 'on' and checked_at < coalesce($2, now())`, [n.account, n.at ?? null])).rowCount ? 'REMOVED' : 'OLD_NEWS')

/** Worker only, once a day for each key: nobody tells us when a seller removes us inside Instagram or Facebook. */
export async function checkKeys(): Promise<void> {
  for (const { store_id, account_id } of (await pool.query('select * from keys_to_check()')).rows) {
    const a = await withStore(store_id, async db => (await db.query(ROW, [account_id])).rows[0] as Row), real = withKey(a)
    const good = real ? await newsOn(a.channel, real).then(() => true, err => err.message === 'KEY_REFUSED' ? false : undefined) : false
    if (good === undefined) continue                             // Meta did not answer. Asked again in an hour
    // The same key as we tried, because the seller may have connected again meanwhile.
    await withStore(store_id, db => db.query(`update channel_accounts set checked_at = now(), status = case when $3 then status else 'reconnect' end where id = $1 and key_locked = $2 and status = 'on'`, [account_id, a.key_locked, good]))
    if (!good) log('key_ended', { channel: a.channel })
  }
}
