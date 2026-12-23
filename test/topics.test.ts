import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fold, topics } from '../src/modules/ai/topics.ts'
import { checkAndFill } from '../src/modules/ai/checks.ts'
import { SCENES } from './scenes.ts'

const ask = (unanswered: string, facts = SCENES.order!) => topics({ lastSeq: 1, factsRev: 0, history: [], unanswered, facts })

test('different spellings and scripts of a word become the same', () => {
  assert.equal(fold('Baaki  KITNA?'), fold('bakki kitna'))
  assert.equal(fold('ఎప్పుడు'), fold('eppudu'))
  assert.equal(fold('कब मिलेगा'), 'kaba milega')
})

test('it answers in the buyer\'s language, and two questions at once', async () => {
  assert.equal((await ask('How much is left to pay?')).reply, 'Your balance is {{balance}}.')
  assert.equal((await ask('Kitna baaki hai?')).reply, 'Aapka balance {{balance}} hai.')
  assert.equal((await ask('Inka entha kattali?')).reply, 'Mee balance {{balance}} andi.')
  const both = (await ask('When will it be ready? How much is left to pay?')).reply
  assert.ok(both.includes('{{ready_date}}') && both.includes('{{balance}}') && checkAndFill(both, SCENES.order!).ok, both)
})

test('a saved answer in the buyer\'s language is preferred', async () => {
  const facts = { ...SCENES.order!, answer_timings_te: 'Udayam 11 nundi ratri 8 varaku.' }
  assert.equal((await ask('Shop timings enti?', facts)).reply, '{{answer_timings_te}}')
  assert.equal((await ask('What are your shop timings?', facts)).reply, '{{answer_timings}}')
})

test('other people\'s orders, and a question mixed with a complaint, go to the seller', async () => {
  for (const t of ["Is my sister's blouse ready?", 'Meri behen ka order kab milega?', 'Maa akka blouse eppudu istaru?', 'How much is left to pay? The neck is too deep', 'Change the colour please'])
    assert.equal((await ask(t)).action, 'seller', t)
  assert.equal((await ask('Eppudu istaru akka?')).action, 'reply', '"akka" at the end is only a polite word')
})

test('thanks, ok and a thumbs up need no reply', async () => {
  for (const t of ['Thank you', 'ok', '👍', 'Sare andi']) assert.equal((await ask(t)).action, 'nothing', t)
})

test('every reply passes the safety checks', async () => {
  const facts = { ...SCENES.order!, ...SCENES.quote! }
  for (const t of ['Total amount?', 'What did I order?', 'How much advance to book?', 'Till when is this price valid?', 'Hello', 'Namaste', 'Namaskaram andi', 'Mee shop ekkada?', 'Aap kahan ho?', 'advance mil gaya kya', 'Total kitna hai?', 'motham entha avuthundi', 'Order ka status kya hai', 'naa order status enti']) {
    const a = await ask(t, facts)
    assert.equal(a.action, 'reply', t)
    assert.ok(checkAndFill(a.reply, facts).ok, `${t} -> ${a.reply}`)
  }
})

test('small talk around a question does not stop the reply, but a complaint does', async () => {
  assert.equal((await ask('Could you tell me the remaining amount? I want to avoid any surprises.')).reply, 'Your balance is {{balance}}.')
  assert.equal((await ask("Ma'am, stitching ka progress kya hai aur kab ready hogi?")).note, 'ready')
  assert.equal((await ask('Good evening andi. Inka entha ivvali? Tondara emi ledu')).note, 'balance')
  for (const t of ['I am planning my week. It has a hole', 'Kab ready hoga? Silai khul gayi hai', 'I just got back from office', 'Hope you are well. Can you reduce the price a little?'])
    assert.equal((await ask(t)).action, 'seller', t)
})
