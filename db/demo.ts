// Made-up shops of every type, with buyers, orders and chats. Same result every time, except that dates follow today.
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync } from 'node:fs'
import type { Client } from 'pg'
import { SHOP_TYPES } from '../src/shop-types.ts'

export type Demo = {
  sellers: { storeId: string; handle: string; session: string; name: string; type: string }[]
  chats: { storeId: string; chatId: string; token: string; label: string }[]
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
const uuid = (s: string) => sha256(s).slice(0, 32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
/** The day the made-up prices promise, in India. */
const READY = new Date(Date.now() + (15 * 24 + 5.5) * 3_600_000).toJSON().slice(0, 10)
const pick = <T>(list: readonly T[], n: number) => list[n % list.length]!

const STORES = [
  { handle: 'kavya_studio', name: 'Kavya Studio', area: 'Jubilee Hills', seller: 'Kavya', plan: 'pro' },
  { handle: 'meher_bridal', name: 'Meher Bridal', area: 'Banjara Hills', seller: 'Meher', plan: 'free' },
  { handle: 'threads_by_isha', name: 'Threads by Isha', area: 'Kondapur', seller: 'Isha', plan: 'free' },
] as const
export const ANSWERS = {
  timings: 'We are open 11 AM to 8 PM, Monday to Saturday.', timings_hi: 'Hum somvaar se shanivaar, 11 se 8 baje tak khule hain.', timings_te: 'Somavaram nundi shanivaram varaku, 11 nundi 8 varaku open andi.',
  alterations: 'One free alteration within 15 days of pickup.',
  fabric: 'You can bring your own fabric. Please bring it at least 10 days before the outfit is needed.',
  trial: 'Trials are at the boutique, by appointment.',
  delivery: 'We courier across India. Hyderabad is ₹100, other cities at actual cost.',
  payment_methods: 'UPI and cards on the order page. Cash at the boutique.',
  lead_time: 'A blouse takes about 10 days. A lehenga takes about 30 days.',
  measurements: 'Visit us, or send a blouse that fits you well.',
  services: 'We stitch blouses, lehengas and kids wear. We do not stitch menswear.',
  care: 'Dry clean only.',
  booking: 'Tap Ask for a quote on our page and send a photo.',
}
export const ITEMS = [
  { title: 'Bridal blouse with maggam work', price: 14500, fabric: 'buyer_brings', trial: true, about: 'Hand-done maggam work on neck and sleeves', from: true, details: { includes: 'stitching, lining and one trial', material: 'Raw silk', work: 'Maggam', sizes: 'Made to measure', days_needed: 20 } },
  { title: 'Lehenga stitching', price: 9800, fabric: 'buyer_brings', trial: true, about: 'Full-flare lehenga stitched from your fabric', from: true, details: { includes: 'can-can layer, lining and one trial', material: 'Your own fabric', work: 'Plain or border', sizes: 'Made to measure', days_needed: 30 } },
  { title: 'Anarkali set', price: 6200, fabric: 'included', trial: false, about: 'Floor-length anarkali with dupatta', from: false, details: { includes: 'kurta, bottom and dupatta', material: 'Georgette', work: 'Thread', sizes: 'S to XXL', days_needed: 12 } },
  { title: 'Kurti with embroidery', price: 2400, fabric: 'included', trial: false, about: 'Daily-wear kurti with a hand-embroidered neck', from: false, details: { includes: 'kurti only', material: 'Cotton', work: 'Hand embroidery', sizes: 'S to XXL', days_needed: 7 } },
  { title: 'Kids pattu pavadai', price: 2800, fabric: 'included', trial: false, about: 'Traditional silk skirt and blouse for girls', from: false, details: { includes: 'skirt and blouse', material: 'Art silk', work: 'Zari border', sizes: '1 to 10 years', days_needed: 8 } },
  { title: 'Saree fall and pico', price: 250, fabric: 'buyer_brings', trial: false, about: 'Fall stitching and edge finishing', from: false, details: { includes: 'matching fall', material: 'Cotton fall', work: 'Machine finish', sizes: 'Any saree', days_needed: 2 } },
] as const
// Only the first four appear in demo orders.
const SOLD = ITEMS.slice(0, 4)
// One shop of every other type, with everything a seller of that type must give us. The AI is practised and tested on these too.
type Item = { title: string; about: string; price: number; from?: boolean; sizes?: [label: string, price: number][]; minutes?: number; stock?: number; details: Record<string, unknown>; order?: Record<string, string> }
export const OTHER_SHOPS: { type: string; handle: string; name: string; area: string; seller: string; advance: number; kind: string; fulfilment: string; answers: Record<string, string>; items: Item[]; orderChats: string[]; quoteChats: string[] }[] = [
  {
    type: 'bakery', handle: 'crumb_studio', name: 'Crumb Studio', area: 'Kondapur', seller: 'Riya', advance: 50, kind: 'product', fulfilment: 'pickup',
    answers: {
      timings: 'Pickup is 10 AM to 7 PM, every day except Monday.', delivery: 'Pickup only, or book your own cab. We pack the cake safely.', payment_methods: 'UPI and cards on the order page.',
      lead_time: 'Please order a custom cake at least 3 days before.', services: 'Custom cakes, cupcakes and brownies. Flavours: chocolate, butterscotch, red velvet and pineapple.',
      care: 'Keep it in the fridge. Take it out 30 minutes before cutting.', eggless: 'All our cakes are eggless.', servings: '1 kg is enough for 8 to 10 people.',
      trial: 'We sell a small tasting box of four flavours.', booking: 'Tap Custom cake on our page and send a photo.',
    },
    items: [
      { title: 'Chocolate truffle cake, 2 kg', about: 'Dark chocolate sponge with truffle cream', price: 3200, details: { includes: 'candles, a knife and a name tag', eggless: 'yes', weight: '2 kg', serves: '16 to 20', allergens: 'milk, gluten, soy', keeps_for: '3 days in the fridge' }, order: { flavour: 'Chocolate truffle', message_on_cake: 'Happy Birthday Aarav', allergy_note: 'None told' } },
      { title: 'Red velvet cupcakes, box of 6', about: 'Red velvet with cream cheese frosting', price: 720, details: { includes: 'a gift box', eggless: 'yes', weight: '6 pieces', serves: '6', allergens: 'milk, gluten', keeps_for: '2 days in the fridge' }, order: { flavour: 'Red velvet', message_on_cake: 'None', allergy_note: 'None told' } },
      { title: 'Two-tier wedding cake, 4 kg', about: 'Two tiers with fresh flowers, design made for you', from: true, price: 8400, details: { includes: 'cake stand on deposit', eggless: 'yes', weight: '4 kg', serves: '35 to 40', allergens: 'milk, gluten, nuts', keeps_for: '2 days in the fridge' }, order: { flavour: 'Butterscotch', message_on_cake: 'Neha and Arjun', allergy_note: 'One guest cannot have nuts' } },
      { title: 'Butterscotch cake', about: 'Butterscotch cream with praline crunch', price: 650, sizes: [['500 g', 650], ['1 kg', 1200], ['2 kg', 2300]], details: { includes: 'candles and a knife', eggless: 'yes', weight: '500 g, 1 kg or 2 kg', serves: '4 to 5 for each 500 g', allergens: 'milk, gluten, cashew', keeps_for: '2 days in the fridge' } },
      { title: 'Fudge brownies, box of 9', about: 'Dense dark chocolate brownies', price: 540, details: { includes: 'a gift box', eggless: 'yes', weight: '9 pieces', serves: '9', allergens: 'milk, gluten, walnut', keeps_for: '5 days outside, 10 in the fridge' } },
      { title: 'Pineapple cake', about: 'Fresh cream with pineapple pieces', price: 600, sizes: [['500 g', 600], ['1 kg', 1100]], details: { includes: 'candles and a knife', eggless: 'yes', weight: '500 g or 1 kg', serves: '4 to 5 for each 500 g', allergens: 'milk, gluten', keeps_for: '1 day in the fridge' } },
    ],
    orderChats: ['Is my cake ready?', 'Cake ka kitna paisa baaki hai?', 'Is the cake eggless?', 'How do I keep it fresh till evening?', 'My son is allergic to nuts, is it safe?', 'Naa cake eppudu ready avutundi?', 'Please write Happy Birthday Aarav on it', 'The cake was too sweet', 'What did I order?'],
    quoteChats: ['How many people can eat from 1 kg?', 'Kitna advance dena hai?', 'Can you deliver it to my home?'],
  },
  {
    type: 'salon', handle: 'glaze_atelier', name: 'Glaze Atelier', area: 'Madhapur', seller: 'Nisha', advance: 30, kind: 'service', fulfilment: 'at_studio',
    answers: {
      timings: 'Open 10 AM to 7 PM, closed on Tuesday.', payment_methods: 'UPI at the studio or on the booking page.', lead_time: 'Gel nails take about 90 minutes. Bridal makeup takes about 3 hours.',
      services: 'Nails, lashes, bridal makeup and mehendi.', care: 'Use cuticle oil daily and wear gloves for washing.', travel: 'Yes, for bridal makeup. Travel is charged by distance.',
      products: 'We use OPI gels and Huda Beauty makeup.', trial: 'A bridal makeup trial is ₹2,000 at the studio.', booking: 'Pick a free time on our page and pay the advance.',
    },
    items: [
      { title: 'Gel nails with art', about: 'Gel colour with chrome or french art', price: 1800, minutes: 90, details: { includes: 'filing, base, colour and art on all nails', minutes: 90, place: 'studio', lasts_for: '3 weeks', not_for: 'Broken or infected nails' }, order: { place: 'Studio', skin_note: 'None told', look: 'Chrome french tips' } },
      { title: 'Lash extensions', about: 'Classic or natural set, applied one by one', price: 2500, minutes: 120, details: { includes: 'lash cleanser and a brush', minutes: 120, place: 'studio', lasts_for: '3 to 4 weeks', not_for: 'Eye infection or glue allergy' }, order: { place: 'Studio', skin_note: 'Sensitive eyes', look: 'Natural set' } },
      { title: 'Bridal makeup and draping', about: 'HD makeup, hairstyle and saree draping', from: true, price: 18000, minutes: 180, details: { includes: 'makeup, hair, draping and touch-up kit', minutes: 180, place: 'studio or venue', lasts_for: '1 day', not_for: 'Active skin infection' }, order: { place: 'Venue', skin_note: 'None told', look: 'Soft gold eyes' } },
      { title: 'Classic pedicure', about: 'Soak, scrub, massage and polish', price: 900, minutes: 60, details: { includes: 'soak, scrub, massage and polish', minutes: 60, place: 'studio', lasts_for: '2 weeks', not_for: 'Open cuts on the feet' } },
      { title: 'Party makeup', about: 'Makeup and a simple hairstyle', price: 3500, minutes: 75, details: { includes: 'makeup, lashes and a simple hairstyle', minutes: 75, place: 'studio', lasts_for: '8 hours', not_for: 'Active skin infection' } },
      { title: 'Full-hand mehendi', about: 'Both hands up to the elbow, natural henna', price: 2500, minutes: 120, details: { includes: 'both hands, both sides', minutes: 120, place: 'studio or venue', lasts_for: '7 to 10 days', not_for: 'Henna allergy' } },
    ],
    orderChats: ['When is my appointment?', 'Studio pe kitna dena hoga?', 'How do I take care of my nails after this?', 'Can I move my appointment to Saturday?', 'Which brands do you use?', 'Naa appointment eppudu?', 'I got a rash last time, is it safe?', 'My nail broke after two days', 'What did I book?'],
    quoteChats: ['Do you come home for bridal makeup?', 'Kitna advance dena hai?', 'Can I have a trial before my wedding?'],
  },
  {
    type: 'services', handle: 'craft_by_meera', name: 'Craft by Meera', area: 'Gachibowli', seller: 'Meera', advance: 50, kind: 'project', fulfilment: 'online',
    answers: {
      timings: 'I reply 10 AM to 6 PM, Monday to Friday.', payment_methods: 'UPI, cards or bank transfer on the project page.', lead_time: 'A logo takes 7 days. A full brand kit takes 10 days.',
      services: 'Logos, brand kits, product photos and reels.', delivery: 'Final files come as a download link after the balance is paid.', travel: 'Shoots anywhere in Hyderabad. Travel outside is extra.',
      revisions: 'Two rounds of changes are included.', booking: 'Fill in the project form on our page and pay the advance.',
    },
    items: [
      { title: 'Instagram brand kit', about: 'A full look for your Instagram page', price: 12000, details: { includes: 'logo, colours and 10 post designs', revisions: 2, days_needed: 10, file_types: 'PNG, PDF, Figma' }, order: { brand: 'Aara Candles', brief: 'Soft and minimal look', use: 'Instagram and boxes' } },
      { title: 'Logo design', about: 'A new logo made from your brief', price: 6000, details: { includes: '3 ideas and 1 final logo', revisions: 2, days_needed: 7, file_types: 'PNG, SVG, PDF' }, order: { brand: 'Chai Point Corner', brief: 'Simple logo with a cup', use: 'Shop board' } },
      { title: 'Product photo shoot, 20 photos', about: 'Studio-style product photos', price: 9000, details: { includes: '20 edited photos', revisions: 1, days_needed: 5, file_types: 'JPG' }, order: { brand: 'Loom Tales', brief: 'White background and 5 lifestyle photos', use: 'Website' } },
      { title: 'Instagram reel editing', about: 'One reel edited from your clips', price: 1500, details: { includes: 'cuts, captions and music', revisions: 1, days_needed: 3, file_types: 'MP4' } },
      { title: 'Menu card design', about: 'Two-side menu ready for print', price: 3500, details: { includes: 'front and back design', revisions: 2, days_needed: 5, file_types: 'PDF, PNG' } },
      { title: 'Brand audit call, 45 minutes', about: 'A video call about your page and brand', price: 1499, minutes: 45, details: { includes: 'the call and a one-page action list', revisions: 0, days_needed: 1, file_types: 'PDF' } },
    ],
    orderChats: ['When will I get my logo?', 'Project ka kitna payment baaki hai?', 'How many changes can I ask for?', 'How will you send me the final files?', "I don't like the first logo", 'Logo eppudu istaru?', 'Please change the font', 'Did my advance come through?', 'Please send me a GST invoice'],
    quoteChats: ['How long does a logo take?', 'Kitna advance dena hai?', 'Do you travel for shoots?'],
  },
  {
    // Details such as battery_life are the seller's own. Nobody taught the AI those words.
    type: 'electronics', handle: 'volt_corner', name: 'Volt Corner', area: 'Ameerpet', seller: 'Imran', advance: 100, kind: 'product', fulfilment: 'pickup',
    answers: {
      timings: 'Open 11 AM to 9 PM, every day.', payment_methods: 'UPI and cards on the order page. No EMI for now.', lead_time: 'Items in stock leave the same day. Repairs take 2 to 3 days.', services: 'Earbuds, watches, chargers and refurbished laptops. We also repair phones.',
      booking: 'Pick the item on our page and pay. It is kept for you.', delivery: 'We courier across India in 3 to 5 days. Hyderabad is ₹80, other cities ₹150.', warranty: 'New items carry the brand warranty. Refurbished laptops have 6 months from us.',
      repairs: 'Bring the phone to the shop. We check it first and tell you the price.', setup: 'We set up laptops and watches at the shop when you pick them up.', bill: 'Yes, every order comes with a GST bill.', trade_in: 'We take old phones and laptops. Bring yours to the shop and we will name a price.',
    },
    items: [
      { title: 'Wireless earbuds', about: 'Small earbuds with a charging case', price: 2499, stock: 25, details: { includes: 'earbuds, charging case, cable and 3 sizes of ear tips', specs: 'Bluetooth 5.3, noise cancelling', warranty: '1 year from the brand', works_with: 'Android, iPhone and laptops', condition: 'new', colours: 'black and white', battery_life: '30 hours with the case', water_resistance: 'IPX5, fine in light rain' }, order: { colour: 'Black', use_with: 'iPhone 14' } },
      { title: 'Refurbished laptop, 14 inch', about: 'Checked, cleaned and fitted with a new battery', price: 32000, sizes: [['8 GB, 256 GB', 32000], ['16 GB, 512 GB', 41000]], stock: 6, details: { includes: 'laptop, charger and bag', specs: 'Core i5, 11th generation, Full HD screen', warranty: '6 months from us', works_with: 'Windows 11', condition: 'refurbished, grade A', colours: 'grey', battery_life: '6 hours', weight: '1.4 kg' }, order: { colour: 'Grey', use_with: 'Office work' } },
      { title: 'Smart watch', about: 'Calls, steps, heart rate and sleep', price: 3999, stock: 12, details: { includes: 'watch, charger and one extra strap', specs: '1.8 inch screen, Bluetooth calling, GPS', warranty: '1 year from the brand', works_with: 'Android 9 and later, iPhone 11 and later', condition: 'new', colours: 'black, blue and rose gold', battery_life: '7 days', water_resistance: 'IP68, fine for swimming' }, order: { colour: 'Rose gold', use_with: 'Android phone' } },
      { title: 'Fast charger, 65 W', about: 'One charger for phone and laptop', price: 1499, stock: 40, details: { includes: 'charger and a 1 metre cable', specs: '65 W, two USB-C ports', warranty: '1 year from the brand', works_with: 'USB-C phones and laptops', condition: 'new', colours: 'white' } },
      { title: 'Power bank', about: 'Slim power bank for travel', price: 1899, stock: 0, details: { includes: 'power bank and a cable', specs: '20000 mAh, 22 W', warranty: '6 months from the brand', works_with: 'All phones', condition: 'new', colours: 'black', flight_safe: 'yes, in hand baggage' } },
      { title: 'Phone screen repair', about: 'New screen fitted at our shop', from: true, price: 1800, details: { includes: 'screen, fitting and testing', specs: 'Same size and brightness as before', warranty: '3 months from us', works_with: 'Most Android phones and iPhones', condition: 'new part', colours: 'as your phone' } },
    ],
    orderChats: ['Is my order packed?', 'Kitna payment baaki hai?', 'Does it have a warranty?', 'Can I pick it up today evening?', 'The left earbud is not working', 'Naa order eppudu ready avutundi?', 'Will I get a GST bill?', 'Can you change the colour to blue?', 'What did I order?'],
    quoteChats: ['How long does the battery last?', 'iPhone ke saath chalega kya?', 'Do you take old phones?'],
  },
  {
    type: 'general', handle: 'mitti_house', name: 'Mitti House', area: 'Begumpet', seller: 'Tara', advance: 50, kind: 'product', fulfilment: 'pickup',
    answers: {
      timings: 'Open 10 AM to 6 PM, closed on Sunday.', payment_methods: 'UPI and cards on the order page.', lead_time: 'Ready pieces leave in 2 days. Painted name plates take 10 days.', services: 'Clay, wood and brass pieces for the home, and gift sets.',
      booking: 'Pick the piece on our page and pay the advance.', delivery: 'We courier across India with strong packing. Hyderabad is ₹120, other cities ₹200.', custom: 'Yes, we paint names and choose colours with you.', care: 'Wipe with a dry cloth. Keep clay pieces away from water.', gift_wrapping: 'Gift wrapping with a hand-written card is ₹60.',
    },
    items: [
      { title: 'Hand-painted vase', about: 'Clay vase painted by hand', price: 1250, stock: 8, details: { includes: 'one vase', material: 'terracotta clay', sizes: '9 inch tall', colours: 'blue, green and mustard', days_needed: 2, holds_water: 'no, it is for dry flowers' }, order: { custom: 'Blue flowers', occasion: 'House warming' } },
      { title: 'Wooden name plate', about: 'Name painted for your door', price: 1800, sizes: [['10 inch', 1800], ['14 inch', 2400]], details: { includes: 'name plate and hooks', material: 'mango wood', sizes: '10 inch or 14 inch', colours: 'any two you choose', days_needed: 10, weatherproof: 'yes, with a clear coat' }, order: { custom: 'The Raos', occasion: 'New home' } },
      { title: 'Scented candles, set of 4', about: 'Soy wax candles in clay cups', price: 699, stock: 30, details: { includes: '4 candles in a box', material: 'soy wax', sizes: '100 g each', colours: 'cream', days_needed: 2, burn_time: '25 hours each', fragrance: 'jasmine, rose, sandal and lemon grass' }, order: { custom: 'None', occasion: 'Return gifts' } },
      { title: 'Terracotta dinner set', about: 'Plates and bowls for four', price: 3400, stock: 5, details: { includes: '4 plates, 4 bowls and 1 serving bowl', material: 'glazed clay', sizes: '10 inch plates', colours: 'brown', days_needed: 3, microwave_safe: 'no' } },
      { title: 'Macrame wall hanging', about: 'Knotted by hand from cotton rope', price: 950, stock: 0, details: { includes: 'wall hanging on a wooden stick', material: 'cotton rope', sizes: '24 inch long', colours: 'off-white', days_needed: 4 } },
      { title: 'Brass diya, pair', about: 'Two small brass lamps', price: 540, stock: 50, details: { includes: 'two lamps in a cloth bag', material: 'brass', sizes: '3 inch', colours: 'gold', days_needed: 2 } },
    ],
    orderChats: ['Is my order ready?', 'Balance kitna hai?', 'What is it made of?', 'Can I collect it from you?', 'The vase came broken', 'Naa order eppudu istaru?', 'Can you wrap it as a gift?', 'Please change the name on the plate', 'What did I order?'],
    quoteChats: ['Do you courier to Pune?', 'Kitna advance dena hai?', 'Can you paint my name on it?'],
  },
]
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
  await db.query(`insert into users (phone, name, is_admin) values ('+919999999999', 'You', true)`)

  for (const [i, s] of STORES.entries()) {
    const storeId = uuid(s.handle), userId = uuid(`user ${s.handle}`), session = `demo-seller-${i + 1}`
    await db.query('insert into users (id, email, name, phone) values ($1, $2, $3, $4)', [userId, `${s.handle}@example.test`, s.seller, `+91900000000${i + 1}`])
    await db.query(`insert into sessions values ($1, $2, now() + interval '30 days')`, [sha256(session), userId])
    await db.query(`insert into stores (id, handle, name, vertical, status, plan, city, area_label, advance_percent, whatsapp_number, instagram, lead_time_hours, approved_at)
      values ($1, $2, $3, 'boutique', 'live', $4, 'Hyderabad', $5, 50, $6, $2, 168, now())`,
      [storeId, s.handle, s.name, s.plan, s.area, `+91900000000${i + 1}`])
    await db.query(`insert into store_members values ($1, $2, 'owner')`, [storeId, userId])
    await db.query(`insert into payment_connections (store_id, mode, status) values ($1, 'demo', 'active')`, [storeId])
    await db.query(`insert into resources (store_id, name) values ($1, 'Calendar')`, [storeId])
    await db.query('insert into store_private_locations (store_id, address) values ($1, $2)', [storeId, `Plot ${i + 1}, Demo Street`])
    await db.query('insert into store_answers (store_id, topic, body) select $1, key, value from jsonb_each_text($2)', [storeId, ANSWERS])
    for (const [n, item] of ITEMS.entries()) {
      const offeringId = uuid(`${s.handle} item ${n}`)
      await db.query(`insert into offerings (id, store_id, title, kind, is_live, starts_from_paise, fabric, needs_trial, courier_fee_paise, attributes, description, sort_order)
        values ($1, $2, $3, 'product', true, $4, $5, $6, 15000, $7, $8, $9)`, [offeringId, storeId, item.title, item.from ? item.price * 100 : null, item.fabric, item.trial, item.details, item.about, n])
      await db.query(`insert into offering_variants (id, store_id, offering_id, label, price_paise) values ($1, $2, $3, 'Standard', $4)`,
        [uuid(`${s.handle} variant ${n}`), storeId, offeringId, item.price * 100])
    }
    demo.sellers.push({ storeId, handle: s.handle, session, name: s.name, type: 'boutique' })
  }
  for (let i = 0; i < 40; i++) {
    const s = pick(STORES, i)
    await db.query('insert into customers (id, store_id, phone, name, whatsapp_allowed_at, phone_proven_at) values ($1, $2, $3, $4, now(), now())',
      [uuid(`buyer ${i}`), uuid(s.handle), `+9198${String(76500000 + i)}`, pick(BUYERS, i)])
  }

  // 120 quote requests. The first 30 become orders. 60 orders in all, so 150 chats.
  for (let i = 0; i < 120; i++) {
    const s = pick(STORES, i), item = pick(SOLD, i >> 1), total = item.price * 100, token = `demo-quote-${i + 1}`
    await db.query(`insert into quotes (id, store_id, customer_id, brief, wanted_on, token_hash) values ($1, $2, $3, $4, current_date + $5::int, $6)`,
      [uuid(token), uuid(s.handle), uuid(`buyer ${i % 39}`), { item: item.title, notes: 'Like the photo' }, 15 + (i % 20), sha256(token)])
    if (i < 30 || i % 2) await db.query(`update quotes set status = 'sent', terms = $2, total_paise = $3, advance_paise = $4,
        expires_at = now() + interval '48 hours' where id = $1`, [uuid(token), { included: item.title, readyOn: READY }, total, total / 2])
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
  for (const [i, s] of OTHER_SHOPS.entries()) await otherShop(db, demo, s, STORES.length + i)
  await db.query('delete from outbox')                             // made-up old news must not send alerts
  await db.query('commit')
  return demo
}

async function order(db: Client, demo: Demo, i: number, state: string) {
  // The first 30 follow quote i, so buyer, item and store must match it.
  const s = pick(STORES, i), item = pick(SOLD, i >> 1), total = item.price * 100
  const storeId = uuid(s.handle), token = `demo-order-${i + 1}`, id = uuid(token)
  const finished = ['handed_over', 'completed'].includes(state), day = finished ? -3 - (i % 8) : 2 + (i % 20)
  await db.query(`insert into orders (id, public_ref, store_id, customer_id, quote_id, checkout_key, access_token_hash, fulfilment, due_at,
      total_paise, advance_paise, cancel_cutoff_at, refund_rule, needs_measurements, needs_fabric, needs_trial)
    values ($1::uuid, $2, $3, $4, $5, $1::uuid::text, $6, 'pickup', current_date + $7::int + time '18:00', $8, $9, now(), 'until_cutting', true, $10, $11)`,
    [id, `TZ-DEMO${String(i + 1).padStart(2, '0')}`, storeId, uuid(`buyer ${i % 39}`), i < 30 ? uuid(`demo-quote-${i + 1}`) : null,
      sha256(token), day, total, total / 2, item.fabric === 'buyer_brings', item.trial])
  await db.query(`insert into order_items (store_id, order_id, variant_id, title, unit_price_paise, quantity, personalisation) values ($1, $2, $3, $4, $5, 1, $6)`,
    [storeId, id, uuid(`${s.handle} variant ${(i >> 1) % 4}`), item.title, total, { size_source: 'Typed sizes', lining: 'Cotton', occasion: pick(['Wedding', 'Reception', 'Housewarming'], i) }])
  demo.chats.push({ storeId, chatId: '', token, label: `${pick(BUYERS, i % 39)}, ${item.title}, ${state.replace('_', ' ')}` })

  const bucket = await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap) values ($1, 'day', current_date + $2::int, 6)
    on conflict (store_id, kind, starts_on) where drop_id is null do update set cap = 6 returning id`, [storeId, day])
  await db.query(`select hold_bucket($1, $2, $3, 1, interval '5 minutes')`, [storeId, id, bucket.rows[0].id])
  const go = (to: string) => db.query('update orders set state = $2 where id = $1', [id, to])
  const pay = async (purpose: string) => {
    const p = await db.query('insert into payments (store_id, order_id, purpose, amount_paise, mode, provider_order_id) values ($1, $2, $3, $4, \'demo\', gen_random_uuid()) returning id', [storeId, id, purpose, total / 2])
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

// Nine orders, one in each important state, and three open quotes. Three buyers.
const SHOWN = ['confirmed', 'in_progress', 'in_progress', 'ready', 'confirmed', 'confirmed', 'pending_payment', 'completed', 'in_progress']
export async function otherShop(db: Client, demo: Demo, s: typeof OTHER_SHOPS[number], n: number) {
  const rules = SHOP_TYPES[s.type]!, storeId = uuid(s.handle), userId = uuid(`user ${s.handle}`), session = `demo-seller-${n + 1}`, resource = uuid(`${s.handle} chair`)
  await db.query('insert into users (id, email, name, phone) values ($1, $2, $3, $4)', [userId, `${s.handle}@example.test`, s.seller, `+91900000000${n + 1}`])
  await db.query(`insert into sessions values ($1, $2, now() + interval '30 days')`, [sha256(session), userId])
  await db.query(`insert into stores (id, handle, name, vertical, status, plan, city, area_label, advance_percent, whatsapp_number, needs_fssai, fssai_number, instagram, lead_time_hours, approved_at)
    values ($1, $2, $3, $4, 'live', 'pro', 'Hyderabad', $5, $6, $7, $8, $9, $2, $10, now())`, [storeId, s.handle, s.name, s.type, s.area, s.advance, `+91900000000${n + 1}`, Boolean(rules.food), rules.food ? '10000000000000' : null, rules.start.noticeHours])
  await db.query(`insert into store_members values ($1, $2, 'owner')`, [storeId, userId])
  await db.query(`insert into payment_connections (store_id, mode, status) values ($1, 'demo', 'active')`, [storeId])
  await db.query('insert into store_private_locations (store_id, address) values ($1, $2)', [storeId, `Plot ${n + 1}, Demo Street`])
  await db.query('insert into store_answers (store_id, topic, body) select $1, key, value from jsonb_each_text($2)', [storeId, s.answers])
  demo.sellers.push({ storeId, handle: s.handle, session, name: s.name, type: s.type })
  await db.query(`insert into resources (id, store_id, name) values ($1, $2, $3)`, [resource, storeId, rules.kind === 'service' ? 'Chair 1' : 'Calendar'])
  for (const [k, item] of s.items.entries()) {
    await db.query(`insert into offerings (id, store_id, title, kind, is_live, starts_from_paise, attributes, description, sort_order) values ($1, $2, $3, $4, true, $5, $6, $7, $8)`,
      [uuid(`${s.handle} item ${k}`), storeId, item.title, s.kind, item.from ? item.price * 100 : null, item.details, item.about, k])
    for (const [z, [label, price]] of (item.sizes ?? [['Standard', item.price] as [string, number]]).entries()) await db.query(`insert into offering_variants (id, store_id, offering_id, label, price_paise, duration_minutes, buffer_minutes, stock) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [uuid(`${s.handle} variant ${k}${z ? ` ${z}` : ''}`), storeId, uuid(`${s.handle} item ${k}`), label, price * 100, item.minutes ?? null, item.minutes ? 15 : 0, item.stock ?? null])
  }
  for (let k = 0; k < 3; k++) await db.query('insert into customers (id, store_id, phone, name, whatsapp_allowed_at, phone_proven_at) values ($1, $2, $3, $4, now(), now())', [uuid(`${s.handle} buyer ${k}`), storeId, `+9197${String(76500000 + n * 10 + k)}`, BUYERS[k + n]])

  const chat = async (token: string, label: string, first: string) => {
    const chatId = (await db.query(`select c.id from chats c left join quotes q on q.id = c.quote_id left join orders o on o.id = c.order_id where $1 in (q.token_hash, o.access_token_hash)`, [sha256(token)])).rows[0].id
    await db.query(`select post_message($1, 'buyer', $2, $3)`, [chatId, uuid(`${token} line 0`), first])
    demo.chats.push({ storeId, chatId, token, label })
  }
  for (const [k, first] of s.quoteChats.entries()) {
    const item = pick(s.items.slice(0, 3), k), total = item.price * 100, token = `demo-${s.type}-quote-${k + 1}`
    await db.query(`insert into quotes (id, store_id, customer_id, brief, wanted_on, token_hash) values ($1, $2, $3, $4, current_date + 15, $5)`, [uuid(token), storeId, uuid(`${s.handle} buyer ${k}`), { item: item.title }, sha256(token)])
    await db.query(`update quotes set status = 'sent', terms = $2, total_paise = $3, advance_paise = $4, expires_at = now() + interval '48 hours' where id = $1`, [uuid(token), { included: item.title, readyOn: READY }, total, total * s.advance / 100])
    await chat(token, `${BUYERS[k + n]}, quote for ${item.title}`, first)
  }
  for (const [k, state] of SHOWN.entries()) {
    const item = pick(s.items.slice(0, 3), k), total = item.price * 100, advance = total * s.advance / 100, token = `demo-${s.type}-order-${k + 1}`, id = uuid(token), day = state === 'completed' ? -3 : 3 + k
    const due = (await db.query(`insert into orders (id, public_ref, store_id, customer_id, checkout_key, access_token_hash, fulfilment, due_at, total_paise, advance_paise, cancel_cutoff_at)
      values ($1::uuid, $2, $3, $4, $1::uuid::text, $5, $6, (current_date + $7::int + time '15:30') at time zone 'Asia/Kolkata', $8, $9, now() + interval '1 day') returning due_at`,
      [id, `TZ-${s.type.slice(0, 3).toUpperCase()}${k + 1}`, storeId, uuid(`${s.handle} buyer ${k % 3}`), sha256(token), s.fulfilment, day, total, advance])).rows[0].due_at
    await db.query('insert into order_items (store_id, order_id, variant_id, title, unit_price_paise, quantity, personalisation) values ($1, $2, $3, $4, $5, 1, $6)', [storeId, id, uuid(`${s.handle} variant ${k % 3}`), item.title, total, item.order ?? {}])
    // A visit takes a time on a chair. The others sell a place in the day or month.
    if (item.minutes) await db.query(`select hold_slot($1, $2, $3, tstzrange($4::timestamptz, $4::timestamptz + make_interval(mins => $5)), interval '5 minutes')`, [storeId, id, resource, due, item.minutes + 15])
    else {
      const bucket = await db.query(`insert into capacity_buckets (store_id, kind, starts_on, cap) values ($1, $2, case when $2 = 'month' then date_trunc('month', current_date + $3::int)::date else current_date + $3::int end, 20)
        on conflict (store_id, kind, starts_on) where drop_id is null do update set cap = 20 returning id`, [storeId, rules.books, day])
      await db.query(`select hold_bucket($1, $2, $3, 1, interval '5 minutes')`, [storeId, id, bucket.rows[0].id])
    }
    for (const step of ['advance', 'in_progress', 'ready', 'balance', 'handed_over', 'completed']) {
      if (state === 'pending_payment') break
      if (step === 'balance' && total === advance) continue
      if (step === 'advance' || step === 'balance') {
        const p = await db.query('insert into payments (store_id, order_id, purpose, amount_paise, mode, provider_order_id) values ($1, $2, $3, $4, \'demo\', gen_random_uuid()) returning id', [storeId, id, step, step === 'advance' ? advance : total - advance])
        await db.query('select record_capture($1, $2)', [p.rows[0].id, `demo_${token}_${step}`])
      } else await db.query('update orders set state = $2 where id = $1', [id, step])
      if (step === state || (step === 'advance' && state === 'confirmed')) break
    }
    await chat(token, `${BUYERS[k % 3 + n]}, ${item.title}, ${state.replace('_', ' ')}`, s.orderChats[k]!)
  }
}

// ───────── only for the demo you click through: photos, and people writing on Instagram, Facebook and WhatsApp ─────────
const PHOTOS: Record<string, { cover: string; logo?: string; items: (string | null)[]; wish: string }> = {
  boutique: { cover: 'boutique-atelier-hero', logo: 'boutique-zari-logo', items: ['boutique-maggam-blouse', 'boutique-bridal-lehenga', 'boutique-organza-saree', 'boutique-kasu-blouse', null, 'boutique-fabric-drop'], wish: 'boutique-kasu-blouse' },
  bakery: { cover: 'baker-studio-kitchen-hero', logo: 'crumb-studio-logo', items: ['food-truffle-cake', 'food-bento-cake', 'custom-unicorn-2tier', 'food-biscoff-cheesecake', 'food-brownie-box', 'truffle-cake-slice'], wish: 'custom-unicorn-2tier' },
  salon: { cover: 'salon-home-studio', logo: 'salon-glaze-logo', items: ['salon-chrome-nails', 'salon-lash-brow', 'salon-bridal-mua', 'salon-hygiene-kit', 'salon-saree-draping', 'salon-bridal-mehendi'], wish: 'salon-russian-nails' },
  services: { cover: 'services-studio-hero', items: ['services-brand-kit', 'services-packaging-design', 'services-product-shoot', 'services-ugc-reel', 'services-website-ui', 'services-audit-call'], wish: 'services-packaging-design' },
}
/** The talks go through the same list of news that Meta's would, so the worker reads them when the demo starts. */
export async function dress(db: Client, folder: string) {
  mkdirSync(`${folder}/pretend`, { recursive: true })
  const photo = async (storeId: string, file: string, purpose: string) => {
    const id = uuid(`${storeId} ${purpose} ${file}`)
    copyFileSync(`assets/${file}.jpg`, `${folder}/${id}`)
    await db.query(`insert into media (id, store_id, purpose, s3_key, is_private, content_type) values ($1, $2, $3, $1::uuid::text, false, 'image/jpeg') on conflict do nothing`, [id, storeId, purpose])
    return id
  }
  for (const s of (await db.query('select id, handle, name, vertical, array(select id from offerings where store_id = stores.id order by sort_order) items, array(select title from offerings where store_id = stores.id order by sort_order) titles from stores')).rows) {
    const look = PHOTOS[s.vertical]
    if (look) {
      await db.query('update stores set theme = $2 where id = $1', [s.id, { color: null, cover: await photo(s.id, look.cover, 'logo'), logo: look.logo ? await photo(s.id, look.logo, 'logo') : null }])
      for (const [i, file] of look.items.entries()) if (file) await db.query('update offerings set photos = $2 where id = $1', [s.items[i], [await photo(s.id, file, 'offering')]])
    }
    for (const channel of ['instagram', 'facebook', 'whatsapp']) await db.query('insert into channel_accounts (store_id, channel, external_id, name) values ($1, $2, $3, $4)', [s.id, channel, `${channel}_${s.handle}`, channel === 'instagram' ? `@${s.handle}` : s.name])
    const wish = look && uuid(`wish ${s.handle}`)
    if (wish) copyFileSync(`assets/${look.wish}.jpg`, `${folder}/pretend/${wish}`)
    const say = async (channel: string, person: string, name: string, kind: 'message' | 'comment', text: string, more: { post?: string; photo?: string } = {}) => {
      const id = `demo_${s.handle}_${person}_${text.slice(0, 20)}`, account = `${channel}_${s.handle}`
      await db.query('insert into demo_meta (external_id, channel, account, person, kind, from_shop, on_comment, body, photo) values ($1, $2, $3, $4, $5, false, $6, $7, $8)', [id, channel, account, person, kind === 'comment' ? 'comment' : 'dm', more.post ?? null, text, more.photo ?? null])
      await db.query(`insert into webhook_events (provider, event_id, payload) values ('meta', $1, $2)`, [`${channel}:${kind}:${id}`, { kind, id, channel, account, person, name, handle: channel === 'instagram' ? person : channel === 'whatsapp' ? `+${person}` : undefined, text, photo: more.photo && `pretend:${more.photo}`, post: more.post && `post_${more.post}`, postTitle: more.post }])
    }
    await say('instagram', 'sana.styles', 'Sana', 'message', 'Hi, I want something like this for my sister', { photo: wish })
    await say('instagram', 'ritu_92', 'Ritu', 'comment', 'price?', { post: s.titles[0] })
    await say('instagram', 'pinky.p', 'Pinky', 'comment', 'So pretty 😍', { post: s.titles[0] })
    await say('facebook', 'fb_mahesh', 'Mahesh', 'comment', 'How much is this one?', { post: s.titles[1] })
    await say('facebook', 'fb_anita', 'Anita Rao', 'message', 'What time are you open?')
    await say('whatsapp', '919811122233', 'Farah', 'message', 'How do I order?')
    await db.query(`insert into tasks (store_id, title, due_on) values ($1, 'Film a short reel of today''s work', current_date), ($1, 'Buy packing boxes', current_date + 2)`, [s.id])
  }
}
