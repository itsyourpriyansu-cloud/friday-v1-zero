// Turns a seller's sentence into plain values: which command, how much, which days. No database here, so it is easy to test.
import { existsSync, readFileSync } from 'node:fs'
import { classify, load } from '../ai/topics.ts'
import { SHOP_TYPES } from '../../shop-types.ts'

const FILE = new URL('./commands.json', import.meta.url)
const model = existsSync(FILE) ? load(JSON.parse(readFileSync(FILE, 'utf8'))) : undefined
/** The model reads letters only, so order numbers, percentages and amounts become words. The trainer uses this too. */
export const readable = (text: string) => text.replace(/\bTZ-[A-Z0-9]+\b/gi, ' orderref ').replace(/\d[\d,.]*\s*(?:%|percent\b)/gi, ' percentage ').replace(/\d[\d,.]*/g, ' somenumber ')
export const command = (text: string) => { const { topic, chance } = classify(readable(text), model!); return { tool: topic, chance } }

const REF = /\bTZ-[A-Z0-9]+\b/i
const SIZE = /\d+(?:\.\d+)?\s*(?:kg|kilo|kgs|g|gm|grams?|inch|tier|photos?|posts?|slides?|minutes?|mins?|hours?|days?|people|rounds?)\b/gi
const PERCENT = /(\d+(?:\.\d+)?)\s*(?:%|percent)/i
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const DATE = /\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:of\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i
const NUMBER = String.raw`(\d[\d,]*(?:\.\d{1,2})?)\s*(k|thousand|hazaa?r|vela|veyyi|lakhs?)?\b`
const value = (n: string, unit = '') => Number(n.replace(/,/g, '')) * (/^l/i.test(unit) ? 100_000 : unit ? 1000 : 1)

export const orderRef = (text: string) => REF.exec(text)?.[0].toUpperCase()
/** Every plain number, without sizes, dates, percentages and order numbers. */
export function numbers(text: string): number[] {
  const clean = text.replace(new RegExp(REF, 'gi'), ' ').replace(DATE, ' ').replace(SIZE, ' ').replace(new RegExp(PERCENT, 'gi'), ' ')
  return [...clean.matchAll(new RegExp(NUMBER, 'gi'))].map(m => value(m[1]!, m[2]))
}
const UP = /\b(?:increase|raise|more|add|plus|hike|badha\w*|pench\w*|aur|inka)\b/i, DOWN = /\b(?:reduce|decrease|lower|less|cut|minus|drop|kam|ghata\w*|taggin\w*)\b/i

/** The new number, from "to 1800", "1,800", "by 10%" or "by 200". */
export function change(text: string, now: number | null, relativeWithoutBy = false): number | undefined {
  const way = DOWN.test(text) ? -1 : UP.test(text) ? 1 : 0, percent = PERCENT.exec(text), all = numbers(text)
  if (percent) return way && now !== null ? Math.round(now * (1 + way * Number(percent[1]) / 100)) : undefined
  const to = new RegExp(String.raw`\b(?:to|as|=)\s*(?:₹|rs\.?|inr)?\s*` + NUMBER, 'i').exec(text.replace(SIZE, ' '))
  if (to) return value(to[1]!, to[2])
  if (!all.length) return undefined
  const by = /\bby\s*(?:₹|rs\.?|inr)?\s*\d/i.test(text) || (relativeWithoutBy && way !== 0)
  if (by) return way && now !== null ? now + way * all.at(-1)! : undefined
  return all.at(-1)
}

// India has one time zone and no summer time, so a fixed shift is exact.
const SHIFT = 5.5 * 3600_000, DAY = 86_400_000
export type Period = { from: Date; to: Date; label: string }
/** The days a sentence means, in India time. "kal" is tomorrow for work and yesterday for money. */
export function period(text: string, past = false, now = new Date()): Period | undefined {
  const t = text.toLowerCase(), today = Math.floor((now.getTime() + SHIFT) / DAY) * DAY, d = new Date(today)
  const span = (from: number, to: number, label: string): Period => ({ from: new Date(from - SHIFT), to: new Date(to - SHIFT), label })
  const one = (at: number, label: string) => span(at, at + DAY, label), monday = today - ((d.getUTCDay() + 6) % 7) * DAY
  const month = (add: number) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + add, 1)
  const date = DATE.exec(t)
  if (date) {
    const m = MONTHS.indexOf(date[2]!), at = (y: number) => Date.UTC(y, m, Number(date[1])), year = d.getUTCFullYear(), said = at(year)
    if (new Date(said).getUTCMonth() !== m) return undefined         // 31 February
    // "5 January" said in December means the next one. For money it means the last one.
    return one(past ? (said > today ? at(year - 1) : said) : said < today - 60 * DAY ? at(year + 1) : said, `${date[1]} ${date[2]![0]!.toUpperCase()}${date[2]!.slice(1)}`)
  }
  if (/\byesterday\b|\bninna\b/.test(t) || (past && /\bkal\b/.test(t))) return one(today - DAY, 'yesterday')
  if (/\btomorrow\b|\brepu\b|\bkal\b/.test(t)) return one(today + DAY, 'tomorrow')
  if (/\b(?:last|previous|pichhl[ea]|gata) (?:week|hafte|vaaram)\b/.test(t)) return span(monday - 7 * DAY, monday, 'last week')
  if (/\b(?:next|agle|vache) (?:week|hafte|vaaram)\b/.test(t)) return span(monday + 7 * DAY, monday + 14 * DAY, 'next week')
  if (/\bweek\b|\bhafte\b|\bvaaram\b/.test(t)) return span(monday, monday + 7 * DAY, 'this week')
  if (/\b(?:last|previous|pichhl[ea]|gata) (?:month|mahine|nela)\b/.test(t)) return span(month(-1), month(0), 'last month')
  if (/\bmonth\b|\bmahine\b|\bnela\b/.test(t)) return span(month(0), month(1), 'this month')
  if (/\btoday\b|\btonight\b|\baaj\b|\bee ?roju\b|\bivala\b/.test(t)) return one(today, 'today')
  const named = ['sun', 'mon', 'tues', 'wednes', 'thurs', 'fri', 'satur'].findIndex(w => new RegExp(`\\b${w}day\\b`).test(t))
  if (named >= 0) { const gap = (named - d.getUTCDay() + 7) % 7, at = today + (past ? (gap ? gap - 7 : 0) : gap) * DAY; return one(at, new Date(at).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })) }
  return undefined
}

const ANSWER_WORDS: [string, RegExp][] = [['timings', /timing|hours|open|clos|khul/i], ['delivery', /deliver|courier|shipping/i], ['payment_methods', /payment|\bupi\b|how to pay/i], ['lead_time', /lead time|how long|notice/i], ['alterations', /alter/i], ['trial', /trial|tasting/i],
  ['fabric', /fabric|cloth/i], ['care', /\bcare\b|wash|storage|storing/i], ['measurements', /measure/i], ['eggless', /eggless/i], ['servings', /serving/i], ['travel', /travel|home visit/i], ['warranty', /warranty|guarantee/i], ['repairs', /repair|service cent/i], ['setup', /install|set ?up/i], ['bill', /\bbill|gst|invoice/i], ['custom', /custom/i], ['products', /brands?\b|products?\b/i], ['revisions', /revision|rounds/i], ['booking', /booking|how to (?:book|order)/i], ['services', /what we (?:do|make)|services/i]]
/** Which saved answer a sentence is about. */
export const answerTopic = (text: string, shop: string) => ANSWER_WORDS.find(([t, words]) => t in SHOP_TYPES[shop]!.answers && words.test(text))?.[0]
/** "Change our timings to 10 AM to 7 PM" gives timings, and the words to save. */
export function answerParts(text: string, shop: string): { topic?: string; body?: string } {
  const at = /\s(?:to|as|now|is|are)\s*:?\s+|:\s*/i.exec(text), head = at ? text.slice(0, at.index) : text
  const topic = answerTopic(head, shop), body = at && text.slice(at.index + at[0].length).replace(/^(?:now|to|as)\s+/i, '').trim()
  return { topic, body: body ? body[0]!.toUpperCase() + body.slice(1) : undefined }
}

/** "Add red velvet cake, 1 kg for 900" gives the name and the price. */
export function newItem(text: string): { title?: string; price?: number } {
  const words = /\b(?:add|create|list|new|naya|kotta|put up|introduce)\b(?:\s+(?:a|an|the|new|item|product|listing|service|called|named|one|more))*\s+(.+)$/i.exec(text)?.[1] ?? '', price = change(words, null)
  const title = words.replace(/\b(?:to|in|on)\s+(?:my|the|our)\s+(?:shop|store|menu|page|list|catalogue?|lookbook)\b/i, '').replace(new RegExp(String.raw`[\s,]*(?:for|at|price(?: is)?|priced at|costs?|@|=|-)?\s*(?:₹|rs\.?|inr)?\s*` + NUMBER + String.raw`\s*(?:rs|rupees|/-|only)?\s*$`, 'i'), '').replace(/[\s,.]+$/, '').trim()
  return { title: title && title.length <= 80 && !/[{}<>\n]/.test(title) && /\p{L}{2}/u.test(title) ? title[0]!.toUpperCase() + title.slice(1) : undefined, price }
}
