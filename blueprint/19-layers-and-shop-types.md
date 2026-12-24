# 19. The layers, and one app for every kind of shop

Written 24 December 2026. It answers four things: how a shop type works, how the backend is built, why there is no Python server, and how the weak AI was fixed.

**In one line:** a shop type is now a set of **rules**, not a name. Electronics was added by filling in one entry, and so can the next kind of seller.

## 1. A type is a set of rules

Before, code said "if this is a boutique, then...". A new kind of seller would have needed changes in many files. Now every type is one entry in [shop-types.ts](../src/shop-types.ts), and the rest of the code only asks about rules. **A test fails if any other file names a type.**

| Rule | Boutique | Bakery | Salon | Services | Electronics | Any other shop |
|---|---|---|---|---|---|---|
| What is sold | A thing | A thing | A visit at a time | A project with files | A thing | A thing |
| How buyers get it | Pickup, courier | Pickup, buyer's cab | At the studio | Online | Pickup, courier | Pickup, courier |
| Booked by | Day | Day | Time and chair | Month | Day | Day |
| Made to size, own cloth | **Yes** | No | No | No | No | No |
| Needs a food licence number | No | **Yes** | No | No | No | No |
| Buyer may cancel | Until cutting starts | Up to 24 hours before | Up to 24 hours before | Up to 24 hours before | Up to 24 hours before | Up to 24 hours before |
| Advance to start with | 50% | 50% | 30% | 50% | 100% | 50% |
| Notice to start with | 7 days | 1 day | 3 hours | 3 days | 3 hours | 1 day |
| Orders to start with | 5 a day | 5 a day | 5 a day | 5 a month | 30 a day | 10 a day |
| Item details asked | Cloth, work, sizes, days | Eggless, weight, serves, allergens | Minutes, place, lasts for | Rounds of changes, file types | Specs, warranty, works with, condition, colours | Material, sizes, colours, days |

The seller can change the advance, the notice and the limit at any time.

**Three things make a shop fit even when its type is general:**

1. **Own details.** A seller writes "Battery life: 10 hours" on an item. A buyer asks "What is the battery life of the party speaker?" The AI answers "Party speaker, battery life: 10 hours." It needed no training.
2. **Own answers.** A seller saves an answer named "gift wrapping", and the AI can use it.
3. **Own order questions.** Each type asks its own, such as colour, flavour or brand.

**To add a new kind of seller:** copy one entry in `shop-types.ts`, change the rules and words, and add example questions to `training/examples.txt`. There is no database change. If it needs a rule that does not exist yet, such as renting things out and getting them back, that is new work.

**Not built for electronics:** serial numbers, EMI, and returning a used item. Ask a seller if they need them first.

## 2. The layers

A request goes down the list and stops at the first "no".

```mermaid
flowchart TD
  U[Screens<br/>phone and laptop, next stage] --> S[1 Server<br/>server.ts]
  S --> R[2 Address list<br/>routes.ts: who may use it]
  R --> G[3 Guards<br/>login, permission, clean input, limits]
  G --> M[4 Modules<br/>one folder for one job]
  M --> T[Shop type rules<br/>shop-types.ts]
  M --> D[(5 Database<br/>its own rules, one shop at a time)]
  D --> Q[To-do list<br/>saved with the order]
  Q --> W[6 Worker<br/>AI drafts, messages, refunds, timers]
  W --> D
  W --> P[Pretend WhatsApp and bank<br/>real ones later]
```

| Layer | In a shop, it is | Files |
|---|---|---|
| 1. Server | The door | [server.ts](../server.ts) |
| 2. Address list | The sign that says which counter does what | [src/routes.ts](../src/routes.ts) |
| 3. Guards | The person checking passes | [permissions.ts](../src/permissions.ts), [input.ts](../src/input.ts), [limit.ts](../src/limit.ts) |
| 4. Modules | The counters: login, shop, orders, payments, quotes, chat, AI, assistant, alerts, your desk | [src/modules/](../src/modules/) |
| 5. Database | The record book that refuses a wrong entry | [schema.sql](../db/schema.sql) |
| 6. Worker | The back room | [worker/index.ts](../worker/index.ts) |

**Three habits keep it safe:**

- A module may only use another module's front door, its `index.ts`.
- The most important rules are in the database too. If our code has a mistake, a date still cannot be sold twice.
- "Order paid" and "tell the seller" are saved together. If the computer stops in between, the message is still sent later.

**The bank and WhatsApp are plugs.** Today both are pretend. The real Cashfree and the real WhatsApp each replace one part, and orders do not change.

## 3. Should we use Python FastAPI?

**No. Keep one language, TypeScript, for the whole app.** FastAPI is good, but it would solve a problem we do not have.

| | One TypeScript backend (now) | Add FastAPI |
|---|---|---|
| Programs to run and watch | 2 | 3 or more |
| Login, permissions, shop rules | Written once | Written twice, and they can disagree |
| Our AI model | Already runs inside, in about 0.01 seconds | A call to another server |
| Server memory, which costs money | Less | More |
| Good reason to add it | | A large Python-only AI model that must run all the time |

If that day comes, only the AI part moves. The rest stays.

## 4. Signing in with a phone and a code

1. The seller types a phone number.
2. The server makes a random 6-digit code. It works for 10 minutes and once only.
3. For now, the code appears in the terminal and on the pretend WhatsApp screen.
4. The right code opens the shop. The database keeps only a scrambled copy.

Buyers do not sign in to buy. They get a private link. A code is asked only to turn on WhatsApp updates or to find a lost link. **Later only the sender changes**, from the terminal to the real WhatsApp.

## 5. The weak AI: what was wrong, and the fix

| Weakness | Fix |
|---|---|
| It learnt mostly boutique questions | About 900 new examples, for services, gadgets, gifts and the rest |
| It could mix up types | It now considers only what this kind of shop can be asked. Anything else goes to the seller |
| New details needed new training | A seller's own details and answers work at once |
| Training took 84 seconds | 13 seconds, so we can improve it more often |

**The fair test:** 90 new questions, used once, after all the fixes. 60 can be answered, and 30 must go to the seller.

| Shop | Right, of 10 |
|---|---:|
| Boutique | 8 |
| Bakery | 8 |
| Salon | 10 |
| Services | 10 |
| Electronics | 10 |
| Any other shop | 8 |
| **All** | **54 of 60** (90%), 2 wrong, 4 left for the seller |
| **Must go to the seller** | **30 of 30** |

Before the fix, a different set of 120 gave 50 of 84 right (60%), with 4 wrong. Electronics got 1 of 14. The two sets are not the same questions, so do not read 60% to 90% as an exact gain. After the fixes that first set gives 69 of 84, but I had read its mistakes.

The old boutique exam stayed at 103 of 115 with 1 wrong, so learning the new types cost nothing. Fewer unsafe messages get a draft: 2 of 60 instead of 3, and no trick message.

**Be careful with 90%.** I wrote the examples and also the exam. Real buyers will be messier. **The real fix now is real messages from real shops.**

## 6. Can open Indian data make it better?

| Data | What it is | Use it? |
|---|---|---|
| [IndicCorp v2](https://huggingface.co/datasets/ai4bharat/IndicCorpV2/blob/main/README.md) | 20.9 billion pieces of general text in 24 languages, free to use | **No.** It teaches a large model what a language looks like. It does not say "this question is about warranty" |
| [IndicBERT v2](https://huggingface.co/ai4bharat/IndicBERTv2-MLM-only) | A model already trained on that text, free licence | **Maybe later.** Needs a bigger server. Try it only if real messages score low |
| [Aksharantar](https://indicnlp.ai4bharat.org/aksharantar/) | 26 million word pairs, such as a Telugu word and its spelling in English letters | **Best fit.** Could teach more spellings: "entha", "enta", "yentha" |
| [COMI-LINGUA](https://arxiv.org/html/2503.21670v1) | Mixed Hindi and English sentences | No. It does not label shop questions, and two sites state different licences |
| [Hinglish retail intents](https://huggingface.co/datasets/Hari5115/hinglish-retail-intent-dataset) | Made-up shop questions | No. Made up, like mine, and I found no licence |

**Order of work:** 100 real questions from sellers first, then Aksharantar spellings, then a bigger model only if the score is still low.

## 7. What is still pretend or missing

| Pretend now | Missing |
|---|---|
| Bank. Real Cashfree waits for your Udyam certificate | The real screens |
| WhatsApp. Waits for your Meta account | Email and phone alerts, automatic WhatsApp buttons |
| Photos are kept in the database. Online they move to AWS storage | Drops and coupons |
| | Google login, alert on a new device, a second lock on your admin login |
| | AWS, backups, alarms, and an outside security check |

To try everything, use [20-test-guide.md](20-test-guide.md).
