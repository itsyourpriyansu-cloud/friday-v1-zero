// The plug for a payment company. Cashfree will be a second `Bank` in this file, and nothing else has to change.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { AppError, pool } from '../../db.ts'
import { signed } from '../../secret.ts'

export type BankPayment = { id: string; paise: number; status: 'SUCCESS' | 'FAILED' | 'PENDING' }
export interface Bank {
  /** Opens a bill. Safe to call twice with the same ID. */
  open(billId: string, paise: number): Promise<void>
  /** Everything the buyer tried on this bill. The only answer we believe about money. */
  payments(billId: string): Promise<BankPayment[]>
  /** Safe to call twice with the same refund ID: the money goes back once. */
  refund(billId: string, paymentId: string, paise: number, refundId: string): Promise<'processed' | 'sent' | 'on_hold'>
}

const REAL_SITE = process.env.NODE_ENV === 'production'
/** Pretend money, kept in the table demo_bank. It behaves like a real one: it can fail, be slow or be paid twice. */
const pretend: Bank = {
  async open(bill, paise) { await pool.query('insert into demo_bank (order_id, amount_paise) values ($1, $2) on conflict do nothing', [bill, paise]) },
  async payments(bill) {
    const b = (await pool.query('select amount_paise::float8 paise, payments from demo_bank where order_id = $1', [bill])).rows[0]
    return (b?.payments ?? []).map((p: { id: string; status: string; paise?: number }) => ({ paise: b.paise, ...p }))
  },
  async refund(bill, payment, paise, refund) {
    await pool.query(`update demo_bank set refunds = refunds || $2::jsonb where order_id = $1 and not refunds @> $3::jsonb`, [bill, JSON.stringify([{ id: refund, payment, paise }]), JSON.stringify([{ id: refund }])])
    return 'processed'
  },
}
export function bankFor(mode: string): Bank {
  if (mode === 'demo' && !REAL_SITE) return pretend
  throw new AppError('BANK_NOT_CONNECTED', 503)                   // cashfree: waits for the merchant account
}

// Cashfree signs the time and the exact text of each message with a shared secret. The pretend bank does the same.
const SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? (REAL_SITE ? '' : signed('bank', 'webhook'))
const sign = (at: string, raw: Buffer) => createHmac('sha256', SECRET).update(at).update(raw).digest('base64')
export function believed(raw: Buffer, at: string, signature: string): boolean {
  const mine = Buffer.from(sign(at, raw)), theirs = Buffer.from(signature)
  return !!SECRET && mine.length === theirs.length && timingSafeEqual(mine, theirs)
}

/** What a buyer does on the pretend payment screen. Returns the message the bank would send us. */
export async function pretendPay(bill: string, how: 'pay' | 'fail'): Promise<{ raw: Buffer; headers: Record<string, string> }> {
  if (REAL_SITE) throw new AppError('NOT_FOUND', 404)
  const payment = { id: `pretend_${randomUUID()}`, status: how === 'pay' ? 'SUCCESS' : 'FAILED' }
  if (!(await pool.query('update demo_bank set payments = payments || $2::jsonb where order_id = $1', [bill, JSON.stringify([payment])])).rowCount) throw new AppError('NOT_FOUND', 404)
  const raw = Buffer.from(JSON.stringify({ type: 'PAYMENT', data: { order: { order_id: bill }, payment: { cf_payment_id: payment.id, payment_status: payment.status } } })), at = String(Date.now())
  return { raw, headers: { 'x-webhook-timestamp': at, 'x-webhook-signature': sign(at, raw), 'x-idempotency-key': payment.id } }
}
