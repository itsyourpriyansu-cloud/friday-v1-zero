// topics-v2: a small model of our own. It works out WHAT the buyer asks and in which language. Our code then writes the reply.
// Train it with: node training/train.ts
import { existsSync, readFileSync } from 'node:fs'
import { hidePrivate } from './checks.ts'
import type { Answer } from './models.ts'
import type { Context } from './facts.ts'

export type Language = 'en' | 'hi' | 'te'
export const LANGUAGES: Language[] = ['en', 'hi', 'te']
export const SIZE = 1 << 14

// Hindi and Telugu letters sit in the same order in Unicode, so one table turns both into English letters.
const VOWELS: Record<number, string> = { 5: 'a', 6: 'a', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 11: 'ru', 14: 'e', 15: 'e', 16: 'ai', 17: 'o', 18: 'o', 19: 'o', 20: 'au' }
const CONSONANTS = ['k', 'kh', 'g', 'gh', 'n', 'ch', 'ch', 'j', 'jh', 'n', 't', 'th', 'd', 'dh', 'n', 't', 'th', 'd', 'dh', 'n', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'r', 'l', 'l', 'l', 'v', 'sh', 'sh', 's', 'h']
const SIGNS: Record<number, string> = { 62: 'a', 63: 'i', 64: 'i', 65: 'u', 66: 'u', 67: 'ru', 69: 'e', 70: 'e', 71: 'e', 72: 'ai', 73: 'o', 74: 'o', 75: 'o', 76: 'au', 77: '' }
function romanise(text: string): string {
  let out = '', open = false                                   // open: a consonant whose built-in "a" is still possible
  for (const c of text) {
    const code = c.codePointAt(0)!, hindi = code >= 0x900 && code < 0x980, at = hindi ? code - 0x900 : code >= 0xc00 && code < 0xc80 ? code - 0xc00 : -1
    if (at === 60) continue                                    // the dot under Hindi letters
    if (open && !(at in SIGNS) && (!hindi || at >= 0)) out += 'a'
    open = at >= 21 && at <= 57
    out += at < 0 ? c : open ? CONSONANTS[at - 21] : SIGNS[at] ?? VOWELS[at] ?? (at >= 1 && at <= 3 ? 'n' : ' ')
  }
  return out + (open && /[\u0c00-\u0c7f]/.test(text) ? 'a' : '')
}

/** People spell the same word many ways: baaki, baki, bakki. This makes them equal. */
export const fold = (text: string) => romanise(text.normalize('NFC')).normalize('NFKD').toLowerCase()
  .replace(/\[[a-z]+\]/g, ' ').replace(/[^a-z\s]/g, ' ')
  .replace(/ee|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/ph/g, 'f').replace(/w/g, 'v').replace(/z/g, 'j').replace(/([ckgtdpbs])h/g, '$1')
  .replace(/(.)\1+/g, '$1').replace(/\s+/g, ' ').trim()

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
/** Chances for every topic, and the most likely language. */
export function classify(text: string, model: Trained) {
  const outputs = model.topics.length + LANGUAGES.length, scores = [...model.bias]
  for (const [slot, value] of features(text)) for (let k = 0; k < outputs; k++) scores[k]! += model.weights[slot * outputs + k]! * model.scale * value
  const chances = softmax(scores.slice(0, model.topics.length)), spoken = scores.slice(model.topics.length)
  const best = chances.indexOf(Math.max(...chances))
  return {
    topic: model.topics[best]!, chance: chances[best]!, language: LANGUAGES[spoken.indexOf(Math.max(...spoken))]!,
    seller: chances.reduce((sum, c, k) => sum + (model.topics[k]!.startsWith('s_') ? c : 0), 0),
  }
}

// ───────── The replies. {{name}} is filled from the database. The first line whose facts exist is used. ─────────
type Lines = Record<Language, string>[]
const saved = (topic: string): Lines => [{ en: `{{answer_${topic}}}`, hi: `{{answer_${topic}}}`, te: `{{answer_${topic}}}` }]
const REPLIES: Record<string, Lines> = {
  balance: [{ en: 'Your balance is {{balance}}.', hi: 'Aapka balance {{balance}} hai.', te: 'Mee balance {{balance}} andi.' }],
  paid: [{ en: 'We have received {{amount_paid}} from you so far.', hi: 'Aapse ab tak {{amount_paid}} mila hai.', te: 'Mee nundi ippati varaku {{amount_paid}} vachindi andi.' }],
  price: [{ en: 'The total for your order is {{order_total}}.', hi: 'Aapke order ka total {{order_total}} hai.', te: 'Mee order total {{order_total}} andi.' },
    { en: 'The price is {{quote_total}}. The advance to book is {{quote_advance}}.', hi: 'Price {{quote_total}} hai. Book karne ke liye advance {{quote_advance}} hai.', te: 'Price {{quote_total}} andi. Book cheyadaniki advance {{quote_advance}}.' }],
  advance: [{ en: 'The advance to book is {{quote_advance}}.', hi: 'Book karne ke liye advance {{quote_advance}} hai.', te: 'Book cheyadaniki advance {{quote_advance}} andi.' }],
  valid: [{ en: 'This price is valid until {{quote_valid_until}}.', hi: 'Yeh price {{quote_valid_until}} tak valid hai.', te: 'Ee price {{quote_valid_until}} varaku untundi andi.' }],
  ready: [{ en: 'Your order is {{order_status}}. We plan to have it ready by {{ready_date}}.', hi: 'Aapka order abhi {{order_status}}. Hamara plan {{ready_date}} tak ready karne ka hai.', te: 'Mee order ippudu {{order_status}}. {{ready_date}} ki ready cheyalani plan andi.' },
    { en: 'Your order is {{order_status}}.', hi: 'Aapka order {{order_status}}.', te: 'Mee order {{order_status}} andi.' }],
  area: [{ en: 'We are in {{area}}.', hi: 'Hum {{area}} mein hain.', te: 'Memu {{area}} lo unnamu andi.' }],
  item: [{ en: 'Your order is for: {{item}}.', hi: 'Aapka order hai: {{item}}.', te: 'Mee order: {{item}} andi.' }],
  hello: [{ en: 'Hello! This is {{store_name}}. How can we help you?', hi: 'Namaste! {{store_name}} se. Bataiye, kaise madad karein?', te: 'Namaskaram andi! {{store_name}} nundi. Cheppandi, ela help cheyagalam?' }],
}

// Chosen by hiding a fifth of the examples at a time, never on the exam. "Sure" compares the best topic with everything only a seller can answer.
// "least" is the lowest chance that counts as an answer. The seller limit is "seller" for one sentence, "extra" for each of several,
// and "chat" for small talk. "understood" is the least every extra sentence needs.
export const LIMITS = { sure: 0.6, least: 0.3, seller: 0.3, extra: 0.2, chat: 0.5, whole: 0.5, understood: 0.3 }
const SMALL_TALK = ['thanks', 'hello', 'info', 'chat']
// Another person's order is private, and this chat holds only the buyer's own.
const OTHERS = /\b(?:sister|cousin|friend|mother|mom|mummy|wife|husband|brother|daughter|aunt\w*|behe?n|dost|saheli|maa? (?:amma|akka|chelli|friend|cousin|vad[iu]na)|amma|akka|chelli)(?:'?s)?\b/i
const ABOUT_ORDER = ['balance', 'paid', 'price', 'ready', 'item']
const seller = (note = ''): Answer => ({ action: 'seller', reply: '', note })
const best = (r: ReturnType<typeof classify>) => r.chance / (r.chance + r.seller)

export function answer({ unanswered, facts }: Pick<Context, 'unanswered' | 'facts'>, model: Trained, limits = LIMITS): Answer {
  unanswered = hidePrivate(unanswered)
  if (/^[\s\u{1F44D}\u{1F64F}\u{1F44C}\u{2764}\u{FE0F}\u{1F60A}\u{1F60D}\u{1F642}]+$/u.test(unanswered)) return { action: 'nothing', reply: '', note: '' }
  // A buyer may ask two things at once, so every sentence is read alone.
  const parts = unanswered.split(/[\n?!.,।]+|\b(?:and|also|aur|mariyu)\b/iu).map(p => p.trim()).filter(p => fold(p))
  if (!parts.length) return seller()
  const whole = classify(unanswered, model), read = parts.map(p => classify(p, model))
  if (whole.seller > limits.whole || read.some((r, i) => r.seller > (!fold(parts[i]!).includes(' ') ? 0.6 : SMALL_TALK.includes(r.topic) ? limits.chat : parts.length > 1 ? limits.extra : limits.seller))) return seller()
  if (read.some((r, i) => ABOUT_ORDER.includes(r.topic) && OTHERS.test(parts[i]!.replace(/\b(?:akka|amma)$/i, '')))) return seller()
  const sure = [...new Set((parts.length === 1 ? [whole] : [...read, whole]).filter(r => !r.topic.startsWith('s_') && best(r) >= limits.sure && r.chance > limits.least).map(r => r.topic))]
  // An extra sentence nobody understood may be a complaint, so the seller must read it.
  if (parts.length > 1 && read.some((r, i) => fold(parts[i]!).includes(' ') && (SMALL_TALK.includes(r.topic) ? r.chance : best(r)) < limits.understood)) return seller()
  const asked = sure.filter(t => !SMALL_TALK.includes(t))
  if (!asked.length) return sure.includes('thanks') ? { action: 'nothing', reply: '', note: '' } : sure.includes('hello') ? { action: 'reply', reply: REPLIES.hello![0]![whole.language], note: '' } : seller()
  if (asked.length > 2) return seller()
  const reply = asked.map(topic => {
    const lines = (REPLIES[topic] ?? saved(topic)).map(l => l[whole.language].replace(/\{\{(\w+)\}\}/g, (blank, name) => facts[`${name}_${whole.language}`] ? `{{${name}_${whole.language}}}` : blank))
    return lines.find(l => [...l.matchAll(/\{\{(\w+)\}\}/g)].every(m => facts[m[1]!])) ?? lines.at(-1)!
  }).join(' ')
  return { action: 'reply', reply, note: asked.join(', ') }     // a missing fact is caught by the checks and goes to the seller
}

const FILE = new URL('./topics.json', import.meta.url)
export function load(file: { topics: string[]; scale: number; bias: number[]; weights: string }): Trained {
  const bytes = Buffer.from(file.weights, 'base64')
  return { ...file, weights: new Int8Array(bytes.buffer, bytes.byteOffset, bytes.length) }
}
const trained = existsSync(FILE) ? load(JSON.parse(readFileSync(FILE, 'utf8'))) : undefined
export const topics = async (context: Context): Promise<Answer> => answer(context, trained!)
