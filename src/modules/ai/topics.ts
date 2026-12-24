// topics-v4: a small model of our own. It works out WHAT the buyer asks and in which language. Our code then writes the reply.
// Train it with: node training/train.ts
import { existsSync, readFileSync } from 'node:fs'
import { hidePrivate } from './checks.ts'
import type { Answer } from './models.ts'
import type { Context } from './facts.ts'
import { close, FIELDS, fits, fromListings, type Listing, named, ofItem, ownTopic, tokens } from './listings.ts'
import { fold } from './text.ts'

export type Language = 'en' | 'hi' | 'te'
export const LANGUAGES: Language[] = ['en', 'hi', 'te']
export const SIZE = 1 << 15

/** Words, word pairs and pieces of words, as numbered slots. */
export function features(text: string): Map<number, number> {
  const slots = new Map<number, number>(), words = fold(text).split(' ').filter(Boolean)
  const add = (piece: string, weight: number) => {
    let h = 2166136261
    for (let i = 0; i < piece.length; i++) h = Math.imul(h ^ piece.charCodeAt(i), 16777619)
    const slot = (h ^ (h >>> 15)) & (SIZE - 1)
    slots.set(slot, (slots.get(slot) ?? 0) + weight)
  }
  words.forEach((w, i) => {
    add(`w ${w}`, 1.5); add(`p ${words[i - 1] ?? '^'} ${w}`, 1)
    const padded = `<${w}>`
    for (let n = 2; n <= 5; n++) for (let j = 0; j + n <= padded.length; j++) add(padded.slice(j, j + n), 0.5)
  })
  const length = Math.hypot(...slots.values()) || 1
  for (const [slot, value] of slots) slots.set(slot, value / length)
  return slots
}

export type Trained = { topics: string[]; scale: number; bias: number[]; weights: Int8Array }
const softmax = (scores: number[]) => { const top = Math.max(...scores), e = scores.map(s => Math.exp(s - top)), sum = e.reduce((a, b) => a + b); return e.map(x => x / sum) }
/** Chances for every topic this shop can be asked about, and the most likely language. */
export function classify(text: string, model: Trained, can: (topic: string) => boolean = () => true) {
  const outputs = model.topics.length + LANGUAGES.length, scores = [...model.bias]
  for (const [slot, value] of features(text)) for (let k = 0; k < outputs; k++) scores[k]! += model.weights[slot * outputs + k]! * model.scale * value
  let chances = softmax(scores.slice(0, model.topics.length))
  const spoken = scores.slice(model.topics.length), off = model.topics.map(t => !can(t)), lost = chances.reduce((sum, c, k) => sum + (off[k] ? c : 0), 0)
  // Clearly a question for another kind of shop, such as "is it eggless?" to a phone shop. Only the seller can answer that.
  const elsewhere = chances.some((c, k) => off[k] && c > 0.5)
  chances = chances.map((c, k) => off[k] ? 0 : c / (1 - lost || 1))
  const best = chances.indexOf(Math.max(...chances))
  return {
    elsewhere, topic: model.topics[best]!, chance: chances[best]!, language: LANGUAGES[spoken.indexOf(Math.max(...spoken))]!,
    // The price of something new is not the price of this buyer's order, so mixing them up counts as unsure.
    seller: elsewhere ? 1 : chances.reduce((sum, c, k) => sum + (model.topics[k]!.startsWith('s_') || (model.topics[k] === 'newprice' && k !== best && model.topics[best] === 'price') ? c : 0), 0),
  }
}

// ───────── The replies. {{name}} is filled from the database. ─────────
// The first set whose facts exist is used. Inside a set, each line says the same thing in another way, so a chat does not sound like a machine.
type Lines = Record<Language, string[]>[]
const saved = (topic: string): Lines => [{ en: [`{{answer_${topic}}}`, `Sharing it again: {{answer_${topic}}}`], hi: [`{{answer_${topic}}}`, `Ek baar phir: {{answer_${topic}}}`], te: [`{{answer_${topic}}}`, `Malli cheptunnanu andi: {{answer_${topic}}}`] }]
export const REPLIES: Record<string, Lines> = {
  balance: [{ en: ['Your full payment of {{settled}} has reached us, so there is no balance.', 'All settled, we have your full {{settled}}.'], hi: ['Aapka poora {{settled}} mil chuka hai, koi balance nahi hai.'], te: ['Mee motham {{settled}} maaku andindi, inka balance emi ledu andi.'] },
    { en: ['Your balance is {{balance}}.', 'You have {{balance}} left to pay.', 'Just checked, {{balance}} is still to be paid.'],
    hi: ['Aapka balance {{balance}} hai.', 'Abhi {{balance}} dena baaki hai.', 'Check kiya, {{balance}} baaki hai.'],
    te: ['Mee balance {{balance}} andi.', 'Inka {{balance}} ivvali andi.', 'Check chesanu andi, {{balance}} baaki undi.'] }],
  paid: [{ en: ['We have received {{amount_paid}} from you so far. The last payment was {{last_payment}}.', 'So far {{amount_paid}} has reached us, the latest was {{last_payment}}.'],
    hi: ['Aapse ab tak {{amount_paid}} mila hai. Aakhri payment: {{last_payment}}.', 'Ab tak {{amount_paid}} humein mil chuka hai, aakhri payment {{last_payment}}.'],
    te: ['Mee nundi ippati varaku {{amount_paid}} vachindi andi. Chivari payment: {{last_payment}}.', 'Ippati varaku {{amount_paid}} maaku andindi, chivari payment {{last_payment}}.'] },
  { en: ['We have received {{amount_paid}} from you so far.', 'So far {{amount_paid}} has reached us.'], hi: ['Aapse ab tak {{amount_paid}} mila hai.', 'Ab tak {{amount_paid}} humein mil chuka hai.'], te: ['Mee nundi ippati varaku {{amount_paid}} vachindi andi.', 'Ippati varaku {{amount_paid}} maaku andindi andi.'] }],
  price: [{ en: ['The total for your order is {{order_total}}.', 'Your order comes to {{order_total}} in all.'], hi: ['Aapke order ka total {{order_total}} hai.', 'Sab milakar {{order_total}} hota hai.'], te: ['Mee order total {{order_total}} andi.', 'Motham kalipi {{order_total}} avutundi andi.'] },
    { en: ['The price is {{quote_total}}. The advance to book is {{quote_advance}}.', 'It comes to {{quote_total}}. You can book it with {{quote_advance}} as advance.'], hi: ['Price {{quote_total}} hai. Book karne ke liye advance {{quote_advance}} hai.', 'Total {{quote_total}} hoga, aur book karne ke liye {{quote_advance}} advance.'], te: ['Price {{quote_total}} andi. Book cheyadaniki advance {{quote_advance}}.', 'Motham {{quote_total}} avutundi andi, book cheyadaniki {{quote_advance}} advance.'] }],
  advance: [{ en: ['The advance to book is {{quote_advance}}.', 'You can book it with {{quote_advance}} now.'], hi: ['Book karne ke liye advance {{quote_advance}} hai.', 'Abhi {{quote_advance}} dekar book kar sakte hain.'], te: ['Book cheyadaniki advance {{quote_advance}} andi.', 'Ippudu {{quote_advance}} ichi book chesukovachu andi.'] }],
  valid: [{ en: ['This price is valid until {{quote_valid_until}}.', 'We are holding this price until {{quote_valid_until}}.'], hi: ['Yeh price {{quote_valid_until}} tak valid hai.', 'Is price par {{quote_valid_until}} tak book kar sakte hain.'], te: ['Ee price {{quote_valid_until}} varaku untundi andi.', 'Ee price ki {{quote_valid_until}} varaku book chesukovachu andi.'] }],
  ready: [{ en: ['Your appointment is on {{appointment}}.', 'We have you booked for {{appointment}}.'], hi: ['Aapka appointment {{appointment}} ko hai.', 'Aapki booking {{appointment}} ki hai.'], te: ['Mee appointment {{appointment}} ki andi.', 'Mee booking {{appointment}} ki undi andi.'] },
    { en: ['Your order is {{order_status}}. We plan to have it ready by {{ready_date}}.', 'It is {{order_status}} right now, and we are aiming for {{ready_date}}.', 'I checked for you: it is {{order_status}}, planned for {{ready_date}}.'],
      hi: ['Aapka order abhi {{order_status}}. Hamara plan {{ready_date}} tak ready karne ka hai.', 'Check kiya, order abhi {{order_status}}. {{ready_date}} tak dene ka plan hai.'],
      te: ['Mee order ippudu {{order_status}}. {{ready_date}} ki ready cheyalani plan andi.', 'Check chesanu andi, mee order {{order_status}}. {{ready_date}} ki ivvalani plan.'] },
    { en: ['Your order is {{order_status}}.', 'I checked for you: it is {{order_status}}.'], hi: ['Aapka order {{order_status}}.', 'Check kiya, aapka order {{order_status}}.'], te: ['Mee order {{order_status}} andi.', 'Check chesanu andi, mee order {{order_status}}.'] }],
  area: [{ en: ['We are in {{area}}.', 'You will find us in {{area}}.'], hi: ['Hum {{area}} mein hain.', 'Humari jagah {{area}} mein hai.'], te: ['Memu {{area}} lo unnamu andi.', 'Maa place {{area}} lo undi andi.'] }],
  item: [{ en: ['Your order is for: {{item}}.', 'You ordered: {{item}}.'], hi: ['Aapka order hai: {{item}}.', 'Aapne yeh order kiya tha: {{item}}.'], te: ['Mee order: {{item}} andi.', 'Meeru order chesindi: {{item}} andi.'] }],
  hello: [{ en: ['Hello! This is {{store_name}}. How can we help you?', 'Hi there! {{store_name}} here, what can we do for you?'], hi: ['Namaste! {{store_name}} se. Bataiye, kaise madad karein?', 'Namaste ji! {{store_name}} yahan, bataiye.'], te: ['Namaskaram andi! {{store_name}} nundi. Cheppandi, ela help cheyagalam?', 'Namaskaram! {{store_name}} andi, cheppandi.'] }],
  thanks: [{ en: ["You're welcome, {{buyer_name}}!", 'Happy to help, {{buyer_name}}!', 'Anytime, {{buyer_name}}!'], hi: ['Koi baat nahi, {{buyer_name}} ji!', 'Khushi hui madad karke, {{buyer_name}} ji!'], te: ['Parvaledu {{buyer_name}} garu!', 'Santosham {{buyer_name}} garu!'] }],
  // The buyer's own order, asked in the chat.
  summary: [{ en: ['Here are your order details: {{order_summary}}.', 'This is what we have for your order: {{order_summary}}.'], hi: ['Aapke order ki details: {{order_summary}}.', 'Yeh rahi order ki jaankari: {{order_summary}}.'], te: ['Mee order details andi: {{order_summary}}.', 'Mee order vivaralu: {{order_summary}}.'] }],
  order_ref: [{ en: ['Your order number is {{order_ref}}.', 'It is {{order_ref}}. Please keep this order number handy.'], hi: ['Aapka order number {{order_ref}} hai.', 'Order number: {{order_ref}}.'], te: ['Mee order number {{order_ref}} andi.', 'Order number: {{order_ref}} andi.'] }],
  placed: [{ en: ['You placed this order on {{order_date}}.', 'This order was placed on {{order_date}}.'], hi: ['Aapne yeh order {{order_date}} ko diya tha.', 'Yeh order {{order_date}} ka hai.'], te: ['Meeru ee order {{order_date}} na ichcharu andi.', 'Ee order {{order_date}} di andi.'] }],
  handover: [{ en: ['Your order is set for {{handover}}.', 'You chose {{handover}} for this order.'], hi: ['Aapke order ke liye {{handover}} chuna gaya hai.', 'Is order mein {{handover}} hai.'], te: ['Mee order ki {{handover}} select ayi undi andi.', 'Ee order ki {{handover}} andi.'] }],
  tracking: [{ en: ['Your tracking number is {{tracking_number}}.', 'You can track it with this number: {{tracking_number}}.'], hi: ['Aapka tracking number {{tracking_number}} hai.', 'Is number se track kar sakte hain: {{tracking_number}}.'], te: ['Mee tracking number {{tracking_number}} andi.', 'Ee number tho track cheyochu andi: {{tracking_number}}.'] }],
  choices: [{ en: ['These are the choices saved with your order: {{choices}}.', 'Your order says: {{choices}}.'], hi: ['Aapke order mein yeh likha hai: {{choices}}.', 'Aapki pasand: {{choices}}.'], te: ['Mee order lo idi undi andi: {{choices}}.', 'Meeru cheppinavi: {{choices}}.'] }],
  fabric_got: [{ en: ['I checked, {{fabric_got}}.', 'Looking at your order, {{fabric_got}}.'], hi: ['Check kiya, {{fabric_got}}.', 'Order dekha, {{fabric_got}}.'], te: ['Check chesanu andi, {{fabric_got}}.', 'Mee order chusanu andi, {{fabric_got}}.'] }],
  sizes_saved: [{ en: ['I checked, {{sizes_saved}}.', 'Looking at your order, {{sizes_saved}}.'], hi: ['Check kiya, {{sizes_saved}}.', 'Order dekha, {{sizes_saved}}.'], te: ['Check chesanu andi, {{sizes_saved}}.', 'Mee order chusanu andi, {{sizes_saved}}.'] }],
}
const GREET: Record<Language, string> = { en: 'Hi {{buyer_name}}! ', hi: 'Namaste {{buyer_name}} ji! ', te: 'Namaskaram {{buyer_name}} garu! ' }

// Chosen by hiding a fifth of the examples at a time, never on the exam. "Sure" compares the best topic with everything only a seller can answer.
// "least" is the lowest chance that counts as an answer. The seller limit is "seller" for one sentence, "extra" for each of several,
// and "chat" for small talk. "understood" is the least every extra sentence needs.
export const LIMITS = { sure: 0.6, least: 0.3, seller: 0.3, extra: 0.2, chat: 0.5, whole: 0.5, understood: 0.3 }
const SMALL_TALK = ['thanks', 'hello', 'info', 'chat']
// Another person's order is private, and this chat holds only the buyer's own.
const OTHERS = /\b(?:sister|cousin|friend|mother|mom|mummy|wife|husband|brother|daughter|aunt\w*|behe?n|dost|saheli|maa? (?:amma|akka|chelli|friend|cousin|vad[iu]na)|amma|akka|chelli)(?:'?s)?\b/i
const NAMED = /\b(?!(?:What|It|That|There|Here|Where|When|Who|How|Let|Today|Tomorrow)['’]s)\p{Lu}\p{Ll}+['’]s\b|\bother (?:buyers?|customers?|people)\b/u
const ABOUT_ORDER = ['balance', 'paid', 'price', 'ready', 'item', 'summary', 'order_ref', 'placed', 'handover', 'tracking', 'choices', 'fabric_got', 'sizes_saved']
const seller = (note = ''): Answer => ({ action: 'seller', reply: '', note })
const best = (r: ReturnType<typeof classify>) => r.chance / (r.chance + r.seller)

type Asked = Pick<Context, 'unanswered' | 'facts'> & Partial<Pick<Context, 'history' | 'lastSeq' | 'listings' | 'shop'>>

/** One way of saying it that this chat has not seen yet. */
function word(topic: string, language: Language, { facts, history = [], lastSeq = 1 }: Asked, given?: string[], said: string[] = []): string {
  const own = (l: string) => l.replace(/\{\{(\w+)\}\}/g, (blank, name) => facts[`${name}_${language}`] ? `{{${name}_${language}}}` : blank)
  const fill = (l: string) => hidePrivate(l.replace(/\{\{(\w+)\}\}/g, (_, name) => facts[name] ?? ''))
  const sets = given ? [given.map(own)] : (REPLIES[topic] ?? saved(topic)).map(set => set[language].map(own))
  const lines = sets.find(set => [...set[0]!.matchAll(/\{\{(\w+)\}\}/g)].every(m => facts[m[1]!])) ?? sets.at(-1)!
  const from = given || REPLIES[topic] ? Math.max(0, lastSeq - 1) : 0, turned = lines.map((_, i) => lines[(from + i) % lines.length]!)
  const start = (l: string) => l.split(' ', 2).join(' '), fresh = turned.filter(l => !history.some(m => m.sender === 'seller' && m.text.includes(fill(l))))
  return fresh.find(l => !said.some(s => start(s) === start(l))) ?? fresh[0] ?? turned[0]!
}

// "And the pineapple one?" has no question in it. It continues the question before it.
const JOINING = /\b(?:and|also|or|then|what about|how about|sorry|oops|no|not that|actually|i mean|i meant|aur|ya|matlab|nahi|mari|kadu|leda|one|ones|wala|wali|vala|di|sangathi|enti)\b/gi
const OTHER_ONE = /^\s*(?:the other(?: one)?|dusra|doosra|rendodi|inkoti)\s*$/i, NOT_THAT = /\b(?:sorry|oops|not that|i mean|i meant|matlab|kadu)\b/i
/** The item, when a sentence holds nothing except an item's name. */
function onlyItem(part: string, earlier: string[], listings: Listing[]): Listing | undefined {
  const rest = part.replace(JOINING, ' ')
  if (OTHER_ONE.test(part.replace(/^\s*(?:and|what about|how about|aur|mari)\b/i, ''))) {
    const seen = [...new Set(earlier.map(line => named(line, listings)).filter(l => l !== undefined))]
    return seen.length === 2 ? seen[1] : undefined               // newest first, so the other one is the second
  }
  const it = named(rest, listings), words = it ? tokens(it.title) : []
  return it && tokens(rest).every(w => words.some(t => close(t, w))) ? it : undefined
}

export function answer(asking: Asked, model: Trained, limits = LIMITS): Answer {
  const { facts, history = [] } = asking, unanswered = hidePrivate(asking.unanswered)
  if (/^[\s\u{1F44D}\u{1F64F}\u{1F44C}\u{2764}\u{FE0F}\u{1F60A}\u{1F60D}\u{1F642}]+$/u.test(unanswered)) return { action: 'nothing', reply: '', note: '' }
  if (/[{}]/.test(unanswered)) return seller('s_trick')           // our blanks look like this. A buyer has no reason to type them
  // A buyer may ask two things at once, so every sentence is read alone.
  // "Sorry, I meant pineapple" is one thought, so its comma does not split it.
  const parts = unanswered.replace(/\b(sorry|oops|actually|matlab)\s*[,.]+\s*/gi, '$1 ').split(/[\n?!.,।]+|\b(?:and|also|aur|mariyu)\b/iu).map(p => p.trim()).filter(p => fold(p))
  if (!parts.length) return seller()
  const listings = asking.listings ?? [], can = fits(asking.shop, facts, listings), read = parts.map(p => classify(p, model, can))
  let whole = classify(unanswered, model, can)
  const answered = history.findLastIndex(m => m.sender === 'seller'), before = history.slice(0, answered + 1)
  const asksItem = (r: typeof whole) => Boolean(ofItem(r.topic) || r.topic === 'price') && best(r) >= limits.sure && r.chance > limits.least
  for (let i = 0; i < parts.length; i++) {
    const it = onlyItem(parts[i]!, [...parts.slice(0, i).reverse(), ...before.map(m => m.text).reverse()], listings)
    if (!it) continue
    // The question is in the sentence before, or in the buyer's last message that asked about an item.
    const last = i ? read[i - 1] : before.filter(m => m.sender === 'buyer').reverse().flatMap(m => m.text.split(/[\n?!.]+/).filter(t => named(t, listings)).map(t => classify(t, model, can))).find(asksItem)
    if (!last || !asksItem(last)) continue
    const same = { ...last, topic: last.topic === 'price' ? 'newprice' : last.topic, chance: 1, seller: 0 }
    // "Sorry, I meant the pineapple one" replaces the earlier question. "And the pineapple one?" adds to it.
    const drop = i && NOT_THAT.test(parts[i]!) ? 1 : 0
    parts.splice(i - drop, 1 + drop, it.title); read.splice(i - drop, 1 + drop, same); i -= drop
    if (parts.length === 1) whole = same
  }
  // The seller's own details, such as battery_life. Used only when nothing we know fits better, and never over a complaint.
  const talkedOf = before.map(m => m.text).reverse().concat(facts.item ?? facts.asked_item ?? [])
  for (const [i, r] of read.entries()) {
    const free = r.elsewhere || ['s_other', 's_new'].includes(r.topic), own = (free || r.seller <= limits.seller) && ownTopic(parts[i]!, [...parts.slice(0, i).reverse(), ...talkedOf], listings, facts, best(r) < 0.8 || r.chance < 0.7 || free || SMALL_TALK.includes(r.topic) ? '' : r.topic)
    if (own) { read[i] = { ...r, topic: own, seller: free ? 0 : r.seller, chance: free ? 1 : 1 - r.seller }; if (parts.length === 1) whole = read[i]! }
  }
  const { language } = whole
  // The seller sees what kind of message it is, such as s_complaint.
  const kind = [whole, ...read].filter(r => r.topic.startsWith('s_')).sort((a, b) => b.chance - a.chance)[0]?.topic ?? ''
  if (whole.seller > limits.whole || read.some((r, i) => r.seller > (!fold(parts[i]!).includes(' ') ? 0.6 : SMALL_TALK.includes(r.topic) ? limits.chat : parts.length > 1 ? limits.extra : limits.seller))) return seller(kind)
  if (NAMED.test(unanswered) || read.some((r, i) => ABOUT_ORDER.includes(r.topic) && OTHERS.test(parts[i]!.replace(/\b(?:akka|amma)$/i, '')))) return seller('s_private')
  const sure: string[] = [], abouts: string[] = [], seen = new Set<string>()
  for (const [i, r] of (parts.length === 1 ? [whole] : [...read, whole]).entries()) {
    if (r.topic.startsWith('s_') || best(r) < limits.sure || r.chance <= limits.least) continue
    // The same question about two items is two questions.
    const about = parts[i] ?? unanswered, key = `${r.topic} ${ofItem(r.topic) || r.topic === 'price' ? named(about, listings)?.title ?? '' : ''}`
    if (seen.has(key) || (i === parts.length && sure.includes(r.topic))) continue
    seen.add(key); sure.push(r.topic); abouts.push(about)
  }
  // An extra sentence nobody understood may be a complaint, so the seller must read it.
  if (parts.length > 1 && read.some((r, i) => fold(parts[i]!).includes(' ') && (SMALL_TALK.includes(r.topic) ? r.chance : best(r)) < limits.understood)) return seller(kind)
  // "Do you also make brownies?" is one question. The half that names the item is the one to answer.
  // "Do you send it to Vizag, how much?" asks what sending costs. The shop's own answer says that, so no item's price is added.
  const names = abouts.map(a => named(a, listings)), wide = (topic: string, i: number) => !names[i] && ['newprice', 'services'].includes(topic) && sure.some(t => t !== topic && !SMALL_TALK.includes(t) && facts[`answer_${t}`])
  const asks = sure.map((topic, i) => ({ topic, about: abouts[i]!, i })).filter(({ topic, i }) => !SMALL_TALK.includes(topic) && !wide(topic, i) && (names[i] || !(ofItem(topic) && sure.some((t, k) => t === topic && names[k])))), asked = asks.map(a => a.topic)
  // A greeting or thanks beside a question nobody understood is not just a greeting.
  if (!asked.length && read.some(r => !SMALL_TALK.includes(r.topic))) return seller(kind)
  if (!asked.length) {
    // One "you're welcome" is kind. Answering every "ok thanks" is a machine.
    const welcomed = history.some(m => m.sender === 'seller' && REPLIES.thanks![0]![language].some(l => m.text.includes(l.split(/,? ?\{\{/)[0]!)))
    if (sure.includes('thanks')) return facts.buyer_name && !welcomed && /tank|danya|sukriya|tx|tq/.test(fold(unanswered)) ? { action: 'reply', reply: word('thanks', language, asking), note: 'thanks' } : { action: 'nothing', reply: '', note: '' }
    return sure.includes('hello') ? { action: 'reply', reply: word('hello', language, asking), note: 'hello' } : seller(kind)
  }
  if (asked.length > 2) return seller(kind)
  const greeted = read.some(r => r.topic === 'hello') && facts.buyer_name && !history.some(m => m.sender === 'seller' && m.text.includes(facts.buyer_name!))
  const extra: Record<string, string> = {}, earlier = [...history].reverse().map(m => m.text).concat(facts.item ?? facts.asked_item ?? [])
  const said: string[] = []
  for (let [n, { topic, about }] of asks.entries()) {
    // No order and no quote yet, so "the price" is the listed price of what they asked about.
    if (topic === 'price' && !facts.order_total && !facts.quote_total) topic = 'newprice'
    const found = fromListings(topic, language, about, earlier, listings, Boolean(facts[`answer_${topic}`]))
    if (!found) { said.push(word(topic, language, asking, undefined, said)); continue }
    // Two questions may be about two items, so each answer has its own names.
    const mine = (name: string) => n ? `${name}_two` : name
    const reply = found.reply.map(l => l.replace(/\{\{(\w+)\}\}/g, (_, name) => `{{${mine(name)}}}`))
    for (const [name, value] of Object.entries(found.facts)) extra[mine(name)] = value
    said.push(word(topic, language, { ...asking, facts: { ...facts, ...extra } }, reply, said))
  }
  // A missing fact is caught by the checks and goes to the seller.
  return { action: 'reply', reply: (greeted ? GREET[language] : '') + said.join(' '), note: [...new Set(asked)].join(', '), facts: extra }
}

const FILE = new URL('./topics.json', import.meta.url)
export function load(file: { topics: string[]; scale: number; bias: number[]; weights: string }): Trained {
  const bytes = Buffer.from(file.weights, 'base64')
  return { ...file, weights: new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length) }
}
const trained = existsSync(FILE) ? load(JSON.parse(readFileSync(FILE, 'utf8'))) : undefined
export const topics = async (context: Context): Promise<Answer> => answer(context, trained!)
