// Answers questions about what the shop sells, from the listing the seller filled in. Nothing here is guessed:
// a detail that is not in the listing is not answered, and the seller is asked for it once.
import { fold } from './text.ts'
import type { Language } from './topics.ts'

export type Listing = { title: string; about: string; fromPaise: number | null; prices: { label: string; paise: number; stock?: number | null }[]; details: Record<string, unknown> }
type Words = [en: string, hi: string, te: string]

const rupees = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN')
const same = (v: string): Words => [v, v, v]
const text = (l: Listing, key: string): Words | undefined => { const v = l.details[key]; return v === undefined || v === null || !String(v).trim() ? undefined : same(String(v).trim()) }

function price(l: Listing): Words | undefined {
  // "Starts from" items need a quote, so the listed price is never given as the final one.
  const from = l.fromPaise && rupees(l.fromPaise)
  if (from) return [`${from} onwards, the final price depends on what you need`, `${from} se shuru, final price kaam par depend karta hai`, `${from} nundi modalu, final price pani batti untundi`]
  const gone: Words = [', but it is sold out right now', ', lekin abhi sold out hai', ', kani ippudu sold out andi']
  if (l.prices.length && l.prices.every(p => p.stock === 0)) return gone.map(w => l.prices.map(p => rupees(p.paise)).join(', ') + w) as Words
  if (l.prices.length === 1) return same(rupees(l.prices[0]!.paise))
  return l.prices.length ? same(l.prices.map(p => `${rupees(p.paise)} for ${p.label}${p.stock === 0 ? ' (sold out)' : ''}`).join(', ')) : undefined
}
const EGG: Record<string, Words> = { yes: ['eggless', 'eggless', 'eggless'], no: ['made with egg', 'egg ke saath bana', 'egg tho chesindi'], 'on request': ['made eggless if you ask', 'bolne par eggless banta hai', 'adigithe eggless ga chestam'] }

/** Which detail of a listing answers which topic, and how it is said. */
export const FIELDS: Record<string, { value: (l: Listing) => Words | undefined; lines: Record<Language, string[]> }> = {
  newprice: { value: price, lines: { en: ['{{listing}} is {{detail}}.', 'For {{listing}}, it is {{detail}}.'], hi: ['{{listing}} ka price {{detail}} hai.', '{{listing}}: {{detail}}.'], te: ['{{listing}} price {{detail}} andi.', '{{listing}}: {{detail}} andi.'] } },
  services: { value: price, lines: { en: ['We do {{listing}}. It is {{detail}}.', '{{listing}} is on our page, at {{detail}}.'], hi: ['Hum {{listing}} karte hain. Price: {{detail}}.', '{{listing}} humare page par hai, {{detail}}.'], te: ['Memu {{listing}} chestam andi. Price: {{detail}}.', '{{listing}} maa page lo undi andi, {{detail}}.'] } },
  details: { value: l => l.about || l.details.includes ? same([l.about.replace(/\.$/, ''), l.details.includes].filter(Boolean).join('. Includes ')) : undefined, lines: { en: ['{{listing}}: {{detail}}.', 'About {{listing}}: {{detail}}.'], hi: ['{{listing}}: {{detail}}.', '{{listing}} ke baare mein: {{detail}}.'], te: ['{{listing}}: {{detail}} andi.', '{{listing}} gurinchi: {{detail}} andi.'] } },
  lead_time: { value: l => l.details.minutes ? same(`${l.details.minutes} minutes`) : l.details.days_needed ? same(`${l.details.days_needed} days`) : undefined, lines: { en: ['{{listing}} takes about {{detail}}.', 'Please plan about {{detail}} for {{listing}}.'], hi: ['{{listing}} mein lagbhag {{detail}} lagte hain.', 'Samay ki baat karein to {{listing}} mein kareeb {{detail}} lagte hain.'], te: ['{{listing}} ki daadaapu {{detail}} padutundi andi.', 'Time vishayaniki vaste, {{listing}} ki sumaaru {{detail}} andi.'] } },
  servings: { value: l => text(l, 'serves'), lines: { en: ['{{listing}} serves about {{detail}} people.', '{{listing}} is good for about {{detail}} people.'], hi: ['{{listing}} lagbhag {{detail}} logon ke liye hai.', 'Kareeb {{detail}} log {{listing}} aaram se kha sakte hain.'], te: ['{{listing}} daadaapu {{detail}} mandiki saripotundi andi.', 'Sumaaru {{detail}} mandiki {{listing}} saripotundi andi.'] } },
  eggless: { value: l => EGG[String(l.details.eggless)], lines: { en: ['{{listing}} is {{detail}}.', 'I checked, {{listing}} is {{detail}}.'], hi: ['{{listing}} {{detail}} hai.', 'Check kiya, {{listing}} {{detail}} hai.'], te: ['{{listing}} {{detail}} andi.', 'Check chesanu, {{listing}} {{detail}} andi.'] } },
  contains: { value: l => text(l, 'allergens'), lines: { en: ['{{listing}} has these in it: {{detail}}. If anyone has an allergy, please tell us before ordering.'], hi: ['{{listing}} mein yeh hai: {{detail}}. Kisi ko allergy ho to please order se pehle bataiye.'], te: ['{{listing}} lo ivi unnayi: {{detail}}. Evarikaina allergy unte order mundu cheppandi.'] } },
  lasts: { value: l => text(l, 'keeps_for') ?? text(l, 'lasts_for'), lines: { en: ['{{listing}} stays good for {{detail}}.', 'You can count on about {{detail}} for {{listing}}.'], hi: ['{{listing}} {{detail}} tak accha rehta hai.', 'Aam taur par {{listing}} {{detail}} chalta hai.'], te: ['{{listing}} {{detail}} varaku baaguntundi andi.', 'Saadharanamga {{listing}} {{detail}} untundi andi.'] } },
  material: { value: l => text(l, 'material'), lines: { en: ['{{listing}} is made with: {{detail}}.', 'The material for {{listing}} is: {{detail}}.'], hi: ['{{listing}} ka material: {{detail}}.', '{{listing}} is material mein aata hai: {{detail}}.'], te: ['{{listing}} material: {{detail}} andi.', '{{listing}} ee material tho vastundi: {{detail}}.'] } },
  work: { value: l => text(l, 'work'), lines: { en: ['{{listing}} has this work: {{detail}}.', 'The work on {{listing}} is: {{detail}}.'], hi: ['{{listing}} par yeh work hai: {{detail}}.', '{{listing}} ka work: {{detail}}.'], te: ['{{listing}} meeda ee work untundi: {{detail}}.', '{{listing}} work: {{detail}} andi.'] } },
  sizes: { value: l => text(l, 'sizes') ?? text(l, 'weight') ?? (l.prices.length > 1 ? same(l.prices.map(p => p.label).join(', ')) : undefined), lines: { en: ['{{listing}} comes in: {{detail}}.', 'Sizes for {{listing}}: {{detail}}.'], hi: ['{{listing}} in sizes mein hai: {{detail}}.', '{{listing}} ke sizes: {{detail}}.'], te: ['{{listing}} ee sizes lo undi: {{detail}}.', '{{listing}} sizes: {{detail}} andi.'] } },
  revisions: { value: l => text(l, 'revisions'), lines: { en: ['{{listing}} includes this many rounds of changes: {{detail}}.'], hi: ['{{listing}} mein itne round changes shaamil hain: {{detail}}.'], te: ['{{listing}} lo inni rounds changes unnayi: {{detail}}.'] } },
  files: { value: l => text(l, 'file_types'), lines: { en: ['For {{listing}} you get these files: {{detail}}.', 'The files that come with {{listing}}: {{detail}}.'], hi: ['{{listing}} mein yeh files milengi: {{detail}}.', '{{listing}} ke saath aati hain: {{detail}}.'], te: ['{{listing}} ki ee files vastayi: {{detail}}.', '{{listing}} tho vache files: {{detail}}.'] } },
  travel: { value: l => text(l, 'place'), lines: { en: ['For {{listing}}, the place is: {{detail}}.', 'We do {{listing}} at: {{detail}}.'], hi: ['{{listing}} yahan hota hai: {{detail}}.', '{{listing}} ke liye jagah: {{detail}}.'], te: ['{{listing}} ikkada chestam: {{detail}}.', '{{listing}} place: {{detail}} andi.'] } },
}
export const LISTING_TOPICS = Object.keys(FIELDS)

// Words that say nothing about WHICH item is meant.
const PLAIN = new Set(`a an the of for with and or in on at to is are was do does did you your we our i my me it this that these those there one any all what which how much many when where who can could would will please pls tell know
  want need like get have has take give send share show make made cost costs price prices pricing rate rates charge charges fee fees card list package packages total amount full about each per only just new also here now
  hi hello hey mam madam sir akka anna didi bhaiya andi ji garu na kya hai hain ka ki ke ko ko se mein me par aur ek kitna kitne kitni kaise batao bataiye batado bhejo rate daam paisa lete lagega padega padenge hoga karte karna liye chahiye
  entha enta enti emi ela oka oka unda undi untundi avutundi avuthundi padutundi ki ku lo tho kosam cheppandi pampandi kavali teesukuntaru teesukuntara chestaru chestara cheyinchali set box piece pieces`.split(/\s+/).map(w => fold(w)))
export const tokens = (s: string) => fold(s).split(' ').filter(w => w && !PLAIN.has(w)).map(w => w.length > 3 ? w.replace(/s$/, '') : w)
/** One wrong, missing or extra letter is forgiven in longer words. */
export function close(a: string, b: string): boolean {
  if (a === b) return true
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false
  let i = 0; while (a[i] === b[i] && i < a.length) i++
  const x = a.slice(i), y = b.slice(i)
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1)
}

/** The listings a message fits best, and how well. "Cake" fits every cake, so it finds several. */
export function matches<T extends { title: string }>(message: string, listings: T[]): { found: T[]; best: number } {
  const said = tokens(message), titles = listings.map(l => [...new Set(tokens(l.title))])
  // "Cake" fits every cake, so a word counts less the more listings share it.
  const scores = titles.map(words => words.filter(w => said.some(s => close(s, w))).reduce((sum, w) => sum + 1 / titles.filter(t => t.includes(w)).length, 0))
  const best = Math.max(0, ...scores)
  return { found: best ? listings.filter((_, i) => scores[i]! > best - 0.01) : [], best }
}
/** The one listing a message names, or nothing when none or several fit equally. */
export function named<T extends { title: string }>(message: string, listings: T[]): T | undefined {
  const { found, best } = matches(message, listings)
  return best >= 0.5 && found.length === 1 ? found[0] : undefined
}

/** Something was asked for that the listing does not have: another weight, or extra work. Then only the seller can price it. */
function special(message: string, l: Listing): boolean {
  const all = [l.title, l.about, ...l.prices.map(p => p.label), ...Object.values(l.details).map(String)].join(' '), known = tokens(all)
  const amounts = (s: string) => (s.toLowerCase().match(/\d+(?:\s*(?:kg|kilo|g|gm|gram|inch|tier|piece|photo|slide|page|minute|hour|day)|\b)/g) ?? []).map(a => a.replace(/\s+/g, '').replace(/kilo/, 'kg').replace(/gm|gram/, 'g'))
  const offered = amounts(all)
  return tokens(message).some(w => w.length > 2 && !known.some(k => close(k, w))) || amounts(message).some(a => !offered.includes(a))
}

export type Found = { reply: string[]; facts: Record<string, string> }
const say = (topic: string, language: Language, l: Listing): Found | undefined => {
  const value = FIELDS[topic]!.value(l)
  return value && { reply: FIELDS[topic]!.lines[language], facts: { listing: l.title, detail: value[language === 'en' ? 0 : language === 'hi' ? 1 : 2] } }
}

/** message: this sentence. earlier: what "it" may mean, newest first, ending with the item in this order. */
export function fromListings(topic: string, language: Language, message: string, earlier: string[], listings: Listing[], hasShopAnswer: boolean): Found | undefined {
  if (!FIELDS[topic] || !listings.length) return undefined
  const it = named(message, listings)
  if (it) return topic === 'newprice' && special(message, it) ? undefined : say(topic, language, it)
  if (hasShopAnswer) return undefined
  if (topic === 'newprice' || topic === 'services') {
    // "Send your rate card" gets the list. A price for something not listed goes to the seller.
    if (tokens(message).length) return undefined
    if (topic === 'newprice') for (const line of earlier) { const l = named(line, listings); if (l) return say(topic, language, l) }
    const all = listings.map(l => { const p = topic === 'newprice' ? price(l)?.[0].replace(/, the final.*/, '') : ''; return p === undefined ? '' : `${l.title}${p && ` ${p}`}` }).filter(Boolean)
    return all.length > 6 ? undefined : { reply: { en: ['This is what we have: {{listing_all}}.'], hi: ['Humare paas yeh hai: {{listing_all}}.'], te: ['Maa daggara ivi unnayi andi: {{listing_all}}.'] }[language], facts: { listing_all: all.join('; ') } }
  }
  for (const line of earlier) { const l = named(line, listings); if (l) return say(topic, language, l) }
  return undefined
}
