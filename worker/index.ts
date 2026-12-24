// Runs beside the server. Prepares AI drafts by itself, one at a time, and deletes ended chats.
import { listen, log, pool, requireWall } from '../src/db.ts'
import { checkKeys, receiveOne, sendOne } from '../src/modules/channels/index.ts'
import { queueDrafts, workOnce } from '../src/modules/ai/index.ts'
import { alertOne } from '../src/modules/notify/index.ts'
import { askBank, refundOne } from '../src/modules/payments/index.ts'
import { deletePhotoFiles } from '../src/modules/shop/index.ts'

const AUTO = process.env.AUTO_DRAFTS !== '0'
const LEASE_SECONDS = Number(process.env.LEASE_SECONDS ?? 90)  // must be longer than the model's time limit
let wake = () => {}
await requireWall()
const stopListening = await listen('draft', () => wake(), () => wake())

const deleteOld = async () => {
  try {
    log('chats_deleted', { count: (await pool.query('select delete_old_chats() n')).rows[0].n })
    await deletePhotoFiles((await pool.query('select delete_old_data() k')).rows.map(r => r.k))
  } catch (err) { log('delete_failed', { code: (err as { code?: string }).code }) }
  await checkKeys().catch(err => log('key_check_failed', { code: err.code, name: err.name }))
}
deleteOld()
const hourly = setInterval(deleteOld, 3_600_000)

// Every minute: give unpaid dates back, end old quotes, send reminders, and ask the bank about payments we have not heard of.
const everyMinute = async () => {
  try {
    await askBank()                                              // first, so a paid order is not ended by mistake
    const freed = (await pool.query('select release_all_holds() n')).rows[0].n, ended = (await pool.query('select expire_unpaid_orders() n')).rows[0].n, did = (await pool.query('select run_timers() t')).rows[0].t
    if (freed || ended || Object.keys(did).length) log('timers', { freed, ended, ...did })
  } catch (err) { log('timer_failed', { code: (err as { code?: string }).code, name: (err as Error).name }) }
}
let ticking: Promise<void> | undefined
const minute = setInterval(() => { ticking ??= everyMinute().finally(() => { ticking = undefined }) }, Number(process.env.TIMER_MS ?? 60_000))

// Alerts run beside the drafts, so a slow WhatsApp never delays a reply.
let alerting: Promise<void> | undefined
const alerts = setInterval(() => { alerting ??= (async () => { while (await alertOne() || await refundOne()); })().catch(err => log('alert_error', { code: err.code, name: err.name })).finally(() => { alerting = undefined }) }, Number(process.env.ALERT_MS ?? 3_000))

// Instagram, Facebook and WhatsApp talks: read what came in, send what the seller approved. Three at a time, so one slow photo does not hold up every shop.
// Each uses up to two database lines, and there are ten.
let talking: Promise<unknown> | undefined
const talks = setInterval(() => { talking ??= Promise.all([1, 2, 3].map(async () => { while (await receiveOne() || await sendOne()); })).catch(err => log('talk_error', { code: err.code, name: err.name })).finally(() => { talking = undefined }) }, Number(process.env.TALK_MS ?? 1_000))

let running = true
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { running = false; wake() })
log('worker_started')
while (running) {
  const woken = new Promise<void>(done => { wake = done })     // set first, so news during the work is not missed
  let worked = false
  try { worked = await workOnce(LEASE_SECONDS) } catch (err) { log('worker_error', { code: (err as { code?: string }).code, name: (err as Error).name }) }
  if (worked) continue
  try { if (AUTO && await queueDrafts()) continue } catch (err) { log('worker_error', { code: (err as { code?: string }).code, name: (err as Error).name }) }
  let timer: NodeJS.Timeout | undefined
  await Promise.race([woken, new Promise(done => { timer = setTimeout(done, 5_000) })])
  clearTimeout(timer)
}
clearInterval(talks); clearInterval(hourly); clearInterval(alerts); clearInterval(minute)
await talking; await alerting; await ticking
await stopListening()
await pool.end()
