// Everything secret is made from one server key, so nothing secret has to be stored.
import { createHmac } from 'node:crypto'

const KEY = process.env.APP_SECRET ?? 'only-for-this-computer'
if (process.env.NODE_ENV === 'production' && KEY.length < 32) throw new Error('APP_SECRET must be set, with at least 32 characters')
const sign = (kind: string, value: string) => createHmac('sha256', KEY).update(`${kind}:${value}`).digest()

export const signed = (kind: string, value: string) => sign(kind, value).toString('hex')
/** A buyer's private link. The same screen key always gives the same link, so a double tap is safe. The seller never sees the key. */
export const buyerLink = (kind: 'order' | 'quote', screenKey: string) => sign(kind, screenKey).toString('base64url')
/** The four digits the buyer shows at handover. No seller address ever returns it. */
export const pickupCode = (orderId: string) => String(sign('pickup', orderId).readUInt32BE(0) % 10_000).padStart(4, '0')
