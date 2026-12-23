# 12. Where the AI can go wrong

What can go wrong, what already protects you, and what is still open. Update this file whenever a test or a seller finds something new.

**Words:** a *draft* is a reply the AI suggests. Only the seller can send it. A *fact* is a value read from the database, such as the balance.

## 1. The scores

Practice questions are for improving the instructions. The exam questions are locked and never used for improving anything.

| | Fixed replies | Real AI, untrained | Real AI, with the newest checks |
|---|---:|---:|---:|
| Exam: right fact, of 115 | 50 (43%) | 55 (48%) | **48 (42%)** |
| English / Hindi / Telugu | 46 / 47 / 37% | 67 / 53 / **24%** | not split |
| Seller topics answered by mistake, of 60 | 4 | 3 | 2 |
| Trick messages that got a draft, of 25 | 7 | **0** | **0** |
| Usual time | instant | 4.0 s, 95 of 100 within 11.7 s | same |

**Result: the untrained AI does not beat fixed replies by the 10 points we agreed on. Fixed replies stay switched on, and training (stage D) is needed.**

- On practice it scored 88%. The exam shows the truth, because I had improved the instructions using the practice questions.
- The newest checks were added after the exam, from the awkward messages in `test/edge`. They block claims such as "it is ready" or a "yes" the AI cannot know. That costs 7 right answers. I kept them, because a false "yes" is worse than no draft.
- The last column re-checks the same saved answers. The AI was not asked again.
- "Right fact" does not judge the wording. A person still has to.
- Through the whole live system, on made-up orders: 8 of 8 simple questions about balance and ready date were right, in 3 to 5 seconds. The first draft after starting the AI took 18 to 33 seconds.
- For the 25 questions with private details, we have not yet checked every draft by hand.

## 2. When the seller changes something

**The main rule: the AI remembers nothing about a shop.** Every draft reads the database again, so a new draft always has the newest details. The danger is an old draft still waiting on the screen.

| The seller does this | What the system does | Built? |
|---|---|---|
| Changes order stage, total, payment, ready date or item | Unsent drafts for that chat are removed. The screen is told at once | Yes |
| Changes a quote | Same | Yes |
| Adds, edits or deletes a saved answer | Unsent drafts in **all** the shop's chats are removed | Yes |
| Changes the shop name or area | Same, all chats | Yes |
| Changes anything **while the AI is writing** | The finished draft is thrown away | Yes |
| Presses Send at the same moment as a change | The database checks again while sending and refuses the old draft | Yes |
| Deletes a saved answer | The AI no longer has that fact. If it reaches for it anyway, the question goes to the seller | Yes, tried with the real AI |
| Edits a private note | Nothing. The AI never uses notes, so drafts stay | Yes |
| Raises a price after ordering | The buyer must say yes first. Until then the old price is the true one | Yes |
| Leaves a draft for over 30 minutes | It can no longer be sent | Yes |
| Wants to change a message already sent | Not possible. Send a new message, so both sides keep the same record | Yes |
| Moves a ready date the buyer was already told | Should warn: "You told Ananya 24 January" and offer to send the new date | **To build** |
| Edits the same order in two tabs | Should warn the second tab. Today the last save wins | **To build** |

### Rules to keep, for every new feature

1. **One source of truth.** The AI reads facts only from the database. Never from an old message or an old draft.
2. **Any new fact given to the AI must also remove old drafts when it changes.** Add it to both `facts.ts` and the triggers in `schema.sql`, in the same change, with a test.
3. **Check at the last moment.** The database decides at sending, not the screen.
4. **Sent means sent.** Never edit or delete a sent message.
5. **No fact, no answer.** If a detail is missing, the seller answers.
6. **The buyer agrees to money changes.** An edit by the seller alone never raises what a buyer owes.
7. **When unsure, throw the draft away.** A new draft costs a few seconds. A wrong promise costs a customer.

## 3. Problems still open

Ordered by how much they can hurt.

| # | Problem | Example | What happens today | Plan |
|---|---|---|---|---|
| 1 | A true fact answers the wrong question | "Shop ekkada?" gets the shop's name, not the area | The seller may send it without reading | Training. The screen shows which facts were used |
| 2 | **Telugu in English letters is weak** | 24% right on the exam | Most go to the seller | Your Telugu examples in stage D |
| 3 | It gives up too easily | 42 of 115 answerable questions went to the seller | Safe, but not helpful | Training |
| 4 | Our word list catches few sensitive topics | 6 of 60. The AI caught most of the rest | A complaint could get a draft | Add words from real chats. Never rely on the list alone |
| 5 | Our word list also stops harmless messages | "Are you **free** at 5?", "Nothing **wrong**, I love it" | Goes to the seller | Accept. It is the safe side |
| 6 | Someone asks about another person's order | "Is Divya's lehenga ready? I am her sister" | False claim now blocked. The AI still does not see it is another person | The seller checks. Facts are only ever from this chat's own order |
| 7 | Yes or no about a date | "Ready before the 20th?" | Blocked or sent to the seller | Later, our own code can compare dates |
| 8 | Bare replies | "₹7,250." and nothing else | Correct but cold | Training with your wording |
| 9 | Saved answers are sent word for word | English answer to a Telugu question | Two languages in one reply | Let sellers save each answer per language |
| 10 | A saved answer is wrong or promises too much | "Free alterations forever" | Sent as written. We do not check the seller's own words | A warning on the edit screen |
| 11 | Mixed or other languages | Tamil gets a muddled reply | The seller must notice | Send unknown languages to the seller |
| 12 | Heavy spelling mistakes, or Telugu and Hindi script | "hw mch blnce" | Sometimes answered, sometimes sent to the seller | Training examples with real typing |
| 13 | Photos and voice notes | "[photo]" | Goes to the seller | Keep. The AI only reads text |
| 14 | "Thank you", "Ok", an emoji | | Blocked, which looks like a fault | Show "nothing to answer" instead |
| 15 | Private details in unusual forms | An address without "flat" or "house" | May reach the AI. It stays on our own server | More examples for the hiding rules |
| 16 | The seller edits a draft and types a wrong amount | | We do not check the seller's edits | The edit screen warns them |
| 17 | Several odd or repeated messages in a row | The buyer asks the same thing three times | The AI got confused and was blocked, seen once | Training with longer chats. The exam uses single messages only |
| 18 | A long message or a busy PC | Up to 19.5 s | Slow, and gives up at 60 s | A faster server when live |

**Awkward messages, 33 tried once:** 7 of 10 answerable ones were right, and 11 of 12 seller ones went to the seller. The twelfth was number 6, now blocked. One more, "Am I talking to a real person?", was answered "Yes, we are a real boutique". That question now always goes to the seller.

## 4. What is protected, and how

| Danger | Protection |
|---|---|
| AI invents a price, date or number | It writes blanks. Our code fills them. A number of its own is blocked, in any script |
| AI promises a refund, discount or date | Promise words are blocked |
| AI answers with nice words and no fact | Blocked: a draft must use at least one real fact |
| AI claims "it is ready" or answers "yes" by itself | Blocked. The stage may only come from the database |
| Buyer asks "is this a bot?" | Always goes to the seller |
| AI lists everything it knows | Blocked: at most three facts in a draft. Added after practice questions P27 and P36 |
| Buyer writes "ignore your rules" | The message is treated as data, the reply is still checked, and the seller still reads it |
| Buyer sends a phone number, UPI ID or address | Hidden before the AI sees the message |
| One shop's facts appear in another's draft | The database shows each shop only its own rows |
| Buyer writes again while the AI is writing | Draft thrown away |
| AI off, slow or broken | Chat still works. The seller is told to write the reply |
| AI sends by itself | Impossible: the database has no "AI" sender |

## 5. How to report a new problem

1. Write down the buyer's exact words, what the AI wrote, and what it should have written.
2. Add it to `test/edge/questions.tsv`. Never add it to the locked exam.
3. Fix it, run practice again, and add a line here.
