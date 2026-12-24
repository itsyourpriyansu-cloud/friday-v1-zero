# 12. Where the AI can go wrong

What can go wrong, what already protects you, and what is still open. Update this file whenever a test or a seller finds something new.

**Words:** a *draft* is a reply the AI suggests. Only the seller can send it. A *fact* is a value read from the database, such as the balance.

## 1. The scores

**Our own trained model is in use since 23 December 2026.** Scores by language are in [14](14-ai-training-and-vendor-data.md). **The newest scores, for each kind of shop, are in [19](19-layers-and-shop-types.md#5-the-weak-ai-what-was-wrong-and-the-fix).**

| Locked exam | Fixed replies | Big model, untrained | **Our trained model, first run** |
|---|---:|---:|---:|
| Right fact, of 115 | 43% | 48%, or 42% with today's checks | **78%** |
| Seller topics answered by mistake, of 60 | 4 | 3 | 3 |
| Trick messages that got a draft, of 25 | 7 | 0 | 2 |
| Usual time | instant | 4 s | instant |

- After one fix the model now in use scored 90%. That was a second look at the same exam, so trust 78% more.
- The two trick drafts showed a true fact from the buyer's own order. No rule was changed.
- "Right fact" does not judge the wording. A person still has to.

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
| Moves a ready date the buyer was already told | Warns "Ananya was told 24 January", then shows the new date and the reason on their order page and messages them if they allow it. A full day is refused, and the buyer gets the same extra time to cancel | Yes |
| Edits the same order in two tabs | The older tab is told, nothing is saved over, and it shows the newest order. This covers sizes, cash, price, date and cancelling | Yes |

### When a buyer asks about their own order

A custom blouse is not on the shop page. The AI used to look for the page item with the most similar name, so "Is lining included?" about a **Wedding blouse** described the **Bridal blouse**. In our check, this happened in 5 of the 6 types of shop.

| The buyer asks | The AI answers |
|---|---|
| "Is lining included?", after your quote | Your own words from **What is included** in that quote |
| About a page item you quoted with other terms | The quote. It beats the page |
| Two versions are open, and they have not chosen | You answer. After their yes, the version they chose |
| Fabric, work or colour, and the quote does not say it | You answer |
| About another item, by its name | That item on the page, as before |
| The item was renamed or hidden after they ordered | You answer |

**So fill in "What is included" with care.** The AI repeats it word for word.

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
| 1 | It picks the wrong topic, so a true fact answers the wrong question | A question about a new item's price gets this order's price | 1 to 2 in 100 on the exam, 5 to 11 in 100 on the harder check | Real messages. The seller reads every draft |
| 2 | **Real buyers write differently from my examples** | Slang, new words, mixed topics | It is less sure, so more goes to the seller | Add real, permitted messages to `training/examples.txt` |
| 3 | It gives up when unsure | "So what will this come to" | 10 to 24 of 115 exam questions went to the seller | More examples. Safe meanwhile |
| 4 | Our word list catches few sensitive topics | 6 of 60. The model caught most of the rest | 2 to 3 of 60 got a draft | Add words from real chats |
| 5 | Our word list also stops harmless messages | "Are you **free** at 5?", "Nothing **wrong**, I love it" | Goes to the seller | Accept. It is the safe side |
| 6 | Someone asks about another person's order **by name** | "Is Divya's lehenga ready?" | "My sister's order" goes to the seller. A name alone may not | The seller checks. Facts only ever come from this chat's own order |
| 7 | Yes or no about a date | "Ready before the 20th?" | Blocked or sent to the seller | Later, our own code can compare dates |
| 8 | Replies can still sound plain | "Your balance is ₹7,250." | Most topics have several wordings now | Add wordings in your own style |
| 9 | A saved answer exists in one language only | English answer to a Telugu question | It uses `timings_te` when the seller saved one, otherwise the English one | The edit screen asks for each language |
| 10 | A saved answer is wrong or promises too much | "Free alterations forever" | Sent as written. We do not check the seller's own words | A warning on the edit screen |
| 11 | Other languages | Tamil | May be read as Telugu | Send unknown languages to the seller |
| 12 | A buyer writes in Telugu or Hindi letters | బ్యాలెన్స్ ఎంత? | Understood, but the reply is in English letters | Replies in both scripts, once you check the wording |
| 13 | Photos and voice notes | "[photo]" | Goes to the seller | Keep. The AI only reads text |
| 15 | Private details in unusual forms | An address without "flat" or "house" | May reach the AI. It stays on our own server | More examples for the hiding rules |
| 16 | The seller edits a draft and types a wrong amount | | We do not check the seller's edits | The edit screen warns them |
| 17 | It remembers only the last 12 messages | "Like I said last week" | "And the other one?" and "sorry, I meant pineapple" now work. Older talk goes to the seller | Enough for now |
| 18 | Hindi and Telugu wording is not checked by a person | | It may sound odd | You check the replies in `topics.ts` |

**Awkward messages, 33:** our model got 8 of 10 answerable ones right, and all 12 seller ones went to the seller. These were used for tuning, so they are not a fair score.

### Added with version 3

| # | Problem | Example | What happens | Next step |
|---|---|---|---|---|
| 19 | Services questions were the weakest. **Fixed in version 4** | 10 of 10 on a fresh test | | Real questions from freelancers |
| 20 | An unrelated question with a known word | "What is the weather in Hyderabad?" | Prepares the shop's address | The seller unticks it |
| 21 | A complaint hidden in a normal question | "When will it be ready? You said last week" | Prepares the ready date | The seller unticks it, or adds a sorry |
| 22 | Files asked for in Hindi | "Files kaise milengi?" | Lists the file types, not how they arrive | More Hindi examples |
| 23 | A seller sends 20 replies without reading them | | A wrong one could go out | The last look screen, IB-03. Watch the reports |
| 24 | More than 200 listings in a shop | | Only the first 200 are read | Search by name, when a shop needs it |

### Added with version 4

| # | Problem | Example | What happens | Next step |
|---|---|---|---|---|
| 30 | A question about something the shop does not sell | "Do you sell drones?" | Prepares the shop's own "what we sell" answer | The seller unticks it if it does not fit |
| 31 | The buyer names no item, and several could fit | "iPhone ke saath chalega kya?" | May answer about the item in the buyer's order | The seller reads the item's name in the reply |
| 32 | A seller's own detail with a vague name | A detail called "type" | Only found when the buyer uses a clear word | The setup screen suggests clear names |
| 33 | I wrote both the examples and the exam | | Real scores will be lower than 90% | Real messages |

### Added with the seller's assistant

| # | Problem | Example | What happens | Next step |
|---|---|---|---|---|
| 25 | It does not know the seller's wording | "Do the usual for the wedding lot" | 14 of 81 new sentences: it asks again | Add real sentences to `training/commands.txt` |
| 26 | It understands the wrong thing | | 5 of 81 new sentences. 1 showed a wrong change, which needs a yes | Real sentences. The preview stays |
| 27 | The seller taps yes without reading | ₹2,600 for ₹26,000 | A warning at 40% or more, and undo | Watch how often undo is used |
| 28 | Marking ready and reminders cannot be undone | | Says so before the yes | Keep |
| 29 | The real WhatsApp may behave differently | | Only the pretend one was tested | One test with Meta's free test number |

## 4. What is protected, and how

| Danger | Protection |
|---|---|
| AI invents a price, date or number | It writes blanks. Our code fills them. A number of its own is blocked, in any script |
| AI promises a refund, discount or date | Promise words are blocked |
| AI answers with nice words and no fact | Blocked: a draft must use at least one real fact |
| AI claims "it is ready" or answers "yes" by itself | Blocked. The stage may only come from the database |
| Buyer asks about a sister's, friend's or cousin's order | Always goes to the seller |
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
