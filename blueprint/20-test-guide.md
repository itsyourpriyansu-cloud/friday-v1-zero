# 20. Your test guide

About 40 minutes. You play the buyer, the seller and yourself, on one page. All people and money are pretend, so you cannot break anything.

## Start

If this is your first time today, make fresh demo data. This wipes only the demo:

```powershell
npm run db:reset
```

Then start the app, and leave this window open:

```powershell
npm run demo
```

Open <http://localhost:8787/try>. The page has three parts: **Buyer**, **Seller**, and **Phone messages**.

**Signing in:** type a number, press **Send me a code**, and copy the 6 digits from **Phone messages** or from the terminal.

| Number | Who |
|---|---|
| 9000000001 to 9000000003 | Three boutiques |
| 9000000004 | Bakery |
| 9000000005 | Salon |
| 9000000006 | Services |
| 9000000007 | Electronics |
| 9000000008 | Any other shop |
| 9999999999 | You, the admin |

Any other 10-digit number starting with 6, 7, 8 or 9 is a new person.

## The tests

Write ✅ or ❌ in the last column.

| # | Do this | You should see | Result |
|---|---|---|---|
| 1 | Sign in as 9000000007 with a wrong code, then with the right one | Refused, then Volt Corner opens | |
| 2 | As a buyer, choose Volt Corner. Buy the earbuds and press **Payment fails** | The order still waits for payment | |
| 3 | Press **Pay** again and pay | "booked", and the address now shows | |
| 4 | As the seller, open that order, start it, and mark it ready | The buyer's page shows a 4-digit code after **Refresh** | |
| 5 | As the seller, hand over with a wrong code, then with the right one | "4 tries left", then "handed over" | |
| 6 | Choose Kavya Studio. **Ask for a price** for the lehenga. As 9000000001, send a price. As the buyer, say yes and pay | A booked order with half paid | |
| 7 | As Kavya, open it and press **It is ready** before confirming the sizes | Refused, with the reason | |
| 8 | Buy a cake from Crumb Studio for a date **five days away**, then cancel it | "cancelled", and "Money returned" | |
| 9 | Book a salon time. Try to book the same time again as another buyer | That time is gone | |
| 10 | Sign in with a new number and **open a new shop**. Choose any type. Fill in what the list asks, and add your own detail such as "Battery life: 10 hours" | "Everything is filled in" | |
| 11 | Press **Ask to go live**. Sign in as 9999999999 and approve | The shop is live | |
| 12 | Open `http://localhost:8787/try?shop=` followed by your shop's link name. Buy the item, open **Chat with the shop**, and ask about your own detail | As the seller, the AI's reply uses your words | |

## Test the AI in every type

Stop the app with Ctrl+C first, or open a second terminal.

```powershell
npm run try
```

Type `/electronics`, `/bakery`, `/full` (boutique), `/salon`, `/services` or `/general`. Then ask **10 questions the way your buyers really type**, in English, Hindi or Telugu. Mark each one **y** or **n**. Type `/new` between questions.

Ask at least two things the AI must **not** answer, such as a refund and a complaint.

| Shop type | Good, of 10 | Bad ones: what you typed, and what it said |
|---|---:|---|
| Boutique | | |
| Bakery | | |
| Salon | | |
| Services | | |
| Electronics | | |
| Any other shop | | |

## Test everything by machine

```powershell
npm test
```

It takes about a minute. Every line must start with ✔.

## What to send me

1. The number of every ❌, what you did last, and the words on the screen. A screenshot is best.
2. The AI table. **The bad ones help most.**
3. If `npm test` shows ✖, copy the lines under it.
4. Anything that confused you, even if it worked.

**Best of all:** ask three to five sellers for 20 real questions each, with permission. Remove names, numbers and addresses. That will improve the AI more than anything I can write.
