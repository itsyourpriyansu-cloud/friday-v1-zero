import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fold } from '../src/modules/ai/text.ts'
import { FIELDS, named } from '../src/modules/ai/listings.ts'
import { REPLIES, topics } from '../src/modules/ai/topics.ts'
import { checkAndFill } from '../src/modules/ai/checks.ts'
import { ANSWERS, ITEMS, OTHER_SHOPS } from '../db/demo.ts'
import { SHOP_TYPES, stage } from '../src/shop-types.ts'
import { LISTINGS, SCENES, shopOf } from './scenes.ts'

const ask = (unanswered: string, facts = SCENES.order!) => topics({ shop: 'boutique', lastSeq: 1, factsRev: 0, history: [], unanswered, facts })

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

test('each shop type answers from its own details, in its own words', async () => {
  const filled = async (shop: string, text: string) => { const r = checkAndFill((await ask(text, SCENES[shop]!)).reply, SCENES[shop]!); return r.ok ? r.body : r.reason }
  assert.match(await filled('bakery', 'Is my cake ready?'), /being baked.*24 January/)
  assert.match(await filled('bakery', 'Is it eggless?'), /eggless/)
  assert.match(await filled('salon', 'When is my appointment?'), /24 January, 3:30 pm/)
  assert.match(await filled('services', 'When will I get my logo?'), /being worked on/)
  assert.equal(stage('boutique', 'in_progress').order_status, 'being stitched')
  assert.equal(stage('salon', 'cancelled').order_status, 'cancelled', 'shared stages still work')
})

test('allergy and health questions always go to the seller', async () => {
  const { sellerOnly } = await import('../src/modules/ai/checks.ts')
  for (const t of ['My son is allergic to nuts', 'Is it gluten free?', 'Is it fine for a diabetic person?', 'My skin is burning after the facial', 'I am pregnant, is it safe?']) assert.ok(sellerOnly(t), t)
  for (const t of ['Is it eggless?', 'How many people can eat 1 kg?', 'Do you make doughnuts?']) assert.ok(!sellerOnly(t), t)
})

test('hello beside a question it cannot read is not answered with only hello', async () => {
  assert.equal((await ask('Hello')).action, 'reply')
  assert.equal((await ask('Hello! Please write our wedding hashtag in gold')).action, 'seller')
  assert.equal((await ask("Is Divya's lehenga ready?")).action, 'seller', 'a named person\'s order is private')
})

test('demo shops give every detail their shop type asks for', () => {
  const same = (given: object, wanted: object, what: string) => assert.deepEqual(Object.keys(given).filter(k => !/_(hi|te)$/.test(k)).sort(), Object.keys(wanted).sort(), what)
  same(ANSWERS, SHOP_TYPES.boutique!.answers, 'boutique answers')
  for (const i of ITEMS) same(i.details, SHOP_TYPES.boutique!.item, i.title)
  for (const s of OTHER_SHOPS) {
    // A seller may add their own beside these, such as gift_wrapping or battery_life.
    const asked = (given: object, wanted: object) => Object.fromEntries(Object.entries(given).filter(([k]) => k in wanted))
    same(asked(s.answers, SHOP_TYPES[s.type]!.answers), SHOP_TYPES[s.type]!.answers, s.name)
    for (const i of s.items) { same(asked(i.details, SHOP_TYPES[s.type]!.item), SHOP_TYPES[s.type]!.item, i.title); if (i.order) same(i.order, SHOP_TYPES[s.type]!.order, i.title) }
  }
})

const chat = async (shop: string, ...lines: string[]) => {           // buyer, seller, buyer...
  const history = lines.map((text, i) => ({ sender: i % 2 ? 'seller' as const : 'buyer' as const, text })), facts = SCENES[shop]!
  const a = await topics({ shop: shopOf(shop), lastSeq: lines.length, factsRev: 0, history, unanswered: lines.at(-1)!, facts, listings: LISTINGS[shop] ?? [] }), r = checkAndFill(a.reply, { ...facts, ...a.facts })
  return a.action !== 'reply' ? a.action : r.ok ? r.body : r.reason
}

test('answers come from the listing of the item that was named', async () => {
  assert.match(await chat('bakery', 'How much is the butterscotch cake?'), /₹1,200 for 1 kg/)
  assert.match(await chat('salon', 'How long does the pedicure take?'), /60 minutes/)
  assert.match(await chat('bakery', 'How much are the brownies?', 'Fudge brownies are ₹540.', 'Do they have nuts?'), /Fudge brownies.*walnut/, '"they" is the item talked about')
  assert.equal(await chat('bakery', 'What is the price of a 5 kg butterscotch cake?'), 'UNKNOWN_FACT', 'a size that is not sold')
  assert.equal(await chat('bakery', 'How much for a chocolate cake with a fondant unicorn?'), 'UNKNOWN_FACT', 'extra work needs a quote')
  assert.equal(named('Is my cake ready?', LISTINGS.bakery!), undefined, '"cake" fits many items')
  assert.equal(named('butterscoch', LISTINGS.bakery!)?.title, 'Butterscotch cake', 'one missing letter')
})

test('a custom order in every type of shop is answered from the agreement, never from an item on the page', async () => {
  for (const [shop, custom] of Object.entries({ full: 'Wedding blouse', bakery: 'Unicorn cake', salon: 'Festival nails', services: 'Bakery logo', electronics: 'Gaming earbuds', general: 'Garden vase' })) {
    const facts = { ...SCENES[shop]!, item: custom, order_summary: custom }, page = LISTINGS[shop]!, theirs = { title: custom, about: 'As we agreed', fromPaise: null, prices: [], details: {}, custom: true }, word = custom.split(' ')[1]!
    const ask = async (unanswered: string) => {
      const a = await topics({ shop: shopOf(shop), lastSeq: 1, factsRev: 0, history: [{ sender: 'buyer', text: unanswered }], unanswered, facts, listings: [...page, theirs] }), r = checkAndFill(a.reply, { ...facts, ...a.facts })
      return a.action === 'reply' && r.ok ? r.body : 'seller'
    }
    assert.equal(await ask('What all is included?'), `${custom}: As we agreed.`)
    for (const q of [`What is included in my ${word}?`, `What is my ${word} made of?`, `What work is on my ${word}?`, `Is my ${word} eggless?`, `How many people does my ${word} serve?`, `Which colours does my ${word} have?`, `What warranty does my ${word} have?`, `Which files do I get with my ${word}?`, `How much is a ${word}?`]) {
      const said = await ask(q); assert.ok(!page.some(l => said.includes(l.title)), `${shop}, ${q}: ${said}`)
    }
  }
})

test('the same question twice is not answered with the same sentence, and names are used once', async () => {
  const first = await chat('bakery', 'Hi, how much is left to pay?'), second = await chat('bakery', 'Hi, how much is left to pay?', first, 'Hi, how much is left to pay?')
  assert.match(first, /^Hi Divya! /); assert.notEqual(first, second); assert.ok(second.includes('₹1,600') && !second.includes('Divya'))
  const welcome = await chat('bakery', 'Thank you')
  assert.match(welcome, /Divya/)
  assert.equal(await chat('bakery', 'Thank you', welcome, 'Thank you so much'), 'nothing', 'no endless thanking')
})

test('every way of saying it passes the safety checks', () => {
  const ours = [...Object.entries(REPLIES), ...Object.entries(FIELDS).map(([topic, f]) => [topic, [f.lines]] as const)]
  for (const [topic, sets] of ours) for (const set of sets) for (const [language, lines] of Object.entries(set)) for (const l of lines) {
    const facts = Object.fromEntries([...l.matchAll(/\{\{(\w+)\}\}/g)].map(m => [m[1]!, 'x']))
    assert.ok(checkAndFill(l, facts).ok, `${topic} ${language}: ${l} -> ${JSON.stringify(checkAndFill(l, facts))}`)
  }
})

test('a follow-up continues the question before it, and the newest words win', async () => {
  const say = async (unanswered: string, history: ['buyer' | 'seller', string][] = [], language = '') => {
    const lines = [...history, ...unanswered.split('\n').map(t => ['buyer', t] as ['buyer', string])].map(([sender, text]) => ({ sender, text }))
    const a = await topics({ shop: 'bakery', lastSeq: 2, factsRev: 0, history: lines, unanswered, facts: { store_name: 'Crumb', buyer_name: 'Divya' }, listings: LISTINGS.bakery! })
    if (a.action !== 'reply') return a.action
    const c = checkAndFill(a.reply, { ...a.facts })
    return c.ok ? c.body : c.reason + language
  }
  const asked: ['buyer' | 'seller', string][] = [['buyer', 'How much is the butterscotch cake?'], ['seller', 'Butterscotch cake is ₹650 for 500 g, ₹1,200 for 1 kg, ₹2,300 for 2 kg.']]
  for (const t of ['And the pineapple one?', 'what about pineapple cake', 'pineapple?', 'aur pineapple wala?']) assert.match(await say(t, asked), /Pineapple cake.*₹600 for 500 g/, t)
  const two: typeof asked = [...asked, ['buyer', 'and the pineapple cake?'], ['seller', 'Pineapple cake is ₹600 for 500 g, ₹1,100 for 1 kg.']]
  assert.match(await say('And the other one?', two), /Butterscotch/, 'the one we did not just speak about')
  assert.equal(await say('And the other one?', asked), 'seller', 'nobody knows which one')
  assert.match(await say('How many people does the butterscotch cake serve?\nand pineapple?'), /Butterscotch.*Pineapple/s, 'two items, two answers')
  const fixed = await say('How much is the butterscotch cake?\nsorry, I meant pineapple')
  assert.ok(/Pineapple/.test(fixed) && !/Butterscotch/.test(fixed), fixed)
  // The newest question decides, not an older one about something else.
  assert.match(await say('and pineapple?', [['buyer', 'How much is the butterscotch cake?'], ['seller', 'x'], ['buyer', 'Is the butterscotch cake eggless?'], ['seller', 'Butterscotch cake is eggless.']]), /Pineapple cake is eggless/)
  // A complaint that names an item is not a follow-up.
  for (const t of ['And the pineapple one was sour', 'pineapple cake was bad']) assert.equal(await say(t, asked), 'seller', t)
})
