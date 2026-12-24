// The real Instagram, Facebook and WhatsApp. Written from Meta's documents and tested against a stand-in for Meta.
// Not yet run with a real account: that needs your keys in the .env file. Steps: sops/08-test-with-real-accounts.md
// How a seller connects their own account is in connect.ts.
import { AppError } from '../../db.ts'
import type { Sent } from '../notify/index.ts'
import type { Channel, Outgoing } from './meta.ts'

/** Pretend accounts are called "instagram_theirshop". Meta's own IDs are numbers only. */
export const isReal = (account: string) => /^\d+$/.test(account)
export const env = (name: string) => process.env[`META_${name}`]?.trim() || undefined
/** Opens one account at Meta. Only the Instagram key you make by hand for .env uses Instagram's own address. */
export type Key = { token: string; host: 'facebook' | 'instagram' }
export const envKey = (channel: Channel): Key | undefined => { const token = env(`${channel.toUpperCase()}_TOKEN`); return token ? { token, host: channel === 'instagram' ? 'instagram' : 'facebook' } : undefined }

export const VERSION = () => env('API_VERSION') ?? 'v27.0'
type Said = { data: any; error?: undefined } | { data?: undefined; error: { code: number; sub: number } }
/** One question to Meta. An answer we cannot read throws, because then nobody knows what happened. */
async function meta(key: Key | undefined, path: string, body?: object, { wait = 10_000, method = body ? 'POST' : 'GET' } = {}): Promise<Said> {
  const res = await fetch(`https://graph.${key?.host ?? 'facebook'}.com/${VERSION()}/${path}`, {
    method, signal: AbortSignal.timeout(wait), headers: { ...(key ? { authorization: `Bearer ${key.token}` } : {}), 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
  const data = await res.json() as any
  if (res.ok && !data.error) return { data }
  if (!data.error?.code) throw new Error('META_UNCLEAR')
  return { error: { code: Number(data.error.code), sub: Number(data.error.error_subcode ?? 0) } }
}

/** Meta has many numbers for one reason. The rest of the app knows one for each: 10 too late, 551 not taking messages, 190 key ended. */
export function reason(code: number, sub = 0): string {
  if (code === 131047 || [2018278, 2534022, 2018065].includes(sub)) return '10'
  if (code === 551 || code === 131026 || [1545041, 2018108].includes(sub)) return '551'
  return code === 10 ? 'NOT_ALLOWED' : String(code)
}
/** Asks, and stops with a plain reason when Meta refuses or does not answer. */
export async function ask(key: Key | undefined, path: string, body?: object, method?: string): Promise<any> {
  const said = await meta(key, path, body, method ? { method } : {}).catch(() => { throw new AppError('META_SILENT', 503) })
  if (said.error && [1, 2, ...LATER].includes(said.error.code)) throw new AppError('META_SILENT', 503)
  if (said.error) throw new AppError('KEY_REFUSED', 409, { meta: said.error.code })
  return said.data
}
const LATER = [4, 17, 32, 613, 80007, 130429, 131016, 131056]       // too many at once, or closed for a moment. Surely not sent

export async function realSend(m: Outgoing): Promise<Sent> {
  const wa = m.channel === 'whatsapp', key = m.key
  if (!key) return { result: 'no', code: '190' }
  // A WhatsApp buyer with a username may hide the number. Then Meta gives an ID such as IN.1349, which goes in another place.
  const said = m.open ? await meta(key, `${m.comment}/${m.channel === 'instagram' ? 'replies' : 'comments'}`, { message: m.text })
    : await meta(key, `${m.account}/messages`, wa ? { messaging_product: 'whatsapp', recipient_type: 'individual', ...(/^\d+$/.test(m.person) ? { to: m.person } : { recipient: m.person }), type: 'text', text: { body: m.text, preview_url: true } }
      : { recipient: m.comment ? { comment_id: m.comment } : { id: m.person }, message: { text: m.text }, ...(m.channel === 'facebook' ? { messaging_type: 'RESPONSE' } : {}) })
  if (!said.error) return { result: 'ok', id: said.data.message_id ?? said.data.messages?.[0]?.id ?? said.data.id }
  const { error } = said
  // Meta's own list says that a message can have arrived with these two.
  if (error.code === 1 || error.code === 2) throw new Error('META_UNCLEAR')
  // On Instagram, 200 means the seller switched off "Allow access to messages".
  return { result: LATER.includes(error.code) ? 'again' : 'no', code: error.code === 200 && m.channel === 'instagram' ? 'ACCESS_OFF' : reason(error.code, error.sub) }
}

const OURS = /(?:^|\.)(?:fbsbx\.com|fbcdn\.net|cdninstagram\.com|facebook\.com|whatsapp\.net)$/
/** Instagram and Facebook send an address, WhatsApp an ID. Both stop working soon. Only Meta's own addresses are opened. */
export async function realPhoto(key: Key | undefined, channel: Channel, where: string, most: number): Promise<Buffer> {
  const wa = channel === 'whatsapp', gone = new AppError('NOT_A_PHOTO', 415)
  const place = wa ? (/^\d+$/.test(where) ? (await meta(key, where)).data?.url : undefined) : where
  if (!URL.canParse(place) || new URL(place).protocol !== 'https:' || !OURS.test(new URL(place).hostname)) throw gone
  const res = await fetch(place, { signal: AbortSignal.timeout(20_000), headers: wa && key ? { authorization: `Bearer ${key.token}` } : {} })
  if (!res.ok || Number(res.headers.get('content-length') ?? 0) > most) throw gone
  const photo = Buffer.from(await res.arrayBuffer())
  if (photo.length > most) throw gone
  return photo
}

/** Meta leaves out the name in messages and the post's words in comments. Asked once. Without an answer the inbox still works. */
export const nameOf = async (key: Key, channel: Channel, person: string): Promise<{ name?: string; handle?: string }> => {
  const d = (await meta(key, `${person}?fields=${channel === 'instagram' ? 'name,username' : 'name'}`, undefined, { wait: 4_000 }).catch(() => undefined))?.data
  return { name: d?.name, handle: d?.username }
}
export const wordsOf = async (key: Key, channel: Channel, post: string): Promise<string | undefined> => {
  const d = (await meta(key, `${post}?fields=${channel === 'instagram' ? 'caption' : 'message'}`, undefined, { wait: 4_000 }).catch(() => undefined))?.data
  return d?.caption ?? d?.message
}

/** One account at Meta that a seller shared with us. */
export type Account = { id: string; name: string; key: Key; business?: string }

/** Whose key is the one in .env? */
export async function envAccount(channel: Channel, key: Key): Promise<Account> {
  if (channel === 'whatsapp') {
    const id = env('WHATSAPP_PHONE_ID') ?? '', business = env('WHATSAPP_BUSINESS_ID') ?? ''
    if (!isReal(id) || !isReal(business)) throw new AppError('KEY_REFUSED', 409)
    const d = await ask(key, `${id}?fields=display_phone_number,verified_name`)
    return { id, name: d.verified_name ?? d.display_phone_number ?? 'WhatsApp', key, business }
  }
  const insta = channel === 'instagram', got = await ask(key, `me?fields=${insta ? 'user_id,username' : 'id,name'}`), d = got.data?.[0] ?? got, id = String(insta ? d.user_id : d.id)
  if (!isReal(id)) throw new AppError('KEY_REFUSED', 409)
  return { id, name: insta ? `@${d.username}` : d.name, key }
}

/** Asks Meta to send us this account's news. Asking again does no harm, so it is also how we test a key. */
export async function newsOn(channel: Channel, a: Pick<Account, 'id' | 'key' | 'business'>): Promise<void> {
  if (channel === 'whatsapp') return void await ask(a.key, `${a.business}/subscribed_apps`, {})
  // Comments need one more permission than messages. Without it, messages still work.
  const insta = channel === 'instagram', fields = insta ? 'messages' : 'messages,message_echoes', where = `${a.id}/subscribed_apps?subscribed_fields=`
  await ask(a.key, `${where}${fields},${insta ? 'comments' : 'feed'}`, {}).catch(err => { if (err.message !== 'KEY_REFUSED') throw err; return ask(a.key, where + fields, {}) })
}
export const newsOff = (channel: Channel, a: Pick<Account, 'id' | 'key' | 'business'>): Promise<unknown> => ask(a.key, `${channel === 'whatsapp' ? a.business : a.id}/subscribed_apps`, undefined, 'DELETE')
