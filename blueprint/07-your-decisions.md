# 07. Your decisions, stage by stage

Your answers for the first version. Stages 1 to 3 were asked about boutiques. The rules for every other kind of shop are in [19](19-layers-and-shop-types.md). Where this disagrees with another file here, this one wins until the others are updated.

## Changed on 24 December

| Question | Your answer |
|---|---|
| Which shops | **Every kind, from the start:** boutique, bakery, salon, services, electronics, and any other shop |
| What a shop type is | Rules for how the shop works and what the AI knows, not only a name |
| Signing in | Phone number and a random code. For now the code shows in the terminal and a pretend WhatsApp |
| Python FastAPI | You asked me for the right design. My choice: no, one TypeScript backend. Reasons in [19, section 3](19-layers-and-shop-types.md#3-should-we-use-python-fastapi) |

## Stage 1: what buyers see and do

| Question | Your answer |
|---|---|
| What to sell first | Custom stitching. Ready-made pieces come next |
| Measurements | Buyer types them with a picture guide, or is measured at the boutique. Seller confirms before cutting |
| Fabric | Seller sets it per item: included, or bring your own. If the buyer brings it, stitching time starts when the seller marks it received |
| Delivery | Pickup, or the seller books a courier and pastes the tracking number. Seller sets a flat courier fee |
| Price shown before a quote | "Starts from ₹…" |
| Quote stays open | 48 hours, with one reminder. The date is booked only when the advance is paid |
| Trial fitting | Seller sets it per item. Buyer sees it before paying |
| Talking about an order | Built-in chat |
| When chat opens | After a quote request |
| Chat kept after the order ends | 14 days |

## Stage 2: money, cancelling and refunds

| Question | Your answer |
|---|---|
| Advance | Starts at 50%. Seller can set 25% to 100% per item |
| Buyer cancels | Full refund until the seller marks "cutting started". After that the seller keeps the advance. Shown before paying |
| Balance | Paid after finished photos are uploaded, and before handover or courier |
| Ready but unpaid or not collected | Reminders on days 1, 3 and 7. After 15 days the seller may close the order and keep the advance. Shown before paying |
| Seller cancels | Full refund, always |
| Problem with the outfit | The seller handles it. A contact page shows your name as complaints officer. No help button on the order |
| Cashfree fee | The seller pays it, and sees the fee and what they receive on every order |
| Before Cashfree approves a seller | Direct UPI. The seller checks their bank, then taps "Money received" |

**Why "Seller cancels" and "Problem with the outfit" changed from your first answers:** the [2020 online selling rules](https://taxguru.in/corporate-law/consumer-protection-e-commerce-rules-2020.html) say a marketplace seller cannot refuse a refund for goods that are defective, late or not as agreed. The platform must name a complaints officer, who replies within 48 hours and resolves the complaint within one month. You will still get complaints through the contact page, so you need to answer them in that time.

**Ask a lawyer before real orders:**

1. Does TheZeroApp count as a marketplace under these rules?
2. May a seller keep the advance once cutting has started, or when an outfit is never collected? The rules also limit cancellation charges.

## Stage 3: the seller's daily work

| Question | Your answer |
|---|---|
| Work limit | Number of outfits due per day. Full days close by themselves |
| Order steps | Booked, Cutting started, Ready, Handed over. Fabric received and Trial appear only when the item needs them |
| Seller alerts | Phone alert and email for everyone. Paid plans also get WhatsApp |
| First 15 boutiques | You set them up together on a call, about 30 minutes each |
| What a quote contains | Price, ready date and what is included. Seller may add a second, simpler version |
| Price change after the advance | Only if the buyer accepts the change |
| Who can log in | Owner only at first |
| Screens | Phone and laptop designed equally |

## Stage 4: look, language and trust

| Question | Your answer |
|---|---|
| Style | Keep your locked design exactly, including the glass cards. Must be tested on a low-cost Android phone |
| Store branding | Logo, cover photo and one colour |
| Language | Very simple English now. All text kept in one place, so Telugu and Hindi can be added |
| Buyer trust | Real facts only: Instagram link, area, member since, refund rule, reviews from completed orders. New stores say "New" |

## Stage 5: system design on AWS

| Question | Your answer |
|---|---|
| Services | 12 services in the code, running as 4 programs at first. Your choice of built-in chat makes it 13 |
| Buyer login | Phone number, no code. They get a private order link |
| Seller login | Phone number and code, changed on 24 December. Google and new-device alerts come later |
| AI in the first version | AI drafts chat replies, and the seller approves and sends each one. It never sets a price or promises a date |
| Who gets AI drafts | Everyone. Free sellers get a small monthly limit |
| Which AI | Your own model, no outside API. Train a small open model on your example replies. Plan in [08-own-ai-model.md](08-own-ai-model.md) |
| What gets built first | The AI, database and live chat on your PC, fully tested. Screens come after. Plan in [10](10-ai-and-backend-first.md) |
| When sellers get AI | After the first live orders run smoothly. Launch uses normal chat |
| Backups | Automatic backups, one server |
| Releasing new versions | Group by group, with rollback. See below |

### Releasing group by group

1. **Private test copy.** You try the change with made-up data.
2. **Hidden.** The new code goes live switched off for every store. If anything breaks, we put the previous version back.
3. **Switched on by group:** your test store, then 1 friendly boutique, then 5, then everyone. You approve each move.
4. **Wait at each group** for at least one full day and one real order.

**Roll back at once if:** a payment is recorded wrongly, a date is oversold, a store sees another store's data, or checkout errors go above 2 in 100. The switch turns off for everyone, and orders already placed carry on.

**Database rule:** first add the new part, then move to it, and remove the old part only in a later release. That way the previous version always still works. Payment rules are never different for two orders already in progress.

## Stage 6: plans, launch and support

**Changed on 23 December: version 1 has one single plan.** Every shop gets everything, with no limits by plan. Free, Pro and Ultra below are kept only for later.

| Question | Your answer |
|---|---|
| Free plan | 15 orders a month, any number of quotes. Orders already accepted are never blocked |
| Plans at launch | Free, and Pro at ₹799 a month. Ultra comes later, when sellers ask for more |
| First 15 boutiques | ₹399 a month |
| Who can join | Anyone can build a store. You check their Instagram and phone before it goes live |
| Support | You, on WhatsApp, any time and any day |
| Demo | One full order from both sides, about 12 screens, phone and laptop |

## WhatsApp and customer messages

Full plan in [09-whatsapp-and-alerts.md](09-whatsapp-and-alerts.md).

| Question | Your answer |
|---|---|
| Where customers get messages | In the app and on WhatsApp, each with a link, including the review link |
| Free | Key messages under the TheZeroApp name, up to 15 orders a month. No automatic replies |
| Pro | TheZeroApp name, all messages and automatic replies |
| Ultra (later) | The boutique's own name and number, plus extra features |
| When a customer replies | Automatic buttons: Order status, Open my order, Talk to boutique. No AI |
| Permission | Customer taps "Get updates on WhatsApp", which also proves the number is theirs |

## Answering buyers with the AI

Full plan in [17-the-backbone.md](17-the-backbone.md).

| Question | Your answer |
|---|---|
| Who sends the answers | The AI prepares them. The seller approves many at once, sorted by kind of request |
| Where answers come from | Every detail of every listing, the shop's saved answers and the buyer's own order |
| When the seller types | Only when a detail is missing, or for a complaint, refund, discount, date or health question |
| Main goal | As little work for the seller as possible |
| Which shops | Every kind |
| Which plans | One plan for version 1. Every shop gets ready replies |

## The seller's assistant

Full design in [18-architecture-and-audit.md](18-architecture-and-audit.md).

| Question | Your answer |
|---|---|
| What it does | Tells the seller about orders, stock, money and customers, shows today's tasks, and changes records when asked |
| Most important question | "What are my tasks today?" |
| Tools | High quality and free. I may choose better ones than you named |
| How a change happens (my choice) | It shows the old and new value. Nothing changes until the seller says yes |
| Helpers (my choice) | A helper runs orders and chats. Only the owner sees earnings or changes the shop |

## Changes your answers need in the database

**Done.** These are in [schema.sql](../db/schema.sql) and tested with `schema.check.sql`.

| Change | Why |
|---|---|
| Quote: optional second version, 48-hour expiry, reminder | Your quote choice |
| Measurements, who measures, and when the seller confirmed them | Cutting cannot start before this |
| Item: fabric included or not, trial or not, courier fee, "starts from" price | Set per item |
| Order: fabric received, trial done, tracking number | Boutique steps |
| Boutique refund rule follows "Cutting started", not a clock time | Your refund choice |
| Price changes that need the buyer's yes | Your price rule |
| Chat messages, deleted after 14 days | Built-in chat |
| Store approval and release group | You approve stores, and release group by group |
| Customer: WhatsApp permission, proven number, STOP. Message log with delivery status | WhatsApp messages |
