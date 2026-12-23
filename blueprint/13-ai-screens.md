# 13. The AI screens

Added on 23 December 2026 to your Brilliant project as a **new canvas: `12 - AI Reply Assistant`**. No existing canvas was changed.

## What I found

I searched all 12 canvases. AI appeared in these places, mostly from the older plan:

| Already designed | Fits today's plan? |
|---|---|
| Boutique chat, seller phone and laptop (VBT10, VBT-D5) | Chat yes. It had **no AI draft in it** |
| Quote helper that replies to buyers by itself (UX-V3, OB08, VBT02) | **No.** You decided the seller sends every reply |
| Morning helper, review reply helper (UX-V2, UX-V4, UX-D2) | Later ideas. Not in the first version |
| Admin AI cost cards (AD6) | Partly. They assume a paid outside AI, and yours is your own |

**Missing: every state of the reply assistant we built.** Those are now designed.

## What was added

11 boards, 46 screens: 24 phone and 22 laptop. The first board is a map of every state. Laptop screens have the same number with a D.

| Screen | What it shows | Backend today |
|---|---|---|
| RA-01 | Chats list | List works. Labels such as "Needs you": to build |
| RA-02 | Ask for a suggestion | Works |
| RA-03 | Writing a suggestion | Works |
| RA-04 | Suggestion ready, with the facts it used | Works |
| RA-05 | Edit before sending | Works |
| RA-06 | Tell us it is wrong | Works |
| RA-07 | Reply sent | Works |
| RA-08 | Only you can answer | Works |
| RA-09 | No answer found, save one for next time | Works |
| RA-10 | Buyer wrote again, old draft removed | Works |
| RA-11 | You changed the order, old draft removed | Works |
| RA-12 | No suggestion this time (blocked, off, slow or too old) | Works |
| RA-13 | 20 of 20 used | Works |
| RA-14 to 16 | Saved answers: list, edit, delete | Save and delete work. "3 buyers asked": to build |
| RA-17 | Settings, with an off switch | **To build** |
| RA-18 | Ready date moved, tell the buyer | **To build** |
| RB-01 to 04 | Buyer: sent, reply arrives, not sent, chat deleted | Works. The offline retry button is app work |
| RC-01, 02 | Admin: health, results, reports | Data is saved. Pages: **to build** |

On the laptop, the chat list is always visible beside the chat, so RA-01 has no separate laptop screen. RA-14 and RA-15 share one.

## Canvas 13: the seller's AI dashboard

You asked if the seller has a place to manage the AI. **There was none.** The older canvases have a "Vendor AI Mastery Studio", but it lets the AI reply by itself, which is against your rule. So I added a second new canvas, **`13 - Seller AI Studio`**: 11 boards, 20 screens, each for phone and laptop (40 in all).

| Screen | What it shows | Backend today |
|---|---|---|
| AS-01 | **Dashboard**: is it on, results, suggestions left, things to do | Sent, edited, reported and monthly use are saved. Page: to build |
| AS-02 to 06 | Its other states: first day, setup not finished, turned off, not working, loading | To build. Off switch: to build |
| AS-07 | Setup 1: shop name, area, languages | Name and area are saved. Languages: to build |
| AS-08, 09 | Setup 2: the ten answers, one question at a time | Saving answers works. Progress and page: to build |
| AS-10 | The same answer in Telugu or Hindi | Works in the backend |
| AS-11 | Warning for risky words, and no internet | To build |
| AS-12 | Setup finished, with a practice question | To build |
| AS-13 | Orders with old details | Data is saved. Page: to build |
| AS-14 to 16 | Teach it: missed questions, teach one, nothing to teach | To build. Follows [15](15-how-the-ai-learns.md) |
| AS-17, 18 | Permission to learn, and learning is on | To build. Needs your decision in [15](15-how-the-ai-learns.md#3-what-to-save-from-each-real-chat) |
| AS-19 | Results for each language | Language is not saved yet: to build |
| AS-20 | What a newer version does better | To build |

The second board, "What a seller must provide", is the same list as [14, section 5](14-ai-training-and-vendor-data.md#5-what-a-seller-must-give-us). Numbers on these screens are samples. Pictures are in `docs/preview_13_*.png`.

I also corrected canvas 12's admin screens. They still said fixed replies were in use.

## Canvas 14: the inbox and your controls

Added for your bulk approval idea: **`14 - Inbox and Control`**, 12 boards, 23 screens, each for phone and laptop. Laptop numbers end in D. The plan behind it is [17](17-the-backbone.md).

| Screen | What it shows | Backend today |
|---|---|---|
| IB-01, 02 | Ready replies in groups. Tick, untick, send | Works. Groups by kind: to build |
| IB-03, 04 | Last look before sending. Sent, with one held back because the order changed | Works. The last look is a page to build |
| IB-05 | Only you can answer, with the reason | Works |
| IB-06, 07 | Add a missing detail once, and the list of all missing details | Works. Count of buyers waiting: to build |
| IB-08 | A listing with the details its shop type needs | Works |
| IB-09 to 11 | Being prepared, all answered, paused or offline | Partly |
| IB-12 | Free plan, one at a time | Works |
| IB-13 to 15 | The same inbox for a bakery, a salon and a service seller | Works |
| IB-16 to 18 | Buyer: asks about their own order, asks for private details, sends too many messages | Works. Quick question buttons: to build |
| AC-01, 02, 05 | You: is it working, which shops use it, pause for everyone | Data is saved. Pages: to build |
| AC-03, 04 | You: change or undo a version, limits and alerts | Versions work. Alerts: to build |

"Works" means the backend does it and the test page shows it. The designed page is not coded yet. Shop numbers are samples. I checked pictures of every board, but have not opened this canvas inside Brilliant. Pictures are in `docs/preview_14_*.png`.

## Rules these screens follow

- Same parts as your design: Manrope, white cards, pink and lilac, dark hero, your icons and logo. Icons were copied from your canvases, not redrawn.
- **Buyers never see the words "AI draft".** They see "Kavya reads every reply before it is sent", which is true.
- The seller always has a box to write their own reply, in every state.
- Every "no" says what happened and what to do next.
- Buttons are at least 44 high, and the smallest text is 11.
- Sample numbers in the admin screens are made up. The two exam scores are real.

## Old AI ideas to clean up later

The older canvases still show the AI replying to buyers by itself, a price per AI message, and "Razorpay". They are **not** the plan. Follow [07](07-your-decisions.md) and canvas 12. I did not edit them, because you may want to keep the history.

## Checked

Opened in Brilliant on 23 December 2026: all 11 boards load, and layers and auto layout can be edited. One phone board was compared closely with its picture. Pictures of every board are in `docs/preview_12_*.png`.

Canvas 13 was opened the same day: all 11 boards load, and two were looked at closely.
