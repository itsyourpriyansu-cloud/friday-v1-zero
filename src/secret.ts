// Everything secret is made from one server key, so nothing secret has to be stored.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'

const KEY = process.env.APP_SECRET ?? 'only-for-this-computer'
if (process.env.NODE_ENV === 'production' && KEY.length < 32) throw new Error('APP_SECRET must be set, with at least 32 characters')
const sign = (kind: string, value: string) => createHmac('sha256', KEY).update(`${kind}:${value}`).digest()

export const signed = (kind: string, value: string) => sign(kind, value).toString('hex')
/** A buyer's private link. The same screen key always gives the same link, so a double tap is safe. The seller never sees the key. */
export const buyerLink = (kind: 'order' | 'quote', screenKey: string) => sign(kind, screenKey).toString('base64url')
/** The link to the shop that a seller puts in a chat. Whatever is asked or bought through it belongs to that chat. It works for 14 days. */
export const personLink = (personId: string) => { const until = Math.floor(Date.now() / 86_400_000) + 14; return `${personId}.${until}.${sign('person', `${personId}.${until}`).toString('base64url').slice(0, 22)}` }
export function readPersonLink(link: unknown): string | undefined {
  const [personId, until, given] = typeof link === 'string' ? link.split('.') : []
  return personId && until && given && Number(until) >= Math.floor(Date.now() / 86_400_000) && given === sign('person', `${personId}.${until}`).toString('base64url').slice(0, 22) ? personId : undefined
}
/** Locks a key that must be used again later, such as a shop's key at Meta. `owner` says whose it is, so a copy in another row does not open. */
export function lock(value: string, owner: string): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', sign('lock', 'v1'), iv).setAAD(Buffer.from(owner)), body = Buffer.concat([c.update(value, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64')
}
/** Nothing when it cannot be opened, for example after APP_SECRET changed. */
export function unlock(locked: string, owner: string): string | undefined {
  const b = Buffer.from(locked, 'base64')
  try { const d = createDecipheriv('aes-256-gcm', sign('lock', 'v1'), b.subarray(0, 12)).setAAD(Buffer.from(owner)).setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8') } catch { return undefined }
}
/** The four digits the buyer shows at handover. No seller address ever returns it. */
export const pickupCode = (orderId: string) => String(sign('pickup', orderId).readUInt32BE(0) % 10_000).padStart(4, '0')
