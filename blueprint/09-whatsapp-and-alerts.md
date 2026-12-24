# 09. WhatsApp and in-app messages

**The rule:** every customer message appears in the app **and** goes to WhatsApp, with one link that opens the right page. The app is the full record. WhatsApp is the tap on the shoulder.

**New on 24 December:** a plan for answering buyers on Instagram, Facebook and the seller's own WhatsApp from one inbox is in [21](21-one-inbox-and-order-engine.md). This page stays the plan for alerts from our own number.

## 1. What each plan gets

**Version 1 has one plan.** Every shop gets the alerts in "Built so far" below, under the TheZeroApp name. The table is for later.

| | Free | Pro | Ultra (later) |
|---|---|---|---|
| Customer sees the sender as | TheZeroApp | TheZeroApp | The boutique's own name and number |
| Five key order messages | Yes, up to 15 orders a month | Yes | Yes |
| Reminders and changes on WhatsApp | No. App, phone alert and email only | Yes | Yes |
| Automatic replies with buttons | No | Yes | Yes |
| Customer's typed messages go into the app chat, and answers go back to WhatsApp | No | No | Yes (my suggestion for "additional features") |

Every message names the boutique, whoever the sender is.

Ultra is still not sold at launch. Its own-number feature needs an extra approval from Meta, explained in section 6.

### Built so far

| Part | State |
|---|---|
| Alert to the buyer when the seller writes and it was not read, after about 20 seconds | Works with a pretend WhatsApp |
| Alert when an order is marked ready | Works with a pretend WhatsApp |
| Private link that opens the same chat, for 30 days | Works |
| STOP, delivered and read news, Meta's signature check | Written from Meta's documents and tested here. **Never run on the real service** |
| Limit of 3,000 alerts a month for the whole platform | Works |
| The other order messages, reminders, sign-in codes and the permission code | Work with a pretend WhatsApp |
| Messages to the seller: new order, price request, cancelled, review and more | Work with a pretend WhatsApp |
| The automatic buttons, email and phone alerts | To build |

The alert never holds the message, a price or an address.

## 2. The messages

**A normal order sends five.** The wording is a draft, and Meta must approve it.

| # | When | WhatsApp message | Button opens |
|---|---|---|---|
| 1 | Quote sent | Hi Ananya, Zari & Loom sent your quote for the bridal blouse. It is open for 48 hours. | **See quote** |
| 2 | Advance paid | Booked! Zari & Loom will have your bridal blouse ready by 24 January. | **Open my order** |
| 3 | Outfit finished | Your bridal blouse is ready. See the photos and pay the balance of ₹7,250. | **See photos and pay** |
| 4 | Balance paid | Payment received. Your pickup details are in your order. *(or: Your parcel is on the way.)* | **Pickup details** or **Track parcel** |
| 5 | Handed over | How was your bridal blouse from Zari & Loom? | **Leave a review** |

**Sent only when needed, on Pro and Ultra:** quote ends in 24 hours, trial date, price change to approve, balance reminders on days 1, 3 and 7, cancelled or refunded.

**Never write in WhatsApp:** the boutique's address, the pickup code, measurements or full phone numbers. They stay behind the link.

**The review button** opens a page with 5 stars and one text box, already linked to that order, so the customer needs no login. Do not add a discount to this message. Meta treats an order message with an offer as [marketing](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization), which costs about ₹1.02 with GST instead of 14 paise. Show the reward after the review instead.

## 3. How a customer gives permission

1. After sending a quote request, they see **Get updates on WhatsApp**.
2. It opens WhatsApp with a ready message: "Send me updates. Code K7P2QX".
3. They press send. We receive it, match the code to the request and reply once with the link.

This proves the number is really theirs. If they typed a wrong number in the form, the number that sent the code replaces it. The code works once and only for a short time.

If they skip it, they still get the order page, email if they gave one, and phone alerts if they allowed them. Phone alerts often will not work inside Instagram's browser, which is why WhatsApp matters.

If they send **STOP**, WhatsApp messages end at once. The order page keeps working.

## 4. Automatic replies (Pro and Ultra)

When a customer writes back, they get an instant answer with three buttons, the most WhatsApp allows:

| Button | What happens |
|---|---|
| **Order status** | "Your bridal blouse: cutting started. Ready by 24 January." It comes from the database, not AI |
| **Open my order** | Sends their private order link again |
| **Talk to boutique** | Sends the chat link and alerts the boutique |

**Example.** Ananya writes "when ready??" at 11 pm. She gets the three buttons, taps **Order status** and has her answer in seconds. Kavya is not disturbed.

**Rules**

- Only the number that gave permission can see an order. If it has several, show the newest three.
- Any message the system does not understand gets the same three buttons, at most once in 10 minutes. No endless loops.
- WhatsApp requires a clear way to [reach a person](https://business.whatsapp.com/policy). **Talk to boutique** does this, and the message also shows your help email.
- **Free:** the messages end with "Replies here are not read. Open your order to chat."
- AI is not used here. Your AI drafts stay inside the boutique's chat, where the boutique presses send.

## 5. What it costs

Rates for India from 1 October 2026, before GST: ₹0.115 for an order message, from [a price guide](https://pulse.cloudfigma.com/guides/whatsapp-business-api-pricing-india). **Check Meta's own rate card when you open the account.**

**How many messages one order really uses**, counting two quote requests for every order won (my guess):

| | Messages |
|---|---:|
| Customer: the five key messages | 5 |
| Customer: one reminder | 1 |
| Boutique: new request, advance paid, balance paid | 3 |
| The second request that did not become an order: quote and alert | 2 |
| **Charged at about 14 paise each** | **11, about ₹1.49** |
| Automatic replies: permission and status | 4, from the free 1,000 first |

**Each boutique, a month**

| Plan | Orders | WhatsApp cost to you |
|---|---:|---:|
| Free | 15 | ₹10 to ₹16 |
| Founding or Pro | 20 | about ₹30 to ₹41 |
| Pro | 100 | about ₹150 to ₹204 |
| Ultra, own number | 300 | about ₹475, plus any typed two-way chat |

The higher figure applies once the shared 1,000 free replies are used up. They are [free per number, each month](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), and all Free and Pro boutiques share your one number.

**The first 15 boutiques together, a month**

| | Orders each | WhatsApp total |
|---|---:|---:|
| Quiet month | 10 | ₹224 |
| Normal month | 20 | ₹475 |
| Busy wedding month | 40 | ₹1,086 |

**Spending limit:** start at ₹500 a month in total. You get an alert at 70%. At the limit, Free boutiques stop first and use the app, alerts and email. Order messages for paid plans continue until you decide.

The full monthly bill, with AWS, is in [03](03-high-level-design.md).

## 6. Setting it up

### What you do

1. [ ] Finish your Udyam registration. Meta asks for proof of a business.
2. [ ] Get a **new phone number** only for this. Do not use your personal WhatsApp or the number you give sellers for support.
3. [ ] Open a Meta business account and **verify the business**. Until then you can message only [250 different people a day](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits). Verifying is one way to raise it to 2,000.
4. [ ] Add the number, with the display name TheZeroApp.
5. [ ] Add a payment card yourself. Without one, Meta stops messages that are charged.
6. [ ] Approve the message wording before it is sent to Meta.

### What gets built, in order

| Step | Work | Done when |
|---|---|---|
| 1 | The **Updates** list on the order page. Every message is saved here first | It works with no WhatsApp at all |
| 2 | Email and phone alerts | A failed message tries again by itself |
| 3 | Meta's free test number, with your own phone only | All five messages arrive with working links |
| 4 | Permission button and STOP | A wrong code or a stranger's number shows nothing |
| 5 | Real number, with your test boutique | 20 pretend orders with no missing or repeated message |
| 6 | Release group by group, as in [07](07-your-decisions.md) | Each group has a clean day |
| 7 | Automatic replies for Pro | Every button gives the right answer, and nothing loops |
| 8 | Boutiques' own numbers for Ultra | Meta has approved us as a [Tech Provider](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers) |

**About step 8.** Meta must verify your business and review the app, including a video of it working. A boutique can then connect its existing number and [keep using the WhatsApp Business app](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users) on its phone. Still to confirm: whether Meta bills the boutique directly or bills you.

## 7. How it works inside

1. Something happens, such as "outfit ready". The order and the message are saved together, so one cannot exist without the other.
2. The **notify** service writes the in-app update.
3. It checks the plan, permission, STOP and the spending limit.
4. It sends the WhatsApp message with a unique ID, so a retry never sends it twice.
5. WhatsApp tells us sent, delivered, read or failed.
6. If it failed, try again. If it still fails, send an email and mark it in admin.

Incoming messages use the same safe path as payment messages: check they really came from Meta, save them, answer Meta quickly, then process.

**Privacy**

- WhatsApp sees the customer's number and the message text. Say so in the privacy page.
- Text that customers send us is deleted 14 days after the order ends, like the chat.
- Do not train your AI model on WhatsApp messages. WhatsApp's [business terms](https://www.whatsapp.com/legal/business-solution-terms?lang=en) are reported to limit it, and customers did not agree to it.

## 8. When something breaks

| Problem | What happens |
|---|---|
| WhatsApp is down | The app and email still work. Messages wait, and old ones are dropped if the order has moved on |
| Customer blocked the number | Marked as failed. No more tries. Email instead |
| Meta rejects a message's wording | That message uses the app and email until the new wording is approved |
| Too many customers block us | Meta can restrict the number, which affects **every** Free and Pro boutique. So only order messages are sent, never adverts |
