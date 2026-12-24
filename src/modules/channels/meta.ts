// The plug for Meta. It turns Instagram, Facebook and WhatsApp news into one shape, and it holds the pretend Meta.
// The shapes were written from Meta's documents. The real sender is in real.ts.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { AppError, pool } from '../../db.ts'
import { type Body, maybe, oneOf, text, uuid } from '../../input.ts'
import { signed } from '../../secret.ts'
import type { Sent } from '../notify/index.ts'
import { type Key, reason } from './real.ts'

export type Channel = 'instagram' | 'facebook' | 'whatsapp'
/** Every channel's news in one shape. */
export type Inbound = { kind: 'message' | 'comment' | 'echo' | 'deleted' | 'failed' | 'removed'; id: string; channel: Channel; account: string; person: string; name?: string; handle?: string; text?: string
  /** WhatsApp's second ID for a person. It stays when they hide their number. */
  hiddenId?: string; /** failed: why our message did not arrive */ code?: string
  /** When it was written, by Meta's clock. */ at?: string
  photo?: string; other?: string; ours?: boolean; post?: string; postTitle?: string }
/** `comment` alone: the private reply to that comment. With `open`: the reply everyone can read. */
export type Outgoing = { channel: Channel; account: string; person: string; text: string; comment?: string; open?: boolean; key?: Key }

const REAL_SITE = process.env.NODE_ENV === 'production', OUR_APP = process.env.META_APP_ID ?? 'thezeroapp'
const SECRET = process.env.META_APP_SECRET ?? (REAL_SITE ? '' : signed('meta', 'webhook'))
const sign = (raw: Buffer, secret = SECRET) => 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex')
/** Only news signed with our secret is believed. Meta's website shows a separate secret for Instagram, so both are tried. */
export function believed(raw: Buffer, signature: string): boolean {
  const theirs = Buffer.from(signature)
  return [SECRET, process.env.META_INSTAGRAM_SECRET ?? ''].some(secret => { const mine = Buffer.from(sign(raw, secret)); return !!secret && mine.length === theirs.length && timingSafeEqual(mine, theirs) })
}

/** Meta writes the time in seconds in some places and in milliseconds in others. */
const when = (t: unknown) => { const n = Number(t); return n > 0 && n < 4e12 ? new Date(n < 1e11 ? n * 1000 : n).toISOString() : undefined }
/** Reads what Meta sent. Anything we do not use, such as "typing" or "seen", is left out. */
export function readNews(news: any): Inbound[] {
  const out: Inbound[] = [], list = (v: unknown): any[] => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []
  for (const e of list(news?.entry)) {
    const channel: Channel = news.object === 'instagram' ? 'instagram' : 'facebook'
    for (const m of list(e.messaging)) {
      const said = m.message, echo = said?.is_echo === true, them = echo ? m.recipient : m.sender
      if (!said?.mid || !them?.id || String(them.id) === String(e.id)) continue        // the last one: a test message to themselves
      const base = { id: String(said.mid), channel, account: String(e.id), person: String(them.id), name: them.name, handle: them.username, at: when(m.timestamp) }
      if (said.is_deleted) { out.push({ ...base, kind: 'deleted' }); continue }
      const parts = list(said.attachments), photos = parts.filter(a => a.type === 'image' && a.payload?.url), rest = parts.find(a => !photos.includes(a))
      out.push({ ...base, kind: echo ? 'echo' : 'message', text: said.text, photo: photos[0]?.payload.url, other: rest ? ({ ig_reel: 'share', reel: 'share', ig_post: 'share', media: 'share', story_mention: 'story', ig_story: 'story' } as Record<string, string>)[rest.type] ?? rest.type : undefined, ours: echo && String(said.app_id ?? '') === OUR_APP })
      // Several photos sent together are several messages, so none is lost.
      photos.slice(1).forEach((p, i) => out.push({ ...base, id: `${base.id}:${i + 2}`, kind: echo ? 'echo' : 'message', photo: p.payload.url, ours: echo && String(said.app_id ?? '') === OUR_APP }))
    }
    // Meta's documents show Instagram comments both inside "changes" and directly in the entry.
    for (const { field, value: v } of [...list(e.changes), ...(e.field ? [e] : [])]) {
      if (field === 'comments' && v?.id && v.from?.id) out.push({ kind: 'comment', id: String(v.id), channel: 'instagram', account: String(e.id), person: String(v.from.id), handle: v.from.username, name: v.from.name, text: v.text, post: String(v.media?.id ?? ''), postTitle: v.media?.caption, at: when(e.time) })
      if (field === 'feed' && v?.item === 'comment' && v.verb === 'add' && v.from?.id) out.push({ kind: 'comment', id: String(v.comment_id), channel: 'facebook', account: String(e.id), person: String(v.from.id), name: v.from.name, text: v.message, post: String(v.post_id ?? ''), postTitle: v.post?.message, at: when(v.created_time) })
      if (news.object !== 'whatsapp_business_account') continue
      // The seller disconnected us inside WhatsApp, or WhatsApp did it.
      if (field === 'account_update' && v?.event === 'PARTNER_REMOVED' && v.waba_info?.waba_id) out.push({ kind: 'removed', id: `${v.waba_info.waba_id}:${e.time}`, channel: 'whatsapp', account: String(v.waba_info.waba_id), person: '', at: when(e.time) })
      // Old chats come in the same shape as new ones, under "history". We do not read them.
      if (field !== 'messages' && field !== 'smb_message_echoes') continue
      const account = String(v?.metadata?.phone_number_id ?? '')
      for (const m of list(v?.messages)) {
        // A buyer who chose a WhatsApp username may hide the number. Then only from_user_id comes.
        const c = list(v.contacts).find(c => c.wa_id ? c.wa_id === m.from : c.user_id === m.from_user_id)?.profile
        if (!m.from && !m.from_user_id) continue
        const base = { id: String(m.id), channel: 'whatsapp' as const, account, person: String(m.from ?? m.from_user_id), hiddenId: m.from_user_id, handle: m.from ? `+${m.from}` : c?.username && `@${c.username}`, name: c?.name, at: when(m.timestamp) }
        if (m.type === 'revoke') out.push({ ...base, id: String(m.revoke?.original_message_id), kind: 'deleted' })
        else if (m.type !== 'reaction' && m.type !== 'system') out.push({ ...base, kind: 'message', text: m.text?.body ?? m.button?.text ?? m.image?.caption, photo: m.image?.id, other: m.type === 'text' || m.type === 'image' ? undefined : m.type === 'document' ? 'file' : m.type })
      }
      // WhatsApp says yes at once and may say later that a message did not arrive.
      for (const s of list(v?.statuses)) if (s.status === 'failed') out.push({ kind: 'failed', id: String(s.id), channel: 'whatsapp', account, person: '', code: reason(Number(s.errors?.[0]?.code ?? 0)) })
      for (const m of list(v?.message_echoes)) if ((m.to || m.to_user_id) && !['revoke', 'edit'].includes(m.type)) out.push({ kind: 'echo', id: String(m.id), channel: 'whatsapp', account, person: String(m.to ?? m.to_user_id), hiddenId: m.to_user_id, handle: m.to && `+${m.to}`, text: m.text?.body ?? m.image?.caption, photo: m.image?.id, other: m.type === 'text' || m.type === 'image' ? undefined : m.type })
    }
  }
  return out
}

const PHOTOS = `${process.env.PHOTO_FOLDER ?? '.local/photos'}/pretend`
/** The photo itself. Meta gives an address or an ID that works for a short time, so the worker fetches it at once. */
export async function photoOf(where: string): Promise<Buffer> {
  const id = /^pretend:([0-9a-f-]{36})$/.exec(where)?.[1]
  if (!id || REAL_SITE) throw new AppError('NOT_A_PHOTO', 415)
  return readFile(`${PHOTOS}/${id}`).catch(() => { throw new AppError('NOT_A_PHOTO', 415) })
}

// ───────── the pretend Meta, only on this PC ─────────
export async function pretendPhoto(raw: Buffer) {
  const id = randomUUID()
  await mkdir(PHOTOS, { recursive: true }); await writeFile(`${PHOTOS}/${id}`, raw)
  return { id }
}
const keep = (m: { id: string; channel: string; account: string; person: string; kind: string; shop: boolean; on?: string | null; text: string; photo?: string | null }) =>
  pool.query('insert into demo_meta (external_id, channel, account, person, kind, from_shop, on_comment, body, photo) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)', [m.id, m.channel, m.account, m.person, m.kind, m.shop, m.on ?? null, m.text, m.photo ?? null])

/** Behaves like Meta: it refuses people who closed their messages, ended keys, late replies and a second private reply to one comment. */
export async function pretendSend(m: Outgoing): Promise<Sent> {
  if (REAL_SITE) return { result: 'no', code: 'CHANNEL_NOT_READY' }
  if (m.account.endsWith('_expired')) return { result: 'no', code: '190' }
  if (m.open) { await keep({ ...m, id: `sent_${randomUUID()}`, kind: 'public_reply', shop: true, on: m.comment }); return { result: 'ok' } }
  if (m.person.startsWith('closed_')) return { result: 'no', code: '551' }
  const seen = (await pool.query(`select bool_or(on_comment = $4) twice, bool_or(not from_shop and created_at > now() - interval '24 hours') open from demo_meta where channel = $1 and account = $2 and person = $3 and kind = 'dm'`, [m.channel, m.account, m.person, m.comment ?? ''])).rows[0]
  if (m.comment ? seen.twice : !seen.open) return { result: 'no', code: m.comment ? '10900' : '10' }
  const id = `sent_${randomUUID()}`
  await keep({ ...m, id, kind: 'dm', shop: true, on: m.comment })
  return { result: 'ok', id }
}

/** What someone does on the pretend phone. Returns the news exactly as Meta would send it, signed. */
export async function pretendNews(b: Body): Promise<{ raw: Buffer; signature: string }> {
  if (REAL_SITE) throw new AppError('NOT_FOUND', 404)
  const channel = oneOf(b.channel, 'channel', ['instagram', 'facebook', 'whatsapp']), account = text(b.account, 'account', 60), person = text(b.person, 'person', 60), kind = oneOf(b.kind, 'kind', ['dm', 'comment', 'delete', 'seller_app'])
  const words = maybe(b.text, v => text(v, 'text', 2000)) ?? '', photo = maybe(b.photo, v => uuid(v, 'photo')), id = kind === 'delete' ? text(b.id, 'id', 80) : `${channel}_${randomUUID()}`, name = maybe(b.name, v => text(v, 'name', 60)) ?? undefined
  if (kind === 'delete') await pool.query(`update demo_meta set body = 'You deleted this message', photo = null where external_id = $1 and not from_shop`, [id])
  else await keep({ id, channel, account, person, kind: kind === 'comment' ? 'comment' : 'dm', shop: kind === 'seller_app', on: maybe(b.post, v => text(v, 'post', 200)), text: words, photo })
  const at = `pretend:${photo}`, title = maybe(b.post, v => text(v, 'post', 200)) ?? ''
  const wa = (value: object) => ({ object: 'whatsapp_business_account', entry: [{ id: 'waba', changes: [{ field: 'messages', value: { messaging_product: 'whatsapp', metadata: { phone_number_id: account }, ...value } }] }] })
  const media = photo ? { type: 'image', image: { id: at, caption: words || undefined } } : { type: 'text', text: { body: words } }, them = { id: person, username: channel === 'instagram' ? person : undefined, name }
  const news = kind === 'comment'
    ? { object: channel === 'instagram' ? 'instagram' : 'page', entry: [{ id: account, changes: [channel === 'instagram' ? { field: 'comments', value: { id, text: words, from: them, media: { id: `post_${title}`, caption: title } } } : { field: 'feed', value: { item: 'comment', verb: 'add', comment_id: id, message: words, from: them, post_id: `post_${title}`, post: { message: title } } }] }] }
    : channel === 'whatsapp' ? wa(kind === 'seller_app' ? { message_echoes: [{ id, to: person, ...media }] } : { contacts: [{ wa_id: person, profile: { name } }], messages: [kind === 'delete' ? { id: `${id}_gone`, from: person, type: 'revoke', revoke: { original_message_id: id } } : { id, from: person, ...media }] })
    : { object: channel === 'instagram' ? 'instagram' : 'page', entry: [{ id: account, messaging: [{ sender: kind === 'seller_app' ? { id: account } : them, recipient: kind === 'seller_app' ? them : { id: account },
        message: { mid: id, ...(kind === 'delete' ? { is_deleted: true } : { text: words || undefined, attachments: photo ? [{ type: 'image', payload: { url: at } }] : undefined }), ...(kind === 'seller_app' ? { is_echo: true } : {}) } }] }] }
  const raw = Buffer.from(JSON.stringify(news))
  return { raw, signature: sign(raw) }
}
/** Everything one pretend person can see: their own talk and the comments under the posts. */
export const pretendPhone = async (channel: string, account: string, person: string) => (await pool.query(`select external_id "id", kind, from_shop "fromShop", on_comment "on", person, body, photo, created_at "at" from demo_meta
  where channel = $1 and account = $2 and (person = $3 or kind <> 'dm') order by demo_meta.id desc limit 100`, [channel, account, person])).rows.reverse()
