import type { PoolClient } from 'pg'
import { KEPT_FROM_AI, SHOP_TYPES, stage } from '../../shop-types.ts'
import { hidePrivate } from './checks.ts'
import type { Listing } from './listings.ts'

export type Context = {
  lastSeq: number
  /** Goes up whenever a fact changes, so an old draft can be recognised. */
  factsRev: number
  history: { sender: 'buyer' | 'seller'; text: string }[]
  /** What the buyer wrote since the seller last answered. Empty when no answer is due. */
  unanswered: string
  facts: Record<string, string>
  /** The type of shop. The AI then only considers what this type can be asked. */
  shop: string
  /** They sent a photo. Our AI cannot see, so the seller answers. */
  photo?: boolean
  /** Everything the shop sells that is live on its page. */
  listings?: Listing[]
}

export const rupees = (paise: string | number) => '₹' + (Number(paise) / 100).toLocaleString('en-IN', { minimumFractionDigits: Number(paise) % 100 ? 2 : 0 })
export const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

/** What the inbox writes for a voice note, a video or a shared post. */
const NOT_WORDS = /\. Open (?:Instagram|Messenger|WhatsApp) to see it\.$/
const HANDOVER: Record<string, string> = { pickup: 'pickup from our shop', buyer_cab: 'pickup by your own cab', courier: 'courier', at_studio: 'a visit to our studio', online: 'online delivery' }
const both = (name: string, [en, hi, te]: [string, string, string]) => ({ [name]: en, [`${name}_hi`]: hi, [`${name}_te`]: te })

/** What the buyer chose for the items, in their own words. Links, numbers to call and health notes are left out. */
function choices(shop: string, items: Record<string, unknown>[] | null): string {
  const allowed = Object.keys(SHOP_TYPES[shop]?.order ?? {}).filter(k => !KEPT_FROM_AI.includes(k))
  return (items ?? []).flatMap(i => allowed.filter(k => typeof i[k] === 'string' && i[k]).map(k => [k, String(i[k]).trim()] as const))
    .filter(([, v]) => v.length <= 80 && !/[{}[\]\n]/.test(v) && hidePrivate(v) === v).slice(0, 6).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${v}`).join(', ')
}

/** What is true for the whole shop: its name, its area, its saved answers and everything on its page. */
export async function shopFacts(db: PoolClient, storeId: string) {
  const s = (await db.query('select name, vertical, area_label, city from stores where id = $1', [storeId])).rows[0]
  const facts: Record<string, string> = { store_name: s.name, area: `${s.area_label}, ${s.city}` }
  for (const a of (await db.query('select topic, body from store_answers')).rows) facts[`answer_${a.topic}`] = a.body
  // shortcut: reads up to 200 live items for every draft. When shops grow past that, search by name in the database first.
  const listings: Listing[] = (await db.query(`select o.title, o.description about, o.starts_from_paise, o.attributes details,
      coalesce(jsonb_agg(jsonb_build_object('label', v.label, 'paise', v.price_paise, 'stock', v.stock) order by v.price_paise) filter (where v.id is not null), '[]') prices
    from offerings o left join offering_variants v on v.offering_id = o.id where o.store_id = $1 and o.is_live
    group by o.id order by o.sort_order, o.title limit 200`, [storeId])).rows.map(r => ({ title: r.title, about: r.about, fromPaise: r.starts_from_paise && Number(r.starts_from_paise), prices: r.prices, details: r.details }))
  return { facts, listings, shop: s.vertical as string }
}

/** The shop's page, with what this buyer agreed on in its place. Without this, "is lining included?" is answered from the page item that sounds nearest. */
async function withAgreed(db: PoolClient, chat: { person_id: string | null; order_id: string | null; quote_id: string | null; titles: string[] | null }, page: Listing[]): Promise<Listing[]> {
  const quotes: { title: string; included: string | null; simple: boolean }[] = (await db.query(`select q.brief->>'item' title, q.chosen is distinct from 'main' and q.simple_terms is not null simple,
      case when o.state in ('expired','cancelled') then null when q.chosen = 'simple' then q.simple_terms->>'included'
        when q.status = 'accepted' or (q.status = 'sent' and q.expires_at > now() and q.simple_terms is null) then q.terms->>'included' end included
    from quotes q left join orders o on o.quote_id = q.id
    where q.id = $1 or o.id = $2 or (q.person_id = $3 and case when o.id is null then q.status in ('requested','sent') else o.state not in ('completed','cancelled','expired') end)
    order by q.created_at desc limit 10`, [chat.quote_id, chat.order_id, chat.person_id])).rows
  const listings = [...page], used = new Set<string>()
  for (const { title, included, simple } of [...quotes, ...(chat.titles ?? []).map(title => ({ title, included: null, simple: false }))]) {
    const i = listings.findIndex(l => l.title === title), l = listings[i]
    // Two agreements with one name: nobody can tell which is meant, so the seller says what is included.
    if (used.has(title)) { if (included !== null) listings[i] = { ...l!, about: '' }; continue }
    const about = included?.replace(/\s+/g, ' ').trim() ?? ''
    if (!l) listings.push({ title, about, fromPaise: null, prices: [], details: {}, custom: true })
    // A simpler version leaves something out, so the page's details may not be true for it.
    else if (quotes.some(q => q.title === title)) listings[i] = { ...l, about, details: simple ? {} : { ...l.details, includes: undefined } }
    used.add(title)
  }
  return listings
}

/** Everything the AI may use. Phone, email, address, sizes and health notes are not read at all. It is told only the names of the facts. Our code puts the values in afterwards. */
export async function readContext(db: PoolClient, chatId: string): Promise<Context | undefined> {
  const chat = (await db.query(`select c.store_id, c.last_seq, c.facts_rev + s.facts_rev facts_rev, s.vertical, coalesce(u.name, p.name) buyer, o.state, o.due_at,
      o.public_ref, o.created_at placed_at, o.fulfilment, o.tracking_number, o.needs_fabric, o.fabric_received_at, o.needs_measurements,
      (select confirmed_at is not null from measurements where order_id = o.id) sizes_saved, (select jsonb_agg(personalisation) from order_items where order_id = o.id) chosen,
      (select jsonb_build_object('paise', amount_paise, 'at', captured_at) from payments where order_id = o.id and status = 'captured' and captured_at is not null order by captured_at desc limit 1) last_payment,
      o.total_paise, o.paid_paise, o.cash_paise,
      (select string_agg(title, ', ' order by title) from order_items where order_id = o.id) items,
      q.status quote_status, q.brief->>'item' asked_item, q.total_paise quote_total, q.advance_paise quote_advance, q.expires_at,
      c.person_id, o.id order_id, q.id quote_id, (select array_agg(title order by title) from order_items where order_id = o.id) titles
    from chats c join stores s on s.id = c.store_id left join channel_people p on p.id = c.person_id left join lateral deal_of(c.person_id) d on true
      left join orders o on o.id = coalesce(c.order_id, d.order_id) left join quotes q on q.id = coalesce(c.quote_id, d.quote_id) left join customers u on u.id = c.customer_id
    where c.id = $1`, [chatId])).rows[0]
  if (!chat) return undefined
  const { facts, listings: page } = await shopFacts(db, chat.store_id), listings = await withAgreed(db, chat, page)

  // The buyer typed this name, so only one plain word of it is ever repeated.
  const name = /^\p{L}{2,20}(?=\s|$)/u.exec(chat.buyer?.trim() ?? '')?.[0]
  if (name) facts.buyer_name = name

  if (chat.state) {
    const balance = chat.total_paise - chat.paid_paise - chat.cash_paise
    Object.assign(facts, stage(chat.vertical, chat.state))
    facts.item = chat.items
    facts.order_total = rupees(chat.total_paise)
    facts.order_ref = chat.public_ref
    facts.order_date = day(chat.placed_at)
    facts.handover = HANDOVER[chat.fulfilment]!
    if (chat.fulfilment === 'courier' && chat.tracking_number) facts.tracking_number = chat.tracking_number
    if (chat.needs_fabric) Object.assign(facts, both('fabric_got', chat.fabric_received_at ? ['your fabric has reached us', 'aapka kapda humein mil gaya hai', 'mee fabric maaku cherindi'] : ['we have not received your fabric yet', 'aapka kapda abhi humein nahi mila hai', 'mee fabric inka maaku raledu']))
    if (chat.needs_measurements) Object.assign(facts, both('sizes_saved', chat.sizes_saved ? ['your measurements are saved', 'aapka naap humare paas saved hai', 'mee kolatalu maa daggara unnayi'] : ['we do not have your measurements yet', 'aapka naap abhi humare paas nahi hai', 'mee kolatalu inka maa daggara levu']))
    const chosen = choices(chat.vertical, chat.chosen)
    if (chosen) facts.choices = chosen
    if (chat.last_payment) facts.last_payment = `${rupees(chat.last_payment.paise)} on ${day(new Date(chat.last_payment.at))}`
    facts.order_summary = `${chat.public_ref}, ${chat.items}, ${stage(chat.vertical, chat.state).order_status}, total ${rupees(chat.total_paise)}, paid ${rupees(chat.total_paise - balance)}${['expired', 'cancelled'].includes(chat.state) ? '' : `, balance ${rupees(balance)}`}`
    if (!['expired', 'cancelled'].includes(chat.state)) {
      facts.amount_paid = rupees(chat.total_paise - balance)
      facts.balance = rupees(balance)
      if (balance === 0) facts.settled = facts.order_total
      // A date that has already passed is not a promise the AI may repeat.
      if (['confirmed', 'in_progress'].includes(chat.state) && chat.due_at > new Date()) {
        // For a visit the time matters too.
        if (SHOP_TYPES[chat.vertical]!.kind === 'service') facts.appointment = `${day(chat.due_at)}, ${chat.due_at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}`
        else facts.ready_date = day(chat.due_at)
      }
    }
  } else if (['requested', 'sent'].includes(chat.quote_status)) {
    // The buyer typed this, so it is repeated only when it is the name of something the shop sells.
    const asked = (await db.query('select title from offerings where is_live and title = $1 limit 1', [chat.asked_item])).rows[0]?.title
    if (asked) Object.assign(facts, { asked_item: asked, order_summary: `no order yet, your request for ${asked} is with us` })
  }
  if (!chat.state && chat.quote_status === 'sent' && chat.expires_at > new Date()) {
    facts.quote_total = rupees(chat.quote_total)
    facts.quote_advance = rupees(chat.quote_advance)
    facts.quote_valid_until = day(chat.expires_at)
  }

  const rows = (await db.query('select sender, body, photo_ids from messages where chat_id = $1 and not is_deleted order by seq desc limit 12', [chatId])).rows
  const answered = rows.findIndex(m => m.sender === 'seller')
  const since = rows.slice(0, answered < 0 ? rows.length : answered).reverse(), unanswered = since.map(m => m.body).join('\n')
  return { photo: since.some(m => m.photo_ids.length || NOT_WORDS.test(m.body)), lastSeq: chat.last_seq, factsRev: chat.facts_rev, shop: chat.vertical, facts, listings, unanswered, history: rows.reverse().map(m => ({ sender: m.sender, text: hidePrivate(m.body) })) }
}
