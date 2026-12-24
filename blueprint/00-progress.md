# 00. Where we are

**Read this first.** It is updated each time a task is finished. The plan behind it is in [10](10-ai-and-backend-first.md). Your choices are in [07](07-your-decisions.md).

Last updated: 24 December 2026

## Now

| Stage | What | State |
|---|---|---|
| A | Database, demo data | Done |
| B | Live chat, server, worker, tests | Done |
| C | Big open AI connected and scored | Done. 48% on the exam, not good enough |
| **D** | **Our own trained AI** | **Built, version 4: every kind of shop, electronics included. Scores are in [19](19-layers-and-shop-types.md#5-the-weak-ai-what-was-wrong-and-the-fix). Waiting for you to try it and check the wording** |
| **D2** | **Seller's assistant, permissions, stock, WhatsApp alerts, AI report** | **Built and tested with a pretend WhatsApp. What is good and what is weak: [18](18-architecture-and-audit.md)** |
| **F** | **Orders backend: login, items, quotes, orders, payment, handover** | **Built and tested for all six shop types, with a pretend bank and a pretend WhatsApp** |
| **E** | **Your own test of everything** | **Now, on the real screens. Follow [20-test-guide.md](20-test-guide.md), then tell me what failed** |
| **G** | **The real screens, phone and laptop, for every shop type, and one inbox with pretend channels** | **Built. I walked them myself. Now they need your eyes** |
| H | Show it to 20 sellers | After G |
| I | Go live: AWS, Cashfree, WhatsApp, admin, legal pages, security check | Only if 5 of the 20 pay |

## Is the backend ready?

Checked against the code on 24 December 2026. **Yes, ready for you to test on this PC. Not ready for real buyers.**

| Part | State |
|---|---|
| Live chat, AI replies, bulk approval, seller's assistant | Done |
| Sign in with a phone number and code | Done. The code shows in the terminal and on the pretend WhatsApp |
| Opening a shop, items, photos, free dates, limits, helpers | Done |
| Asking a price, sending it, a simpler version, 48-hour end | Done |
| Order, holding the date for 5 minutes, paying, failing, paying late or twice, refund | Done with a pretend bank |
| Own UPI: buyer says paid, seller checks the bank | Done |
| Sizes, own cloth, trial, files, rounds of changes, courier, 4-digit code | Done |
| Cancel, price change, review, lost link, address only after paying | Done |
| Reminders and timed jobs, each tried again if it fails | Done |
| Your desk: approve shops, stuck refunds, unlock a code, hide a review | Done. A shop can be stopped and brought back |
| Drops, coupons, email and phone alerts, WhatsApp buttons, Google login | **Missing** |
| Real Cashfree, real WhatsApp | **Missing.** Waits for your Udyam certificate and Meta account |
| AWS, backups, alarms, outside security check | **Missing** |
| The real screens for buyer, seller and you | Done in English ([list](21-one-inbox-and-order-engine.md#the-screens)) |
| Instagram, Facebook and WhatsApp in one inbox | Done with pretend channels. The Connect button is built. Your own real accounts can connect when you have the keys ([steps](../sops/08-test-with-real-accounts.md)). Other sellers' accounts wait for Meta's approval |
| Ordinary links on the shop page, such as YouTube | Built on 24 December 2026: up to 10 links, under More, Links. https only |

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
| 24 Dec | Buying and selling, from opening a shop to a review, in all six shop types | [19](19-layers-and-shop-types.md) |
| 24 Dec | A shop type is a set of rules. Electronics and "any other shop" added | [19, section 1](19-layers-and-shop-types.md#1-a-type-is-a-set-of-rules) |
| 24 Dec | AI version 4, trained for each type. Sellers can add their own details | [19, section 5](19-layers-and-shop-types.md#5-the-weak-ai-what-was-wrong-and-the-fix) |
| 24 Dec | One page to try everything by hand, and a test guide | [20](20-test-guide.md) |
| 24 Dec | Plan and costs for one inbox: Instagram, Facebook, WhatsApp, comments | [21](21-one-inbox-and-order-engine.md) |
| 24 Dec | One inbox on this PC, comment to paid order, with pretend channels | [21](21-one-inbox-and-order-engine.md) |
| 24 Dec | All buyer, seller and admin screens. The seller's Home is a task list | [21, section 9](21-one-inbox-and-order-engine.md#9-the-flow-from-photo-to-pickup) |
| 24 Dec | Creator tools sorted by who needs them | [22](22-creator-tools.md) |
| 24 Dec | Linktree, its customers, Indian rivals and our free plan | [23](23-linktree-and-free-plan.md) |
| 24 Dec | Voice assistant: needed or not, Amazon or open source, and the cost | [24](24-voice-assistant.md) |
| 24 Dec | Your screen plan checked, real bugs fixed, and private numbers on how the screens feel | [25](25-screen-check-and-numbers.md) |
| 24 Dec | The AI answers about a custom order from what you agreed in the quote, never from the item on the page that sounds nearest | [12, section 2](12-ai-limits-and-edge-cases.md#when-a-buyer-asks-about-their-own-order) |
| 24 Dec | An off switch for written replies, for one shop or all, and a page of replies marked as wrong | [17, section 6](17-the-backbone.md#6-how-you-control-it-as-the-founder) |
| 24 Dec | A seller can move an order's date and the buyer is told. Two tabs can no longer save over each other | [12, section 2](12-ai-limits-and-edge-cases.md#2-when-the-seller-changes-something) |
| 24 Dec | A switch for where replies go: Automatic, always Instagram, or only in the app. Every state has a screen | [21, section 10](21-one-inbox-and-order-engine.md#10-where-every-message-goes) |
| 24 Dec | A review file for an ML engineer. New check: on hidden practice messages the model is right 76 in 100, not 90 | [26](26-ml-review.md#6-results) |
| 24 Dec | The font of the design system, Manrope, and text size 17 on every screen | [25](25-screen-check-and-numbers.md#the-design-system) |
| 24 Dec | Second screen plan checked: honest refund words, no double orders after a crash, choosing a person at a salon | [25](25-screen-check-and-numbers.md#the-second-plan-v20) |
| 24 Dec | Honest check of rivals, moat and business risks | [02](02-market-moat-money.md#moat-the-honest-version) |
| 24 Dec | Repo management & SOP system: `AGENTS.md`, `CLAUDE.md`, `MODEL_CARD.md`, 7 SOPs (dev, AI, design files, ops, GitHub), 5 ADRs, quarantined `docs/archive/`, and GitHub CI | [sops/](../sops/README.md) |
| 24 Dec | Your own WhatsApp, Facebook and Instagram can connect. Tested with a stand-in for Meta, not yet with a real account | [SOP-08](../sops/08-test-with-real-accounts.md) |
| 24 Dec | Plan for connecting other sellers' accounts, with 17 issues and answers | [27](27-connecting-accounts.md) |
| 24 Dec | The Connect button, a locked key for each shop, and issues 7 to 17. Tested with a stand-in for Meta, no real account yet | [27, section 7](27-connecting-accounts.md#7-the-issues-and-the-answer-to-each) |
| 23 Dec | AI version 2: understands chatty messages | [15, section 6](15-how-the-ai-learns.md#what-we-did-about-it-version-2) |

## Waiting for you

- [ ] Send [26](26-ml-review.md) to your ML engineer friend, and bring me what she finds
- [ ] Say yes or no to keeping cleaned questions for 12 months, for learning only ([15](15-how-the-ai-learns.md#3-what-to-save-from-each-real-chat))
- [ ] Decide: only our own model for version 1, or a small paid helper for messages it does not understand ([18, section 10](18-architecture-and-audit.md#10-what-it-costs))
- [x] Decide: add ordinary links to the shop page next, so a seller can leave Linktree: yes, built ([23](23-linktree-and-free-plan.md#how-to-win-step-by-step))
- [ ] **Do the 12 tests in [20-test-guide.md](20-test-guide.md) and send me the results**
- [ ] **Talk to 10 sellers before the live version.** Why: [02](02-market-moat-money.md#what-to-fix-in-the-business-most-urgent-first)
- [ ] Decide: sell to one kind of shop first, or all six at once
- [x] Build the pretend version of the one inbox: yes, built
- [ ] Make the GitHub project private
- [ ] Try the seller's assistant: `npm run demo`, then ask "What are my tasks today?"
- [ ] Create the accounts in [21, section 10](21-one-inbox-and-order-engine.md#what-you-create-for-the-real-version), in that order
- [ ] Open a Meta business account, so WhatsApp can be tested for real ([09](09-whatsapp-and-alerts.md#6-setting-it-up))
- [ ] Collect about 100 real buyer questions from different kinds of shops, with permission and without names or numbers
- [ ] Check the Telugu and Hindi replies in `src/modules/ai/topics.ts`
- [x] Decide if drafts should be ready before the seller asks: yes, approved in bulk
- [ ] Udyam registration, and the Cashfree account after it
- [ ] Ask a lawyer about keeping the advance, and an accountant about GST and section 194-O
- [ ] Call five sellers of different kinds and note the real questions their buyers ask

## Found on the way, to build later

| What | When |
|---|---|
| The seller sends a photo from our chat | With real Instagram |
| Smaller copies of photos, so the shop page loads fast | With AWS |
| Pages for the assistant, change history and team | With the chat screen |
| Terms, privacy, refund and complaint pages, with your real business name | Before Cashfree |
| Dark mode, and one live line for the whole studio | After 20 sellers |
| An outside security check | Before real buyers |
| Alerts for you: waiting too long, many edits, AWS bill | Before real sellers get AI |
| The seller's AI dashboard, and the learning parts listed in [15](15-how-the-ai-learns.md#8-to-build-before-the-first-real-training) | Before real sellers get AI |

## Next for the AI

Real buyer messages from every kind of shop, above all in Hindi and Telugu, which no one else has tested yet. Then messages that mix a question with a complaint. See [15, section 6](15-how-the-ai-learns.md#6-did-it-overfit).

## Rules for staying on track

1. One stage at a time. A stage ends only when its tests pass and you have tried it.
2. A new idea goes in the list above, not into the current work.
3. Every finished task gets one line here, in the same commit.
4. The exam questions stay locked.
