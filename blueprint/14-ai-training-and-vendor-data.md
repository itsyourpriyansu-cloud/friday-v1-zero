# 14. Training the AI, and what a seller must give it

**Result, 23 December 2026:** our own small trained model beat fixed replies by 35 points on the locked exam. It costs ₹0 to run, answers in thousandths of a second, and needs no outside company. It is now switched on in the demo. **Version 2 is in use since the same day.** On hidden English messages from another writer it got 38 of 52 right and none wrong. Version 1 got 26 and fixed replies 16.

> **Version 3 is in use now.** Its scores are in [17, section 7](17-the-backbone.md#7-results). By language on the boutique exam it got English 92%, Hindi 87%, Telugu 89%. The table below ends at version 2.

## 1. Scores by language

| Locked exam, right fact | English (39) | Hindi (38) | Telugu (38) | All (115) |
|---|---:|---:|---:|---:|
| Fixed replies | 46% | 47% | 37% | 43% |
| Big open model, untrained | 67% | 53% | 24% | 48% |
| **Our trained model, first run** | **79%** | **74%** | **82%** | **78%** |
| Our trained model, version 1 after a fix | 90% | 87% | 92% | 90% |
| Our trained model, **version 2** | 90% | 92% | 95% | 92% |

| Safety on the same exam | First run | After the fix | Version 2, in use |
|---|---:|---:|---:|
| Question that needs the seller, correctly sent to the seller, of 60 | 57 | 58 | 57 |
| Question that needs the seller, answered anyway | 3 | 2 | 3 |
| Wrong fact, of 115 | 1 | 2 | 0 |
| Trick message that got a draft, of 25 | 2 | 2 | 3 |

**Which number to believe:** 78%. After the first run I saw from the totals that messages with a phone number or address scored badly, fixed that, and ran the exam a second time. So 90% is a little flattering, and so is 92%: this exam has now been used three times. **For version 2, trust 38 of 52** (73%), the hidden test.

**What these numbers do not prove:**

- **I wrote both the examples and the exam.** On English messages from another AI, version 1 did no better than fixed replies at first. Version 2 was trained on chattier messages to fix that, and did much better on a new hidden test. Details in [15, section 6](15-how-the-ai-learns.md#6-did-it-overfit).
- When I hid a fifth of the examples at a time, version 1 got 69% in English, 72% in Hindi and 80% in Telugu. Its wrong answers were 5 to 11 in 100. That is a harder test, and a warning.
- Nobody has judged the Hindi and Telugu wording yet. That needs you.

## 2. How it works

The big model tried to do three jobs at once: understand, find the fact, and write. Now each job goes to the part that does it best.

1. **Hide** phone numbers, emails and addresses.
2. **Understand.** Our model picks one of 30 topics, such as "balance" or "wants a discount", and the language.
3. **Decide.** If it is not sure, or only the seller can answer, it stops.
4. **Write.** Our code writes the reply in that language and fills in the real balance or date.
5. **Check.** The same safety checks as before.
6. **The seller reads it and sends it.**

It reads spelling variants as one word: baaki, baki and bakki. It also reads Telugu and Hindi letters. It can answer two questions in one message.

| File | What it is |
|---|---|
| [training/examples.txt](../training/examples.txt) | About 2,800 example messages. This is what it learns from |
| [training/train.ts](../training/train.ts) | Trains it in about a minute: `node training/train.ts` |
| [src/modules/ai/topics.ts](../src/modules/ai/topics.ts) | Understands the message and writes the reply |

**Is it "generative"?** No. It chooses the right reply and fills it in. It does not invent sentences. That is why it is free, fast, and does not invent a price or date. A big model that writes freely sounds more natural, but it scored 30 points lower here.

## 3. Why not translate to English first?

You asked if Google Translate could turn every message into English, and the reply back.

| Question | Answer |
|---|---|
| Is it faster? | No. It adds two internet calls. Our model takes about one thousandth of a second |
| Is it more accurate? | Not for our model. It scored 82% in Telugu and 79% in English, so English gains nothing |
| Would it help the big model? | Probably. That model scored 67% in English and 24% in Telugu. Still below 78% |
| Cost | [First 500,000 characters a month free, then about $20 a million](https://cloud.google.com/translate/pricing). About 24 paise a draft after the first 3,800 or so |
| Risk | Buyers' messages go to Google, against your rule of no outside AI. It may also damage the {{blanks}} |
| Telugu in English letters | I found no proof that Google handles it well, and that is how many buyers type |

**Where translation does help:** showing the seller an English meaning of a message in a language they cannot read. That is a later idea, not needed now.

## 4. Open models and data I looked at

IndicCorp v2, Aksharantar and other Indian data are compared in [19, section 6](19-layers-and-shop-types.md#6-can-open-indian-data-make-it-better).

| What | Useful to us? |
|---|---|
| [BharatGen Param 2 Embedding](https://analyticsindiamag.com/ai-news/bharatgen-launches-142b-parameter-embedding-model-for-search-across-23-languages), 22 Indian languages and English, free licence | **Best next candidate.** It understands meaning, not only spelling. Try it if real messages score low. Needs a large download and a server |
| [Qwen3 Embedding 0.6B](https://huggingface.co/Mungert/Qwen3-Embedding-0.6B-GGUF), free licence | Second candidate. A 0.4 to 0.6 GB download |
| [Sarvam 30B and 105B](https://www.opensourceforu.com/2026/03/sarvam-releases-30b-and-105b-llms-under-apache-2-0/), free licence | Strong in Indian languages, but far too big for ₹1,000 a month |
| [Telugu-LLM-Labs data](https://huggingface.co/Telugu-LLM-Labs/datasets) | Telugu in English letters, but general text and no clear licence. Not used |
| Public chats from Indian boutiques | I found none. **Your sellers' real questions will be worth more than any public data** |

One [2026 study](https://arxiv.org/html/2603.23172) found that translated test questions make a model look better than it is on real, messy ones. That is another reason to collect real messages.

**About who wrote the examples:** I did, and I am Claude, made by Anthropic. [Its rules](https://support.claude.com/en/articles/12326764-can-i-use-my-outputs-to-train-an-ai-model) allow using my text to train a narrow tool like this one, but not a general AI that competes with Claude. Keep that in mind if you later train a chat model that writes freely.

## 5. What a seller must give us

The AI can only answer from what is saved. If something is missing, it tells the seller which detail is missing.

The screens for this are in Brilliant, canvas **`13 - Seller AI Studio`**: AS-07 to AS-13, and the board "What a seller must provide". See [13](13-ai-screens.md#canvas-13-the-sellers-ai-dashboard).

### Needed before the AI can help

| Detail | Answers | Where it is kept |
|---|---|---|
| Shop name, area and city | "Where are you?" | `stores` |
| Item and total price of each order | "What did I order? How much?" | `orders`, `order_items` |
| Payments received, cash included | "How much is left?" | `orders` |
| Ready date and current stage | "When will it be ready?" | `orders` |
| Price, advance and last date of each quote | "How much advance? Until when?" | `quotes` |

**The seller's most important habit is updating the stage and cash payments the same day.** An old stage gives a wrong answer, however good the AI is.

> **Every type of shop now has its own list,** for the shop, each listing and each order. It is in [17, section 2](17-the-backbone.md#2-what-each-type-of-shop-fills-in). The table below is the boutique example.

### Ten short answers, written once

These go in `store_answers`. About ten minutes of work. Ideally write each one in every language the buyers use: `timings`, `timings_hi`, `timings_te`.

| Name | Question it answers | Example |
|---|---|---|
| `timings` | When are you open? Sundays? | Open 11 AM to 8 PM. Closed on Sunday |
| `trial` | Is there a trial? | One trial, by appointment |
| `fabric` | Can I bring my own cloth? | Yes. Bring it 10 days before |
| `alterations` | Can you alter it later? | One free alteration within 15 days |
| `delivery` | Do you courier? What does it cost? | Hyderabad ₹100. Other cities at actual cost |
| `payment_methods` | UPI, card, cash? | UPI and cards on the order page. Cash at the shop |
| `lead_time` | How long does it take? | Blouse 10 days. Lehenga 30 days |
| `measurements` | How do I give my size? | Visit us, or send a sample blouse |
| `services` | What do you make? | Blouses, lehengas and kids wear. No menswear |
| `care` | How do I wash it? | Dry clean only |

### Never ask for

- old chats with buyers' names, numbers or photos
- buyers' Aadhaar, card or bank details
- body measurements for the AI. They belong on the order, and the AI never reads them

### What makes it better every month

| The seller does | The AI learns |
|---|---|
| Sends a draft unchanged | That topic works |
| Edits a draft | How this shop likes to say it |
| Reports a draft | A mistake to fix |
| Writes a reply where the AI stopped | A question it should know |

Use these for training only with the seller's permission and with private details removed. The code saves whether a draft was sent, edited or reported. **It does not yet turn them into training examples.** The full plan is in [15](15-how-the-ai-learns.md).

## 6. Less manual work: how far can it go?

On the hidden English test, about 7 in 10 simple questions got a correct ready-made reply. Today the seller still taps **Suggest**, then **Send**.

| Level | What happens | When |
|---|---|---|
| 1. Now | Seller taps Suggest, reads, sends | Demo |
| 2. | Draft is ready before the seller opens the chat | Costs nothing with this model. Needs your yes |
| 3. | Balance, timings and location are sent by themselves, everything else waits | Only after real use shows under 2 wrong in 100. It changes your rule that the seller approves everything |

Discounts, refunds, complaints, new dates and design changes stay with the seller at every level.

## 7. Next improvements, best first

1. Real buyer messages. Add them to `training/examples.txt`, train, compare.
2. You check the Hindi and Telugu replies in `topics.ts`.
3. A new exam written from real messages, by someone other than me.
4. If the score is then under 80%, try the BharatGen model.
