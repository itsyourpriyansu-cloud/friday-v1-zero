# TheZeroApp blueprint: start here

Written 23 December 2026. This folder is the current plan. Where it disagrees with an older file in this project, this folder wins. The older files are unchanged and still hold the screen details.

## What we are building, in plain words

Instagram sellers (home bakers, boutiques, salons, freelancers, gadget shops and more) run their business inside DMs. They answer "price?" all day, chase payment screenshots, double-book dates and give strangers their home address.

TheZeroApp gives each seller one link for their bio. Buyers see prices and free dates, pay an advance, and get the pickup address only after paying. The seller sees one clean list of what to make and when.

You earn a monthly subscription. You never touch the buyer's money.

## Read in this order

| File | What it answers |
|---|---|
| [00-progress.md](00-progress.md) | **Where we are now**, what the backend can and cannot do, the next stages, and what waits for you |
| [01-corrections.md](01-corrections.md) | What was wrong or risky in the old plan, and the fix |
| [02-market-moat-money.md](02-market-moat-money.md) | Who competes, why you could win, how you earn |
| [03-high-level-design.md](03-high-level-design.md) | The system on AWS, its services and the monthly bill |
| [04-low-level-design.md](04-low-level-design.md) | Exact rules, flows, APIs and security for the person writing code |
| [05-build-and-launch-plan.md](05-build-and-launch-plan.md) | Demo, then live product, then launch, with a gate at each step |
| [06-your-next-steps.md](06-your-next-steps.md) | What you do this week: registration, Cashfree, finding sellers |
| [07-your-decisions.md](07-your-decisions.md) | Every choice you made, stage by stage |
| [08-own-ai-model.md](08-own-ai-model.md) | How to make and run your own AI model |
| [09-whatsapp-and-alerts.md](09-whatsapp-and-alerts.md) | Customer messages, automatic replies and how to set up WhatsApp |
| [10-ai-and-backend-first.md](10-ai-and-backend-first.md) | **What happens next:** the AI and backend, built and tested on your PC, with targets |
| [11-how-the-code-works.md](11-how-the-code-works.md) | **Learn the code:** a plain guide, how to run it, and test results |
| [12-ai-limits-and-edge-cases.md](12-ai-limits-and-edge-cases.md) | **Where the AI can go wrong**, its scores, and what happens when a seller edits something |
| [13-ai-screens.md](13-ai-screens.md) | The 188 AI screens added to Brilliant: chat, AI dashboard, inbox, your controls and the seller's assistant |
| [14-ai-training-and-vendor-data.md](14-ai-training-and-vendor-data.md) | **Our own trained AI**, scores by language, and what a seller must provide |
| [15-how-the-ai-learns.md](15-how-the-ai-learns.md) | **How the AI gets better from real chats**, and the overfitting check |
| [16-test-messages.md](16-test-messages.md) | **414 messages to test the AI with**, for every type of shop, and what it answered |
| [17-the-backbone.md](17-the-backbone.md) | **The main idea of the AI:** listings, bulk approval, privacy, cost, and how you control it |
| [18-architecture-and-audit.md](18-architecture-and-audit.md) | **The whole AI system checked honestly:** the seller's assistant, permissions, security, tools chosen, graphics cards, and every cost |
| [19-layers-and-shop-types.md](19-layers-and-shop-types.md) | **One app for every kind of shop:** the rules of each type, the layers, why no FastAPI, and how the AI was fixed |
| [20-test-guide.md](20-test-guide.md) | **Do this next:** 12 tests by hand, on the real screens, the AI test, and what to send back |
| [22-creator-tools.md](22-creator-tools.md) | Which creator tools to build, skip or leave for later, and for whom |
| [23-linktree-and-free-plan.md](23-linktree-and-free-plan.md) | **Linktree and the Indian rivals**, their customers, our free plan, and how to win |
| [24-voice-assistant.md](24-voice-assistant.md) | Is a voice assistant needed, Amazon or open source, and the cost |
| [25-screen-check-and-numbers.md](25-screen-check-and-numbers.md) | Your screen plan checked: what was true, what was wrong, and what we measure |
| [26-ml-review.md](26-ml-review.md) | For an ML engineer: the business, the app, the model, honest scores, and what we want checked |
| [27-connecting-accounts.md](27-connecting-accounts.md) | **How a seller connects Instagram, WhatsApp and Facebook:** the taps, each part of the app, the AI, 17 issues with answers, and the order of work |
| [21-one-inbox-and-order-engine.md](21-one-inbox-and-order-engine.md) | **The flow from photo to pickup, and all screens.** Built with pretend channels: Instagram, Facebook and WhatsApp messages and comments in one inbox, with rules, costs and free projects to learn from |
| [schema.sql](../db/schema.sql) and [schema.check.sql](../db/schema.check.sql) | The database, and the test that proves its rules |

## The six things to know

1. **Buyer money goes straight to the seller's own payment account.** The old plan split payments. RBI allows that only above ₹40 lakh yearly turnover. Cashfree Embedded Payments avoids the problem.
2. **No fee is added for the buyer.** The old plan charged buyers about 2.5%. Passing UPI charges to customers is barred under the new UPI fee rules.
3. **Two tax answers are needed before real orders:** a possible 0.1% deduction duty, and GST. Bakeries also need a food licence answer. Details are in [01-corrections.md](01-corrections.md).
4. **The AWS bill starts near ₹3,625 a month** once live, tax included. New-account credits can cover about six months. The demo costs under ₹100.
5. **There are 13 services by design, running as 4 programs at first.** Running 10 of them as separate always-on servers would cost about ₹40,500 a month before you have one customer.
6. **About 8 busy Pro sellers, or 12 founding sellers at ₹399, cover the running cost.** That excludes your own pay and marketing.

## Decisions I made for you

Each can be changed. These are the ones worth your attention.

| Decision | Why |
|---|---|
| Buyers pay without logging in first | A login code before payment loses buyers. The private order link replaces it |
| Later, when plans return: the free plan drops from 40 orders a month to 15 | Home bakers in one small 2015 article took 4 to 6 orders a week. At 40 free orders, most would never need to pay |
| The seller never sees the buyer's 4-digit pickup code | The old screen showed it to the seller, which defeats the check |

## Your answers

All of them are in [07-your-decisions.md](07-your-decisions.md), stage by stage. The main ones:

| Topic | Your choice |
|---|---|
| Payments | Cashfree, with its own checkout screen |
| Business | Not registered yet. Registering now, steps in [06](06-your-next-steps.md) |
| Budget | Under ₹1,000 a month. Demo first, live only when sellers commit |
| First sellers | Every kind of shop, in Hyderabad. ₹399 a month for the first 15 |
| AI | Your own model, after the first live orders. Plan in [08](08-own-ai-model.md) |
| New versions | Released group by group, with rollback |

## Words used in these files

| Word | Meaning |
|---|---|
| Advance | The part paid now to lock the date. The rest is the balance |
| Hold | A date or place kept for five minutes while the buyer pays |
| Webhook | A message Cashfree sends our server saying "this was paid" |
| Service | One part of the system with one job, such as payments |
| Database | Where orders, stores and customers are saved |
| Gateway | The payment company, here Cashfree |
| MVP | The smallest version real people can use and pay for |
| Paise | ₹1 is 100 paise. We store whole paise so rounding never loses money |
