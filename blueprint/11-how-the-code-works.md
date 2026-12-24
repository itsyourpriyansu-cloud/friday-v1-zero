# 11. How the code works, in plain words

Read this beside the test page. It grows with each stage.

## The idea in one picture

Think of a small boutique office:

| In the office | In our code | File |
|---|---|---|
| The record book. Nobody may write a wrong entry | **Database** | [db/schema.sql](../db/schema.sql) |
| The receptionist, who takes and passes on messages | **Server** | [server.ts](../server.ts) |
| The rules the receptionist follows | **Chat code** | [src/modules/chat/index.ts](../src/modules/chat/index.ts) |
| An assistant in the back room who writes draft replies | **Worker** | [worker/index.ts](../worker/index.ts) |
| The strict checker who reads each draft | **Checks** | [src/modules/ai/checks.ts](../src/modules/ai/checks.ts) |
| The shop manager, who answers Kavya and makes changes after her yes | **Seller's assistant** | [src/modules/assistant/](../src/modules/assistant/index.ts) |
| The list on the wall: who may do what | **Permissions** | [src/permissions.ts](../src/permissions.ts) |
| The signboard: which counter does what, and for whom | **Address list** | [src/routes.ts](../src/routes.ts) |
| The rules of each kind of shop | **Shop types** | [src/shop-types.ts](../src/shop-types.ts) |
| The order desk and the cash desk | **Orders, payments, quotes** | [src/modules/orders/](../src/modules/orders/index.ts), [payments/](../src/modules/payments/index.ts), [quotes/](../src/modules/quotes/index.ts) |
| The person who taps the buyer on the shoulder | **Alerts** | [src/modules/notify/index.ts](../src/modules/notify/index.ts) |

The assistant works in the back room so that a slow AI never makes a customer wait at reception.

## Run it yourself

Run these in the project folder, one at a time.

```powershell
npm install
```

```powershell
npm run db:reset
```

This wipes and rebuilds the **demo** database only. Then:

```powershell
npm run demo
```

**To buy, sell and approve shops yourself, open <http://localhost:8787> and follow [the test guide](20-test-guide.md).**

For live chat and the AI inbox, open <http://localhost:8787/demo> and pick a shop at the top. The seller's inbox is there too: untick what you do not want, then press **Send ticked replies**. Press Ctrl+C to stop. To run every test, which takes about two minutes:

```powershell
npm test
```

## Try the AI yourself

This is a chat in the command line. You play the buyer and our own trained AI answers. Nothing is sent to anyone. In the project folder run:

```powershell
npm run try
```

It starts at once and needs no extra memory.

| Type | To |
|---|---|
| Any message, in English, Hindi or Telugu | Ask as a buyer |
| `/order`, `/ready`, `/quote`, `/ask` | Change the situation |
| `/full`, `/bakery`, `/salon`, `/services`, `/electronics`, `/general` | A complete order in each type of shop |
| `/facts` | See what the AI may use |
| `/new` | Forget the chat |
| `/quit` | Stop |

After each answer it asks "Good?". Type **y**, **n**, or the reply you would have written. Your own replies are saved on this PC in `.local/my-tests.jsonl` and become the first training examples.

## What happens when Ananya writes "Balance entha?"

1. **Her phone sends the message with a random ID.** If the network is bad and it sends twice, the same ID means we save it once.
2. **The server checks her secret link.** Buyers have no password. The link opens one chat only. We store a scrambled form of the link, so a stolen database does not reveal it.
3. **The database gives the message the next number:** 1, 2, 3. Only one message at a time may take a number in each chat. So a phone that has seen message 7 knows it has 1 to 6.
4. **The database announces "chat 25 changed".** It never announces the words.
5. **The server sends the new message to every open screen of that chat.** If a phone loses signal, it returns and says "I have up to 7", and gets the rest.

## What happens when Kavya asks for a draft

1. A request goes into a queue as **waiting**.
2. The worker takes it and has 90 seconds. If the worker dies, another takes over after that. After three tries it is marked failed.
3. Phone numbers, emails, UPI IDs and addresses are hidden.
4. **Refunds, discounts, complaints and date changes go straight to Kavya.** The AI is not even asked.
5. The AI gets the chat and the **names** of the facts, such as `balance`. It is not given their values.
6. Our own model only finds the topic, and our code picks the sentence: "Mee balance {{balance}} andi."
7. The checker refuses any number, date, price, promise, or claim such as "it is ready" that the AI wrote itself.
8. Our code fills the blank from the database: ₹3,100.
9. If Ananya wrote again, or Kavya changed the order meanwhile, the draft is thrown away. All the rules are in [12](12-ai-limits-and-edge-cases.md#2-when-the-seller-changes-something).
10. Kavya edits and presses Send, or approves many at once in the inbox. In the inbox, each reply is worked out again and sent only if every word is still the same. **The database has no "AI" sender, so an AI message cannot be saved.**

## What happens when a buyer pays

1. **Checkout.** Our code checks the price, the date and the shop's rules. It never trusts a price sent by the phone.
2. **Hold.** The place is kept for 5 minutes. If 40 buyers want 10 places, 10 get one, and the database refuses the 11th.
3. **Pay.** The bank tells our server "paid", with a signature. We check the amount too.
4. **Booked.** The order, the payment and the message to the seller are saved together, or not at all.
5. **If the bank's message is lost,** the worker asks the bank itself within a minute.
6. **If money arrives late,** the order is booked if the place is still free. Otherwise all of it goes back. Paid twice? The second payment goes back.
7. **Handover.** The buyer sees a 4-digit code only when everything is paid. The seller types it. After five wrong tries only you can unlock it.

## What happens when Kavya types "increase the lehenga price by 10%"

1. **Understand.** A small model of our own picks one tool from a fixed list of 25. Here it picks "set price".
2. **Permission.** Is Kavya the owner? A helper is told no.
3. **Find.** The lehenga is looked up in this shop only. If two items fit, it asks which one.
4. **Show.** Our code works out the new price. Kavya sees ₹24,500 → ₹26,950. **Nothing has changed yet.**
5. **Yes.** The permission and the old price are checked again. The price changes, and the change is written in a history nobody can edit.
6. **Undo** works for 24 hours, if nobody changed the price since.

For how the AI is doing in every type of shop, run:

```powershell
npm run ai:report
```

For how fast the screens are and where people get stuck, run `npm run ux:report`. What it counts is in [25](25-screen-check-and-numbers.md#what-we-now-measure).

## Words you will hear

| Word | Meaning |
|---|---|
| **Git** | Saves a snapshot of the whole project at each step, so any step can be undone |
| **Commit** | One snapshot, with a note about what changed |
| **Push** | Sends your snapshots to GitHub, as a backup |
| **Transaction** | Several database changes that all happen, or none do |
| **API** | The list of requests the server accepts |
| **Hash** | A one-way scramble. You can check a match but not read the original |
| **Test** | A small program that uses the app and complains if the result is wrong |

## Why it is built this way

| Choice | Why |
|---|---|
| Rules live in the database | Even if the app code has a bug, a store cannot see another store's chats |
| One outside library, `pg` | Less to break, update and pay for. Three more are used only while developing |
| No Redis | PostgreSQL already does the queue and the announcements |
| The model in use is one row in a table | Going back to the old model is one change, with no restart |
| The pretend AI stays | Its fixed replies are the score any new model must beat |

## Test results, 24 December 2026

Run on your PC with `npm test`: **89 of 89 passed**, in about a minute. Six groups run side by side: rules and wording, seller's assistant, buying and selling, database rules, server and worker, and live chat under load.

| Target from [plan 10](10-ai-and-backend-first.md) | Result |
|---|---|
| 50 chats at once, 5,000 messages | None lost, none repeated, right order |
| Message arrives within 0.3 s, 95 of 100 | **0.03 s** with 50 buyers writing every 2 seconds |
| Same message sent 5 times | Saved once |
| Connection drops | All 205 missed messages arrived |
| Worker killed during a draft | Another worker finished it |
| Model switched off or too slow | Chat still works, seller is told |
| Buyer writes during a draft | Thrown away, 5 of 5 |
| Boutique A tries boutique B's chats, items, orders and changes | All refused |
| A helper asks for earnings or changes a price | Refused |
| 40 buyers want 10 places | Exactly 10 got one |
| Paid late, paid twice, wrong amount, lost bank message | Nothing lost, extra money returned |
| Strangers and other shops try every seller address | All refused |
| Buyer is told on WhatsApp, and the link opens the same chat | Works with a pretend WhatsApp |
| Switch model | Next draft used it |
| Chat after 14 days | Deleted |

**When all 50 chats fire as fast as they can,** delivery slows to about 2 seconds, at about 130 messages a second. The test's 100 pretend phones share one program with the server, which probably causes much of that. Measure again on AWS.

**What these tests do not prove:** how good a real AI is. Its scores are in [12](12-ai-limits-and-edge-cases.md). A fact can also be correct but answer the wrong question, which is why the seller reads every draft.

## Not built yet

| Missing | When |
|---|---|
| Learning from the seller's edits by itself | After real use, with permission |
| The screens in Hindi and Telugu | After sellers try English |
| Everything else is in [00](00-progress.md#is-the-backend-ready) | |
| The real WhatsApp connection | After your Meta business account |
