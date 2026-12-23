# 00. Where we are

**Read this first.** It is updated each time a task is finished. The plan behind it is in [10](10-ai-and-backend-first.md). Your choices are in [07](07-your-decisions.md).

Last updated: 23 December 2026

## Now

| Stage | What | State |
|---|---|---|
| A | Database, demo data | Done |
| B | Live chat, server, worker, tests | Done |
| C | Big open AI connected and scored | Done. 48% on the exam, not good enough |
| **D** | **Our own trained AI** | **Built, version 3: all four shop types, reads every listing, replies are approved in bulk. Scores are in [17](17-the-backbone.md#7-results). Waiting for you to try it and check the wording** |
| **D2** | **Seller's assistant, permissions, stock, WhatsApp alerts, AI report** | **Built and tested with a pretend WhatsApp. What is good and what is weak: [18](18-architecture-and-audit.md)** |
| E | Final report against every target | Next, together with F |
| **F** | **Orders backend: login, items, quotes, orders, payment, handover** | **Not started. My suggestion for what comes next** |
| G | Code the boutique screens, phone and laptop | After F |
| H | Show it to 20 sellers | After G |
| I | Go live: AWS, Cashfree, WhatsApp, admin, legal pages, security check | Only if 5 of the 20 pay |

## Is the backend ready?

Checked against the code on 23 December 2026. **The AI and chat half is ready to test. The buying and selling half is not built.** The orders you see in the demo are made by a script. No buyer can place one.

| Part | Database rules | Code that uses them |
|---|---|---|
| Live chat, buyer replies by the AI, bulk approval | Done | **Done** |
| Seller's assistant, permissions, history, undo | Done | **Done** |
| WhatsApp alert to the buyer, two kinds | Done | Done with a pretend WhatsApp |
| Keeping shops apart | Done | **Done** |
| Seller login and joining | Tables only | **Missing.** The demo has a ready-made login |
| Adding items, photos, free dates | Done | Partly. Items, prices and stock by chat. No photos or dates |
| Public shop page data | Tables only | **Missing** |
| Quote: ask, send, accept, 48-hour end | Done | **Missing** |
| Order, holding the date, freeing unpaid dates | Done and tested | **Missing** |
| Payment, late payment, refunds | Done and tested | **Missing.** No Cashfree code |
| Order steps, cash, fabric | Done | Partly, by chat. Confirming measurements is missing |
| Balance, pickup code, address, cancel, price change | Done and tested | **Missing** |
| Telling the **seller** about a new message or order | | **Missing.** Only an open screen shows it |
| Other WhatsApp messages, email, permission code | Tables only | **Missing** |
| Reviews, coupons, drops, time slots for salons | Done | **Missing.** Later releases |
| Your admin: approve, suspend, stuck refunds | Tables only | **Missing.** Only `npm run ai:report` |
| AWS, backups, alarms, deploy | | **Missing** |

None of the 23 addresses planned in [04, section 4](04-low-level-design.md#4-api) exists yet. The assistant already does small parts of three of them.

## Stage F, in order

Boutique first. Each step ends with its own tests, then you try it.

| Step | What gets built | Done when |
|---|---|---|
| F1 | Seller login by email code, joining, items, photos, daily limits | A new boutique can be made from nothing, without the demo script |
| F2 | Shop page data, quote request with measurements, seller sends a quote, buyer accepts | Ananya's request becomes an accepted quote |
| F3 | Order and **pretend payment**: hold the date for 5 minutes, pay, fail, pay late, pay twice, refund | 40 buyers fight for 10 places through the real server, and nobody gets an 11th |
| F4 | Steps, trial, balance, cash, price change, cancel, 4-digit code, address after payment | One order goes from request to handover |
| F5 | Updates list, seller alerts, reminders, timed jobs with retry | A failed message tries again, and none is sent twice |
| F6 | The AI on orders made this way, attacks between shops on every address, stage E report | All tests pass. **You say yes, then screens** |

The real Cashfree replaces the pretend payment later, in one file. It waits for your Udyam certificate.


## Finished

| Date | Task | Where |
|---|---|---|
| 23 Dec | Business, design and AWS plan | [Files 01 to 09](README.md) |
| 23 Dec | Database, live chat, pretend AI, tests | [11](11-how-the-code-works.md) |
| 23 Dec | 200 locked exam questions, 36 practice questions, 33 awkward messages | `test/` |
| 23 Dec | Real AI on your PC, instructions improved three times | [12](12-ai-limits-and-edge-cases.md) |
| 23 Dec | Old drafts are removed when the seller changes something | [12, section 2](12-ai-limits-and-edge-cases.md#2-when-the-seller-changes-something) |
| 23 Dec | `npm run try`, to test the AI in your own words | [11](11-how-the-code-works.md#try-the-ai-yourself) |
| 23 Dec | 46 AI screens designed, phone and laptop | [13](13-ai-screens.md) |
| 23 Dec | Our own model trained in English, Hindi and Telugu, and switched on in the demo | [14](14-ai-training-and-vendor-data.md) |
| 23 Dec | List of what a seller must provide | [14, section 5](14-ai-training-and-vendor-data.md#5-what-a-seller-must-give-us) |
| 23 Dec | Seller's AI dashboard, setup, teaching and permission: 40 screens in canvas 13 | [13](13-ai-screens.md#canvas-13-the-sellers-ai-dashboard) |
| 23 Dec | Plan for learning from real chats, and an overfitting check | [15](15-how-the-ai-learns.md) |
| 23 Dec | Demo shops for bakery, salon and services, with every detail each type needs | [17, section 2](17-the-backbone.md#2-what-each-type-of-shop-fills-in) |
| 23 Dec | AI version 3: answers from every listing and from the buyer's own order, with varied wording | [17](17-the-backbone.md) |
| 23 Dec | Replies prepare themselves. The seller approves many at once | [17, section 5](17-the-backbone.md#5-the-sellers-inbox) |
| 23 Dec | 414 test messages, tested with one command | [16](16-test-messages.md) |
| 23 Dec | Limit of 20 buyer messages a minute. The server refuses to start if shops are not kept apart | [17, section 3](17-the-backbone.md#3-what-a-buyer-can-ask-about-themselves) |
| 23 Dec | Inbox and founder control: 23 phone and 23 laptop screens, in canvas 14 | [13](13-ai-screens.md#canvas-14-the-inbox-and-your-controls) |
| 23 Dec | Seller's assistant: today's tasks, questions, and changes with a yes, undo and history | [18, section 6](18-architecture-and-audit.md#6-what-the-seller-can-say) |
| 23 Dec | Owner and helper permissions, stock counts, follow-up questions | [18, section 5](18-architecture-and-audit.md#5-who-may-do-what) |
| 23 Dec | WhatsApp alert with a link to the same chat, tested without Meta | [09](09-whatsapp-and-alerts.md#built-so-far) |
| 23 Dec | `npm run ai:report`: AI results for every shop type | [11](11-how-the-code-works.md) |
| 23 Dec | One single plan for version 1 | [07](07-your-decisions.md) |
| 23 Dec | Honest check of the whole AI system, with costs and the graphics-card plan | [18](18-architecture-and-audit.md) |
| 23 Dec | Seller's assistant: 29 phone and 27 laptop screens, in canvas 15 | [13](13-ai-screens.md#canvas-15-the-sellers-assistant) |
| 23 Dec | AI version 2: understands chatty messages | [15, section 6](15-how-the-ai-learns.md#what-we-did-about-it-version-2) |

## Waiting for you

- [ ] Say yes or no to keeping cleaned questions for 12 months, for learning only ([15](15-how-the-ai-learns.md#3-what-to-save-from-each-real-chat))
- [ ] Decide: only our own model for version 1, or a small paid helper for messages it does not understand ([18, section 10](18-architecture-and-audit.md#10-what-it-costs))
- [ ] Try the seller's assistant: `npm run demo`, then ask "What are my tasks today?"
- [ ] Open a Meta business account, so WhatsApp can be tested for real ([09](09-whatsapp-and-alerts.md#6-setting-it-up))
- [ ] Try the AI with `npm run try` and mark each draft good or bad
- [ ] Collect about 100 real buyer questions, with permission and without names or numbers
- [ ] Check the Telugu and Hindi replies in `src/modules/ai/topics.ts`
- [x] Decide if drafts should be ready before the seller asks: yes, approved in bulk
- [ ] Udyam registration, and the Cashfree account after it
- [ ] Ask a lawyer about keeping the advance, and an accountant about GST and section 194-O
- [ ] Call five boutiques and note the real questions their buyers ask

## Found on the way, to build later

| What | When |
|---|---|
| Warn the seller when a buyer was already told an old ready date | With order screens |
| Warn when the same order is edited in two tabs | With order screens |
| The inbox page, with groups by kind of question | With the chat screen |
| Pages for the assistant, change history and team | With the chat screen |
| An outside security check | Before real buyers |
| Pages for the on and off switches, per shop and for everyone, and alerts | Before real sellers get AI |
| Admin pages for the AI: results and reports | Before real sellers get AI |
| The seller's AI dashboard, and the learning parts listed in [15](15-how-the-ai-learns.md#8-to-build-before-the-first-real-training) | Before real sellers get AI |

## Next for the AI

Services questions, the weakest shop type. Then real buyer messages, above all in Hindi and Telugu, which no one else has tested yet. Then messages that mix a question with a complaint. See [15, section 6](15-how-the-ai-learns.md#6-did-it-overfit).

## Rules for staying on track

1. One stage at a time. A stage ends only when its tests pass and you have tried it.
2. A new idea goes in the list above, not into the current work.
3. Every finished task gets one line here, in the same commit.
4. The exam questions stay locked.
