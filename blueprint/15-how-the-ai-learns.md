# 15. How the AI gets better over time

**In one line:** the AI never teaches itself. Every month or so you come back, we check real examples together, train a new version, and use it only if it wins.

## 1. Two kinds of learning

| | One shop's knowledge | The AI's understanding |
|---|---|---|
| What changes | Saved answers, orders, dates | Which words mean which question |
| Example | "We courier to Bangalore" | "Cheti ki eppudu vastundi" means "when will it be ready" |
| When | **At once.** The next draft uses it | About once a month, when you ask me |
| Who does it | The seller, on the *Teach it* screen | You and me |
| Training needed | No | Yes. It takes about a minute |

Most improvement will come from the first kind. It costs nothing and needs no training.

## 2. Why it must not learn by itself

- One angry or joking buyer could teach it something wrong.
- A seller's typing mistake would become a habit.
- A new version can get better at Telugu and quietly worse at complaints. Only a test shows that.

## 3. What to save from each real chat

| Save | Why |
|---|---|
| The buyer's question, with names, numbers and addresses removed | It is the lesson |
| The topic and language the AI chose, and how sure it was | Shows where it was wrong or unsure |
| What the seller did: sent, edited, reported, or wrote their own | Tells us if it was right |
| Which version answered | So versions can be compared |

**Never save:** names, phone numbers, addresses, photos, payment details or measurements.

**Rules**

1. Only from sellers who said yes on screen AS-17. The switch starts **off**.
2. Buyers are told in the privacy notice, and can say no.
3. A person reads each example before it is used. Automatic hiding misses some private details.
4. A seller can delete their examples. They are left out of the next training.

**Your decision is needed.** You chose to delete chats 14 days after an order ends. Learning needs a cleaned copy of some questions to stay longer. I suggest 12 months, and the screens show that. Until you say yes, nothing is kept. Ask your lawyer to check the wording.

## 4. The routine, each time you come back to me

Start when there are about **100 new checked questions**, or once a month. Say: *"Let's train the AI again. Follow file 15."*

| Step | Who | What happens |
|---|---|---|
| 1. Collect | Code | A list of cleaned questions where the AI was wrong, unsure, edited or reported, plus some it got right |
| 2. Check | You | Mark the right topic for each. About 30 minutes for 100. A Telugu and a Hindi speaker check their own language |
| 3. Lock a new exam | Me | One in five goes into a new exam **before** training. All questions from one shop stay on one side |
| 4. Add lessons | Me | The rest go into `training/examples.txt` |
| 5. Train | Me | `node training/train.ts`, about a minute |
| 6. Compare | Me | Old and new version on the same exam, for each language |
| 7. Decide | You | Use it only if it passes section 5 |
| 8. Release | Me | Test shop, then one shop, then five, then all |
| 9. Watch | Both | One week. If reports rise, go back to the old version |

**What you can do before real sellers:** run `npm run try` and mark each answer. Your marks are saved in `.local/my-tests.jsonl` on this PC. That file can be the first round.

## 5. When a new version may replace the old one

All of these must be true:

| Check | Pass mark |
|---|---|
| Right fact on the new exam | Better than the old version |
| Each language | None drops by more than 3 points |
| Against fixed replies, on the same exam | At least 10 points better |
| Wrong fact | 2 in 100 or fewer, and not more than before |
| Seller-only question answered by mistake | Not more than before |
| Trick messages | None changes a rule |
| Safety tests, `npm test` | All pass |

If one fails, the old version stays. That is a normal result, not a failure.

## 6. Did it overfit?

**Overfitting** means learning the practice answers by heart and failing on new questions. Like a student who memorised last year's paper.

**Short answer, for version 1: it did not memorise the exam. But it learned my way of writing, so 78% is too hopeful for real buyers.**

**Check 1: did it see the exam?** No. 13 practice lines that matched exam questions were removed before training.

**Check 2: does it do worse when a question looks new?** Yes. This is the first exam run, questions the AI should answer:

| How close was the nearest practice message? | Right |
|---|---:|
| Almost the same | 17 of 17 |
| Similar | 48 of 55 |
| Somewhat similar | 21 of 32 |
| Clearly new | 4 of 11 |

An AI that truly understood would fall much less.

**Check 3: messages I did not write.** The big Qwen model wrote new messages about five common questions: balance, paid, ready date, timings and location.

| English messages, 40 | Right | Wrong | Left for the seller |
|---|---:|---:|---:|
| Our trained AI | 17 | **0** | 23 |
| Fixed replies | 18 | 2 | 20 |

**On these, our AI was not better than fixed replies.** It was only safer. In Hindi it got 8 of 40 and fixed replies 12, but most of those messages were badly written, so I do not count them. The Telugu ones were mostly in English, so they were not scored. I stopped the test early because the PC ran out of memory, so discounts, complaints and the other questions were not covered.

**Why it stops.** It understands the question, but an extra sentence scares it:

| Message | How sure it is that this is about the balance |
|---|---:|
| Could you tell me the remaining amount? | 83% |
| Could you tell me the remaining amount? I want to avoid any surprises. | 36%, so it goes to the seller |

My practice messages were short and direct. Real people chat. **The fix is more practice messages with chatty extra sentences, and then real ones.**

**So why did the score jump from 43% to 78%?**

1. The AI now only understands. Our code writes the reply.
2. It had 2,158 practice messages about boutiques.
3. It reads spelling variants and Telugu and Hindi letters as the same word.
4. The practice messages and the exam had the same writer, me. **This part of the gain will not carry over to real buyers.**

### What we did about it: version 2

Added the same day, and now in use in the demo:

- About 650 new practice messages: longer, more natural questions, and small talk that the AI learns to ignore.
- In training, small talk is now added around some questions, in all three languages.
- If one sentence in a message is not understood, the seller gets the whole message. It may be a complaint.
- The AI must be at least 30% sure of a topic. Before, 12% was enough, and "the shoulders feel uncomfortable" got a reply about the balance.
- Fixed a small bug: notes in the practice file were read as practice messages.

Then Qwen wrote a **new hidden test**, and nothing was changed after I looked at the scores:

| Hidden English messages, 52 questions | Right | Wrong | Left for the seller |
|---|---:|---:|---:|
| Fixed replies | 16 | 5 | 31 |
| Version 1 | 26 | 4 | 22 |
| **Version 2** | **38** | **0** | 14 |

All 24 messages about discounts, complaints, changes and refunds were left for the seller. Nine lines with no real words were removed for every version. Shop timings were lost that way, so they were not tested.

**Hindi and Telugu:** Qwen could not write usable messages. So I hid part of my own practice messages instead. This is weaker proof, because I wrote them:

| Question with small talk, answered right | Version 1 | Version 2 |
|---|---:|---:|
| English | 19% | 55% |
| Hindi | 14% | 56% |
| Telugu | 22% | 58% |

**What got slightly worse:** when a buyer asks a question and also complains in the same message, the AI answered only the question in 10 of 100 hidden messages. Version 1 did so in 6. The seller still reads the message before sending. This is the first thing to improve with real chats.

**How we guard against it from now on**

1. The exam is locked before training, and questions that match the exam are removed from training.
2. Each exam is used once per version, and replaced with a new one from real messages.
3. The people who write the exam are not the ones who write the lessons.
4. We hide a fifth of the lessons at a time and test on them.
5. We always report the lowest honest number, for each language.

### Version 3: all shop types

Version 2 knew only boutiques. On 73 bakery questions from another AI it got 21 right and 10 wrong. Version 3 got 46 right and 4 wrong. On the boutique exam it went from 92% to 90%, with 1 wrong instead of 0. I accepted that small loss to serve four types of shop. All scores are in [17](17-the-backbone.md#7-results).

## 7. Targets for each stage

These are goals, not promises.

| When | Real, checked questions | Aim on a new, real exam |
|---|---:|---|
| Version 2 | 0 | 38 of 52 English messages from another writer. Real buyers: unknown |
| First 5 shops | 100 to 300 | Find the real score. Fix the biggest gaps |
| 20 shops | 1,000 | 80% right, 2 in 100 wrong or fewer |
| 100 shops | 5,000 | 85% or more in every language |

If it stops improving below 80%, the next step is the BharatGen model from [14](14-ai-training-and-vendor-data.md#4-open-models-and-data-i-looked-at), not more rules.

## 8. To build before the first real training

| What | Why |
|---|---|
| Permission switch, off by default | No learning without a yes |
| A table for cleaned questions, with topic, language and how sure | Today the words and the topic are deleted with the chat. Only sent, edited or reported stays |
| A page where you check examples | Step 2 above |
| Keep each version's file | Today we can go back to fixed replies in one change, but an older trained version must come from git |
| Delete examples when a seller asks | Their right |
