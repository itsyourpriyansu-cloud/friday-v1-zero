// Runs beside the server. Prepares AI drafts by itself, one at a time, and deletes ended chats.
import { listen, log, pool, requireWall } from '../src/db.ts'
import { queueDrafts, workOnce } from '../src/modules/ai/index.ts'
import { alertOne } from '../src/modules/notify/index.ts'

const AUTO = process.env.AUTO_DRAFTS !== '0'
const LEASE_SECONDS = Number(process.env.LEASE_SECONDS ?? 90)  // must be longer than the model's time limit
let wake = () => {}
await requireWall()
const stopListening = await listen('draft', () => wake(), () => wake())

const deleteOld = () => pool.query('select delete_old_chats() n')
  .then(r => log('chats_deleted', { count: r.rows[0].n }), err => log('chat_delete_failed', { code: err.code }))
deleteOld()
const hourly = setInterval(deleteOld, 3_600_000)

// Alerts run beside the drafts, so a slow WhatsApp never delays a reply.
let alerting: Promise<void> | undefined
const alerts = setInterval(() => { alerting ??= (async () => { while (await alertOne()); })().catch(err => log('alert_error', { code: err.code, name: err.name })).finally(() => { alerting = undefined }) }, Number(process.env.ALERT_MS ?? 3_000))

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
clearInterval(hourly); clearInterval(alerts)
await alerting
await stopListening()
await pool.end()
