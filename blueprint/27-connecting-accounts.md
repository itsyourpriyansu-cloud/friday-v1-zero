# 27. Connecting a seller's Instagram, WhatsApp and Facebook

Written 24 December 2026, from Meta's own documents and our code. **Issues 7 to 17 are built and tested against a stand-in for Meta. No real account has connected yet.**

How messages move after connecting is in [21](21-one-inbox-and-order-engine.md). This file covers **how a seller connects, what each part of the app then does, and what can go wrong.**

## 1. The short answer

1. The seller taps **Connect** and signs in on **Meta's own page**. We never see a password.
2. Meta gives us a **key** that works for that one shop. We keep it locked.
3. From then on, Meta sends us every new message and comment.
4. Our app does the same work as in the demo: the AI writes a reply, the seller taps, it goes out.

**What works today:** all of it, with pretend accounts and a stand-in for Meta. Your own accounts can connect with keys in a file or with the Connect button ([SOP-08](../sops/08-test-with-real-accounts.md)). Neither has been tried with a real one.

**What is missing:** a real test, and Meta's permission to connect *other people's* accounts.

## 2. What the seller does

| | Instagram | Facebook | WhatsApp |
|---|---|---|---|
| Needs before | A business or creator account | A Page they manage | The **WhatsApp Business** app, 2.24.17 or later. Normal WhatsApp does not work |
| Taps | Connect, sign in, [choose the business portfolio and the account](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/business-onboarding), Allow | Connect, sign in with Facebook, choose the Page, Allow | Connect, sign in with Facebook, type the number, [confirm with a code inside the WhatsApp app](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users) |
| Keeps the old app | Yes | Yes | Yes, same number, both work |
| Pays Meta | No fee found | No fee found | [1,000 replies a month free](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) for each number, then per reply ([21, section 4](21-one-inbox-and-order-engine.md#4-what-it-costs)) |

A **business portfolio** is Meta's folder for a business. Many small sellers have never heard of it, so our screen must explain it before they tap.

**Three separate buttons, all optional.** A shop with only Instagram works fully. A shop with none still has its page, orders and in-app chat.

### Which Instagram sign-in

Meta has two that need no Facebook Page. You choose **before** Meta's review, because each asks for different permissions.

| | **Unified Login** | Instagram Login |
|---|---|---|
| Meta says | [Recommended for new apps. New features come only here](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login) | For apps that already use it |
| Seller needs a portfolio | **Yes** | No |
| The key | Belongs to the business. We [choose if it ends](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/authentication) | [Ends after 60 days](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) unless we renew it |
| Our code today | The Connect button uses this | Only the key you make by hand for `.env` |

**My pick: Unified Login.** One thing could change it: Meta's pages do not say what happens to a seller with **no** portfolio. Try it once with a fresh account. If they get stuck, use Instagram Login.

## 3. What happens inside

```mermaid
flowchart LR
  A[Seller taps Connect] --> B[Signs in on Meta's page]
  B --> C[Key locked for this shop]
  C --> D[News switched on]
  D --> E[Message or comment arrives]
  E --> F[Saved once, right shop, right person]
  F --> G[AI reads it and the shop's facts]
  G --> H[Reply waits for the seller]
  H -->|one tap| I[Sent on the same app]
  I --> J[Quote, payment, order]
```

The buyer signs in nowhere and installs nothing.

## 4. What each part of the app does

| Part | With a real account | State |
|---|---|---|
| **channels** | Reads the news, finds the shop, sends replies | Works. A locked key for each shop |
| **identity** | Only the owner may connect or turn off. Staff can reply | Works |
| **chat** | One talk for each buyer. A reply typed in the Instagram or WhatsApp app shows here too, and stops our draft | Works |
| **ai** | Writes the reply from the shop's own facts | Works, same on all channels |
| **quotes** | Turns a talk and its photos into a price with a link | Works |
| **orders** | The order remembers which channel brought it | Works |
| **payments** | Buyer pays on our page, never inside Instagram | Pretend bank until Cashfree |
| **notify** | Order news goes into the open talk, or by our WhatsApp number | Talk works. WhatsApp needs approved message texts |
| **tasks** | "Reply before 6 pm", "Not delivered", "Connect again" | Works |
| **shop** | Links in replies open the right item | Works. Needs your website name |
| **assistant** | The seller asks "who is waiting?" across all channels | Works |
| **usage** | Counts how screens feel, with no names | Nothing to change |
| **admin** | You see which shops have a broken connection | Works |

## 5. The AI

**It does:** read the message, find the item, price, date and rules in that shop's own data, write the reply, and say when it is not sure.

**It never does:**

- Send by itself. The seller taps, one by one or many together.
- Guess a price that the shop has not given.
- Learn from Instagram, Facebook or WhatsApp messages. Meta's terms are strict here ([21, section 3](21-one-inbox-and-order-engine.md#3-metas-rules)).

**It cannot yet:** see what is inside a photo, hear a voice note, or be trusted fully in Hindi and Telugu. Those go to the seller.

## 6. The automations

| When | What happens | Needs a tap? |
|---|---|---|
| A buyer asks something | Reply is written | **Yes** |
| A comment asks the price | Private answer and public line are written | **Yes** |
| A buyer sends a photo and a wish | Quote form is filled from the talk | **Yes**, the seller sets the price |
| Quote has less than 24 hours left | Reminder to the buyer | No |
| Order booked, moved, ready, sent, cancelled | News to the buyer | No |
| Ready but not collected | Reminder on days 1, 3 and 7 | No |
| Order handed over | Asks for a review | No |
| Reply time is nearly over | Task on the seller's Home | No |
| Meta ends our key | Task: connect again | No |

Lines without a tap use **fixed words written by us**, never the AI. On Instagram and Facebook they go only while the buyer's 24 hours are open. After that only WhatsApp can carry them, and only if the buyer agreed.

## 7. The issues, and the answer to each

### Set by Meta. We can only work around them

| # | Issue | Our answer |
|---|---|---|
| 1 | Other people's accounts need [App Review and a verified business](https://developers.facebook.com/documentation/instagram-platform/app-review) | Udyam first, then the review. **This decides when you can launch it, not the code** |
| 2 | We can reply freely for only [24 hours](https://developers.facebook.com/documentation/business-messaging/messenger-platform/policy) | Task before it ends. Then the order page, or words to paste by hand |
| 3 | WhatsApp [broadcast lists stop](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users), and WhatsApp for Windows stops working with that number | Say it **before** they tap Connect. Never push WhatsApp |
| 4 | WhatsApp needs the seller's [own payment method at Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview) before we can send | Explain it. Typing in the WhatsApp app stays free |
| 5 | The seller must keep [Allow access to messages](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/eligibility-and-troubleshooting) on in Instagram | Read that error and show the exact setting |
| 6 | Meta can change its rules or stop our app | The shop's page, orders and in-app chat never depend on Meta |

### In our app. All built, tested without a real account

| # | Issue | What would go wrong | State |
|---|---|---|---|
| 7 | One key for each channel, in a file | Only you can connect | **Built.** Each key is locked (AES-256-GCM) with `APP_SECRET`, which is never in the database. A key copied to another shop does not open |
| 8 | No sign-in and return page | No Connect button for sellers | **Built.** Works for 30 minutes, for one shop, only in the browser that started it |
| 9 | "Turn off" only stops us listening | Meta keeps sending, and we keep a key we do not need | **Built.** Our key is deleted first, then Meta is told. If Meta does not answer then, it may still send, and we ignore it |
| 10 | Nobody tells us when a seller removes us inside Meta | The shop looks connected but is silent | **Built.** WhatsApp's goodbye news is read. For Instagram and Facebook every key is tried once a day, so we know within a day |
| 11 | No [deletion address for Meta](https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback) | Meta expects a way to ask for deletion | **Built:** the page `/delete-data`. Meta asks for an address like this, or an automatic one. We chose the page |
| 12 | After WhatsApp connects, we have [24 hours to ask for the old chats](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users), or the seller starts again | The connection is lost | **Built.** Asked at once |
| 13 | **Old photos** in those chats look like new ones to our code (tested) | Photos from months ago could appear as new messages | **Built.** Old chats are skipped and never stored |
| 14 | We do not check **which number** got a "STOP" | If our alert number and sellers' numbers share one Meta app, a buyer who stops one shop loses order news from every shop | **Built.** Only a STOP to our own number counts |
| 15 | All news is read one by one, for all shops | One slow photo makes every shop wait | **Built.** Three at a time. A slow photo holds up only the person who sent it |
| 16 | The 24 hours start when **we** read a message, not when it was sent | After a break the app shows more time than is left. Meta refuses the reply and the seller sees why | **Built.** Meta's time is used |
| 17 | You cannot see broken connections | You learn it from an angry seller | **Built.** Under "Stuck" on your desk, with the shop and the channel |

### Choices I made. Change them if you disagree

| Case | What happens |
|---|---|
| One Instagram account, two shops | Refused. One account belongs to one shop |
| A seller changes to another account while old chats exist | Refused today, because the buyers' IDs would point to the wrong people. Later: keep the old one closed and start fresh |
| The same buyer on Instagram and WhatsApp | Two people, until a phone number or the seller joins them. Never by name |
| Seller wants to send a photo from our app | Not yet. They send it in Instagram, and it shows here |

## 8. The order of work

Each step ends with a test you can see.

| Step | Who | What | Cost |
|---|---|---|---|
| **A** | You and me | Your own test accounts: WhatsApp, then Facebook, then Instagram ([SOP-08](../sops/08-test-with-real-accounts.md)) | ₹0 |
| **B** | Me | **Done.** The Connect button and issues 7 to 17, tested against a stand-in for Meta | ₹0 |
| **C** | You | Udyam. Then a website name and a privacy page | Udyam is free. The name is paid |
| **D** | You, with my help | Meta checks the business, then the app. It wants [videos of the app being used](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers) and a login for the reviewer | No fee found |
| **E** | Both | Three friendly sellers, Instagram only. Then Facebook, then WhatsApp | AWS running by then |

**Why A comes first:** our code has only ever met a pretend Meta. A real account will show mistakes while they are cheap.

**Why Instagram first in E:** it is where these sellers already talk to buyers, and it costs them nothing. WhatsApp has the most catches, so it comes last.

**While you wait for Meta:** sellers can already use the page link in their bio, orders and in-app chat. Only the inbox waits.

**A limit you will not reach soon:** by default we can connect [10 new WhatsApp accounts a week](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview), and 200 after Meta's checks.

## 9. Not sure yet

| Question | How we find out |
|---|---|
| **If WhatsApp's sign-in works from a plain link.** Meta describes it with its own script on the page. Our safety rules block outside scripts, so we use a link | Step A. If not, one page must load Meta's script |
| What a seller without a business portfolio sees | Step A, with a fresh account |
| If one sign-in can cover Instagram and Facebook together | Step A. Until then, separate buttons |
| If buyers get the same ID under both Instagram sign-ins | Choose the sign-in before the first real seller, so it does not matter |
| How long Meta's review takes | Meta gives no fixed time in the pages I read |

## 10. For whoever runs the server

| Setting | What it is |
|---|---|
| `META_APP_ID`, `META_APP_SECRET` | Your app at Meta |
| `META_INSTAGRAM_LOGIN`, `META_FACEBOOK_LOGIN`, `META_WHATSAPP_LOGIN` | The number of each sign-in window ("configuration ID") you make at Meta. A channel without one cannot be connected by sellers |
| `SITE_URL` | Meta sends the seller back to this address plus `/api/meta/back` |
| `APP_SECRET` | Locks every key. **If it is lost or changed, every seller must connect again.** Keep a copy in a safe place |

The code is in `src/modules/channels/connect.ts`.
