// Runs every message in blueprint/16-test-messages.md through the AI and writes what happened beside it:  npm run try:all
// Add your own rows to the file. "Should" is a topic, "seller" or "nothing". Use + for two topics and / for "either is fine".
import { readFileSync, writeFileSync } from 'node:fs'
import { hidePrivate } from '../src/modules/ai/checks.ts'
import { think } from '../src/modules/ai/index.ts'
import { LISTINGS, SCENES, shopOf } from './scenes.ts'

const FILE = 'blueprint/16-test-messages.md'
const TOPICS = ['balance', 'paid', 'price', 'advance', 'valid', 'ready', 'area', 'item', 'timings', 'trial', 'fabric', 'alterations', 'delivery', 'payment_methods', 'lead_time', 'measurements', 'services', 'care', 'eggless', 'servings', 'travel', 'products', 'revisions', 'booking', 'newprice', 'details', 'contains', 'lasts', 'material', 'work', 'sizes', 'files', 'summary', 'order_ref', 'placed', 'handover', 'tracking', 'choices', 'fabric_got', 'sizes_saved', 'hello', 'thanks', 'seller', 'nothing']
let scene = '', right = 0, wrong = 0, left = 0
const lines = readFileSync(FILE, 'utf8').split(/\r?\n/)
for (const [i, line] of lines.entries()) {
  if (line.startsWith('## ')) scene = ''
  const situation = /^Situation: `\/(\w+)`/.exec(line)?.[1]
  if (situation) { if (!SCENES[situation]) throw new Error(`Line ${i + 1}: no situation called ${situation}`); scene = situation }
  const [, message, should] = line.split('|').map(c => c.trim())
  if (!scene || !line.startsWith('|') || !message || !should || message === 'Message' || /^[-:]+$/.test(message)) continue
  const wanted = should.split('/').map(w => w.split('+').map(t => t.trim().replaceAll(' ', '_')))
  for (const t of wanted.flat()) if (!TOPICS.includes(t)) throw new Error(`Line ${i + 1}: "${t}" is not one of: ${TOPICS.join(', ')}`)
  const r = await think({ shop: shopOf(scene), lastSeq: 1, factsRev: 0, facts: SCENES[scene]!, listings: LISTINGS[scene] ?? [], unanswered: message, history: [{ sender: 'buyer', text: hidePrivate(message) }] }, { id: 'topics-v4', kind: 'topics' })
  const got = r.status === 'ready' ? r.note!.split(', ') : [r.status === 'no_reply' ? 'nothing' : 'seller']
  const ok = wanted.some(w => w.length === got.length && w.every(t => got.includes(t)))
  if (ok) right++; else if (got[0] === 'seller') left++; else wrong++
  lines[i] = `| ${message} | ${should} | ${ok ? '✅' : got[0] === 'seller' ? '🟡' : '❌'} ${r.status === 'ready' ? r.body : got[0] === 'seller' ? 'Left for the seller' : 'No reply needed'} |`
}
const total = `**Last run:** ${right + left + wrong} messages. ✅ ${right} as expected, 🟡 ${left} left for the seller but could be answered, ❌ ${wrong} wrong.`
writeFileSync(FILE, lines.map(l => l.startsWith('**Last run:**') ? total : l).join('\n'))
console.log(total.replaceAll('*', ''))
