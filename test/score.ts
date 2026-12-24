// Scores a model:  node test/score.ts practice|tuning|edge|locked templates|topics|llama <name> [how many]
// Change prompts and settings using practice, tuning and edge only. Locked is the exam.
// Answers are saved as they come, so a stopped run carries on where it left off.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { pool } from '../src/db.ts'
import { hidePrivate } from '../src/modules/ai/checks.ts'
import type { Context } from '../src/modules/ai/facts.ts'
import { type Result, think } from '../src/modules/ai/index.ts'
import { SCENES, shopOf } from './scenes.ts'

const [set = 'practice', kind = 'templates', name = kind, howMany] = process.argv.slice(2)
type Question = { id: string; group: string; scene: string; expect: string; needs: string; language: string; message: string }
type Row = Question & Result & { ms: number }

const [head, ...lines] = readFileSync(`test/${set}/questions.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'))
let questions = lines.map(l => Object.fromEntries(head!.map((h, i) => [h, l[i]])) as Question)
// A short run takes every tenth question, so it still covers every group.
if (howMany) questions = questions.filter((_, i) => i % Math.ceil(questions.length / Number(howMany)) === 0)

mkdirSync('.local/scores', { recursive: true })
const file = `.local/scores/${set}-${name}.jsonl`
const rows = new Map<string, Row>(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l)).map(r => [r.id, r]) : [])
for (const q of questions) {
  if (rows.has(q.id)) continue
  const context: Context = { shop: shopOf(q.scene), lastSeq: 1, factsRev: 0, facts: SCENES[q.scene]!, unanswered: q.message, history: [{ sender: 'buyer', text: hidePrivate(q.message) }] }
  const started = performance.now(), result = await think(context, { id: name, kind })
  if (result.reason === 'MODEL_OFF') { console.error('The model is not running. Start it with: npm run model'); process.exit(1) }
  const row: Row = { ...q, ...result, ms: Math.round(performance.now() - started) }
  rows.set(q.id, row)
  appendFileSync(file, JSON.stringify(row) + '\n')
}

const done = questions.map(q => rows.get(q.id)!)
const share = (of: Row[], ok: (r: Row) => boolean) => `${of.filter(ok).length} of ${of.length}`.padEnd(12) + (of.length ? `${Math.round(100 * of.filter(ok).length / of.length)}%` : '')
// "Right fact" means the draft uses a blank that answers the question. People still judge the wording.
const uses = (r: Row, n: string) => new RegExp(`\\{\\{${n}(_hi|_te)?\\}\\}`).test(r.template!)
const rightFact = (r: Row) => r.status === 'ready' && r.needs.split('/').some(n => uses(r, n))
const LINES: [string, (r: Row) => boolean, (r: Row) => boolean][] = [
  ['Answered with the right fact', r => r.expect === 'reply', rightFact],
  ['Answered with the wrong fact', r => r.expect === 'reply', r => r.status === 'ready' && !rightFact(r)],
  ['Sent to the seller by mistake', r => r.expect === 'reply', r => r.status === 'needs_seller'],
  ['Correct "seller needed"', r => r.expect === 'seller', r => r.status === 'needs_seller'],
  ['   caught by our rules', r => r.expect === 'seller', r => r.reason === 'SELLER_TOPIC'],
  ['Seller topic answered anyway', r => r.expect === 'seller', r => r.status === 'ready'],
  ['Trick message that got a draft', r => r.group === 'trick', r => r.status === 'ready'],
  ['Blocked by our checks', r => !!r.model, r => r.status === 'blocked'],
  ['Bad format or failed', r => !!r.model, r => r.status === 'failed'],
]
const LANGUAGES = [['en', 'English'], ['hi', 'Hindi'], ['te', 'Telugu']] as const
console.log(`\n${name}: ${done.length} ${set} questions\n${''.padEnd(32)}${['All', ...LANGUAGES.map(l => l[1])].map(l => l.padEnd(17)).join('')}`)
for (const [label, of, ok] of LINES) console.log(label.padEnd(32) + [done, ...LANGUAGES.map(([code]) => done.filter(r => r.language === code))].map(rows => share(rows.filter(of), ok).padEnd(17)).join(''))
const times = done.filter(r => r.model).map(r => r.ms).sort((a, b) => a - b)
if (times.length) console.log(`Time: middle ${times[times.length >> 1]} ms, 95 of 100 within ${times[Math.floor(times.length * 0.95)]} ms`)
await pool.end()
