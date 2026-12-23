# 04. Low-level design

For whoever writes the code, person or AI. The database is in [schema.sql](schema.sql). If this text and the schema disagree, the schema wins, except for the boutique changes listed at the end of [07](07-your-decisions.md). Those go into the schema when building starts.

## 1. Code layout

```text
app/                    Next.js pages and API routes
  [handle]/             buyer store            /@crumbstudio
  o/[token]/            buyer's private order page
  q/[token]/            quote page
  studio/               seller
  admin/                you
  demo/[vertical]/      bakery, boutique, salon, services
src/modules/<service>/  index.ts is the only file others may import
src/verticals/          one settings file per seller type
worker/                 outbox, timers, queue reader
functions/              webhook-ingest, image-resize
infra/                  AWS CDK
db/                     schema.sql, migrations, checks
```

One repository, one `package.json`. Lint blocks imports into another module's inner files.

### Seller types are settings, not separate apps

| | bakery | boutique | services | salon |
|---|---|---|---|---|
| Capacity | per day | per day | per month, plus call slots | time slots |
| Default advance | 50% on quotes, 100% on menu items | 50% | 50% | 30% |
| Handover | pickup, buyer's cab | pickup, courier | online | at studio |
| "In progress" shows as | Baking | Stitching | Working on it | In session |
| Extra fields | eggless, allergens, message on cake | measurements, fabric | brief, revision limit | skin notes, chair |
| Needs FSSAI | yes | no | no | no |

## 2. States

### Order

```mermaid
stateDiagram-v2
  [*] --> pending_payment
  pending_payment --> confirmed: advance received
  pending_payment --> expired: hold ran out
  expired --> confirmed: paid late, place still free
  expired --> cancelled: paid late, place gone, refund queued
  pending_payment --> cancelled
  confirmed --> in_progress
  confirmed --> ready
  in_progress --> ready
  ready --> handed_over: code correct and fully paid
  handed_over --> completed: after 24 hours
  confirmed --> cancelled
  in_progress --> cancelled
  ready --> cancelled
```

A database trigger refuses any other step.

### The rest

| Thing | States |
|---|---|
| Quote | requested → sent → accepted, declined or expired after 48 hours, with one reminder. Price and terms freeze when sent. Reopening makes a new quote |
| Boutique steps | Booked, Cutting started, Ready, Handed over. Fabric received and Trial show only when the item needs them |
| Price change | proposed → accepted or refused by the buyer. The order changes only when accepted |
| Payment | created → captured or failed. Direct UPI adds **claimed** ("buyer says paid") |
| Refund | queued → sent → processed or failed. **manual** means the seller must send it by hand |
| Hold | held → confirmed or released |
| Store | draft → live ↔ paused. **suspended** is set by admin only |

## 3. Critical flows

### 3.1 Checkout

`POST /api/checkout` with `checkout_key`, a random ID made when the page opens.

1. If an order with this `checkout_key` exists, return it. This is what makes double taps safe.
2. Check that the store is live, the payment connection is active, the date meets the lead time and the plan limit is not reached.
3. Work out the price from the database. Never trust a price from the browser.
4. In **one transaction**: save the customer, order and items, then call `hold_bucket` or `hold_slot` for five minutes. Several buckets are taken in ID order.
5. After that commits, create the Cashfree order for the seller's `merchant_id`, using our payment ID as the order ID. Save it.
6. Return the `payment_session_id`. The browser opens Cashfree's checkout with it. The partner key never leaves the server.

If step 5 fails, the buyer can retry with the same key. The hold ends by itself.

### 3.2 Payment received

`webhook-ingest` saves the raw message to SQS and replies at once. It cannot read the database. The worker then:

1. Checks `x-webhook-signature` against the timestamp and the **raw** text. Bad signature: drop it and count it. Confirm in the test system which key signs payment messages. The docs name the partner key for [onboarding messages](https://www.cashfree.com/docs/api-reference/platforms/latest/merchant-onboarding/webhooks.md).
2. Finds the store from the `merchant_id` in the message.
3. Inserts into `webhook_events`, using `x-idempotency-header` as the event ID. Already there and processed: stop.
4. Asks Cashfree for the payment. Checks amount, currency, order ID, merchant and status `SUCCESS`.
5. Calls `record_capture`. The answer is `applied`, `duplicate` or `refund_queued`.
6. Marks the event processed in the same transaction as step 5.

The worker also asks Cashfree about unpaid orders every minute, from 1 to 30 minutes old, then hourly for a day. Orders therefore complete even if no webhook arrives.

The browser saying "payment successful" is never proof. It only triggers a check.

### 3.3 Paying late

| When the money lands | Result |
|---|---|
| Hold still active | Confirmed |
| Hold ended, place still free | Place taken again, confirmed |
| Hold ended, place gone | Order cancelled, refund queued, buyer told why |
| Order already fully paid | Extra payment refunded |

### 3.4 Direct UPI

1. Show the seller's UPI QR, the exact amount and the order reference.
2. Buyer taps "I've paid" and enters the UPI reference number. The payment becomes `claimed`, and the hold's `expires_at` becomes null so it cannot lapse.
   If the hold had already ended, the place is taken again when the seller confirms. If it is gone, the seller returns the money by hand.
3. Seller checks their bank app, then taps **Money received** or **Not received**.
4. Received calls `record_capture` with `manual:<payment id>`. Only then does the address open.
5. Remind the seller after 30 minutes and 2 hours. After 24 hours, flag it to admin.

Show sellers this warning: "Check your bank app, not a screenshot."

### 3.5 Balance and handover

1. Seller marks the order ready, with a photo. The buyer gets the balance request.
   If it stays unpaid or uncollected, remind on days 1, 3 and 7. After day 15 the seller may close it and keep the advance.
2. Balance is paid online, or the seller records cash. Cash is logged with who and when.
3. Buyer's page shows a 4-digit code: `HMAC-SHA256(server secret, order id)`, reduced to four digits. It is not stored, and no seller API returns it.
4. Seller types the code. A wrong try adds to `pin_attempts`. Five wrong tries lock the order until admin helps.
5. Correct code and full payment: `handed_over`. The address closes.

For courier, a tracking number replaces the code. For online work, original files unlock after full payment.

### 3.6 Cancelling

| Who | When | Money |
|---|---|---|
| Buyer, boutique | Before the seller marks "Cutting started" | Full refund |
| Buyer, other types | Before `cancel_cutoff_at` | Full refund |
| Buyer | After it | No automatic refund. Seller may choose one |
| Seller | Any time | Full refund, always |

"Cutting started" can be marked only after measurements are confirmed and any buyer's fabric is received. The buyer is told at once.

The rule is saved on the order at purchase, so later rule changes do not affect it. `cancel_order` returns the place and the worker sends the refund. If the seller's balance is too low, Cashfree puts the refund on hold. We mark it `on_hold` and ask the seller to add money. After 5 days it shows in admin.

### 3.7 Custom quote

1. Buyer sends the request form: photos, date, budget, notes. For boutiques, also measurements typed in or "measure me at the boutique". Chat opens now.
2. Seller sets the price, ready date and what is included, and may add one simpler version. Terms freeze for 48 hours and the date is **not** yet held.
3. Buyer opens `/q/<token>`, picks a version and accepts. This runs checkout, which holds the date.
4. If the date has filled up, say so and offer the nearest free dates.

### 3.8 Drops

A drop is a bucket with its own cap. Before opening, the page shows the start time. The server decides if it is open, not the phone's clock. `max_per_buyer` is counted by phone number.

### 3.9 Joining as a seller

Sign in → brand and area → first item and daily limit → payment connection, and FSSAI if food → preview → ask to go live → **you check their Instagram and phone, then approve** → live.

Live also needs a WhatsApp number for buyers. A store can be built and previewed before payments are connected. It cannot go live until they are.

## 4. API

Buyer routes need no login. Seller routes need a session, and the server checks membership of the store on every call.

| Route | Purpose |
|---|---|
| `GET /api/stores/:handle` | Public profile and menu. Area name only |
| `GET /api/stores/:handle/availability?from&to` | Free dates or slots |
| `POST /api/checkout` | Create order and hold |
| `GET /api/orders/:token` | Order status. The page asks every 3 seconds while paying |
| `POST /api/orders/:token/claim-upi` | "I've paid" for direct UPI |
| `POST /api/orders/:token/balance` | Start the balance payment |
| `POST /api/orders/:token/cancel` | Cancel by the rules |
| `POST /api/orders/:token/review` | Review after completion |
| `POST /api/orders/recover` | Lost link: reference and phone, then a code |
| `POST /api/quotes`, `POST /api/quotes/:token/accept` | Custom request and accept |
| `POST /api/uploads` | Permission to upload one photo |
| `GET /api/studio/today` | Orders due, balances owed, new requests |
| `GET /api/studio/orders?since=` | Order list. Refreshes every 10 seconds while open |
| `POST /api/studio/orders/:id/advance` | Move to the next step |
| `POST /api/studio/orders/:id/handover` | Check the code |
| `POST /api/studio/payments/:id/confirm` | Money received or not |
| `POST /api/studio/quotes/:id/send` | Send a quote |
| `PUT /api/studio/capacity` | Limits and blocked days |
| `PUT /api/studio/offerings/:id` | Edit an item |
| `POST /api/studio/payments/connect` | Get a fresh Cashfree onboarding link |
| `GET /api/studio/customers.csv` | Export customers |
| `POST /api/admin/stores/:id/decide` | Approve or reject a store before it goes live |
| `POST /api/admin/stores/:id/suspend` | Needs a written reason |

Errors look like `{ "code": "CAPACITY_FULL", "message": "Saturday just filled up." }`.

| Code | Status | Screen shows |
|---|---|---|
| `CAPACITY_FULL` | 409 | Nearest free dates |
| `PRICE_CHANGED` | 409 | Old and new price, ask again |
| `STORE_NOT_TAKING_ORDERS` | 409 | Message the seller |
| `QUOTE_EXPIRED` | 410 | "Ask to reopen", request kept |
| `BALANCE_DUE` | 409 | Amount owed |
| `WRONG_CODE` | 422 | Tries left |
| `TOO_MANY_TRIES` | 429 | When to try again |

## 5. Payment connections

```ts
interface PaymentProvider {
  createOrder(store, amountPaise, ourOrderId): Promise<{ providerOrderId; sessionId }>
  fetchPayments(store, providerOrderId): Promise<ProviderPayment[]>
  refund(store, providerOrderId, amountPaise, refundId): Promise<{ providerRefundId; status }>
  verifyWebhook(rawBody, timestamp, signature): boolean
}
```

| Mode | How it works |
|---|---|
| `cashfree` | Every call sends `x-partner-apikey` (ours) and `x-partner-merchantid` (the seller's). [Guide](https://www.cashfree.com/docs/partners/embedded/integration/gateway-integration.md) |
| `demo` | Always succeeds. Refused outside demo stores |
| `upi_direct` | No provider. Uses flow 3.4 |

**Checkout screen:** Cashfree's hosted page, opened with `cashfree.checkout()` and the session ID. We never build a card or UPI form.

**Connecting a seller:**

1. Create the merchant with name, email, phone and store address. Save `merchant_id`.
2. Ask Cashfree for an onboarding link and show it in a frame in the studio. It lasts one hour, so make a new one each visit.
3. The seller gives PAN, Aadhaar and bank details to Cashfree. **They never pass through our server.**
4. Wait for `onboarding_status` to become `ACTIVE`, by webhook and a daily check. Then the store may go live.

**Pages each store gets:** contact, terms, privacy, refund and delivery, filled from the store's own settings. Cashfree reviews them.

**Rules to remember:** Cashfree amounts are in rupees with decimals. Convert only inside this module, from whole paise. Send `x-idempotency-key` when creating orders and refunds. An order's expiry can be [5 minutes at the shortest](https://www.cashfree.com/docs/payments/online/resources/payment-lifecycle.md).

Your own subscription income uses your own Cashfree account and never mixes with this. For the pilot, send payment links and set `paid_until` by hand.

## 6. Messages

| Event | Buyer | Seller |
|---|---|---|
| Order confirmed | Order link | New order, date, amount |
| Quote sent | Quote link | |
| Ready, with any balance | Balance link, pickup time | |
| Late payment refunded | Reason and status | |
| Refund on hold | Refund is delayed | Add money to Cashfree |
| Handed over | Review link | |

- **Buyers:** every message shows in the app and goes to WhatsApp once they give permission. Wording, plans, replies and limits are in [09](09-whatsapp-and-alerts.md).
- **Sellers on Free:** phone (browser) and email alerts. **Sellers on paid plans:** WhatsApp too. On an iPhone, phone alerts work only after adding the site to the home screen.
- If a buyer gave neither WhatsApp permission nor email, their order page is the only record. Offer "Save this link" and "Send to my WhatsApp" (a normal share, no cost).
- Order updates may go out at any hour. Offers need consent, never go out from 9 PM to 9 AM, and stop at 2 per 14 days.
- Messages never contain the address or pickup code. They link to the order page.

## 7. Background jobs

One pattern: the worker takes due `outbox` rows with `FOR UPDATE SKIP LOCKED`, runs them, and sets `done_at`. Failures retry after 1, 5, 30 and 120 minutes, then alert you. Every job must be safe to run twice.

| Job | Runs |
|---|---|
| Release ended holds, expire their orders | every minute |
| Ask Cashfree about unpaid orders | every minute |
| Expire quotes, send quote and collection reminders, complete handed-over orders | hourly |
| Delete chats 14 days after the order or quote ends | daily, 3 AM |
| Check sellers' Cashfree status | daily |
| Delete old photos and data | daily, 3 AM |
| Compare our payments with Cashfree's | daily, 4 AM |

The last one is your safety net. Any mismatch emails you.

## 8. Security and privacy

| Area | Rule |
|---|---|
| Seller login | Google or email code, through Better Auth, which adds its own session tables. 30-day session. Ask again before payment changes |
| Admin login | Same, plus an authenticator app |
| Store isolation | Each request sets `app.store_id` inside its transaction. The app uses `app_user`, never the owner login |
| Unfiltered tables | `users`, `stores`, `store_members`, `creator_applications`, `webhook_events`, `outbox` and `audit_log` have no store filter. Reach them only through their own module |
| Buyer links and webhooks | They arrive with no store. `find_store` turns the link or merchant ID into a store ID, then the normal filter applies |
| Order link | 32 random bytes. Only its SHA-256 is saved. Pages send `Referrer-Policy: no-referrer` and are never cached or indexed |
| Address | Read only through `pickup_address_for_buyer` and `address_for_member` |
| Cashfree partner key | One key for all sellers, so guard it most. Encrypted in Parameter Store, readable only by the server, never logged, replaced yearly or after any scare |
| Uploads | Images only, 10 MB. Re-encoded, which removes location data. Private links last 10 minutes |
| Logs | Order references only. No phones, names, addresses or tokens |
| Text from people | Shown as plain text. No HTML |

### Limits on use

| Action | Limit |
|---|---|
| Checkout | 10 an hour per phone, 30 an hour per IP address |
| Unpaid holds | 2 at once per phone and store |
| Lost-link codes | 3 a day per phone, 20 a day per store |
| Quote requests | 5 a day per phone |

With one server, count these in memory. Move the counts to PostgreSQL when a second server is added.

### How long data is kept

| Data | Kept |
|---|---|
| Orders and payments | As long as tax law needs. Ask your accountant. The old plan has no figure |
| Request photos not used in an order | 30 days |
| Proof photos and courier addresses | 90 days after handover |
| Unpaid orders' personal details | 30 days |
| Rejected applications | 90 days |

A person can ask to see or delete their data. Records needed for tax stay, with everything else removed.

## 9. Plan limits

Count in `usage_counters` inside the checkout transaction. At the Free limit, buyers may still place 5 more orders that month, and the seller is told at orders 10, 15 and 18. After that the store shows "Taking orders again from the 1st" with a WhatsApp link. Orders already paid are never blocked.

## 10. Tests

**Already passing**, on PostgreSQL 18 on this computer:

- [schema.check.sql](schema.check.sql) covers ten groups of rules on stock, late payment, repeated webhooks, refunds, slots, addresses and store isolation.
- I broke four rules on purpose, and the checks caught each one.
- 2,000 purchase attempts from 40 buyers at once for 10 places, with some holds already ended and every payment message sent twice: never more than 10 places taken. In the latest run, 11 payments were captured, 10 orders were confirmed and 1 was queued for refund.
- 200 attempts at one time slot: one booking.

**Still to write, before real money:**

| Test | Proves |
|---|---|
| Cashfree test system: pay, fail, close the app midway, refund | The whole money path |
| Forged, changed and repeated webhooks | Fake payments are refused |
| Seller A calls every studio route with seller B's IDs | Isolation holds in the app too |
| Search every seller response for the pickup code | It never leaks |
| Search every public response for the address | It never leaks |
| Checkout inside Instagram on a cheap Android phone and an iPhone | The real buying situation |
| Restore yesterday's backup | Backups work |

## 11. Where the screens fit

IDs are from the Brilliant design file. Follow the screens except where [01](01-corrections.md) changes them.

| Screens | Built in |
|---|---|
| M01 to M36, CD0 to CD13 | Shared buyer store and bakery |
| BT, SL and SV sets | Same pages with that type's settings |
| VM01 to VM28, VD0 to VD15 | Seller studio |
| OB01 to OB12, LP-O and LP-M | Joining. Use the waitlist version |
| AD0 to AD8, AM01 to AM12 | Admin. Launch needs applications, stores, orders and refunds only |
| UX-C, UX-V, UX-D | Later, with your own AI model |
| MKT, LP-A | Landing page, after your new concept |
