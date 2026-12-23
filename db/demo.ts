// Made-up boutiques, buyers, orders and chats. Same result every time, except that dates follow today.
import { createHash } from 'node:crypto'
import type { Client } from 'pg'

export type Demo = {
  sellers: { storeId: string; handle: string; session: string }[]
  chats: { storeId: string; chatId: string; token: string; label: string }[]
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const uuid = (s: string) => sha256(s).slice(0, 32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
const pick = <T>(list: readonly T[], n: number) => list[n % list.length]!

const STORES = [
  { handle: 'kavya_studio', name: 'Kavya Studio', area: 'Jubilee Hills', seller: 'Kavya', plan: 'pro' },
  { handle: 'meher_bridal', name: 'Meher Bridal', area: 'Banjara Hills', seller: 'Meher', plan: 'free' },
  { handle: 'threads_by_isha', name: 'Threads by Isha', area: 'Kondapur', seller: 'Isha', plan: 'free' },
] as const
const ANSWERS = {
  timings: 'We are open 11 AM to 8 PM, Monday to Saturday.',
  alterations: 'One free alteration within 15 days of pickup.',
  fabric: 'You can bring your own fabric. Please bring it at least 10 days before the outfit is needed.',
  trial: 'Trials are at the boutique, by appointment.',
}
const ITEMS = [
  { title: 'Bridal blouse with maggam work', price: 14500, fabric: 'buyer_brings', trial: true },
  { title: 'Lehenga stitching', price: 9800, fabric: 'buyer_brings', trial: true },
  { title: 'Anarkali set', price: 6200, fabric: 'included', trial: false },
  { title: 'Kurti with embroidery', price: 2400, fabric: 'included', trial: false },
] as const
const BUYERS = ['Ananya', 'Divya', 'Sravani', 'Fatima', 'Pooja', 'Lakshmi', 'Neha', 'Harika', 'Zoya', 'Meghana']

// Last buyer message in each chat. English, then Hindi and Telugu typed in English letters.
const ORDER_CHATS = [
  ['Hi, is my outfit ready?', 'When will it be ready?', 'How much balance do I have to pay?', 'What time are you open?',
    'Can you reduce the price a little?', 'I want to cancel and get my money back', 'Where is your boutique?'],
  ['Hi, mera outfit ready hai kya?', 'Kab tak ready hoga?', 'Kitna balance baaki hai?', 'Shop kab tak khula rehta hai?',
    'Thoda discount milega kya?', 'Fitting sahi nahi hai, kya karein?', 'Aapki boutique kahan hai?'],
  ['Hi, naa blouse ready ayyinda?', 'Eppudu ready avuthundi?', 'Balance entha kattali?', 'Shop timings enti?',
    'Konchem takkuva cheyandi', 'Naaku inka mundu kavali, saturday ki istara?', 'Mee boutique ekkada undi?'],
] as const
const QUOTE_CHATS = [
  ['Hi, I want something like this photo', 'What is the price?', 'Can I bring my own fabric?', 'Do you do trials?'],
  ['Hi, mujhe aisa design chahiye', 'Iska price kitna hoga?', 'Apna fabric la sakte hain kya?', 'Trial hota hai kya?'],
  ['Hi, ilanti design kavali', 'Rate entha avuthundi?', 'Naa fabric teesukuravacha?', 'Trial untunda?'],
] as const

// 60 orders, covering every state an order can be in.
const STATES = Object.entries({
  pending_payment: 5, confirmed: 15, in_progress: 14, ready: 10, handed_over: 4, completed: 6, expired: 2, cancelled: 4,
}).flatMap(([state, count]) => Array<string>(count).fill(state))

export async function seed(db: Client): Promise<Demo> {
  const demo: Demo = { sellers: [], chats: [] }
  await db.query('begin')

  for (const [i, s] of STORES.entries()) {
    const storeId = uuid(s.handle), userId = uuid(`user ${s.handle}`), session = `demo-seller-${i + 1}`
    await db.query('insert into users (id, email, name) values ($1, $2, $3)', [userId, `${s.handle}@example.test`, s.seller])
    await db.query(`insert into sessions values ($1, $2, now() + interval '30 days')`, [sha256(session), userId])
    await db.query(`insert into stores (id, handle, name, vertical, status, plan, city, area_label, advance_percent, whatsapp_number, approved_at)
      values ($1, $2, $3, 'boutique', 'live', $4, 'Hyderabad', $5, 50, $6, now())`,
      [storeId, s.handle, s.name, s.plan, s.area, `+91900000000${i + 1}`])
    await db.query(`insert into store_members values ($1, $2, 'owner')`, [storeId, userId])
    await db.query(`insert into payment_connections (store_id, mode, status) values ($1, 'demo', 'active')`, [storeId])
    await db.query('insert into store_private_locations (store_id, address) values ($1, $2)', [storeId, `Plot ${i + 1}, Demo Street`])
    await db.query('insert into store_answers (store_id, topic, body) select $1, key, value from jsonb_each_text($2)', [storeId, ANSWERS])
    for (const [n, item] of ITEMS.entries()) {
      const offeringId = uuid(`${s.handle} item ${n}`)
      await db.query(`insert into offerings (id, store_id, title, kind, is_live, starts_from_paise, fabric, needs_trial, courier_fee_paise)
        values ($1, $2, $3, 'product', true, $4, $5, $6, 15000)`, [offeringId, storeId, item.title, item.price * 100, item.fabric, item.trial])
      await db.query(`insert into offering_variants (id, store_id, offering_id, label, price_paise) values ($1, $2, $3, 'Standard', $4)`,
        [uuid(`${s.handle} variant ${n}`), storeId, offeringId, item.price * 100])
    }
    demo.sellers.push({ storeId, handle: s.handle, session })
  }
  for (let i = 0; i < 40; i++) {
    const s = pick(STORES, i)
    await db.query('insert into customers (id, store_id, phone, name) values ($1, $2, $3, $4)',
      [uuid(`buyer ${i}`), uuid(s.handle), `+9198${String(76500000 + i)}`, pick(BUYERS, i)])
  }

  // 120 quote requests. The first 30 become orders. 60 orders in all, so 150 chats.
  for (let i = 0; i < 120; i++) {
    const s = pick(STORES, i), item = pick(ITEMS, i >> 1), total = item.price * 100, token = `demo-quote-${i + 1}`
    await db.query(`insert into quotes (id, store_id, customer_id, brief, wanted_on, token_hash) values ($1, $2, $3, $4, current_date + $5::int, $6)`,
      [uuid(token), uuid(s.handle), uuid(`buyer ${i % 39}`), { item: item.title, notes: 'Like the photo' }, 15 + (i % 20), sha256(token)])
    if (i < 30 || i % 2) await db.query(`update quotes set status = 'sent', terms = $2, total_paise = $3, advance_paise = $4,
        expires_at = now() + interval '48 hours' where id = $1`, [uuid(token), { included: item.title }, total, total / 2])
    if (i < 30) await db.query(`update quotes set status = 'accepted', chosen = 'main' where id = $1`, [uuid(token)])
    else demo.chats.push({ storeId: uuid(s.handle), chatId: '', token, label: `${pick(BUYERS, i % 39)}, quote for ${item.title}` })
  }
  for (const [i, state] of STATES.entries()) await order(db, demo, i, state)

  const { rows } = await db.query('select c.id, q.token_hash quote, o.access_token_hash "order" from chats c left join quotes q on q.id = c.quote_id left join orders o on o.id = c.order_id')
  const ids = new Map(rows.flatMap(r => [[r.quote, r.id], [r.order, r.id]]))
  for (const [i, chat] of demo.chats.entries()) {
    chat.chatId = ids.get(sha256(chat.token))
    const isOrder = chat.token.startsWith('demo-order'), language = i % 3
    const last = isOrder ? pick(ORDER_CHATS[language]!, i) : pick(QUOTE_CHATS[language]!, i)
    const lines: [string, string][] = isOrder
      ? [['buyer', 'Hi, order placed'], ['seller', 'Thank you! We have your order.'], ['buyer', last]]
      : [['buyer', last]]
    for (const [n, [sender, body]] of lines.entries()) {
      await db.query('select post_message($1, $2, $3, $4)', [chat.chatId, sender, uuid(`${chat.token} line ${n}`), body])
    }
  }
  await db.query('commit')
  return demo
}

async function order(db: Client, demo: Demo, i: number, state: string) {
  // The first 30 follow quote i, so buyer, item and store must match it.
  const s = pick(STORES, i), item = pick(ITEMS, i >> 1), total = item.price * 100
  const storeId = uuid(s.handle), token = `demo-order-${i + 1}`, id = uuid(token)
  const finished = ['handed_over', 'completed'].includes(state), day = finished ? -3 - (i % 8) : 2 + (i % 20)
  await db.query(`insert into orders (id, public_ref, store_id, customer_id, quote_id, checkout_key, access_token_hash, fulfilment, due_at,
      total_paise, advance_paise, cancel_cutoff_at, refund_rule, needs_measurements, needs_fabric, needs_trial)
    values ($1::uuid, $2, $3, $4, $5, $1::uuid::text, $6, 'pickup', current_date + $7::int + time '18:00', $8, $9, now(), 'until_cutting', true, $10, $11)`,
    [id, `TZ-DEMO${String(i + 1).padStart(2, '0')}`, storeId, uuid(`buyer ${i % 39}`), i < 30 ? uuid(`demo-quote-${i + 1}`) : null,
      sha256(token), day, total, total / 2, item.fabric === 'buyer_brings', item.trial])
  await db.query(`insert into order_items (store_id, order_id, variant_id, title, unit_price_paise, quantity) values ($1, $2, $3, $4, $5, 1)`,
    [storeId, id, uuid(`${s.handle} variant ${(i >> 1) % 4}`), item.title, total])
  demo.chats.push({ storeId, chatId: '', token, label: `${pick(BUYERS, i % 39)}, ${item.title}, ${state.replace('_', ' ')}` })

  const bucket = await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap) values ($1, 'day', current_date + $2::int, 6)
    on conflict (store_id, kind, starts_on) where drop_id is null do update set cap = 6 returning id`, [storeId, day])
  await db.query(`select hold_bucket($1, $2, $3, 1, interval '5 minutes')`, [storeId, id, bucket.rows[0].id])
  const go = (to: string) => db.query('update orders set state = $2 where id = $1', [id, to])
  const pay = async (purpose: string) => {
    const p = await db.query('insert into payments (store_id, order_id, purpose, amount_paise) values ($1, $2, $3, $4) returning id', [storeId, id, purpose, total / 2])
    const { rows } = await db.query('select record_capture($1, $2) result', [p.rows[0].id, `demo_${token}_${purpose}`])
    if (rows[0].result !== 'applied') throw new Error(`Demo payment was ${rows[0].result}`)
  }

  if (state === 'pending_payment') return
  if (state === 'expired') {
    await db.query(`update reservations set expires_at = now() - interval '1 second' where order_id = $1`, [id])
    await db.query('select release_expired_holds($1)', [storeId])
    return go('expired')
  }
  await pay('advance')
  if (state === 'cancelled') return db.query(`select cancel_order($1, 'buyer_changed_mind')`, [id])
  await db.query(`insert into measurements (order_id, store_id, source, sizes, confirmed_at) values ($1, $2, 'typed', '{"bust":36,"waist":30}', $3)`,
    [id, storeId, state === 'confirmed' && i % 2 ? null : new Date()])
  if (state === 'confirmed') return
  await db.query('update orders set fabric_received_at = now() where id = $1 and needs_fabric', [id])
  for (const step of ['in_progress', 'ready', 'handed_over', 'completed']) {
    if (step === 'handed_over') await pay('balance')
    await go(step)
    if (step === state) return
  }
}
