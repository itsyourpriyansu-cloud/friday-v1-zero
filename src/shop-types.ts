// What each type of shop must tell us, and the words it uses for an order's stages.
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
}

const COMMON = {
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
    name: 'Boutique',
    answers: { ...COMMON, trial: 'Is there a trial, and when?', fabric: 'Can buyers bring their own cloth?', alterations: 'What can be altered after pickup, and until when?', delivery: 'Do you courier, where, and at what cost?', measurements: 'How do buyers give their size?', care: 'How should it be washed?' },
    item: { includes: 'What the buyer gets', material: 'Cloth used', work: 'Embroidery or work', sizes: 'Sizes you make', days_needed: 'Days to make it' },
    order: { size_source: 'Typed sizes, sample blouse or shop visit', lining: 'Lining', occasion: 'Function and its date' },
    stages: { ...PICKUP, confirmed: ['booked, cutting not started yet', 'book ho chuka hai, cutting abhi shuru nahi hui', 'book ayyindi, cutting inka start avvaledu'], in_progress: ['being stitched', 'silai mein hai', 'stitching lo undi'] },
  },
  bakery: {
    name: 'Bakery',
    answers: { ...COMMON, eggless: 'Are your cakes eggless, or can they be?', servings: 'How many people does each size serve?', delivery: 'Pickup, cab or home delivery?', care: 'How should it be stored, and for how long?', trial: 'Can buyers taste before ordering?' },
    item: { includes: 'What comes with it, such as candles or a knife', eggless: 'Eggless: yes, no or on request', weight: 'Weight', serves: 'People it serves', allergens: 'Nuts, milk, gluten, soy', keeps_for: 'How long it stays fresh' },
    order: { flavour: 'Flavour', message_on_cake: 'Exact words on the cake', allergy_note: 'Any allergy the buyer told you' },
    stages: { ...PICKUP, confirmed: ['booked, baking not started yet', 'book ho chuka hai, baking abhi shuru nahi hui', 'book ayyindi, baking inka start avvaledu'], in_progress: ['being baked', 'ban raha hai', 'tayaru avutondi'] },
  },
  salon: {
    name: 'Salon',
    answers: { ...COMMON, travel: 'Do you go to homes or venues, and what does it cost?', products: 'Which brands do you use?', trial: 'Is there a makeup trial?', care: 'How should buyers care for it afterwards?' },
    item: { includes: 'What the visit covers', minutes: 'Minutes it takes', place: 'At studio, at venue or both', lasts_for: 'How long it lasts', not_for: 'Who should not take it' },
    order: { place: 'Studio or venue', skin_note: 'Skin or allergy note from the buyer', look: 'Look or design chosen' },
    stages: { in_progress: ['in session', 'abhi chal raha hai', 'ippudu jarugutondi'], ready: ['finished', 'poora ho gaya hai', 'poorthi ayyindi'], handed_over: ['finished', 'poora ho gaya hai', 'poorthi ayyindi'] },
  },
  services: {
    name: 'Services',
    answers: { ...COMMON, revisions: 'How many rounds of changes are included?', delivery: 'How and when do buyers get the final files?', travel: 'Do you travel for shoots or meetings?' },
    item: { includes: 'What the buyer gets', revisions: 'Rounds of changes included', days_needed: 'Days to finish', file_types: 'Types of files' },
    order: { brand: 'Brand or person it is for', brief: 'What they want, in one line', use: 'Where the work will be used' },
    stages: { confirmed: ['booked, work not started yet', 'book ho chuka hai, kaam abhi shuru nahi hua', 'book ayyindi, pani inka start avvaledu'], in_progress: ['being worked on', 'par kaam chal raha hai', 'pani jarugutondi'], ready: ['ready for you to check', 'aapke check karne ke liye ready hai', 'meeru chudadaniki ready ga undi'], handed_over: ['delivered', 'aapko bhej diya gaya hai', 'meeku pampesam'] },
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
