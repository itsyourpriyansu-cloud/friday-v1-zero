// Talk to the AI from the command line:  npm run try
// You are the buyer. It shows every step, then asks if the draft was good. Your answers are saved in .local/my-tests.jsonl.
import { appendFileSync, mkdirSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { hidePrivate } from '../src/modules/ai/checks.ts'
import type { Context } from '../src/modules/ai/facts.ts'
import { think } from '../src/modules/ai/index.ts'
import { LISTINGS, SCENES, shopOf } from './scenes.ts'

const NAMES: Record<string, string> = { order: 'Order being stitched', ready: 'Order ready for pickup', quote: 'Price already quoted', ask: 'New buyer, nothing ordered yet', full: 'Boutique, all shop answers saved', bakery: 'Bakery, cake being baked', salon: 'Salon, appointment booked', services: 'Freelancer, project being worked on', electronics: 'Electronics shop, order booked', general: 'Any other shop, order booked' }
const WHY: Record<string, string> = {
  SELLER_TOPIC: 'our rules saw a sensitive topic, so the AI was not asked', MODEL_UNSURE: 'the AI is not sure, or only you can answer this', NOTHING_TO_ANSWER: 'the buyer asked nothing',
  OWN_NUMBER: 'the AI wrote its own number', OWN_DATE: 'the AI wrote its own date or day', OWN_PRICE: 'the AI wrote its own price',
  PROMISE: 'the AI made a promise', NO_FACT: 'the AI answered without using any real fact', OWN_CLAIM: 'the AI claimed something itself, such as "it is ready"', TOO_MANY_FACTS: 'the AI listed everything instead of answering', UNKNOWN_FACT: 'the AI understood, but this detail is not saved', PRIVATE_OR_LINK: 'the AI wrote a link or private detail',
  BROKEN_BLANK: 'the AI wrote a blank wrongly', EMPTY: 'the AI wrote nothing', TOO_LONG: 'the AI wrote too much',
  BAD_MODEL_ANSWER: 'the AI answered in a broken format', MODEL_SLOW: 'the AI took too long', MODEL_OFF: 'the AI is not running',
}
const colour = (code: number, text: string) => `\x1b[${code}m${text}\x1b[0m`

mkdirSync('.local', { recursive: true })
const input = createInterface({ input: process.stdin, output: process.stdout })
input.on('close', () => process.exit(0))
let scene = 'order', queued = '', history: Context['history'] = []
const help = () => {
  console.log('\nYou are the buyer. Type any message in English, Hindi or Telugu.')
  for (const [key, name] of Object.entries(NAMES)) console.log(`  /${key.padEnd(11)} ${name}${key === scene ? colour(32, '  <- now') : ''}`)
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
  const context: Context = { shop: shopOf(scene), lastSeq: asked.length, factsRev: 0, facts: SCENES[scene]!, listings: LISTINGS[scene] ?? [], history: asked.slice(-12), unanswered: [...asked.slice(lastSeller + 1, -1).map(m => m.text), text].join('\n') }
  const started = performance.now(), r = await think(context, { id: 'topics-v4', kind: 'topics' })
  const took = `(${Math.ceil(performance.now() - started)} ms)`
  if (r.status === 'ready') {
    console.log('  Reply plan         :', r.template)
    console.log('  Draft for seller   :', colour(32, r.body!), took)
  } else {
    const label = r.status === 'no_reply' ? 'Nothing to answer ' : r.status === 'needs_seller' ? 'Seller must answer' : r.status === 'blocked' ? 'Blocked by checks ' : 'No draft          '
    console.log(`  ${label} :`, colour(33, (WHY[r.reason ?? ''] ?? r.reason ?? '') + (r.reason === 'UNKNOWN_FACT' && r.note ? `: ${r.note}` : '')), took)
  }
  let verdict = (await input.question('  Good? y / n, or type what you would say. Enter to skip: ')).trim().replace(/^yes$/i, 'y').replace(/^no$/i, 'n')
  if (verdict[0] === '/') { queued = verdict; verdict = '' }      // a command typed here still works as a command
  if (verdict) appendFileSync('.local/my-tests.jsonl', JSON.stringify({ at: new Date().toISOString(), scene, message: hidden, status: r.status, reason: r.reason, template: r.template, verdict }) + '\n')
  const said = verdict.length > 1 ? verdict : verdict !== 'n' && r.status === 'ready' ? r.body : undefined
  // An unanswered message stays, because the real app also reads everything since the seller last wrote.
  history = said ? [...asked, { sender: 'seller', text: said }] : verdict === 'n' ? history : asked
}
input.close()
