# 25. The screen plan, checked against the real app

**24 December 2026. Built and tested in the demo only. No real bank, no real Instagram, no real buyers.**

You gave me a plan with bugs, missing screens, a design system and measurements. I checked every claim against the code before touching anything. Most were right. Some were wrong, and doing them would have broken things that work.

## The bugs

| The plan said | What is true | What I did |
|---|---|---|
| 1. After saying yes to a price, the old link is dead | **Wrong.** The price link opens the order, on any phone | No change. A test now proves it |
| 2. A buyer whose bank is slow sees nothing useful | True | A page says "Checking with your bank". It has no Pay button. After 45 seconds it says the buyer can leave |
| 3. After five wrong pickup codes, the seller is not told | True | A red note says it is locked and what to do. The hand-over button is gone |
| 4. An order nobody collects cannot be closed | True | After 15 days: **They never collected it**. Before that, the page shows the date |
| 5. The advance with courier is charged wrongly | **Wrong.** The charge was always right, but the page did not explain it | The page shows exact rupees: now, and later |
| 6. 12 messages are missing | True, but it was **about 40** | All have a plain sentence. A test fails if a new one is forgotten |
| 7. The Chats number is old, and typing is lost on refresh | Half true. Typing was safe. The number was old, and the page jumped to the top | Both fixed |
| 8. Nothing is said when the internet drops | True | One line at the top, which leaves by itself. Adding a photo shows that it is working |
| 9. Buyers cannot search a shop | True | Search, when a shop has more than 5 items. It also looks in details such as "eggless" |

**Two bugs the plan missed:**

- Pressing Back from the payment page showed the order form again, so a buyer could order twice. Now it shows the order.
- The words on green labels were a little too faint. They are darker now.

## The second plan (v2.0)

It repeats the first plan and adds more. About half was already done above. This is the new part.

| The plan said | What is true | What I did |
|---|---|---|
| FS-02. When a seller taps "Not received", the buyer is not told on the page | True | A red note says the shop could not find the payment, and what to do. The button no longer says "Pay" |
| FS-03. Money that is stuck looks green, like it is already returned | True, and important | Six states, six sentences. Green only when the money is back |
| FS-06. If Instagram closes the page while an order is being sent, the buyer orders twice | True | Sending the same form again finds the first order. I broke the connection on purpose to check |
| FS-07. A chat link that the seller can also read opens a broken page | True | It asks the buyer to confirm their number first |
| FS-08. A price with courier shows a different amount than the bank takes | **Wrong.** The amount was right. Courier is paid with the balance | Only the lines from the first plan, which show both amounts |
| FS-10. "5 min left" feels like pressure | True. Your own rule in [01](01-corrections.md) says so | "We are keeping this place for you until 4:15 PM" |
| FS-12. A salon buyer cannot choose who does the work | True | With two or more people, the buyer picks a name or "Anyone free". Only that person's free times are shown, and both sides see the name |

### From the psychology list

| Built | Why it is honest |
|---|---|
| "Step 1 of 2" and "Step 2 of 2" | There really are two steps. The plan wanted three |
| The chosen day in the bill, and "No extra fees are added" | True today. If we ever charge the buyer, this line must go |
| Ready words for reviews | Unhappy words are just as easy to tap as happy ones |
| "Only people who ordered and paid can write here" | The server refuses anyone else |
| "Tell a friend about this shop" after an order is done | It sends the shop's link, never the private order link |
| Opening hours in the chat, and "A person there sends every reply" | True, because nothing is sent without the seller's tap |
| Urgent work first on Home, in its own colour | Only two kinds: a talk that closes within 4 hours, and a buyer who says they paid |
| The setup list starts with "Make your shop" already ticked | They did do that |
| "Leave without saving?" on the seller's pages | Works with the phone's Back button too. A photo or switch counts as a change |

## The design system

**The font is in the app (24 Dec).** Manrope comes from our own server, not from Google, so nobody is told who opens a shop. It is one 165 KB file that a phone downloads once and keeps. Its free licence is next to it in `web/manrope-licence.txt` and must stay there. Body text is now 17. Prices and times use natural digit spacing; only amounts in a bill use equal-width digits, so they line up. If you ever change the font file, give it a new name, because phones keep the old one for a year.

- **Pink buttons are deeper now.** White words on Core Pink `#FF3C75` have a contrast of 3.4 to 1. The rule for easy reading is 4.5. The deeper pink from your own design system, `#C81E56`, gives more than 5. Core Pink stays for the glow, switches and icons. To go back, change one line: `.btn` in `web/app.css`.
- Corners, title sizes and greys now come from one list at the top of `web/app.css`. A test refuses a corner typed by hand.
- Pages load with grey shapes instead of a spinner. Sheets on a phone have the small handle.

## What we now measure

| Question | Aim |
|---|---|
| How long until the screen is there? | 2.5 seconds |
| How long until a tap answers? | 0.2 seconds |
| Does the page jump while loading? | Under 100 |
| How long to fill in an order? | 90 seconds |
| How long to ask for a price? | 2 minutes |
| How long from paid to confirmed? | 15 seconds |

It also counts slow payments, searches that found nothing, broken screens, and which messages say no most often. For each kind of shop it shows how many replies were ready.

See it at `/admin`, with the small chart button, or run:

```powershell
npm run ux:report
```

**It cannot point at a person.** Only fixed names and numbers are stored. There is no name, phone, shop, link or typed word in it. The database refuses anything else, and rows are deleted after 90 days. Before real buyers, the privacy page must still say that we count this.

The numbers mean nothing yet, because only I have used it. We judge after 20 visits.

## What I did not do, and why

| Idea | Why not |
|---|---|
| "3 left in this batch" | We do not know if it is a batch. "Only 3 left" is true, and is already there |
| "Checking bank, locking your slot, unlocking details" with moving steps | We only wait for one answer. Showing steps that do not happen is a trick |
| Splitting the screens into about 30 files with a new core | The two big problems it wanted to solve, jumping pages and lost typing, are fixed without it. Moving everything now risks breaking working screens |
| One live line for the whole studio | Chats are already live. Home asks every 20 seconds, which is fine for the first shops. Do it when there are many |
| Loading pages before the tap, and page animations | Pages already have their data in about a quarter of a second on this PC. Measure on real phones first |
| Dark mode | Every screen needs checking again in dark. Better after 20 sellers have seen it |
| "How easy was it, 1 to 7" and a weekly question to sellers | Buyers already get a review. You will talk to the first 20 sellers yourself |
| WebP photos | Some iPhones cannot make them in a web page, and our code that removes the photo's location knows only JPEG and PNG |
| Each shop picks its own colour | Your design system has one living colour. Sellers can also pick one that nobody can read |
| Filter buttons | Demo shops have about 6 items. Search is enough |
| Switching the AI model from the admin page | One wrong tap would change every shop. It stays a command on this PC |
| One more "last look" page before sending many replies | The list with ticks is the last look. You asked for few taps |
| App pages saved on the phone for use without internet | They could keep private orders on a shared phone. Decide with AWS |
| PostHog, surveys, more files for the design system | Cost, more data about people, and no gain at this size |
| Special zero in order numbers | Order numbers never contain 0, O, 1, I or L |

## Still to do

| What | When |
|---|---|
| Terms, privacy, refund and complaint pages | Before Cashfree. They need your real business name and address |
| A try on a real phone, inside Instagram | Before showing 20 sellers |
