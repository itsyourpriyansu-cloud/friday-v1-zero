// The real Instagram, Facebook and WhatsApp. Written from Meta's documents and tested against a stand-in for Meta.
// Not yet run with a real account: that needs your keys in the .env file. Steps: sops/08-test-with-real-accounts.md
// shortcut: one account for each channel, from .env. Other sellers need "Sign in with Instagram" and a locked key for each shop.
import { AppError } from '../../db.ts'
import type { Sent } from '../notify/index.ts'
import type { Channel, Outgoing } from './meta.ts'

/** Pretend accounts are called "instagram_theirshop". Meta's own IDs are numbers only. */
export const isReal = (account: string) => /^\d+$/.test(account)
const env = (name: string) => process.env[`META_${name}`]?.trim() || undefined
export const keyFor = (channel: Channel) => env(`${channel.toUpperCase()}_TOKEN`)

type Said = { data: any; error?: undefined } | { data?: undefined; error: { code: number; sub: number } }
/** One question to Meta. An answer we cannot read throws, because then nobody knows what happened. */
async function meta(channel: Channel, path: string, body?: object, wait = 10_000): Promise<Said> {
  const res = await fetch(`https://graph.${channel === 'instagram' ? 'instagram' : 'facebook'}.com/${env('API_VERSION') ?? 'v27.0'}/${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(wait), headers: { authorization: `Bearer ${keyFor(channel)}`, 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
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
const LATER = [4, 17, 32, 613, 80007, 130429, 131016, 131056]       // too many at once, or closed for a moment. Surely not sent

export async function realSend(m: Outgoing): Promise<Sent> {
  const wa = m.channel === 'whatsapp'
  // A WhatsApp buyer with a username may hide the number. Then Meta gives an ID such as IN.1349, which goes in another place.
  const said = m.open ? await meta(m.channel, `${m.comment}/${m.channel === 'instagram' ? 'replies' : 'comments'}`, { message: m.text })
    : await meta(m.channel, `${m.account}/messages`, wa ? { messaging_product: 'whatsapp', recipient_type: 'individual', ...(/^\d+$/.test(m.person) ? { to: m.person } : { recipient: m.person }), type: 'text', text: { body: m.text, preview_url: true } }
      : { recipient: m.comment ? { comment_id: m.comment } : { id: m.person }, message: { text: m.text }, ...(m.channel === 'facebook' ? { messaging_type: 'RESPONSE' } : {}) })
  if (!said.error) return { result: 'ok', id: said.data.message_id ?? said.data.messages?.[0]?.id ?? said.data.id }
  const { error } = said
  // Meta's own list says that a message can have arrived with these two.
  if (error.code === 1 || error.code === 2) throw new Error('META_UNCLEAR')
  return { result: LATER.includes(error.code) ? 'again' : 'no', code: reason(error.code, error.sub) }
}

const OURS = /(?:^|\.)(?:fbsbx\.com|fbcdn\.net|cdninstagram\.com|facebook\.com|whatsapp\.net)$/
/** Instagram and Facebook send an address, WhatsApp an ID. Both stop working soon. Only Meta's own addresses are opened. */
export async function realPhoto(channel: Channel, where: string, most: number): Promise<Buffer> {
  const wa = channel === 'whatsapp', gone = new AppError('NOT_A_PHOTO', 415)
  const place = wa ? (/^\d+$/.test(where) ? (await meta(channel, where)).data?.url : undefined) : where
  if (!URL.canParse(place) || new URL(place).protocol !== 'https:' || !OURS.test(new URL(place).hostname)) throw gone
  const res = await fetch(place, { signal: AbortSignal.timeout(20_000), headers: wa ? { authorization: `Bearer ${keyFor(channel)}` } : {} })
  if (!res.ok || Number(res.headers.get('content-length') ?? 0) > most) throw gone
  const photo = Buffer.from(await res.arrayBuffer())
  if (photo.length > most) throw gone
  return photo
}

/** Meta leaves out the name in messages and the post's words in comments. Asked once. Without an answer the inbox still works. */
export const nameOf = async (channel: Channel, person: string): Promise<{ name?: string; handle?: string }> => {
  const d = (await meta(channel, `${person}?fields=${channel === 'instagram' ? 'name,username' : 'name'}`, undefined, 4_000).catch(() => undefined))?.data
  return { name: d?.name, handle: d?.username }
}
export const wordsOf = async (channel: Channel, post: string): Promise<string | undefined> => {
  const d = (await meta(channel, `${post}?fields=${channel === 'instagram' ? 'caption' : 'message'}`, undefined, 4_000).catch(() => undefined))?.data
  return d?.caption ?? d?.message
}

/** Whose key is this? Then asks Meta to send us that account's news. */
export async function realAccount(channel: Channel): Promise<{ id: string; name: string }> {
  const ask = async (path: string, body?: object) => {
    const said = await meta(channel, path, body).catch(() => { throw new AppError('META_SILENT', 503) })
    if (said.error) throw new AppError('KEY_REFUSED', 409, { meta: said.error.code })
    return said.data
  }
  if (channel === 'whatsapp') {
    const number = env('WHATSAPP_PHONE_ID') ?? '', business = env('WHATSAPP_BUSINESS_ID') ?? ''
    if (!isReal(number) || !isReal(business)) throw new AppError('KEY_REFUSED', 409)
    const d = await ask(`${number}?fields=display_phone_number,verified_name`)
    await ask(`${business}/subscribed_apps`, {})
    return { id: number, name: d.verified_name ?? d.display_phone_number ?? 'WhatsApp' }
  }
  const insta = channel === 'instagram', got = await ask(`me?fields=${insta ? 'user_id,username' : 'id,name'}`), d = got.data?.[0] ?? got, id = String(insta ? d.user_id : d.id)
  if (!isReal(id)) throw new AppError('KEY_REFUSED', 409)
  // Comments need one more permission than messages. Without it, messages still work.
  const fields = insta ? 'messages' : 'messages,message_echoes', where = `${id}/subscribed_apps?subscribed_fields=`
  await ask(`${where}${fields},${insta ? 'comments' : 'feed'}`, {}).catch(() => ask(where + fields, {}))
  return { id, name: insta ? `@${d.username}` : d.name }
}
