// Scores the AI for every type of shop:  node test/types.ts questions|exam [type to see each miss, or all]
// "questions" is for finding and fixing weak spots. "exam" is only for the final number. Neither is ever used for training.
import { readFileSync } from 'node:fs'
import { pool } from '../src/db.ts'
import { think } from '../src/modules/ai/index.ts'
import { LISTINGS, SCENES } from './scenes.ts'

const [set = 'questions', only] = process.argv.slice(2), total: Record<string, number[]> = {}
for (const line of readFileSync(`test/types/${set}.tsv`, 'utf8').trim().split('\n').slice(1)) {
  const [type, expect, , message] = line.split('\t') as [string, string, string, string], scene = type === 'boutique' ? 'full' : type
  const r = await think({ lastSeq: 1, factsRev: 0, shop: type, facts: SCENES[scene]!, listings: LISTINGS[scene]!, unanswered: message, history: [{ sender: 'buyer', text: message }] }, { id: 'topics-v4', kind: 'topics' })
  const got = r.status === 'ready' ? r.note!.replace('own ', '') : 'seller', t = total[type] ??= [0, 0, 0, 0, 0, 0]
  if (expect === 'seller') { t[3]!++; if (got === 'seller') t[4]!++; else t[5]!++ }
  else { t[0]!++; if (got === expect) t[1]!++; else if (got !== 'seller') t[2]!++ }
  if ((type === only || only === 'all') && got !== expect) console.log(`${expect.padEnd(16)} got ${got.padEnd(16)} ${message}${r.body ? `  ->  ${r.body}` : `  (${r.reason ?? ''} ${r.note ?? ''})`}`)
}
const row = (name: string, t: number[]) => console.log(`${name.padEnd(12)} answered right ${t[1]} of ${t[0]}, wrong answer ${t[2]}   |   left for the seller ${t[4]} of ${t[3]}, answered by mistake ${t[5]}`)
for (const [type, t] of Object.entries(total)) row(type, t)
row('ALL', Object.values(total).reduce((a, b) => a.map((n, i) => n + b[i]!)))
await pool.end()
