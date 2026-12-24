# 05. Build and launch plan

Each step ends with a gate. Do not start the next step until the gate is met. The aim is to spend money only after people show interest.

## Start these now, because others decide how long they take

| Task | Waiting time | Cost |
|---|---|---|
| Talk to an accountant about the four questions in [01](01-corrections.md) | Ask | Ask |
| Ask FSSAI or an adviser if the platform needs a central licence. Not urgent, since boutiques go first | Not known | About ₹7,500 a year if needed |
| Udyam registration as a sole proprietor | Not known | [Free](https://udyamregistration.gov.in/) |
| Join Cashfree as an Embedded Payments partner. Needs the Udyam certificate and a website | [48 hours after all documents](https://www.cashfree.com/docs/partners/embedded/get-started.md) | None listed |
| Meta business verification and WhatsApp number | Not known | A spare phone number |
| Buy the domain and check the name is free as a trademark | Same day | Check the renewal price too |
| Open the AWS account with billing alarms | Same day | Free |

Open the AWS account last. Its credits start running out from that day.

## Before the demo: AI and backend

You chose to build and test the AI, database and live chat on your PC first. See [10](10-ai-and-backend-first.md). The demo screens below start after its test report passes.

## Step 1: the demo

**Purpose:** let a seller feel the product in two minutes. It costs almost nothing to run and holds no real data.

**What it is:** working stores with sample data, one for each kind of shop. Changed on 24 December: you want to pitch **every kind** from the start, not boutiques first. The backend already works for all six types.

| Address | Studio | Shows best |
|---|---|---|
| `/demo/boutique` | Zari and Loom | Custom outfit quote, measurements, 50% advance, daily limit |
| `/demo/bakery` | Crumb Studio | Custom cake, dates, hidden address |
| `/demo/salon` | Glaze Atelier | Time slots |
| `/demo/services` | Craft by Meera | Project brief and revisions |
| `/demo/electronics` | Volt Corner | Stock, warranty, courier, full payment |
| `/demo/general` | Mitti House | Any other shop, with its own details |

**The key moment:** two windows side by side. The buyer pays in one, and the order appears in the seller's window straight away.

**How it is built:** the same screens as the real product, with a pretend server inside the browser. Two windows on one computer talk directly. No database, login or real payment. A "Demo studio" label and a reset button stay visible.

**The boutique demo: one full order, 12 screens, each for phone and laptop**

| | Buyer | | Seller |
|---|---|---|---|
| 1 | Store page | 7 | Today: what is due |
| 2 | Outfit, with "Starts from ₹…" | 8 | Quote requests |
| 3 | Request: date, measurements, fabric | 9 | Write a quote, with an optional simpler version |
| 4 | Quote: accept within 48 hours | 10 | Order: steps, finished photos, code |
| 5 | Pretend payment, including a failed try | 11 | Free dates and daily limit |
| 6 | Order: status, photos, balance, address, code | 12 | Chat |

**It must also show:** a full date refused with other dates offered, and the address and code appearing only after payment.

**Leave out:** accounts, admin, alerts, reviews, AI and the landing page.

**Gate 1:** 20 sellers have seen it, and 5 have paid ₹399 or the setup fee, refundable. If fewer than 5 pay, do more interviews before writing the live version. Kind words do not count.

## Step 2: the live product

Build in this order. Each part can be used before the next begins.

| Part | Contents | Done when |
|---|---|---|
| **2.1 Base** | AWS setup, database, login, deploy, backups, alarms, private test copy, store-by-store switches | A restore from backup and a rollback have both worked |
| **2.2 Store** | Join, profile, items, photos, daily limits, public page | A seller builds a store on a phone in 10 minutes |
| **2.3 Money** | Cashfree connection, checkout, holds, webhooks, refunds, direct UPI | All payment tests in [04](04-low-level-design.md) pass |
| **2.4 Orders** | Today list, prep list, balance, code, photo, cancel | One order goes from link to handover with real money |
| **2.5 Quotes and chat** | Request, quote, accept, price change, chat | A custom outfit is sold through it |
| **2.6 Messages** | In-app updates, email, then WhatsApp with permission and STOP. Automatic replies last. Steps in [09](09-whatsapp-and-alerts.md) | A failed message retries by itself, and none is sent twice |
| **2.7 Admin** | Approve, suspend, search orders, stuck refunds, audit log | You can solve a problem without opening the database |

This is **release 1, for all six types**. A real bakery opens only once the food licence question is answered. Then:

| Release | Adds |
|---|---|
| **2. Growth** | Drops, review rewards, reorder, coupons, automatic billing |

v1 is complete after release 2. Drops and coupons are already in the database, so they need screens and not redesign.

**Your own AI model** works beside these releases and never delays them. See [08](08-own-ai-model.md).

**After v1:** Ultra plan, birthday reminders, AI menu import, Hindi and Telugu. Build each only after sellers ask for it.

Ready-made pieces come straight after custom stitching works, inside release 1.

**Gate 2, before any real buyer:**

- [ ] Accountant's answers in writing (and the food-licence answer before any bakery)
- [ ] Payment, refund and isolation tests pass
- [ ] Ten real ₹1 to ₹10 payments and refunds checked against the bank
- [ ] Bought from inside Instagram on Android and iPhone
- [ ] Address and code searches find no leak
- [ ] Backup restored once
- [ ] Billing alarms tested
- [ ] Terms, privacy notice, refund policy and a named complaints contact are online

## Step 3: Founding 15

- Fifteen shops in Hyderabad, of different kinds. My advice: at least 3 of each kind you pitch, so you learn what each one needs.
- Set up each store with them, on a call or in person.
- Add 3 stores first. Add the rest after a clean week.
- Help is on WhatsApp at any time, as you chose. You are one person, so set your phone to ring only for payment problems at night.
- Call each seller weekly. Ask: "What did you still do in DMs this week, and why?"
- Fix problems that stop orders the same day. Write down the rest.

**Gate 3, after 30 days:**

| Measure | Target | If missed |
|---|---|---|
| Stores with 5 or more paid orders | 10 of 15 | Find out why sellers still use DMs. Do not add features |
| Buyers who start paying and finish | 60% | Watch five real buyers try |
| Double bookings, leaked addresses, lost payments | 0 | Stop new stores until fixed |
| Sellers who pay ₹399 for a second month | 8 of 15 | Rethink price or type of seller |

These targets are my judgement. Stop or change direction if two are missed badly.

## Step 4: open launch

1. Publish the landing page with real seller stories.
2. Turn on referrals: one free month each.
3. Move from ₹399 to ₹799 for new sellers.
4. Put more effort into the kind of shop that gets the most paid orders.
5. Second city after 50 paying sellers in the first.

**Valentine's Day, 14 February 2027:** a good moment to show bakers the demo. Do not take live cake orders for it.

## Budget before the first paying customer

| Item | Cost |
|---|---:|
| Domain | Check the price at purchase |
| Demo hosting | Under ₹100 a month |
| Live hosting | ₹3,625 a month, less AWS credits. See the ₹1,000 plan in [03](03-high-level-design.md) |
| Food licence for the platform | ₹0 for boutiques. About ₹7,500 later if bakeries need it |
| Accountant or legal advice | Get two quotes first |
| Cashfree, Meta and email accounts | No opening fee that I found |

**Save money here:** no paid ads before Gate 3, no logo or brand agency, no paid monitoring tools, and no second server until the signals in [03](03-high-level-design.md) appear.

**Do not save here:** backups, payment tests, the accountant's answer.

## Biggest risks

| Risk | Early sign | Response |
|---|---|---|
| Sellers like it but stay in DMs | Few orders through the link | Make "send my link" faster than typing a reply |
| Cashfree refuses the partner account | No reply a week after you send documents | Start with direct UPI while you appeal or ask another company |
| Sellers cannot finish gateway KYC | Stores stuck in draft | Direct UPI, plus paid setup help |
| Tax answer is unfavourable | Accountant says you are an operator | Budget for the paperwork before going live |
| A rival launches first | OnePlaceHQ opens | Win on personal setup in one city |
| You run out of energy | Building without sellers for weeks | Talk to 3 sellers every week, even while building |
