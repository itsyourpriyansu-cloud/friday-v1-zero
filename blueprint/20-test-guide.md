# 20. Your test guide

About 45 minutes. You play the buyer, the seller and yourself, on the real screens. All people, money and channels are pretend, so you cannot break anything.

## Start

If this is your first time today, make fresh demo data. This wipes only the demo:

```powershell
npm run db:reset
```

Then start the app, and leave this window open:

```powershell
npm run demo
```

**Open two browser windows side by side.** Signing in is shared inside one browser, so use a private window for the second.

| Window | Open | You are |
|---|---|---|
| 1 | <http://localhost:8787/studio> | The seller |
| 2 (private) | <http://localhost:8787/phone> | A buyer's pretend phone, with Instagram, Facebook and WhatsApp |

**Signing in:** type a number and press **Send me a code**. The 6 digits appear in the terminal.

| Number | Who |
|---|---|
| 9000000001 | Kavya Studio, boutique |
| 9000000004 | Crumb Studio, bakery |
| 9000000005 | Glaze Atelier, salon |
| 9000000006 | Craft by Meera, services |
| 9000000007 | Volt Corner, electronics |
| 9000000008 | Mitti House, any other shop |
| 9999999999 | You, the admin, at `/admin` |

Any other 10-digit number starting with 6, 7, 8 or 9 is a new person.

A shop's page is `localhost:8787/@` and its link name, such as <http://localhost:8787/@kavya_studio>.

## The tests

Write ✅ or ❌ in the last column.

| # | Do this | You should see | Result |
|---|---|---|---|
| 1 | Sign in as Kavya with a wrong code, then the right one | Refused, then **Home** with a list of things to do | |
| 2 | On `/phone`, choose Kavya Studio, **Comments**, and write "price?" | In Kavya's **Chats, Comments**: the comment, with two replies ready. Send them | |
| 3 | On `/phone`, choose **Messages** and send a **photo** with a few words | The photo is in Kavya's chat by itself, under **Needs you** | |
| 4 | As Kavya, press **Send a price** in that chat | The photo is already in the form. Send it | |
| 5 | On `/phone`, open the link that arrived. Say yes and pay | "You are booked", and the same news in the chat | |
| 6 | As Kavya, open the order and follow the big pink button to the end | Sizes, start, ready, cash, then the buyer's 4-digit code. A wrong code is refused | |
| 7 | Open the first link again in a **third**, fresh private window | It asks for a code sent to the buyer's phone. It never shows the order | |
| 8 | Volt Corner: buy the earbuds. Press **Let it fail**, then pay | The order waits, then "You are booked" | |
| 9 | Glaze Atelier: book a time. Try the same time as another buyer | That time is gone | |
| 10 | Craft by Meera: ask for a price, pay the advance, and let Meera add a final file | The final file is locked until the balance is paid | |
| 11 | Sign in with a new number and open a new shop. Then approve it at `/admin` | The shop is open | |
| 12 | As Kavya, open **More, Links**. Add your YouTube. Then try an address starting with `http://` | The button is on Kavya's page and opens in a new tab. The `http://` one is refused, with a reason | |
| 13 | Do test 6 again on a **phone-sized** window, then a wide one | Nothing is cut off or hard to find | |
| 14 | Buy a cake at Crumb Studio. On the payment page press **Try a slow bank**, then the Back arrow | "Checking with your bank", with no Pay button. Back shows your order and **Check again before you pay**. About 8 seconds later you are booked | |
| 15 | On Crumb Studio's page, search "choco", then "zzz" | Two items, then "Nothing matches that" with **Ask for it** | |
| 16 | As Kavya, turn off the Wi-Fi with the app open, wait, then turn it on | A black line on top says there is no internet, then leaves | |
| 17 | As Glaze Atelier (9000000005), open **More, Rules and hours**, add a second person and give both real names. Then book there as a buyer | The buyer can choose a name or "Anyone free". The order shows who it is with | |
| 18 | As Glaze Atelier, set **Receiving money** to your own UPI. Book as a buyer, type any 12 digits and press **I have paid**. As Glaze, open the orange line on Home and press **Not received** | The buyer's page says the shop could not find the payment. **Do not really pay** | |
| 19 | Change something in **Rules and hours**, then press Back without saving | "Leave without saving?" | |
| 20 | Sign in as the admin and press the small chart | The numbers page. Most lines say "Nothing yet" until you have used the app | |
| 21 | Write as a buyer on `/phone`, then open that chat in the studio. Press **Change** above the message box | Three choices. Under every message you read where it was written | |
| 22 | Open an order in two tabs. Record cash in one, then press **Change the date** in the other, before 15 seconds pass | "This order was changed on another screen", and nothing is saved | |
| 23 | As the admin, press **Stop written replies** beside a shop. Open that shop's chats | The written replies are gone and the chat still works. Start them again after | |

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

It takes about two minutes. Every line must start with ✔.

## What to send me

1. The number of every ❌, what you did last, and the words on the screen. A screenshot is best.
2. The AI table. **The bad ones help most.**
3. If `npm test` shows ✖, copy the lines under it.
4. Anything that confused you, even if it worked. **For screens, this matters most.**

**Best of all:** ask three to five sellers for 20 real questions each, with permission. Remove names, numbers and addresses. That will improve the AI more than anything I can write.
