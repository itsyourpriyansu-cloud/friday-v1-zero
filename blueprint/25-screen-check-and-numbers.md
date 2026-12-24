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

## The design system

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
| Manrope, the font of the design system, with text size 17 | When you say yes to the download: one free file, 165 KB |
| Terms, privacy, refund and complaint pages | Before Cashfree. They need your real business name and address |
| A try on a real phone, inside Instagram | Before showing 20 sellers |
