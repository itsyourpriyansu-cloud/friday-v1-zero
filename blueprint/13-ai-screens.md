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
