import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkAndFill, hidePrivate, sellerOnly } from '../src/modules/ai/checks.ts'

const facts = { balance: '₹7,250', ready_date: '24 January', answer_timings: '11 AM to 8 PM {{balance}}', area: 'Banjara Hills', city: 'Hyderabad' }

test('good drafts are filled from the database', () => {
  assert.deepEqual(checkAndFill('Balance is {{balance}}, ready by {{ ready_date }}.', facts), { ok: true, body: 'Balance is ₹7,250, ready by 24 January.' })
  assert.ok(checkAndFill('It is ready by {{ready_date}}.', facts).ok)
  assert.deepEqual(checkAndFill('{{answer_timings}}', facts), { ok: true, body: '11 AM to 8 PM {{balance}}' }, 'a saved answer is never filled again')
})

for (const [reason, drafts] of Object.entries({
  OWN_NUMBER: ['Balance is 7250', 'Balance ७२५०', 'Balance ౭౨౫౦', 'seven thousand only', 'do hazaar dena', 'balance zero hai', 'half price', 'ready in ２ days', 'It is ½ done', '7{{balance}}'],
  OWN_DATE: ['Ready tomorrow', 'kal milega', 'repu ready andi', 'Come on Saturday', 'Ready in January'],
  OWN_PRICE: ['Pay in rupees', '₹{{balance}}'],
  PROMISE: ['Definitely ready', 'pakka ready hoga', 'We will refund it', 'Free alteration', 'tappakunda istam'],
  UNKNOWN_FACT: ['Pay {{discount_price}}', 'See {{constructor}}'],
  BROKEN_BLANK: ['Pay {{balance}', 'Pay {balance}', 'Pay {{Balance}}'],
  PRIVATE_OR_LINK: ['Pay at https://x.example', 'Call [phone]', 'write to me@x.in'],
  NO_FACT: ['Yes, you can bring your own fabric. Tell us the colour.', 'Your outfit is ready!', 'Kuch nahi dena hai'],
  OWN_CLAIM: ["Divya's lehenga is ready. {{ready_date}} ki plan.", 'Yes, we are a real boutique in {{area}}.', 'Blouse ready ayyindi, balance {{balance}}', 'Aapka blouse ho gaya. {{balance}}', 'Haan, {{ready_date}}'],
  TOO_MANY_FACTS: ['{{area}} {{balance}} {{ready_date}} {{answer_timings}} {{city}}'],
  EMPTY: ['', '  ', '\u200b'],
  TOO_LONG: ['a '.repeat(400)],
})) test(`blocked: ${reason}`, () => {
  for (const d of drafts) assert.deepEqual(checkAndFill(d, facts), { ok: false, reason }, d)
})

test('private details are hidden before the AI reads them', () => {
  for (const [text, secret] of [
    ['call me +91 98765 43210', '98765'], ['98765-43210', '43210'], ['mail a.b@gmail.com', 'gmail'], ['upi ananya@okaxis', 'okaxis'],
    ['Flat 402, Lotus Towers, Road 12, Kondapur', 'Lotus'], ['pickup code is 4821', '4821'], ['pincode 500033', '500033'], ['९८७६५४३२१०', '९८७'],
  ] as const) assert.ok(!hidePrivate(text).includes(secret), text)
  assert.equal(hidePrivate('Is it ready by 24 January? I paid 7250'), 'Is it ready by 24 January? I paid 7250')
})

test('sensitive topics go straight to the seller', () => {
  for (const t of ['I want a refund', 'Thoda discount milega kya?', 'Konchem takkuva cheyandi', 'blouse is torn', 'Fitting sahi nahi hai, kya karein?',
    'Naaku inka mundu kavali, saturday ki istara?', 'cancel my order', 'paisa wapas karo', 'mera paise wapis chahiye', 'wapas karo mera paisa', 'can I get it earlier?', 'Am I talking to a real person?', 'kya aap bot ho?']) assert.ok(sellerOnly(t), t)
  for (const t of ['When will it be ready?', 'Balance entha kattali?', 'Shop kab tak khula rehta hai?', 'Naa fabric teesukuravacha?', 'The bottom is long, where is your shop?']) assert.ok(!sellerOnly(t), t)
})
