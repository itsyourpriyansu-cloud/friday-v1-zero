// The seller's Home: one list of what to do next.
// Tasks from orders, talks and money are worked out from the shop itself, so they appear and tick themselves off. The seller can add their own beside them.
import { AppError, withStore } from '../../db.ts'
import { type Body, date, maybe, text, uuid } from '../../input.ts'
import { may, type Member } from '../../permissions.ts'

/** `when`: now = someone or some money is waiting. today = due today or late. next = good to do soon. `open`: the screen that finishes it. */
export type Task = { key: string; kind: string; when: 'now' | 'today' | 'next'; title: string; detail: string; due?: string | null; open: string; urgent: boolean }

const ITEMS = `(select string_agg(title, ', ' order by title) from order_items where order_id = o.id)`
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`
const DAY = (at: string) => `((${at}) at time zone 'Asia/Kolkata')::date`
const AWAY: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp' }
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`

export const home = (who: Member) => withStore(who.storeId, async db => {
  const rows = async (sql: string) => (await db.query(sql)).rows, out: Task[] = [], owner = may(who, 'handle_money')
  const add = (key: string, kind: string, when: Task['when'], title: string, detail: string, open: string, due?: Date | string | null) => out.push({ key, kind, when, title, detail, open, due: due instanceof Date ? due.toISOString() : due, urgent: kind === 'clock' || key.startsWith('bank:') })
  // Urgent: a talk that is about to close, and money a buyer says they sent. Both have someone stuck behind them.
  const shop = (await db.query('select s.status, s.name, (select name from users where id = $2) person from stores s where s.id = $1', [who.storeId, who.userId])).rows[0]
  if (shop.status === 'draft' && owner) add('setup', 'setup', 'now', 'Finish opening your shop', 'Buyers cannot see it yet', 'setup')

  // ── people waiting ──
  const chats = (await rows(`select count(*) filter (where g = 'ready')::int ready, count(*) filter (where g <> 'ready')::int needs, min(waiting_since) filter (where g <> 'ready') oldest from (
    select c.waiting_since, coalesce((select d.status from ai_drafts d where d.chat_id = c.id and d.outcome is null and (d.for_seq = c.last_seq or d.for_seq is null) order by d.created_at desc limit 1), 'waiting') g from chats c where c.waiting_since is not null) x where g not in ('no_reply','working')`))[0]
  if (chats.ready) add('replies', 'chat', 'now', `Approve ${many(chats.ready, 'reply', 'replies')}`, 'Written for you. Read, then send them together', 'chats/ready')
  if (chats.needs) add('answers', 'chat', 'now', `Answer ${many(chats.needs, 'buyer')}`, 'Only you know these answers', 'chats/needs', chats.oldest)
  // Meta stops replies 24 hours after the buyer's last message, so these cannot wait.
  for (const c of await rows(`select c.id, coalesce(u.name, p.name, p.handle) buyer, a.channel, c.reply_until from chats c join channel_people p on p.id = c.person_id join channel_accounts a on a.id = p.account_id left join customers u on u.id = p.customer_id
      where c.waiting_since is not null and c.reply_until between now() and now() + interval '4 hours' and reply_goes(c.id) = 'channel' order by c.reply_until limit 10`)) add(`window:${c.id}`, 'clock', 'now', `Answer ${c.buyer} soon`, `${AWAY[c.channel]} closes this talk for replies`, `chat/${c.id}`, c.reply_until)
  const comments = (await rows(`select count(*)::int n, min(created_at) oldest from comments where status = 'waiting'`))[0]
  if (comments.n) add('comments', 'comment', 'now', `Answer ${many(comments.n, 'comment')}`, 'Send the price privately with one tap', 'chats/comments', comments.oldest)
  for (const f of await rows(`select c.id, coalesce(u.name, p.name, p.handle) buyer, a.channel from chats c join channel_sends s on s.chat_id = c.id and s.seq = c.last_seq join channel_people p on p.id = c.person_id join channel_accounts a on a.id = p.account_id left join customers u on u.id = p.customer_id where s.status in ('failed','unknown') limit 10`))
    add(`failed:${f.id}`, 'warning', 'now', `Check your message to ${f.buyer}`, `${AWAY[f.channel]} did not confirm it`, `chat/${f.id}`)
  for (const a of await rows(`select channel from channel_accounts where status = 'reconnect'`)) add(`channel:${a.channel}`, 'warning', 'now', `Connect ${AWAY[a.channel]} again`, 'Its permission ended, so replies cannot be sent', 'more/channels')

  // ── money ──
  if (owner) {
    for (const q of await rows(`select q.id, coalesce(c.name, p.name, p.handle, 'a buyer') buyer, q.brief->>'item' item, q.wanted_on::text wanted from quotes q left join customers c on c.id = q.customer_id left join channel_people p on p.id = q.person_id where q.status = 'requested' order by q.created_at limit 30`))
      add(`quote:${q.id}`, 'quote', 'now', `Send ${q.buyer} a price`, q.item, `quote/${q.id}`, q.wanted)
    for (const p of await rows(`select o.id, c.name buyer, p.amount_paise::float8 paise, p.created_at from payments p join orders o on o.id = p.order_id join customers c on c.id = o.customer_id where p.status = 'claimed' order by p.created_at`))
      add(`bank:${p.id}`, 'money', 'now', `Check your bank for ₹${(p.paise / 100).toLocaleString('en-IN')}`, `${p.buyer} says they paid by UPI`, `order/${p.id}`)
    for (const r of await rows(`select r.id refund, o.id, c.name buyer, r.amount_paise::float8 paise from refunds r join payments p on p.id = r.payment_id join orders o on o.id = p.order_id join customers c on c.id = o.customer_id where r.status = 'manual'`))
      add(`refund:${r.refund}`, 'money', 'now', `Send ₹${(r.paise / 100).toLocaleString('en-IN')} back to ${r.buyer}`, 'From your UPI app, then mark it sent', `order/${r.id}`)
  }

  // ── work ──
  const order = `select o.id, c.name buyer, o.state, o.due_at, ${ITEMS} item, ${DAY('o.due_at')} <= ${TODAY} today, o.due_at < now() late, o.needs_fabric and o.fabric_received_at is null fabric, o.needs_trial and o.trial_done_at is null trial, o.fulfilment,
      o.needs_measurements and not exists (select from measurements m where m.order_id = o.id and m.confirmed_at is not null) sizes, o.paid_paise + o.cash_paise < o.total_paise unpaid from orders o join customers c on c.id = o.customer_id`
  for (const c of await rows(`select o.id, c.name buyer, r.round, r.request, r.is_paid_extra extra from revisions r join orders o on o.id = r.order_id join customers c on c.id = o.customer_id where r.status = 'open' order by o.due_at limit 20`))
    add(`change:${c.id}:${c.round}`, 'work', 'today', `Make a change for ${c.buyer}`, c.request.slice(0, 90), `order/${c.id}`)
  for (const o of await rows(`${order} where o.state in ('confirmed','in_progress') order by o.due_at limit 40`)) {
    const soon = new Date(o.due_at).getTime() < Date.now() + 7 * 86_400_000
    if (o.state === 'confirmed' && o.sizes) add(`sizes:${o.id}`, 'ruler', soon ? 'today' : 'next', `Confirm ${o.buyer}'s sizes`, o.item, `order/${o.id}`, o.due_at)
    else if (o.state === 'confirmed' && o.fabric) add(`fabric:${o.id}`, 'box', soon ? 'today' : 'next', `Get the fabric from ${o.buyer}`, o.item, `order/${o.id}`, o.due_at)
    else add(`work:${o.id}`, 'work', o.today ? 'today' : 'next', `${o.state === 'confirmed' ? 'Start' : 'Finish'} ${o.item}`, `For ${o.buyer}${o.late ? ', it is late' : ''}`, `order/${o.id}`, o.due_at)
  }
  for (const o of await rows(`${order} where o.state = 'ready' order by o.state_at limit 40`))
    add(`handover:${o.id}`, 'bag', o.unpaid ? 'next' : 'today', o.unpaid ? `${o.buyer}'s balance is still to come` : `${({ courier: 'Send', online: 'Deliver' } as Record<string, string>)[o.fulfilment] ?? 'Hand over'} ${o.item}`, o.unpaid ? `${o.item} is ready` : `For ${o.buyer}. Fully paid`, `order/${o.id}`)

  // ── own tasks, and what is already behind them ──
  const own = (await rows(`select t.id, t.title, t.due_on::text "dueOn", t.done_at is not null "done", t.order_id "orderId", t.due_on < ${TODAY} "late", t.due_on is null or t.due_on <= ${TODAY} "today" from tasks t where t.done_at is null or ${DAY('t.done_at')} = ${TODAY} order by t.done_at is not null, t.due_on nulls first, t.created_at limit 200`))
  const done = (await rows(`select (select count(*)::int from messages where sender = 'seller' and ${DAY('created_at')} = ${TODAY}) replies, (select count(*)::int from comments where status = 'answered' and ${DAY('created_at')} = ${TODAY}) comments,
      (select count(*)::int from orders where state in ('ready','handed_over','completed') and ${DAY('state_at')} = ${TODAY}) orders${owner ? `, (select coalesce(sum(amount_paise), 0)::float8 from payments where status = 'captured' and ${DAY('captured_at')} = ${TODAY}) "paidPaise"` : ''}`))[0]
  // An empty saved answer is worth a task only when buyers keep asking.
  if (owner) for (const m of await rows(`select note, count(*)::int n from ai_drafts d where status = 'needs_seller' and reason = 'UNKNOWN_FACT' and note <> '' and created_at > now() - interval '30 days' and not exists (select from store_answers a where a.topic = d.note) group by note having count(*) >= 2 order by n desc limit 2`))
    add(`teach:${m.note}`, 'idea', 'next', `Save your answer about ${m.note.replaceAll('_', ' ')}`, `Buyers asked ${m.n} times. Then replies write themselves`, 'more/answers')
  const chatsWaiting = chats.ready + chats.needs + comments.n
  const rank = { now: 0, today: 1, next: 2 }
  return { shop: shop.name, name: shop.person, live: shop.status, chatsWaiting, tasks: out.map((t, i) => ({ t, i })).sort((a, b) => rank[a.t.when] - rank[b.t.when] || Number(b.t.urgent) - Number(a.t.urgent) || a.i - b.i).map(x => x.t), own, done }
}, true)

export const addTask = (who: Member, b: Body) => withStore(who.storeId, async db => {
  if ((await db.query('select count(*)::int n from tasks where done_at is null')).rows[0].n >= 200) throw new AppError('TOO_MANY_TASKS', 409)
  const orderId = maybe(b.orderId, v => uuid(v, 'orderId'))
  if (orderId && !(await db.query('select from orders where id = $1', [orderId])).rowCount) throw new AppError('ORDER_NOT_FOUND', 404)
  return (await db.query('insert into tasks (store_id, title, due_on, order_id) values ($1, $2, $3, $4) returning id', [who.storeId, text(b.title, 'title'), maybe(b.dueOn, v => date(v, 'dueOn')), orderId])).rows[0] as { id: string }
})
export const tickTask = (who: Member, id: string, b: Body) => withStore(who.storeId, async db => {
  if (!(await db.query('update tasks set done_at = case when $2 then coalesce(done_at, now()) end where id = $1', [id, b.done === true])).rowCount) throw new AppError('NOT_FOUND', 404)
})
export const removeTask = (who: Member, id: string) => withStore(who.storeId, async db => { if (!(await db.query('delete from tasks where id = $1', [id])).rowCount) throw new AppError('NOT_FOUND', 404) })
