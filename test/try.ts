// Talk to the AI from the command line:  npm run try
// You are the buyer. It shows every step, then asks if the draft was good. Your answers are saved in .local/my-tests.jsonl.
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync, openSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { hidePrivate } from '../src/modules/ai/checks.ts'
import type { Context } from '../src/modules/ai/facts.ts'
import { think } from '../src/modules/ai/index.ts'
import { SCENES } from './scenes.ts'

const NAMES: Record<string, string> = { order: 'Order being stitched', ready: 'Order ready for pickup', quote: 'Price already quoted', ask: 'New buyer, nothing ordered yet' }
const WHY: Record<string, string> = {
  SELLER_TOPIC: 'our rules saw a sensitive topic, so the AI was not asked', MODEL_UNSURE: 'the AI decided you should answer',
  OWN_NUMBER: 'the AI wrote its own number', OWN_DATE: 'the AI wrote its own date or day', OWN_PRICE: 'the AI wrote its own price',
  PROMISE: 'the AI made a promise', NO_FACT: 'the AI answered without using any real fact', OWN_CLAIM: 'the AI claimed something itself, such as "it is ready"', TOO_MANY_FACTS: 'the AI listed everything instead of answering', UNKNOWN_FACT: 'the answer needs a detail that is not saved', PRIVATE_OR_LINK: 'the AI wrote a link or private detail',
  BROKEN_BLANK: 'the AI wrote a blank wrongly', EMPTY: 'the AI wrote nothing', TOO_LONG: 'the AI wrote too much',
  BAD_MODEL_ANSWER: 'the AI answered in a broken format', MODEL_SLOW: 'the AI took too long', MODEL_OFF: 'the AI is not running',
}
const awake = () => fetch('http://127.0.0.1:8088/health', { signal: AbortSignal.timeout(2000) }).then(r => r.ok, () => false)
const colour = (code: number, text: string) => `\x1b[${code}m${text}\x1b[0m`

mkdirSync('.local', { recursive: true })
if (!await awake()) {
  console.log('Starting the AI. This can take a minute...')
  const file = openSync('.local/model.log', 'w')
  const model = spawn(process.execPath, ['worker/model.ts'], { stdio: ['ignore', file, file] })
  process.on('exit', () => model.kill())
  for (let i = 0; !await awake(); i++) {
    if (i > 90 || model.exitCode !== null) { console.error('The AI did not start. Close other apps and try again. Details: .local/model.log'); process.exit(1) }
    await sleep(1000)
  }
}

const input = createInterface({ input: process.stdin, output: process.stdout })
input.on('close', () => process.exit(0))
let scene = 'order', queued = '', history: Context['history'] = []
const help = () => {
  console.log('\nYou are the buyer. Type any message in English, Hindi or Telugu.')
  for (const [key, name] of Object.entries(NAMES)) console.log(`  /${key.padEnd(6)} ${name}${key === scene ? colour(32, '  <- now') : ''}`)
  console.log('  /facts  what the AI may use    /new  forget the chat    /help    /quit\n')
}
help()
while (true) {
  const text = queued || (await input.question(colour(36, 'Buyer> '))).trim()
  queued = ''
  if (!text) continue
  if (text === '/quit') break
  if (text === '/help') { help(); continue }
  if (text === '/new') { history = []; console.log('Chat forgotten.'); continue }
  if (text === '/facts') { for (const [k, v] of Object.entries(SCENES[scene]!)) console.log(`  {{${k}}} = ${v}`); continue }
  if (SCENES[text.slice(1)] && text[0] === '/') { scene = text.slice(1); history = []; console.log(`Now: ${NAMES[scene]}`); continue }
  if (text[0] === '/') { console.log('I do not know that command. Type /help'); continue }

  const hidden = hidePrivate(text)
  if (hidden !== text) console.log('  Hidden from the AI :', hidden)
  const asked: Context['history'] = [...history, { sender: 'buyer', text: hidden }]
  const lastSeller = asked.findLastIndex(m => m.sender === 'seller')
  const context: Context = { lastSeq: 1, factsRev: 0, facts: SCENES[scene]!, history: asked.slice(-12), unanswered: [...asked.slice(lastSeller + 1, -1).map(m => m.text), text].join('\n') }
  const started = performance.now(), r = await think(context, { id: 'my-model', kind: 'llama' })
  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  if (r.status === 'ready') {
    console.log('  AI wrote           :', r.template)
    console.log('  Draft for seller   :', colour(32, r.body!), `(${seconds} s)`)
  } else {
    const label = r.status === 'needs_seller' ? 'Seller must answer' : r.status === 'blocked' ? 'Blocked by checks ' : 'No draft          '
    console.log(`  ${label} :`, colour(33, WHY[r.reason ?? ''] ?? r.reason ?? ''), `(${seconds} s)`)
  }
  let verdict = (await input.question('  Good? y / n, or type what you would say. Enter to skip: ')).trim().replace(/^yes$/i, 'y').replace(/^no$/i, 'n')
  if (verdict[0] === '/') { queued = verdict; verdict = '' }      // a command typed here still works as a command
  if (verdict) appendFileSync('.local/my-tests.jsonl', JSON.stringify({ at: new Date().toISOString(), scene, message: hidden, status: r.status, reason: r.reason, template: r.template, verdict }) + '\n')
  const said = verdict.length > 1 ? verdict : verdict !== 'n' && r.status === 'ready' ? r.body : undefined
  // An unanswered message stays, because the real app also reads everything since the seller last wrote.
  history = said ? [...asked, { sender: 'seller', text: said }] : verdict === 'n' ? history : asked
}
input.close()
