// How the AI is doing in every shop, for you as the founder. Numbers only, never a message:  npm run ai:report
// Needs the database owner's address, because the app itself may not look across shops.
import pg from 'pg'

const db = new pg.Client(process.env.OWNER_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:55432/thezeroapp')
await db.connect()
const DAYS = Number(process.argv[2] ?? 7), since = `created_at > now() - make_interval(days => ${Math.trunc(DAYS) || 7})`
const share = (n: number, of: number) => of ? Math.round(100 * n / of) : 0
const { rows } = await db.query(`select s.vertical "type", count(distinct d.store_id)::int shops, count(*)::int questions, count(*) filter (where d.status = 'ready' or d.outcome is not null)::int prepared, count(*) filter (where d.outcome = 'sent')::int sent,
    count(*) filter (where d.outcome = 'edited')::int edited, count(*) filter (where d.status = 'blocked')::int blocked, count(*) filter (where d.status = 'failed')::int failed, count(*) filter (where d.report is not null)::int reported,
    coalesce(percentile_disc(0.95) within group (order by d.took_ms), 0)::int "slowMs" from ai_drafts d join stores s on s.id = d.store_id where d.${since} and d.status not in ('waiting','working','no_reply') group by 1 order by 1`)
console.log(`Replies to buyers, last ${DAYS} days`); console.table(rows)
const { rows: [a] } = await db.query(`select count(*)::int asked, count(*) filter (where reply->>'unsure' = 'true')::int unsure from assistant_messages where sender = 'assistant' and ${since}`)
const { rows: [c] } = await db.query(`select count(*) filter (where status in ('done','undone'))::int done, count(*) filter (where status = 'cancelled')::int cancelled, count(*) filter (where status = 'undone')::int undone from assistant_actions where ${since}`)
const { rows: [w] } = await db.query(`select count(*) filter (where outcome = 'SENT')::int sent, count(*) filter (where outcome in ('FAILED','UNKNOWN','MONTH_LIMIT'))::int failed, count(*) filter (where done_at is null and run_at < now() - interval '10 minutes')::int stuck from outbox where topic in ('chat.message','order.ready') and (done_at is null or done_at > now() - make_interval(days => ${Math.trunc(DAYS) || 7}))`)
const { rows: [q] } = await db.query(`select coalesce(extract(epoch from now() - min(created_at)), 0)::int s from ai_drafts where status = 'waiting'`)
console.log('Seller assistant'); console.table([{ ...a, ...c }]); console.log('WhatsApp alerts'); console.table([w])
const sum = (k: string) => rows.reduce((n, r) => n + r[k], 0), used = sum('sent') + sum('edited')
const bad = [
  sum('reported') && `${sum('reported')} replies were reported wrong. Read these first.`,
  used >= 20 && share(sum('edited'), used) > 20 && `Sellers rewrite ${share(sum('edited'), used)}% of replies. The limit is 20%.`,
  sum('questions') >= 50 && share(sum('prepared'), sum('questions')) < 60 && `Only ${share(sum('prepared'), sum('questions'))}% of questions got a ready reply. The aim is 60%.`,
  sum('failed') && `${sum('failed')} drafts failed. Is the model file in place?`,
  a.asked >= 50 && share(a.unsure, a.asked) > 15 && `The assistant did not understand ${share(a.unsure, a.asked)}% of sellers' messages. Teach it more examples.`,
  c.done >= 20 && share(c.undone, c.done) > 5 && `${share(c.undone, c.done)}% of changes were undone.`,
  w.failed && `${w.failed} WhatsApp alerts did not go out.`, w.stuck && `${w.stuck} WhatsApp alerts are stuck.`, q.s > 60 && `A draft has waited ${q.s} seconds. Is the worker running?`,
].filter(Boolean)
console.log(bad.length ? `Look at this:\n- ${bad.join('\n- ')}` : 'Nothing needs your attention.')
await db.end()
process.exitCode = bad.length ? 1 : 0
