# 21. One inbox and the order engine

**Status, 24 December 2026: step 1 is built and tested on this PC, with pretend Instagram, Facebook and WhatsApp.** Real channels are not connected. The screens and the full flow are in [section 9](#9-the-flow-from-photo-to-pickup).

**The idea:** Instagram messages, Instagram and Facebook comments, Messenger, WhatsApp and our own chat arrive in one inbox. From there, one tap turns a message into a quote, an advance and an order.

## 1. Will it make the app better?

**Yes. It fixes a real weakness.** Buyers write on Instagram and WhatsApp. Today our chat is a separate page they must open first.

**But the inbox alone is not a moat.**

| Why | Proof |
|---|---|
| Meta gives a shared inbox away | Business Suite covers messages and comments on Instagram, Facebook and WhatsApp, and [Buffer lists it as free](https://buffer.com/resources/buffer-vs-meta-business-suite/) |
| Anyone can copy it from free code | See section 6 |
| Paid tools already sell it in India | [Interakt and Wati](https://productgrowth.in/tools/compare/wati-vs-interakt/), and [ZapUp](https://zapup.marketing/use-cases/automate-home-bakers) for bakers |

**What those inboxes are not built around is the order:** the free day, the quote, the advance, the sizes and the balance. That is the part we already have.

### Your moat sentence, made sharper

You wrote: "the easiest and most effective creator economy engine or workflow engine". The direction is right. Two changes:

1. **"Creator economy" is too wide.** It includes YouTubers, courses and brand deals. Our app is for people who **sell** through social media.
2. **"Easiest" can be copied.** What builds up inside the engine cannot: each buyer's sizes, past orders, quotes and dues.

> **From comment to paid order, on one screen. And it remembers every customer.**

| Layer | Can it be copied? |
|---|---|
| Inbox for all channels | Yes. It brings sellers in |
| Ready-made order steps | Yes, but slowly |
| **Customer and order history that grows daily** | **No. This is the moat** |

## 2. What the seller sees

**Example.** Kavya posts a blouse. Ananya comments "price?".

1. The comment appears in Kavya's inbox with two replies ready: a short public one, and a private one with the price and link.
2. Kavya taps **Send both**.
3. Ananya answers in Instagram: "can you do it by 20 Jan?" The app checks free days and prepares a true answer.
4. Kavya taps **Make a quote**. The item, date and photo are already filled in.
5. Ananya pays the advance on our page. The order opens, and the chat shows it at the side.
6. Two months later Ananya writes on WhatsApp. Once she is linked, Kavya sees her sizes and last order.

**The rule does not change:** the seller approves every reply, many at once.

### Ready-made steps, not a flow builder

Free tools with drawing boards already exist, and a busy boutique owner will not draw flows. We ship seven steps with an on and off switch:

| # | When | What gets ready |
|---|---|---|
| 1 | Someone comments about price or asks to buy | Public reply and private message with the link |
| 2 | A message asks price, date or delivery | A reply from the shop's real facts |
| 3 | A message has a photo and a wish | A quote with the details filled in |
| 4 | A quote is not answered | A reminder before it ends |
| 5 | An advance or balance is unpaid | A reminder with the pay link |
| 6 | The order moves forward | An update on the channel the buyer uses |
| 7 | The order is handed over | A review request |

Order updates and reminders partly exist already. Steps 1 and 3 are new.

### Chat analysis

All of it is counting on our own server, so it costs nothing extra.

| Shows | Helps the seller |
|---|---|
| Who is ready to buy and still waiting | Answer the best buyers first |
| Questions asked most this week | Fix the listing once |
| Items asked for that the shop does not have | Know what to make next |
| Where people stop: after price, date or quote | See why orders are lost |
| Post or reel that brought orders | Post more of what sells |
| Replies about to pass Meta's time limit | Not lose the chance to answer |

No guessing about moods or personalities. Each number must open the chats behind it.

## 3. Meta's rules

| Rule | Instagram | Facebook | WhatsApp |
|---|---|---|---|
| Account needed | [Business or creator account](https://developers.facebook.com/documentation/instagram-platform/overview) | A Page | WhatsApp Business app, [version 2.24.17 or later](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users) |
| We write first | No | No | Only with approved templates, and the buyer's permission |
| Time to answer freely | [24 hours](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/overview) | 24 hours | [24 hours](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) |
| After that | Up to 7 days, by a person, with extra approval | To check | Template only, or the seller types it in the WhatsApp app |
| Private message to a commenter | [One, within 7 days](https://developers.facebook.com/documentation/instagram-platform/private-replies) | [One, within 7 days](https://developers.facebook.com/documentation/business-messaging/messenger-platform/discovery/private-replies) | No comments |
| Sending limit | [300 messages a second, 750 private replies an hour](https://developers.facebook.com/documentation/business-messaging/messenger-platform/overview/rate-limiting) for each account | The same | 20 messages a second |
| Groups | Not planned | Not planned | Not supported |

These limits are far above what a small shop needs.

**Three catches to tell sellers**

1. **WhatsApp broadcast lists stop working** when a number is connected. Old lists become read-only. Many sellers depend on them, so **WhatsApp must be optional**.
2. **Extra replies need a card.** After the free 1,000 a month, WhatsApp stops our replies if the seller has no payment method with Meta. Typing in the normal app stays free.
3. **WhatsApp on Windows is not supported** as a linked device after connecting.

**AI and WhatsApp messages.** [WhatsApp's terms](https://www.whatsapp.com/legal/business-solution-terms?lang=en) bar general AI chatbots, and an AI that helps a shop serve its customers is [reported to be fine](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform). They also bar using these messages to train a shared AI. So:

- The AI may **read** a message to prepare that shop's reply.
- Text from WhatsApp, Instagram or Facebook **never** goes into the training of our shared model. I have not checked the Instagram and Facebook terms, so I apply the strict rule to all three.
- Learning comes from our own chat, with permission, and from questions sellers write themselves.

## 4. What it costs

### Each shop, a month

| | Small | Busy | Very busy |
|---|---:|---:|---:|
| Replies sent, all channels | 400 | 2,500 | 10,000 |
| Of those on WhatsApp (my guess) | 160 | 1,250 | 5,000 |
| Instagram and Facebook replies | ₹0 | ₹0 | ₹0 |
| WhatsApp: first 1,000 free, then ₹0.115 + GST | ₹0 | ₹34 | ₹543 |
| AI | ₹0 | ₹0 | ₹0 |
| **Total** | **₹0** | **₹34** | **₹543** |

- **The seller pays this to Meta directly**, because it is their own number. It is not your bill.
- Meta's pages for Instagram and Facebook list limits but no fee. [A guide says normal replies are free](https://www.unipile.com/facebook-messenger-api-pricing/). Confirm when the account opens.
- The ₹0.115 comes from [news reports](https://www.business-standard.com/amp/world-news/whatsapp-business-pricing-changes-from-today-what-indian-firms-should-know-126100100165_1.html). Meta confirms the free 1,000 and that Indian rupee rates [do not change on 1 January](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing).

### Your own bill

| | A month |
|---|---:|
| Building and testing with pretend channels | ₹0 |
| Testing with your own real accounts | ₹0 to Meta, plus a public web address (inside the demo's ₹500) |
| First 15 shops, on the server already planned in [03](03-high-level-design.md) | **₹0 extra** expected. Needs a load test |
| Order alerts from our own number | ₹475, as before |
| Meta's review | I found no fee |

**The real cost is work and waiting**, not rupees: Meta's review, changes to its rules, and helping sellers connect accounts.

**One good comparison:** Meta's own AI on the paid platform costs [4 to 5 US cents a message](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), about ₹3.70 to ₹4.60. Ours costs nothing per reply. The price of Meta's AI inside the free app is not known.

## 5. How it works inside

```
Instagram   Facebook   WhatsApp   Our own chat
     \          |          |          /
      1. One door: is it really Meta? Save it. Say "received"
                      |
      2. Worker: turn each kind into one shape, skip repeats
                      |
      3. Who is this? Which shop, person and order?
                      |
      4. Our AI picks the topic. Code fills in the facts
                      |
      5. One inbox: the seller approves, or makes a quote
                      |
      6. Rule check: time limit, one private reply, STOP
                      |
      7. Send on the same channel. Save sent, read or failed
```

This is **one more module in the same app**, not a new service. The queue, the worker, the AI, bulk approval and shop separation already exist.

| New table | Holds |
|---|---|
| `channel_accounts` | Which Instagram, Page or number belongs to which shop. The access key is stored locked and renewed before it ends |
| `channel_people` | A buyer's ID on each channel, linked to one customer when proven |
| `comments` | Comment, post, public reply, and the one private reply |
| `inbound_events` | Every notice from Meta, saved once |

**One change to an old table:** today a chat must belong to a quote or an order. It must also allow "just asking", with its channel.

### Mistakes this design must stop

| Danger | Rule |
|---|---|
| Two people with the same name are joined | Join only when the buyer opens their private link from that chat, or the seller confirms. Never by name |
| A stranger asks "where is my order?" | No order details in the chat until the buyer is linked. Send the private link |
| The seller answers in the Instagram app too | Meta tells us. The prepared reply is removed |
| Meta sends the same notice twice | Its message ID is saved once, so nothing repeats |
| The 24 hours pass before approval | Urgent ones move to the top. After the limit, Send is blocked with the reason |
| Two private replies to one comment | The database allows one |
| The access key ends or the seller changes the password | The inbox shows **Reconnect Instagram**. Our own chat keeps working |
| A buyer deletes a message | We delete it too. Meta requires this |
| Pickup address or code in a public comment | The private-data filter runs on comments. Prices are allowed only if the listing shows them |
| Rude comments | Seller can hide or skip. The app never argues |

**The AI will be weaker at first.** It learned from order chats, not from comments like "pp" or "available??". We need new topics and an exam for them. Until then, more messages will say "needs you".

## 6. Open-source projects

I checked the licence and activity of each on 24 December 2026. I read some of Chatwoot's Instagram code, and only the descriptions of the rest.

| Project | What it is | Licence | Use it? |
|---|---|---|---|
| **[Chatwoot](https://github.com/chatwoot/chatwoot)** | Full support inbox, 41,900 stars | Free (MIT), except its `enterprise/` folder | **Best to learn from.** Do not run it |
| **[FewChat](https://github.com/jasonc00person/fewchat)** | Instagram comments and messages, in TypeScript like ours | Free (MIT) | **Closest to our code.** Learn its Instagram parts |
| **[wacrm](https://github.com/ArnasDon/wacrm)** | WhatsApp inbox and customer list | Free (MIT) | Learn its WhatsApp parts |
| [ChatterMate](https://github.com/chattermate/chattermate.chat) | AI support inbox | Free (Apache 2.0) | Look only if needed |
| [BrightBean Chat](https://github.com/brightbeanxyz/brightbean-chat), [Libredesk](https://github.com/abhinavxd/libredesk), [Postiz](https://github.com/gitroomhq/postiz-app) | Flows, support desk, post scheduling | AGPL | **Copy no code.** This licence can force us to publish ours |
| [n8n](https://github.com/n8n-io/n8n), [Typebot](https://github.com/baptisteArno/typebot.io) | Flow builders | Own licences with limits | No |

### Why not just run Chatwoot?

| | Run Chatwoot beside our app | **Add to our app** |
|---|---|---|
| Extra server | Needs [4 GB of memory](https://developers.chatwoot.com/self-hosted/deployment/requirements), about ₹2,400 a month | ₹0 |
| Knows orders, days and advances | No. We must connect both | Yes |
| Seller learns | Two systems | One |
| Meta's review | Still needed | Needed |
| Time to a first inbox | Faster | Slower |

**What Chatwoot's code taught me:** handle one person's messages one at a time, save Meta's message ID to skip repeats, treat replies typed in Instagram as real replies, renew the access key about 10 days early, and ask to reconnect when Meta refuses the key.

If we reuse MIT code, we keep its copyright notice.

## 7. The plan, in order

| Step | What | Needs from you | Cost | Done when |
|---|---|---|---:|---|
| **1** | Pretend Instagram, Facebook and WhatsApp in one inbox, on your PC. Comment to paid advance | Nothing | ₹0 | 20 full stories pass, no mix-ups |
| **2** | New AI topics and an exam for comments and first messages | 100 real questions, with permission | ₹0 | Wrong answers stay under 2 in 100 |
| **3** | Show it to 20 sellers with the boutique demo | You talk to them | ₹0 | **5 pay** |
| **4** | Your own real Instagram, before any review | A Meta developer account and a business Instagram account | under ₹500 | Real comment, reply and quote work |
| **5** | Meta checks your business, then the app | Udyam, website, privacy page, a video | ₹0 | Meta approves |
| **6** | Real Instagram for 5 shops, then 15 | Set up each shop | ₹0 | A week with nothing lost |
| **7** | Facebook, then WhatsApp on the seller's own number | Meta's Tech Provider approval | ₹0 | Same test for each |

**Instagram first**, because these sellers get their buyers there, comments are there, and it does not touch their WhatsApp. **WhatsApp last**, because of the broadcast list catch.

Meta lets an app work with people who [have a role on it](https://developers.facebook.com/documentation/instagram-platform/overview) before review. Serving other shops needs the review **and** a verified business. I found no promised waiting time, so start early.

**Not planned:** scheduling posts, adverts, bulk promotions, a flow builder, TikTok, YouTube or Telegram. Each is a different product.

## 8. What would prove this wrong

- Sellers say answering messages is not the problem, and getting buyers is.
- Fewer than half of the first 15 shops connect Instagram.
- Sellers read messages here but still answer in Instagram.

**Measure:** paid orders that started from a comment or message, and minutes from first message to paid advance.

## 9. The flow, from photo to pickup

### Can a photo sent on Instagram or WhatsApp show in our app?

**Yes, by itself.** The buyer does not need our app and does not need a link for this.

1. The buyer sends a photo on Instagram, Facebook or WhatsApp.
2. Meta tells our server at once. Our server fetches the photo and saves its own private copy.
3. The photo appears in the same chat in the seller's app.
4. The seller taps **Send a price**. The photo is already in the form.
5. After payment, the photo is on the order, under "What to make".

This works with the pretend channels today. With the real ones, Meta's approval comes first.

**The link is the second way.** It is used when something must be private or exact: paying, sizes, address, the pickup code, or a photo from someone who came from the bio link.

| The buyer | Where the photo is added | Do they leave the chat? |
|---|---|---|
| Sends it in a chat | It arrives by itself | No |
| Opens the bio link | "Ask for a price" page | They were not in a chat |
| Sends it in a **comment** | Meta gives us the text only. The private answer asks them to send it as a message | One step |
| Writes after 24 hours of silence | It still arrives, and that opens a new 24 hours | No |

**A voice note** shows as "Voice note. Open Instagram to see it". It cannot be played in our app yet. The AI cannot understand photos or voice, so it writes no reply and puts the chat under **Needs you**.

### One story, both sides

| # | Buyer sees | Seller sees |
|---|---|---|
| 1 | Comments "price?" on a reel | A task: answer a comment, with both replies ready |
| 2 | A public line, and a private message with the price and link | The comment moves to Answered |
| 3 | Sends a photo in the chat | The photo, and **Send a price** |
| 4 | "Here is your quote", with a private link | "Sent", and 48 hours left |
| 5 | Says yes on the page, gives name and phone, pays | The order, with the photo, in To do |
| 6 | "Booked" in the same Instagram chat | One next step: confirm sizes, start, ready |
| 7 | Pays the balance, shows a 4-digit code | Types the code. Done |
| 8 | Leaves a review | The review, and this buyer's sizes kept for next time |

### Rules that stop mix-ups

- **One person, one chat.** Buying does not open a second chat.
- **Answers go where the buyer last wrote,** unless the seller chose a place for that chat ([section 10](#10-where-every-message-goes)).
- **A link posted in a chat shows the price only.** The order page behind it asks for a code sent to the buyer's phone, because the seller can read that chat too.
- **After Meta's 24 hours,** the app gives the seller the words to paste in Instagram or WhatsApp by hand.
- **The seller is one tap from the right place:** each task on Home opens the exact chat or order.

### The screens

| Who | Address | Screens |
|---|---|---|
| Buyer | `/@shop`, `/q/…`, `/o/…`, `/c/…`, `/orders` | Shop, item, order, ask for a price, the price, payment, order, chat, my orders, lost link |
| Seller | `/studio` | Sign in, new shop, Home, orders, price requests, chats, comments, items, dates, rules, money, saved answers, channels, numbers, assistant, helpers, customers |
| You | `/admin` | Shops to approve, stuck things, find an order |
| Testing | `/phone` | A pretend buyer's phone. Only in the demo |

**What they are made of:** plain web files in [`web/`](../web), sent by the same server. No Next.js, no build step and nothing extra to install. The plan in [04](04-low-level-design.md) named Next.js. This does the same job with fewer parts. If the pages need to load faster for Google or slow phones, that is the time to look again.

### What is not there yet

- **The seller cannot send a photo from our app.** Only text and links. They can send it from Instagram itself, and it then shows in our chat.
- **Voice notes cannot be played here, or turned into text** ([24](24-voice-assistant.md)).
- **Photos are shown at one size.** Smaller copies for the shop page belong to the AWS step.
- **The screens are in English.**

## 10. Where every message goes

The seller has **one chat for each buyer**, whatever app the buyer uses.

| The buyer writes | The seller sees it in our app | The seller's reply goes to |
|---|---|---|
| In your Instagram messages | Yes, marked **Instagram** | Instagram. It also shows on their order page, if they have one |
| Inside our app, on their order page | Yes, marked **In the app only** | Our app only. Instagram never gets it |
| In both, one after the other | One chat, in the right order | The place of their **newest** message |
| On Instagram, more than 24 hours ago | Yes | Their order page. With no order page, we give you the words to paste in Instagram |

**A buyer has a page in our app** only after they ask for a price or order. Before that, Instagram is the only place that reaches them.

Facebook and WhatsApp work the same way.

### The seller's switch

Above the message box the seller always reads where the reply will go. **Change** opens three choices, for that buyer only:

| Choice | What it does |
|---|---|
| **Automatic** | The table above. Every chat starts here |
| **Always Instagram** | Even when the buyer asked inside the app |
| **Only in the app** | For something private, such as an address |

If the chosen place cannot be used, for example after 24 hours, Automatic takes over and the line above the box says so.

**One mix-up we stop:** you are answering a question asked in the app, and the buyer writes on Instagram at that moment. Nothing is sent. The app asks you to look at the place and send again.

**A second switch**, under More, Saved answers: **Write replies for me**. Turn it off to write every reply yourself. No reply is ever sent without a tap, in both cases.

### Every state, and what the seller sees

| Part | State | On the screen |
|---|---|---|
| Account | Not connected | "Not connected", **Connect** |
| | Connected | Green "Connected", **Turn off** |
| | Turned off by the seller | "Turned off. Old chats are kept", **Connect again** |
| | Meta ended the permission, often after a new password, or the seller removed us there | Red "Needs you" with the reason, a task on Home, **Connect again** |
| | Waiting for Meta's approval | **To build with the real accounts** |
| Message | On its way, delivered | "Sending", "Sent" |
| | Refused by Meta | Red "Not delivered", with the reason |
| | No answer from Meta | Red "Not sure it arrived". Never sent twice by itself |
| | Taken back by the buyer | "Message deleted" |
| Chat | Reply time nearly over | Red chip with the time left, and a task on Home |
| | Reply time over, or not connected | The words to paste by hand |
| Written reply | Being written, ready, not sure | "Writing a reply for you", the reply, or why it needs you |
| | Stopped by the seller or by us | "Written replies are stopped" |

### What you create for the real version

Create these yourself and never send me a password or a secret key in chat.

| # | Account | Why | Needs first |
|---|---|---|---|
| 1 | Udyam registration | Meta and Cashfree check that the business is real | Aadhaar and PAN |
| 2 | An Instagram **business or creator** account, only for testing | The first real messages, before any review | Nothing |
| 3 | A Meta business account and a Meta developer account | Our app lives there | Nothing |
| 4 | A new phone number for WhatsApp | [09, section 6](09-whatsapp-and-alerts.md#6-setting-it-up) | A SIM |
| 5 | A Cashfree account | Real payments | Udyam |
| 6 | A website name and an AWS account | Meta must be able to reach our app, and to read a privacy page | Your yes to the cost |

**Your own accounts can now connect** with keys in a file on your PC: [steps](../sops/08-test-with-real-accounts.md). Tested against a stand-in for Meta, **not yet with a real account**.

**The Connect button for other sellers is built**, with a locked key for each shop. It needs Meta's review before outside sellers can use it: [27](27-connecting-accounts.md).

**What the real Meta does differently, and what we built**

| The real Meta | Our app |
|---|---|
| A WhatsApp buyer with a username [may hide the number](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids) | Meta's second ID keeps them one person and one chat |
| WhatsApp can say yes first and [report a failure later](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status) | "Sent" turns into "Not delivered", with the reason |
| Instagram messages come without a name, comments without the post's words | Asked for once |
| Instagram comments need [Advanced Access](https://developers.facebook.com/documentation/instagram-platform/webhooks/setup) | Test them after App Review. Messages come first |

**What Meta's rules mean for us** (read on 24 December 2026)

- We can write [only after the buyer has written first](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api.md), and normally for 24 hours.
- Meta has a [7-day permission for replies written by a person](https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy.md). It needs approval and is not for automatic messages. Worth asking for, because a person approves every reply here.
- Serving other people's accounts needs [App Review and a checked business](https://developers.facebook.com/documentation/instagram-platform/overview).
- A message we read stays **unread in the Instagram app** until somebody replies.
