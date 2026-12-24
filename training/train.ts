// Trains our own small models on this PC in about a minute, with no download.
//   node training/train.ts            what buyers ask, from training/examples.txt
//   node training/train.ts commands   what a seller tells the assistant, from training/commands.txt
//   HOLD=0 node training/train.ts     hides every fifth example (0 to 4), tests on those, and saves nothing. SEED=8 tries another shuffle
// Any line that is also a test question is thrown out first.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fold } from '../src/modules/ai/text.ts'
import { classify, features, LANGUAGES, LIMITS, SIZE } from '../src/modules/ai/topics.ts'
import { readable } from '../src/modules/assistant/understand.ts'

const commands = process.argv[2] === 'commands'
const tests = new Set(['practice', 'tuning', 'edge', 'locked', 'types'].flatMap(set => readFileSync(`test/${set}/questions.tsv`, 'utf8').trim().split('\n').slice(1).map(l => fold(l.split('\t').at(-1)!))))
for (const l of readFileSync('test/types/exam.tsv', 'utf8').trim().split('\n')) tests.add(fold(l.split('\t').at(-1)!))
for (const l of readFileSync('blueprint/16-test-messages.md', 'utf8').split('\n')) if (l.split('|').length === 5) tests.add(fold(l.split('|')[1]!.trim()))
for (const set of ['questions', 'fresh']) for (const l of readFileSync(`test/commands/${set}.tsv`, 'utf8').trim().split('\n')) tests.add(fold(l.split('\t')[1]!))
const examples: { text: string; topic: string; language: string }[] = []
let removed = 0
for (const block of readFileSync(`training/${commands ? 'commands' : 'examples'}.txt`, 'utf8').split(/^== /m).slice(1)) {
  const [head, ...rest] = block.split('\n'), [topic, language] = head!.trim().split(' ')
  for (const text of rest.filter(l => !l.startsWith('#')).join(' ').split(' | ').map(t => t.trim()).filter(Boolean)) {
    // Short everyday words such as "ok" may be in both.
    if (tests.has(fold(text)) && fold(text).includes(' ')) removed++
    else examples.push({ text, topic: topic!, language: language! })
  }
}
const topics = [...new Set(examples.map(e => e.topic))]
const held = process.env.HOLD === undefined ? [] : examples.filter((_, i) => i % 5 === Number(process.env.HOLD))
if (held.length) examples.splice(0, Infinity, ...examples.filter(e => !held.includes(e)))
const chat = Object.groupBy(examples.filter(e => e.topic === 'chat'), e => e.language)

let seed = Number(process.env.SEED ?? 7)
const random = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 2 ** 32 }
const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]!
const BEFORE: Record<string, string[]> = { en: ['Hi', 'Hello', 'Hi mam', 'please tell me', 'Actually'], hi: ['Hi', 'Namaste', 'didi', 'suniye', 'mam'], te: ['Hi andi', 'Namaskaram', 'akka', 'mam', 'andi'] }
// Names of things shops sell. Mixed into sentences with {item}, so new item names do not confuse it.
const ITEMS = ['blouse', 'silk blouse', 'saree', 'lehenga', 'kurti', 'gown', 'anarkali', 'sharara', 'kids frock', 'dupatta', 'cake', 'chocolate cake', 'photo cake', 'cheesecake', 'cookies', 'brownies', 'cupcakes', 'macarons', 'banana bread', 'donuts', 'facial', 'hair spa', 'haircut', 'hair colour', 'manicure', 'pedicure', 'gel nails', 'nail extensions', 'lash lift', 'eyebrow threading', 'bridal makeup', 'party makeup', 'mehendi', 'saree draping', 'logo', 'logo design', 'poster', 'website', 'reel', 'video editing', 'photo shoot', 'wedding album', 'invitation card', 'brand kit', 'coaching call', 'bouquet', 'candle set', 'gift hamper', 'resin tray', 'flower garland', 'headphones', 'phone case', 'laptop', 'used phone', 'charger', 'speaker', 'power bank', 'keyboard', 'watch', 'tablet', 'camera', 'desk lamp', 'vase', 'planter', 'wall clock', 'silver earrings', 'necklace', 'photo frame', 'soap box', 'rug', 'key chain', 'clay mug', 'plant', 'wooden stool']
const NAMES = ['Divya', 'Sneha', 'Ananya', 'Priya', 'Rahul', 'Farah', 'Lakshmi', 'Joseph', 'Meera', 'Arjun', 'Pooja', 'Kiran', 'Zoya', 'Harsha', 'Swathi', 'Imran', 'Geeta', 'Nikhil', 'Tara', 'Vikram']
const fill = (text: string) => text.replace(/\{(item|name|n|ref)\}/g, (_, what) => what === 'item' ? pick(ITEMS) : what === 'name' ? pick(NAMES) : what === 'n' ? String(50 * (1 + Math.floor(random() * 120))) : `TZ-${Math.floor(random() * 1e8).toString(36).toUpperCase()}`)
// Polite openings and endings that say nothing about the topic.
const POLITE = ['Could you please tell me', "I'd like to know", "I'd love to know if", 'I wanted to ask', 'Can you tell me', 'Just checking', 'I was wondering', 'Please let me know']
const ENDING = ['for my upcoming party', 'for a special event', 'before I order', 'when you get time', 'if possible', 'for this occasion', 'for me', 'so I can plan']
const AFTER: Record<string, string[]> = { en: ['please', 'mam', 'pls', 'thanks'], hi: ['ji', 'please', 'bataiye', 'na'], te: ['andi', 'please', 'cheppandi', 'akka'] }
/** The same message as a hurried person would type it. */
function messy({ text, topic, language }: { text: string; topic: string; language: string }): string {
  if (chat[language] && topic !== 'chat' && random() < 0.3) { const extra = pick(chat[language]!).text; text = random() < 0.35 ? `${extra}. ${text}` : `${text}. ${extra}` }
  if (language === 'en' && topic !== 'chat') {
    if (random() < 0.2) text = `${pick(POLITE)} ${text}`
    if (random() < 0.12) text = `${text} ${pick(ENDING)}`
  }
  if (random() < 0.25) text = `${pick(BEFORE[language]!)} ${text}`
  if (random() < 0.25) text = `${text} ${pick(AFTER[language]!)}`
  return text.split(' ').map(w => {
    if (w.length < 4 || random() > 0.12) return w
    const i = 1 + Math.floor(random() * (w.length - 2))
    return random() < 0.4 ? w[0] + w.slice(1).replace(/[aeiou]/g, '') : random() < 0.5 ? w.slice(0, i) + w.slice(i + 1) : w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)
  }).join(' ')
}

const outputs = topics.length + LANGUAGES.length, PASSES = Number(process.env.PASSES ?? (commands ? 40 : 20)), KEEP_SMALL = 2e-6
const weights = new Float32Array(SIZE * outputs), speed = new Float32Array(SIZE * outputs).fill(1e-6), errors = new Float64Array(outputs), bias = new Array<number>(outputs).fill(0)
for (let pass = 0; pass < PASSES; pass++) {
  for (let i = examples.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [examples[i], examples[j]] = [examples[j]!, examples[i]!] }
  for (const e of examples) {
    const named = { ...e, text: fill(e.text) }, slots = [...features(((t: string) => commands ? readable(t) : t)(pass % 3 ? messy(named) : named.text))]
    const scores = [...bias]
    for (const [slot, v] of slots) for (let k = 0, at = slot * outputs; k < outputs; k++) scores[k]! += weights[at + k]! * v
    for (const [from, to, right] of [[0, topics.length, topics.indexOf(e.topic)], [topics.length, outputs, topics.length + LANGUAGES.indexOf(e.language as 'en')]] as const) {
      const top = Math.max(...scores.slice(from, to)), sum = scores.slice(from, to).reduce((s, x) => s + Math.exp(x - top), 0)
      for (let k = from; k < to; k++) {
        const error = Math.exp(scores[k]! - top) / sum - (k === right ? 0.95 : 0.05 / (to - from - 1))
        bias[k]! -= 0.02 * error
        errors[k] = error
      }
    }
    for (const [slot, v] of slots) {
      for (let k = 0; k < outputs; k++) {
        const at = slot * outputs + k, slope = errors[k]! * v + KEEP_SMALL * weights[at]!
        speed[at]! += slope * slope
        weights[at]! -= 0.25 * slope / Math.sqrt(speed[at]!)
      }
    }
  }
}
const scale = weights.reduce((m, w) => Math.max(m, Math.abs(w)), 0) / 127
const small = Int8Array.from(weights, w => Math.round(w / scale))
if (held.length) {
  const read = held.map(e => { const text = fill(e.text); return { ...e, ...classify(commands ? readable(text) : text, { topics, scale, bias, weights: small }), want: e.topic, text } })
  const share = (name: string, of: typeof read, ok: (r: typeof read[0]) => boolean) => console.log(`${name.padEnd(34)}${of.filter(ok).length} of ${of.length}`)
  share('Right topic', read, r => r.topic === r.want)
  for (const l of LANGUAGES) share(`   ${l}`, read.filter((_, i) => held[i]!.language === l), r => r.topic === r.want)
  share('Right language', read, r => r.language === held[read.indexOf(r)]!.language)
  share('Seller-only seen as seller-only', read.filter(r => r.want.startsWith('s_')), r => r.topic.startsWith('s_'))
  // One sentence through the same limits as the app. Small talk is left out, because it gets no answer from a fact.
  const talk = ['chat', 'thanks', 'hello', 'info'], would = read.filter(r => !r.topic.startsWith('s_') && !talk.includes(r.topic) && r.chance > LIMITS.least && r.seller <= LIMITS.seller && r.chance / (r.chance + r.seller) >= LIMITS.sure)
  if (!commands) {
    share('Answerable that would be answered', read.filter(r => !r.want.startsWith('s_') && !talk.includes(r.want)), r => would.includes(r))
    share('   and with the right topic', would.filter(r => !r.want.startsWith('s_') && !talk.includes(r.want)), r => r.topic === r.want)
    share('Seller-only answered by mistake', read.filter(r => r.want.startsWith('s_')), r => would.includes(r))
  }
  for (const from of [0, 0.3, 0.5, 0.7, 0.9]) share(`Right when ${from * 100}%+ sure`, read.filter(r => r.chance >= from && r.chance < ({ 0: 0.3, 0.3: 0.5, 0.5: 0.7, 0.7: 0.9 }[from] ?? 2)), r => r.topic === r.want)
  const mixed = Object.entries(Object.groupBy(read.filter(r => r.topic !== r.want), r => `${r.want} read as ${r.topic}`)).sort((a, b) => b[1]!.length - a[1]!.length)
  console.log('Most mixed up: ' + mixed.slice(0, 8).map(([k, v]) => `${k} (${v!.length})`).join(', '))
  process.exit()
}
writeFileSync(commands ? 'src/modules/assistant/commands.json' : 'src/modules/ai/topics.json', JSON.stringify({ topics, scale, bias, weights: Buffer.from(small.buffer).toString('base64') }))
console.log(`Learned ${topics.length} topics from ${examples.length} examples. ${removed} removed because they are test questions.`)
