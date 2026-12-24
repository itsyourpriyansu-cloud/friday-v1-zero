// Money. Only the bank's own answer, or a seller checking their own bank app, can mark something as paid.
import type { PoolClient } from 'pg'
import { AppError, log, pool, tell, withStore } from '../../db.ts'
import { bankFor, believed } from './bank.ts'

export { pretendPay } from './bank.ts'

type Bill = { paymentId: string; amountPaise: number; how: 'demo' | 'cashfree' | 'upi_direct'; status: string; upiLink?: string }

/** Opens the bill for what is due now: the advance, or the balance once the work is ready. */
export async function openBill(storeId: string, orderId: string): Promise<Bill> {
  const bill = await withStore(storeId, async db => {
    const o = (await db.query(`select o.id, o.public_ref, o.state, o.total_paise, o.advance_paise, o.paid_paise, o.cash_paise, s.name shop, c.mode, c.upi_vpa,
        exists (select from reservations r where r.order_id = o.id and r.state = 'held' and (r.expires_at is null or r.expires_at > now())) held
      from orders o join stores s on s.id = o.store_id left join payment_connections c on c.store_id = o.store_id and c.status = 'active' where o.id = $1 for update of o`, [orderId])).rows[0]
    if (!o.mode) throw new AppError('STORE_NOT_TAKING_ORDERS', 409)
    const purpose = o.state === 'pending_payment' ? 'advance' : 'balance'
    const claimed = (await db.query(`select id, amount_paise::float8 paise from payments where order_id = $1 and status = 'claimed'`, [orderId])).rows[0]
    if (claimed) return { paymentId: claimed.id, amountPaise: claimed.paise, how: o.mode, status: 'claimed', open: false }
    if (o.state === 'expired' || (purpose === 'advance' && !o.held)) throw new AppError('HOLD_ENDED', 410)
    if (purpose === 'balance' && o.state !== 'ready') throw new AppError('NOTHING_TO_PAY_YET', 409)
    const paise = purpose === 'advance' ? Number(o.advance_paise) : o.total_paise - o.paid_paise - o.cash_paise
    if (paise <= 0) throw new AppError('ALREADY_PAID', 409)
    const row = (await db.query(`update payments set status = 'created', created_at = now() where id = (select id from payments where order_id = $1 and purpose = $2 and amount_paise = $3 and mode = $4 and status in ('created','failed') and provider_payment_id is null order by created_at desc limit 1)
      returning id, provider_order_id`, [orderId, purpose, paise, o.mode])).rows[0] ?? (await db.query('insert into payments (store_id, order_id, purpose, amount_paise, mode) values ($1, $2, $3, $4, $5) returning id, provider_order_id', [storeId, orderId, purpose, paise, o.mode])).rows[0]
    const upiLink = o.mode === 'upi_direct' ? `upi://pay?${new URLSearchParams({ pa: o.upi_vpa, pn: o.shop, am: (paise / 100).toFixed(2), cu: 'INR', tn: o.public_ref })}`.replaceAll('+', '%20') : undefined
    return { paymentId: row.id as string, amountPaise: paise, how: o.mode, status: 'created', upiLink, open: o.mode !== 'upi_direct' && !row.provider_order_id }
  })
  const { open, ...rest } = bill
  if (open) {
    await bankFor(bill.how).open(bill.paymentId, bill.amountPaise)       // outside the transaction, so a slow bank holds nothing up
    await withStore(storeId, db => db.query('update payments set provider_order_id = $1::text where id = $1::uuid', [bill.paymentId]))
  }
  return rest
}

/** Asks the bank what happened on a bill and records it. Safe to run any number of times. */
export async function settle(storeId: string, paymentId: string): Promise<void> {
  const p = await withStore(storeId, async db => (await db.query(`select p.order_id, p.purpose, p.amount_paise::float8 paise, p.provider_order_id bill, p.mode, o.public_ref ref from payments p join orders o on o.id = p.order_id where p.id = $1`, [paymentId])).rows[0])
  if (!p?.bill) return
  const tries = await bankFor(p.mode).payments(p.bill)
  if (!tries.length) return
  await withStore(storeId, async db => {
    await db.query('select from orders where id = $1 for update', [p.order_id])
    for (const t of tries.filter(t => t.status === 'SUCCESS')) {
      if (t.paise !== p.paise) {
        log('payment_mismatch', { payment: paymentId })
        await db.query(`insert into audit_log (store_id, action, reason, data) select $1, 'payment.mismatch', 'The bank reports another amount', $2::jsonb where not exists (select from audit_log where action = 'payment.mismatch' and data->>'bank' = $2::jsonb->>'bank')`, [storeId, JSON.stringify({ ref: p.ref, bank: t.id, got: t.paise, expected: p.paise })])
        continue
      }
      if ((await db.query('select from payments where provider_payment_id = $1', [t.id])).rowCount) continue
      // The same bill paid a second time gets its own row, and the database sends that money back.
      const row = (await db.query(`select id from payments where id = $1 and status <> 'captured'`, [paymentId])).rows[0]
        ?? (await db.query('insert into payments (store_id, order_id, purpose, amount_paise, provider_order_id, mode) values ($1, $2, $3, $4, $5, $6) returning id', [storeId, p.order_id, p.purpose, p.paise, p.bill, p.mode])).rows[0]
      const result = (await db.query('select record_capture($1, $2) r', [row.id, t.id])).rows[0].r
      log('payment', { payment: row.id, result })
    }
    if (tries.at(-1)!.status === 'FAILED') await db.query(`update payments set status = 'failed' where id = $1 and status = 'created'`, [paymentId])
  })
}

/** A message from the bank. It is only a nudge: we check who signed it, then ask the bank ourselves. */
export async function bankNews(raw: Buffer, headers: Record<string, string | string[] | undefined>): Promise<void> {
  const head = (k: string) => String(headers[k] ?? '')
  if (!believed(raw, head('x-webhook-timestamp'), head('x-webhook-signature'))) throw new AppError('BAD_SIGNATURE', 401)
  let bill: unknown, event = head('x-idempotency-key')
  try { bill = JSON.parse(raw.toString()).data?.order?.order_id } catch { throw new AppError('BAD_JSON', 400) }
  if (typeof bill !== 'string' || !event) throw new AppError('BAD_JSON', 400)
  const storeId = (await pool.query(`select find_store('payment', $1) s`, [bill])).rows[0].s
  if (!storeId) return                                            // not ours. Saying "error" would only make them repeat it
  const seen = (await pool.query(`insert into webhook_events (provider, event_id, store_id, payload) values ('bank', $1, $2, $3) on conflict (provider, event_id) do update set store_id = excluded.store_id returning processed_at`, [event, storeId, { bill }])).rows[0]
  if (seen.processed_at) return
  await settle(storeId, bill)
  await pool.query(`update webhook_events set processed_at = now() where provider = 'bank' and event_id = $1`, [event])
}
/** For the worker: bills whose message may have been lost. */
export async function askBank(): Promise<void> {
  for (const p of (await pool.query('select * from payments_to_ask()')).rows) await settle(p.store_id, p.payment_id).catch(err => log('ask_bank_failed', { payment: p.payment_id, code: err.code ?? err.message }))
}

// ───────── direct UPI: the seller is the one who looks ─────────
export const claimPaid = (storeId: string, orderId: string, reference: string) => withStore(storeId, async db => {
  if (!/^[A-Za-z0-9]{8,30}$/.test(reference)) throw new AppError('BAD_INPUT', 400, { field: 'reference' })
  await db.query('select from orders where id = $1 for update', [orderId])
  const p = (await db.query(`update payments set status = 'claimed', buyer_utr = $2, created_at = now() where id = (select p.id from payments p
    where p.order_id = $1 and p.mode = 'upi_direct' and p.status in ('created','failed') order by p.created_at desc limit 1) returning id`, [orderId, reference])).rows[0]
  if (!p) throw new AppError('NOTHING_TO_PAY_YET', 409)
  await db.query(`update reservations set expires_at = null where order_id = $1 and state = 'held'`, [orderId])      // the date waits for the seller's answer
  await tell(db, storeId, 'seller.claim', `claim:${p.id}:${reference}`, { order: orderId })
  return { status: 'claimed' }
})
export const answerClaim = (storeId: string, paymentId: string, received: boolean) => withStore(storeId, async db => {
  const p = (await db.query(`select order_id from payments where id = $1 and status = 'claimed'`, [paymentId])).rows[0]
  if (!p) throw new AppError('NOTHING_TO_DECIDE', 409)
  await db.query('select from orders where id = $1 for update', [p.order_id])
  if (received) return { result: (await db.query('select record_capture($1, $2) r', [paymentId, `manual:${paymentId}`])).rows[0].r as string }
  if (!(await db.query(`update payments set status = 'failed' where id = $1 and status = 'claimed'`, [paymentId])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
  await db.query(`update reservations set expires_at = now() + interval '15 minutes' where order_id = $1 and state = 'held'`, [p.order_id])      // time to try again
  await tell(db, storeId, 'payment.not_found', `notfound:${paymentId}:${Date.now()}`, { order: p.order_id })
  return { result: 'not_received' }
})

// ───────── giving money back ─────────
/** Cancels, frees the date and sends money back. `keepAdvance` is only for finished work nobody collected. Returns cash the seller must hand back. */
export async function cancelAndRefund(db: PoolClient, storeId: string, orderId: string, reason: string, keepAdvance = false): Promise<{ refundPaise: number; cashToReturnPaise: number }> {
  const o = (await db.query('select state, cash_paise::float8 cash from orders where id = $1', [orderId])).rows[0]
  if ((await db.query(`select from payments where order_id = $1 and status = 'claimed'`, [orderId])).rowCount) throw new AppError('PAYMENT_BEING_CHECKED', 409)
  await db.query('select cancel_order($1, $2)', [orderId, reason])
  const back = (await db.query(`insert into refunds (store_id, payment_id, amount_paise, reason) select store_id, id, amount_paise, 'order_cancelled' from payments where order_id = $1 and status = 'captured' and ($2 or purpose <> 'advance')
    on conflict (payment_id) do nothing returning payment_id, amount_paise::float8 paise`, [orderId, !keepAdvance])).rows
  for (const r of back) await db.query(`insert into outbox (store_id, topic, payload, dedupe_key) values ($1, 'refund.requested', jsonb_build_object('payment_id', $2::uuid), 'refund:' || $2) on conflict (dedupe_key) do nothing`, [storeId, r.payment_id])
  if (o.state !== 'pending_payment' && o.state !== 'expired') {
    await tell(db, storeId, 'order.cancelled', `cancelled:${orderId}`, { order: orderId })
    await tell(db, storeId, 'seller.cancelled', `seller.cancelled:${orderId}`, { order: orderId })
  }
  return { refundPaise: back.reduce((n, r) => n + r.paise, 0), cashToReturnPaise: keepAdvance ? 0 : o.cash }
}

/** For the worker: sends one refund. Returns false when none is due. */
export async function refundOne(): Promise<boolean> {
  const job = (await pool.query(`update outbox set attempts = attempts + 1, run_at = now() + make_interval(mins => (array[1, 5, 30, 120, 720])[least(attempts + 1, 5)]) where id = (
    select id from outbox where done_at is null and run_at <= now() and topic = 'refund.requested' order by run_at limit 1 for update skip locked) returning id, store_id, payload, attempts`)).rows[0]
  if (!job) return false
  const r = await withStore(job.store_id, async db => (await db.query(`select r.id, r.status, r.amount_paise::float8 paise, p.order_id, p.provider_payment_id paid, p.provider_order_id bill, p.mode
    from refunds r join payments p on p.id = r.payment_id where r.payment_id = $1`, [job.payload.payment_id])).rows[0])
  let status = r.status as string, error: string | null = null
  if (['queued', 'on_hold', 'failed'].includes(status)) {
    if (!r.bill) status = 'manual'                                // direct UPI: only the seller can send it back
    else try { status = await bankFor(r.mode).refund(r.bill, r.paid, r.paise, r.id) } catch (err) { error = String((err as { code?: string }).code ?? (err as Error).name); status = job.attempts < 5 ? 'queued' : 'failed' }
  }
  const again = status === 'queued' || (status === 'on_hold' && job.attempts < 12)
  await withStore(job.store_id, async db => {
    await db.query('update refunds set status = $2 where id = $1', [r.id, status])
    if (status === 'manual' || status === 'on_hold') await tell(db, job.store_id, status === 'manual' ? 'seller.refund_by_hand' : 'seller.refund_waiting', `refund-news:${r.id}:${status}`, { order: r.order_id })
    if (!again) await db.query('update outbox set done_at = now(), outcome = $2, last_error = $3 where id = $1', [job.id, status.toUpperCase(), error])
  })
  log('refund', { refund: r.id, status, attempt: job.attempts })
  return true
}
/** Direct UPI: the seller says they sent the money back. */
export const refundedByHand = (storeId: string, refundId: string) => withStore(storeId, async db => {
  if (!(await db.query(`update refunds set status = 'processed' where id = $1 and status = 'manual'`, [refundId])).rowCount) throw new AppError('NOTHING_TO_DECIDE', 409)
  return { ok: true }
})
