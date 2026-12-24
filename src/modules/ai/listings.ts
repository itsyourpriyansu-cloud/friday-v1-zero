// Answers questions about what the shop sells, from the listing the seller filled in. Nothing here is guessed:
// a detail that is not in the listing is not answered, and the seller is asked for it once.
import { COMMON, SHOP_TYPES } from '../../shop-types.ts'
import { fold } from './text.ts'
import type { Language } from './topics.ts'

export type Listing = { title: string; about: string; fromPaise: number | null; prices: { label: string; paise: number; stock?: number | null }[]; details: Record<string, unknown>
  /** Agreed with this one buyer and not on the shop's page. */
  custom?: boolean }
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
function stock(l: Listing): Words | undefined {
  if (!l.prices.length || l.prices.some(p => p.stock == null)) return undefined          // made to order, so only the seller knows
  const left = l.prices.filter(p => p.stock! > 0), labels = left.length < l.prices.length ? ` (${left.map(p => p.label).join(', ')})` : ''
  return left.length ? [`in stock${labels}`, `stock mein hai${labels}`, `stock lo undi${labels}`] : ['sold out right now', 'abhi sold out hai', 'ippudu sold out']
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
  stock: { value: stock, lines: { en: ['{{listing}}: {{detail}}.', 'I checked, {{listing}}: {{detail}}.'], hi: ['{{listing}}: {{detail}}.', 'Check kiya, {{listing}}: {{detail}}.'], te: ['{{listing}}: {{detail}} andi.', 'Check chesanu, {{listing}}: {{detail}} andi.'] } },
  warranty: { value: l => text(l, 'warranty'), lines: { en: ['Warranty on {{listing}}: {{detail}}.', '{{listing}} comes with this warranty: {{detail}}.'], hi: ['{{listing}} ki warranty: {{detail}}.', '{{listing}} par yeh warranty hai: {{detail}}.'], te: ['{{listing}} warranty: {{detail}} andi.', '{{listing}} ki ee warranty undi: {{detail}}.'] } },
  works_with: { value: l => text(l, 'works_with'), lines: { en: ['{{listing}} works with: {{detail}}.', 'You can use {{listing}} with: {{detail}}.'], hi: ['{{listing}} inke saath chalta hai: {{detail}}.', '{{listing}} ko inke saath use kar sakte hain: {{detail}}.'], te: ['{{listing}} veetitho pani chestundi: {{detail}}.', '{{listing}} ni veetitho vadachu andi: {{detail}}.'] } },
  condition: { value: l => text(l, 'condition'), lines: { en: ['{{listing}}, condition: {{detail}}.', 'The condition of {{listing}} is: {{detail}}.'], hi: ['{{listing}} ki condition: {{detail}}.'], te: ['{{listing}} condition: {{detail}} andi.'] } },
  colours: { value: l => text(l, 'colours'), lines: { en: ['{{listing}} comes in these colours: {{detail}}.', 'Colours for {{listing}}: {{detail}}.'], hi: ['{{listing}} in rangon mein hai: {{detail}}.', '{{listing}} ke colours: {{detail}}.'], te: ['{{listing}} ee colours lo undi: {{detail}}.', '{{listing}} colours: {{detail}} andi.'] } },
  specs: { value: l => text(l, 'specs'), lines: { en: ['{{listing}} specifications: {{detail}}.', 'The main points of {{listing}}: {{detail}}.'], hi: ['{{listing}} ke specifications: {{detail}}.'], te: ['{{listing}} specifications: {{detail}} andi.'] } },
}
/** Which detail each topic is read from. Topics that are not here can be asked in every shop. */
const FROM: Record<string, string[]> = { servings: ['serves'], eggless: ['eggless'], contains: ['allergens'], lasts: ['keeps_for', 'lasts_for'], material: ['material'], work: ['work'], revisions: ['revisions'], files: ['file_types'], travel: ['place'],
  warranty: ['warranty'], works_with: ['works_with'], condition: ['condition'], colours: ['colours'], specs: ['specs'] }
const READ_ALREADY = [...Object.values(FROM).flat(), 'includes', 'minutes', 'days_needed', 'sizes', 'weight', 'not_for']
/** What only some shops can be asked. */
const SOME_SHOPS = new Set([...Object.keys(FROM), ...Object.values(SHOP_TYPES).flatMap(t => Object.keys(t.answers)).filter(t => !(t in COMMON)), 'fabric_got', 'sizes_saved'])
/** True when a shop of this type can be asked this. A phone shop is never asked about cutting cloth, so that is never its best guess. */
export function fits(shop: string, facts: Record<string, string>, listings: Listing[]): (topic: string) => boolean {
  const type = SHOP_TYPES[shop]!
  const own = new Set([...Object.keys(type.item), ...listings.flatMap(l => Object.keys(l.details))])
  return topic => !SOME_SHOPS.has(topic) || topic in type.answers || Boolean(facts[`answer_${topic}`]) || Boolean(FROM[topic]?.some(k => own.has(k))) || (Boolean(type.tailored) && ['fabric_got', 'sizes_saved'].includes(topic))
}

// ───────── what the seller added themselves ─────────
const VAGUE = new Set('time life safe type number resistance resistant level range hold holds in of for proof'.split(' '))
const wordsOf = (key: string) => key.split('_').filter(w => w.length > 2 && !VAGUE.has(w)).map(fold)
const alike = (a: string, b: string) => close(a, b) || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)))
const heard = (key: string, said: string[]) => wordsOf(key).filter(w => said.some(s => alike(s, w))).length
/** "How long does the battery go?" finds the seller's own "battery_life", with no training. Gives "own battery_life", or the name of the shop's own answer. */
export function ownTopic(message: string, earlier: string[], listings: Listing[], facts: Record<string, string>, instead = ''): string | undefined {
  // These sound like many things, so a detail the seller named beats them. "Is the battery in the warranty?" stays about the warranty.
  if (instead && !['lead_time', 'services', 'details', 'lasts', 'specs', 'care', 'item', 'timings', 'products', 'material'].includes(instead)) return undefined
  const said = fold(message).split(' '), it = named(message, listings) ?? earlier.map(line => named(line, listings)).find(l => l)
  const found = Object.keys(it?.details ?? {}).filter(k => !READ_ALREADY.includes(k)).map(k => ({ k, n: heard(k, said) })).filter(f => f.n).sort((a, b) => b.n - a.n)
  if (found[0] && found[0].n !== found[1]?.n) return `own ${found[0].k}`
  return Object.keys(facts).filter(f => /^answer_/.test(f) && !/_(hi|te)$/.test(f)).map(f => f.slice(7)).find(k => !ASKED.has(k) && wordsOf(k).length && heard(k, said) === wordsOf(k).length)
}
const ASKED = new Set(Object.values(SHOP_TYPES).flatMap(t => Object.keys(t.answers)))
/** Can this topic be answered from an item? */
export const ofItem = (topic: string) => topic in FIELDS || topic.startsWith('own ')

// Words that say nothing about WHICH item is meant.
const PLAIN = new Set(`a an the of for with and or in on at to is are was do does did you your we our i my me it this that these those there one any all what which how much many when where who can could would will please pls tell know
  want need like get have has take give send share show make made cost costs price prices pricing rate rates charge charges fee fees card list package packages total amount full about each per only just new also here now
  hi hello hey mam madam sir akka anna didi bhaiya andi ji garu na kya hai hain ka ki ke ko ko se mein me par aur ek kitna kitne kitni kaise batao bataiye batado bhejo rate daam paisa lete lagega padega padenge hoga karte karna liye chahiye
  entha enta enti emi ela oka oka unda undi untundi avutundi avuthundi padutundi ki ku lo tho kosam cheppandi pampandi kavali teesukuntaru teesukuntara chestaru chestara cheyinchali set box piece pieces
  banwana banwane banane banate karwana karwane lagwane lete leti lenge jodi pair cheyinchadaniki cheyadaniki teesukovadaniki konte kontey padthundi rupaye rupees`.split(/\s+/).map(w => fold(w)))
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
const DETAIL = /\b(?:works?|materials?|fabric|colou?rs?|sizes?|weight|files?|warranty|specs?|condition|includ\w*)\b/gi, MINE = /\b(?:my|mera|meri|mere|naa)\b/i
/** The one listing a message names, or nothing when none or several fit equally. "My blouse" is the blouse this buyer agreed on, not the nearest one on the page. */
export function named<T extends { title: string; custom?: boolean }>(message: string, listings: T[]): T | undefined {
  const own = listings.filter(l => l.custom)
  // "What work is on my blouse?" must not name "Bridal blouse with maggam work".
  const { found, best } = matches(own.length ? message.replace(DETAIL, ' ') : message, MINE.test(message) && matches(message, own).best ? own : listings), theirs = found.filter(l => l.custom)
  if (theirs.length) return theirs.length === 1 ? theirs[0] : undefined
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
  if (topic.startsWith('own ')) {
    const key = topic.slice(4), value = text(l, key)?.[0]
    return value === undefined ? undefined : { reply: ['{{listing}}, {{label}}: {{detail}}.', 'For {{listing}}, {{label}}: {{detail}}.'], facts: { listing: l.title, label: key.replaceAll('_', ' '), detail: value } }
  }
  const value = FIELDS[topic]!.value(l)
  return value && { reply: FIELDS[topic]!.lines[language], facts: { listing: l.title, detail: value[language === 'en' ? 0 : language === 'hi' ? 1 : 2] } }
}

/** message: this sentence. earlier: what "it" may mean, newest first, ending with the item in this order. */
export function fromListings(topic: string, language: Language, message: string, earlier: string[], listings: Listing[], hasShopAnswer: boolean): Found | undefined {
  if (!ofItem(topic) || !listings.length) return undefined
  const it = named(message, listings)
  if (it) return topic === 'newprice' && special(message, it) ? undefined : say(topic, language, it)
  if (hasShopAnswer) return undefined
  if (topic === 'newprice' || topic === 'services') {
    // "Send your rate card" gets the list. A price for something not listed goes to the seller.
    if (tokens(message).length) return undefined
    if (topic === 'newprice') for (const line of earlier) { const l = named(line, listings); if (l) return say(topic, language, l) }
    const all = listings.filter(l => !l.custom).map(l => { const p = topic === 'newprice' ? price(l)?.[0].replace(/, the final.*/, '') : ''; return p === undefined ? '' : `${l.title}${p && ` ${p}`}` }).filter(Boolean)
    return all.length > 6 ? undefined : { reply: { en: ['This is what we have: {{listing_all}}.'], hi: ['Humare paas yeh hai: {{listing_all}}.'], te: ['Maa daggara ivi unnayi andi: {{listing_all}}.'] }[language], facts: { listing_all: all.join('; ') } }
  }
  for (const line of earlier) { const l = named(line, listings); if (l) return say(topic, language, l) }
  return undefined
}
