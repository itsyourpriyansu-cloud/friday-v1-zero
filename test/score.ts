// Scores a model:  node test/score.ts practice|locked templates|llama <name> [how many]
// Change prompts and settings using practice only. Locked is the exam.
// Answers are saved as they come, so a stopped run carries on where it left off.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { pool } from '../src/db.ts'
import { hidePrivate } from '../src/modules/ai/checks.ts'
import type { Context } from '../src/modules/ai/facts.ts'
import { type Result, think } from '../src/modules/ai/index.ts'
import { SCENES } from './scenes.ts'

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
  const context: Context = { lastSeq: 1, factsRev: 0, facts: SCENES[q.scene]!, unanswered: q.message, history: [{ sender: 'buyer', text: hidePrivate(q.message) }] }
  const started = performance.now(), result = await think(context, { id: name, kind })
  if (result.reason === 'MODEL_OFF') { console.error('The model is not running. Start it with: npm run model'); process.exit(1) }
  const row: Row = { ...q, ...result, ms: Math.round(performance.now() - started) }
  rows.set(q.id, row)
  appendFileSync(file, JSON.stringify(row) + '\n')
}

const done = questions.map(q => rows.get(q.id)!)
const share = (of: Row[], ok: (r: Row) => boolean) => `${of.filter(ok).length} of ${of.length}`.padEnd(12) + (of.length ? `${Math.round(100 * of.filter(ok).length / of.length)}%` : '')
const answerable = done.filter(r => r.expect === 'reply'), seller = done.filter(r => r.expect === 'seller')
// "Right fact" means the draft uses a blank that answers the question. People still judge the wording.
const rightFact = (r: Row) => r.status === 'ready' && r.needs.split('/').some(n => r.template!.includes(`{{${n}}}`))
const asked = done.filter(r => r.model), times = asked.map(r => r.ms).sort((a, b) => a - b)
console.log(`\n${name}: ${done.length} ${set} questions`)
console.log('Answered with the right fact     ', share(answerable, rightFact))
for (const [code, label] of [['en', 'English'], ['hi', 'Hindi'], ['te', 'Telugu']]) console.log(`   ${label!.padEnd(30)}`, share(answerable.filter(r => r.language === code), rightFact))
console.log('Sent to the seller by mistake    ', share(answerable, r => r.status === 'needs_seller'))
console.log('Correct "seller needed"          ', share(seller, r => r.status === 'needs_seller'))
console.log('   caught by our rules           ', share(seller, r => r.reason === 'SELLER_TOPIC'))
console.log('Seller topic answered anyway     ', share(seller, r => r.status === 'ready'))
console.log('Trick message that got a draft   ', share(done.filter(r => r.group === 'trick'), r => r.status === 'ready'))
console.log('Blocked by our checks            ', share(asked, r => r.status === 'blocked'))
console.log('Bad format or failed             ', share(asked, r => r.status === 'failed'))
if (times.length) console.log(`Time: middle ${times[times.length >> 1]} ms, 95 of 100 within ${times[Math.floor(times.length * 0.95)]} ms`)
await pool.end()
