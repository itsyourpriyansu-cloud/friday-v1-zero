// How the screens and the replies are doing, for you as the founder. Numbers only:  npm run ux:report
import { pool } from '../src/db.ts'
import { report } from '../src/modules/usage/index.ts'

const r = await report(Math.trunc(Number(process.argv[2])) || 30)
console.log(`How the screens feel, last ${r.days} days. "mostPeople" means 3 of 4 people had this or better.`)
console.table(r.times.map(({ ok, ...t }) => ({ ...t, verdict: ok === null ? 'too few to judge' : ok ? 'good' : 'LOOK AT THIS' })))
console.log(`Payments slower than 45 seconds: ${r.slowPayments}. Searches with nothing found: ${r.searchesWithNothing}. Screens that broke: ${r.broken}.`)
console.log('Where people were told no'); console.table(r.refusals)
console.log('Opened inside'); console.table(r.places)
console.log('Replies written for sellers'); console.table(r.replies)
await pool.end()
