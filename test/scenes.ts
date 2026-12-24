import { SHOP_TYPES } from '../src/shop-types.ts'
// Made-up facts for trying and scoring the AI without a database.
import { ITEMS, OTHER_SHOPS } from '../db/demo.ts'
import type { Listing } from '../src/modules/ai/listings.ts'
import { stage } from '../src/shop-types.ts'
const store = {
  store_name: 'Kavya Studio', area: 'Jubilee Hills, Hyderabad', answer_timings: 'We are open 11 AM to 8 PM, Monday to Saturday.',
  answer_alterations: 'One free alteration within 15 days of pickup.', answer_trial: 'Trials are at the boutique, by appointment.',
  answer_fabric: 'You can bring your own fabric. Please bring it at least 10 days before the outfit is needed.',
}
const money = { item: 'Bridal blouse with maggam work', order_total: '₹14,500', amount_paid: '₹7,250', balance: '₹7,250' }
const MONEY: Record<string, Record<string, string>> = {
  bakery: { order_total: '₹3,200', amount_paid: '₹1,600', balance: '₹1,600' }, salon: { order_total: '₹1,800', amount_paid: '₹540', balance: '₹1,260' }, services: { order_total: '₹12,000', amount_paid: '₹6,000', balance: '₹6,000' },
  electronics: { order_total: '₹2,499', amount_paid: '₹2,499', balance: '₹0', settled: '₹2,499' }, general: { order_total: '₹1,250', amount_paid: '₹625', balance: '₹625' },
}
/** The older situations are all a boutique. */
export const shopOf = (scene: string) => scene in SHOP_TYPES ? scene : 'boutique'
export const SCENES: Record<string, Record<string, string>> = {
  order: { ...store, ...money, order_status: 'being stitched', order_status_hi: 'silai mein hai', order_status_te: 'stitching lo undi', ready_date: '24 January' },
  ready: { ...store, ...money, order_status: 'ready for pickup', order_status_hi: 'pickup ke liye ready hai', order_status_te: 'pickup ki ready ga undi' },
  quote: { ...store, quote_total: '₹14,500', quote_advance: '₹7,250', quote_valid_until: '26 December' },
  ask: store,
  full: {
    ...store, ...money, order_status: 'being stitched', order_status_hi: 'silai mein hai', order_status_te: 'stitching lo undi', ready_date: '24 January',
    answer_timings_hi: 'Hum somvaar se shanivaar, 11 se 8 baje tak khule hain.', answer_timings_te: 'Somavaram nundi shanivaram varaku, 11 nundi 8 varaku open andi.',
    answer_delivery: 'We courier across India. Hyderabad is ₹100, other cities at actual cost.', answer_payment_methods: 'UPI and cards on the order page. Cash at the boutique.',
    answer_lead_time: 'A blouse takes about 10 days. A lehenga takes about 30 days.', answer_measurements: 'Visit us, or send a blouse that fits you well.',
    answer_services: 'We stitch blouses, lehengas and kids wear. We do not stitch menswear.', answer_care: 'Dry clean only.', answer_booking: 'Tap Ask for a quote on our page and send a photo.',
  },
}
for (const s of OTHER_SHOPS) SCENES[s.type] = {
  store_name: s.name, area: `${s.area}, Hyderabad`, item: s.items[0]!.title, ...MONEY[s.type], ...stage(s.type, s.type === 'salon' ? 'confirmed' : 'in_progress'),
  ...s.type === 'salon' ? { appointment: '24 January, 3:30 pm' } : { ready_date: '24 January' },
  ...Object.fromEntries(Object.entries(s.answers).map(([topic, body]) => [`answer_${topic}`, body])),
}
/** The same listings the demo shops have. */
type Item = { title: string; about: string; price: number; from?: boolean; stock?: number; sizes?: [string, number][]; details: Record<string, unknown> }
const listing = (i: Item): Listing => ({ title: i.title, about: i.about, fromPaise: i.from ? i.price * 100 : null, prices: (i.sizes ?? [['Standard', i.price] as [string, number]]).map(([label, price]) => ({ label, paise: price * 100, stock: i.stock ?? null })), details: i.details })
export const LISTINGS: Record<string, Listing[]> = { full: ITEMS.map(listing), ...Object.fromEntries(OTHER_SHOPS.map(s => [s.type, s.items.map(listing)])) }
// What the buyer may ask about their own order.
const OWN: Record<string, Record<string, string>> = {
  full: { order_ref: 'TZ-DEMO07', handover: 'pickup from our shop', choices: 'size source: Typed sizes, lining: Cotton, occasion: Wedding', fabric_got: 'your fabric has reached us', sizes_saved: 'your measurements are saved' },
  bakery: { order_ref: 'TZ-BAK2', handover: 'pickup from our shop', choices: 'flavour: Chocolate truffle, message on cake: Happy Birthday Aarav' },
  salon: { order_ref: 'TZ-SAL1', handover: 'a visit to our studio', choices: 'place: Studio, look: Chrome french tips' },
  services: { order_ref: 'TZ-SER2', handover: 'online delivery', choices: 'brand: Aara Candles, brief: Soft and minimal look, use: Instagram and boxes' },
  electronics: { order_ref: 'TZ-ELE1', handover: 'pickup from our shop', choices: 'colour: Black, use with: iPhone 14' },
  general: { order_ref: 'TZ-GEN2', handover: 'pickup from our shop', choices: 'custom: Blue flowers, occasion: House warming' },
}
for (const [scene, own] of Object.entries(OWN)) {
  const f = SCENES[scene]!
  Object.assign(f, own, { buyer_name: 'Divya', order_date: '12 December', last_payment: `${f.amount_paid} on 12 December`, order_summary: `${own.order_ref}, ${f.item}, ${f.order_status}, total ${f.order_total}, paid ${f.amount_paid}, balance ${f.balance}` })
}
