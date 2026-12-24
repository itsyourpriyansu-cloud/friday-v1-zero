// What makes one type of shop different from another: its rules, its questions and its words.
// The rest of the code asks for a rule ('is this a visit?'), never for a type's name. So a new kind of seller is one more entry here.
// The AI can only answer from these details, so the setup screens ask for exactly this list.

/** English, Hindi, Telugu. The Hindi and Telugu wording still needs a native speaker's check. */
type Words = [en: string, hi: string, te: string]
export type ShopType = {
  name: string
  /** Written once for the whole shop: topic, and the question the seller answers. Saved in store_answers. */
  answers: Record<string, string>
  /** Filled in for every item the shop sells, beside its name, short description and price. Saved in offerings.attributes. The AI answers from all of it. */
  item: Record<string, string>
  /** Filled in for every order. Saved in order_items.personalisation. The buyer may ask for these in the chat, except KEPT_FROM_AI. */
  order: Record<string, string>
  stages: Record<string, Words>
  /** How the finished work reaches the buyer. The first is the usual one. */
  handover: Handover[]
  /** What a buyer books when an item has no length in minutes: a place in that day, or in that month. */
  books: 'day' | 'month'
  /** product: a thing. service: a visit at a fixed time with a person or chair. project: work sent as files, with rounds of changes. */
  kind: 'product' | 'service' | 'project'
  /** Made to the buyer's own size, sometimes from their own cloth. They can cancel until cutting starts. */
  tailored?: true
  /** Food. Cannot go live without an FSSAI number. */
  food?: true
  /** Where a new shop starts. The seller can change all three. */
  start: { advance: number; perDay: number; noticeHours: number }
}
/** Buyers come to the seller, or a driver does. Then the seller must give an address. */
export const needsAddress = (type: ShopType) => type.handover.some(h => h !== 'courier' && h !== 'online')
/** The seller may add details of their own, such as "battery_life". "Battery life" and "battery life" are the same one. */
export const detailKey = (label: string) => { const key = label.trim().toLowerCase().replace(/[\s-]+/g, '_'); return /^[a-z][a-z0-9_]{1,29}$/.test(key) && !KEPT_FROM_AI.includes(key) ? key : undefined }
export type Handover = 'pickup' | 'buyer_cab' | 'courier' | 'at_studio' | 'online'

/** Asked of every shop. */
export const COMMON = {
  timings: 'What days and hours are you open?',
  payment_methods: 'How can buyers pay?',
  lead_time: 'How long does each item take, or how early must they order?',
  services: 'What do you make or do, and what do you not do?',
  booking: 'How does a buyer place an order or book?',
}
const PICKUP: Record<string, Words> = {
  ready: ['ready for pickup', 'pickup ke liye ready hai', 'pickup ki ready ga undi'],
  handed_over: ['handed over', 'aapko de diya gaya hai', 'meeku ichchesam'],
}

export const SHOP_TYPES: Record<string, ShopType> = {
  boutique: {
    name: 'Boutique', handover: ['pickup', 'courier'], books: 'day', kind: 'product', tailored: true, start: { advance: 50, perDay: 5, noticeHours: 168 },
    answers: { ...COMMON, trial: 'Is there a trial, and when?', fabric: 'Can buyers bring their own cloth?', alterations: 'What can be altered after pickup, and until when?', delivery: 'Do you courier, where, and at what cost?', measurements: 'How do buyers give their size?', care: 'How should it be washed?' },
    item: { includes: 'What the buyer gets', material: 'Cloth used', work: 'Embroidery or work', sizes: 'Sizes you make', days_needed: 'Days to make it' },
    order: { size_source: 'Typed sizes, sample blouse or shop visit', lining: 'Lining', occasion: 'Function and its date' },
    stages: { ...PICKUP, confirmed: ['booked, cutting not started yet', 'book ho chuka hai, cutting abhi shuru nahi hui', 'book ayyindi, cutting inka start avvaledu'], in_progress: ['being stitched', 'silai mein hai', 'stitching lo undi'] },
  },
  bakery: {
    name: 'Bakery', handover: ['pickup', 'buyer_cab'], books: 'day', kind: 'product', food: true, start: { advance: 50, perDay: 5, noticeHours: 24 },
    answers: { ...COMMON, eggless: 'Are your cakes eggless, or can they be?', servings: 'How many people does each size serve?', delivery: 'Pickup, cab or home delivery?', care: 'How should it be stored, and for how long?', trial: 'Can buyers taste before ordering?' },
    item: { includes: 'What comes with it, such as candles or a knife', eggless: 'Eggless: yes, no or on request', weight: 'Weight', serves: 'People it serves', allergens: 'Nuts, milk, gluten, soy', keeps_for: 'How long it stays fresh' },
    order: { flavour: 'Flavour', message_on_cake: 'Exact words on the cake', allergy_note: 'Any allergy the buyer told you' },
    stages: { ...PICKUP, confirmed: ['booked, baking not started yet', 'book ho chuka hai, baking abhi shuru nahi hui', 'book ayyindi, baking inka start avvaledu'], in_progress: ['being baked', 'ban raha hai', 'tayaru avutondi'] },
  },
  salon: {
    name: 'Salon', handover: ['at_studio'], books: 'day', kind: 'service', start: { advance: 30, perDay: 5, noticeHours: 3 },
    answers: { ...COMMON, travel: 'Do you go to homes or venues, and what does it cost?', products: 'Which brands do you use?', trial: 'Is there a makeup trial?', care: 'How should buyers care for it afterwards?' },
    item: { includes: 'What the visit covers', minutes: 'Minutes it takes', place: 'At studio, at venue or both', lasts_for: 'How long it lasts', not_for: 'Who should not take it' },
    order: { place: 'Studio or venue', skin_note: 'Skin or allergy note from the buyer', look: 'Look or design chosen' },
    stages: { in_progress: ['in session', 'abhi chal raha hai', 'ippudu jarugutondi'], ready: ['finished', 'poora ho gaya hai', 'poorthi ayyindi'], handed_over: ['finished', 'poora ho gaya hai', 'poorthi ayyindi'] },
  },
  services: {
    name: 'Services', handover: ['online'], books: 'month', kind: 'project', start: { advance: 50, perDay: 5, noticeHours: 72 },
    answers: { ...COMMON, revisions: 'How many rounds of changes are included?', delivery: 'How and when do buyers get the final files?', travel: 'Do you travel for shoots or meetings?' },
    item: { includes: 'What the buyer gets', revisions: 'Rounds of changes included', days_needed: 'Days to finish', file_types: 'Types of files' },
    order: { brand: 'Brand or person it is for', brief: 'What they want, in one line', use: 'Where the work will be used' },
    stages: { confirmed: ['booked, work not started yet', 'book ho chuka hai, kaam abhi shuru nahi hua', 'book ayyindi, pani inka start avvaledu'], in_progress: ['being worked on', 'par kaam chal raha hai', 'pani jarugutondi'], ready: ['ready for you to check', 'aapke check karne ke liye ready hai', 'meeru chudadaniki ready ga undi'], handed_over: ['delivered', 'aapko bhej diya gaya hai', 'meeku pampesam'] },
  },
  electronics: {
    name: 'Electronics', handover: ['pickup', 'courier'], books: 'day', kind: 'product', start: { advance: 100, perDay: 30, noticeHours: 3 },
    answers: { ...COMMON, delivery: 'Do you courier, where, and at what cost?', warranty: 'What does the warranty cover, and who gives it?', repairs: 'Do you repair, and how does it work?', setup: 'Do you install or set things up?', bill: 'Do buyers get a GST bill?' },
    item: { includes: 'What is in the box', specs: 'Main specifications', warranty: 'Warranty on this item', works_with: 'What it works with', condition: 'New, open box or refurbished', colours: 'Colours' },
    order: { colour: 'Colour or model chosen', use_with: 'What it will be used with' },
    stages: { ...PICKUP, in_progress: ['being checked and packed', 'check aur pack ho raha hai', 'check chesi pack chestunnam'] },
  },
  // Jewellery, gifts, plants, home decor and everything else that is a thing. Its own details and questions make it fit.
  general: {
    name: 'Any other shop', handover: ['pickup', 'courier'], books: 'day', kind: 'product', start: { advance: 50, perDay: 10, noticeHours: 24 },
    answers: { ...COMMON, delivery: 'Do you courier, where, and at what cost?', custom: 'Can things be made or changed to order?', care: 'How should buyers look after it?' },
    item: { includes: 'What the buyer gets', material: 'What it is made of', sizes: 'Sizes', colours: 'Colours', days_needed: 'Days to make or send it' },
    order: { custom: 'Name, message or change they want', occasion: 'Occasion and its date' },
    stages: { ...PICKUP, in_progress: ['being prepared', 'taiyar ho raha hai', 'tayaru avutondi'] },
  },
}

/** Health details. Never loaded for the AI, so no trick can make it say them. */
export const KEPT_FROM_AI = ['allergy_note', 'skin_note']

const STAGES: Record<string, Words> = {
  pending_payment: ['waiting for the advance payment', 'advance payment ka wait kar raha hai', 'advance payment kosam wait chestondi'],
  confirmed: ['booked', 'book ho chuka hai', 'book ayyindi'],
  completed: ['completed', 'poora ho chuka hai', 'poorthi ayyindi'],
  expired: ['expired without payment', 'payment na hone se band ho gaya hai', 'payment raananduku close ayyindi'],
  cancelled: ['cancelled', 'cancel ho chuka hai', 'cancel ayyindi'],
}
/** The stage of an order in the shop's own words. */
export function stage(shop: string, state: string) {
  const [order_status, order_status_hi, order_status_te] = (SHOP_TYPES[shop]?.stages[state] ?? STAGES[state])!
  return { order_status, order_status_hi, order_status_te }
}
