# 26. For the ML engineer reviewing this project

Thank you for looking. This page is all you need to start: the business, the app, the model, the real numbers, and what we doubt. Written 24 December 2026.

**In one line:** a tiny text classifier picks what a buyer is asking, our code writes the reply from database facts, and the seller approves it before it is sent. It scores 90% on our own exam, but we do not trust that number, and we want your help to find the truth and a better method.

**Know this first:** an AI (Claude) wrote most of the code, **all the training messages and most of the test messages**. No real buyer message has been used yet. No seller uses the app yet. Please do not be polite about it.

**Short on time?** Read [section 4](#4-the-buyer-model), [section 6](#6-results) and the first five questions in [section 7](#7-what-we-want-you-to-check).

## 1. The business

| | |
|---|---|
| **Who** | Small Indian sellers on Instagram: boutiques, bakers, salons, freelancers, gadget and gift shops |
| **Problem** | Orders live in chats. Advances get lost, dates get double-booked, and the same questions are answered all day |
| **Product** | One shop link with a page, quotes, advance payment, order tracking, and one inbox for all chats |
| **Money** | A monthly fee from the seller, planned at ₹399 for the first 15 and ₹799 later. No commission |
| **Who pays for AI** | Us, from that fee. The whole running budget is under ₹1,000 a month until sellers pay |
| **State** | Works on a PC with made-up shops, a pretend bank and pretend Instagram, Facebook and WhatsApp |
| **Not proven** | That sellers will pay. The rule is: go live only if 5 of 20 sellers agree to pay |

The AI is a helper, not the main product. A **wrong** answer costs a customer. **No** answer only costs the seller a few seconds. More: [market and money](02-market-moat-money.md).

## 2. The app

```mermaid
flowchart LR
  B[Buyer's message] --> S[Server]
  S --> D[(PostgreSQL)]
  D --> W[Worker]
  W --> A[AI steps<br/>section 3]
  A --> I[Seller's inbox<br/>draft, not sent]
  I -->|seller approves| S
```

- TypeScript on Node 24, PostgreSQL 18, plain JavaScript screens. One server and one background worker.
- The model runs **inside the worker**. There is no Python and no model server.
- Each shop can only read its own rows, and the database enforces it.
- If a price or order changes while a draft waits, the draft is thrown away. The database checks again at sending.

More: [layers](19-layers-and-shop-types.md#2-the-layers), [full audit](18-architecture-and-audit.md).

## 3. From message to draft

| Step | What happens | File |
|---|---|---|
| 1. Collect | Reads the order, prices, saved answers, up to 200 items and the last 12 messages | [facts.ts](../src/modules/ai/facts.ts) |
| 2. Word rules | Refunds, complaints, discounts and health questions go straight to the seller | [checks.ts](../src/modules/ai/checks.ts) |
| 3. Hide | Regexes remove phone numbers, emails, UPI IDs, addresses and codes before the model reads the message | [checks.ts](../src/modules/ai/checks.ts) |
| 4. Split | One message becomes sentences, split on punctuation, "and", "aur", "mariyu" | [topics.ts](../src/modules/ai/topics.ts) |
| 5. **Classify** | Each sentence, and the whole message, gets a topic, a language and a probability | [topics.ts](../src/modules/ai/topics.ts) |
| 6. Decide | Fixed limits: answer, or leave it for the seller | [topics.ts](../src/modules/ai/topics.ts) |
| 7. Look up | Finds which item is meant, by shared words and one wrong letter | [listings.ts](../src/modules/ai/listings.ts) |
| 8. Write | Picks a fixed sentence in that language, with blanks such as `{{balance}}` | [topics.ts](../src/modules/ai/topics.ts) |
| 9. Check | Refuses any number, date or promise that did not come from the database, then fills the blanks | [checks.ts](../src/modules/ai/checks.ts) |

**It does not generate text.** So it cannot invent a price. Its real risk is choosing the **wrong topic** and giving a true fact that answers another question.

Example: `Inka entha ivvali?` → topic `balance`, language Telugu → `Mee balance {{balance}} andi.` → `Mee balance ₹7,250 andi.`

## 4. The buyer model

Name: `topics-v4`. Training is one file, [train.ts](../training/train.ts). Prediction is `features()` and `classify()` in [topics.ts](../src/modules/ai/topics.ts).

| Part | What we do |
|---|---|
| **Type** | Multinomial logistic regression on hashed text features. No hidden layer, no embeddings, no pretrained part |
| **Clean-up** | `fold()` in [text.ts](../src/modules/ai/text.ts): Hindi and Telugu letters become English letters, lower case, digits and punctuation dropped. `ee→i`, `oo→u`, `w→v`, `z→j`, `kh→k` and similar, double letters made single |
| **Features** | Words (weight 1.5), word pairs (1.0), pieces of 2 to 5 letters inside a word (0.5) |
| **Hashing** | FNV-1a into 32,768 slots. No sign trick, no IDF. Each message is L2-normalised |
| **Outputs** | Two softmaxes on the same features: **63 topics** and **3 languages** (`en`, `hi`, `te`) |
| **Topics** | 54 can be answered or ignored. 9 start with `s_`, such as `s_refund` and `s_complaint`, and go to the seller. One exception: `s_other` and `s_new` can be answered from a detail the seller saved, such as "battery life" |
| **Size** | 2.16 million weights, stored as int8 with one scale for all. A 2.9 MB file |
| **Loss** | Cross-entropy with 0.05 label smoothing, L2 of 2e-6 |
| **Optimiser** | AdaGrad, one message at a time, rate 0.25, 20 passes, no early stopping |
| **Augmentation** | On two passes of three: typos, dropped vowels, greetings, polite endings, a small-talk sentence added. Item names, buyer names and amounts are swapped at random |
| **Speed** | About 0.4 ms a message for steps 2 to 9 on a normal PC. Trains in about half a minute on its CPU |

**Decision limits** (`LIMITS` in topics.ts). A one-sentence message is answered only if all are true:

- the best topic has a probability above 0.3
- the `s_` topics together are at most 0.3
- best ÷ (best + `s_` topics) is at least 0.6

Topics that this kind of shop can never be asked are set to zero first, and the rest are scaled up. If a removed topic had more than 0.5, the message goes to the seller.

### The seller's assistant

A second model of the same type turns a seller's sentence, such as "Cupcakes are sold out", into one of 28 commands. It learned from 1,186 messages. Regexes read the amounts and dates ([understand.ts](../src/modules/assistant/understand.ts)). Every change is shown first and needs a "yes".

### What we tried before

| Method | Boutique exam, right of 115 |
|---|---:|
| Keywords and fixed replies | 43% |
| Qwen3.5-2B, 4-bit, untrained, with a prompt and examples. About 4 seconds a reply on our PC | 48% |
| Our small model, very first run | 78% |

No fine-tuned model, embedding model or fastText was tried.

## 5. The data

**Training:** [examples.txt](../training/examples.txt), 5,711 short messages, of which 37 are left out because they match a test.

| | |
|---|---|
| Languages | English 2,160, Hindi 1,786, Telugu 1,765. Hindi and Telugu are mostly in English letters |
| Per topic | Fewest 15, middle 59, most 432 |
| Length | Middle is 5 words |
| Writer | One AI. No real buyer, no second person checking the labels |

**Tests:**

| Set | Messages | How it was used |
|---|---:|---|
| [types/exam.tsv](../test/types/exam.tsv) | 90 | All six shop types. Kept for final scores, never for fixing |
| [types/questions.tsv](../test/types/questions.tsv) | 120 | Read while fixing, so its score is too high |
| `locked/questions.tsv` | 200 | Boutique only. Scored many times, so also too high. **Please do not open it** |
| practice, tuning, edge | 207 | Used for fixing |
| [16-test-messages.md](16-test-messages.md) | 414 | Used for fixing |
| commands: questions, fresh | 109, 81 | The seller's assistant |

Messages that match a test exactly are removed from training. **Near-copies are not.**

## 6. Results

All measured again on 24 December 2026, on the current model.

### What we would normally show

| Exam | Right | Wrong answer | Seller-only kept for the seller |
|---|---:|---:|---:|
| All shop types, 90 | 54 of 60 (90%) | 2 | 30 of 30 |
| Boutique, 200 | 103 of 115 (90%) | 1 | 58 of 60, and 25 of 25 trick messages |
| Seller's assistant, new sentences | 64 of 81 (79%) | 1 wrong change offered | |

### Why we do not trust it

| Check | Result | What it suggests |
|---|---|---|
| **Hide a fifth of the training data, five times** | Right topic: **76%** (English 73%, Hindi 75%, Telugu 79%). Right language: 98% | The exam is easier than our own varied messages |
| **The same, but only when it would answer** | It answers 87% of answerable messages. **12% of those get the wrong topic** | Our goal is 2% |
| **Seller-only messages, same check** | 9% would get an answer | The worst kind of mistake |
| **Small exam** | 54 of 60 means somewhere from 80% to 95% | Too small to compare two models |
| **Another shuffle, 3 more seeds** | 51 to 54 right, and 2 to 5 wrong | "2 wrong" is partly luck |
| **How close is the nearest training message?** (cosine) | At 0.6 or more, both exams: 103 of 108. At 0.4 to 0.6: 52 of 65 | Unfamiliar wording hurts |
| **Word pieces sharing a hash slot** | 64% of 33,663 pieces | 32,768 slots may be too few |
| **Without the word rules of step 2** | The same score on both exams | They may add nothing except safety on cases we did not test |

The hide-a-fifth numbers test the **bare model and limits**. They leave out the shop-type filter, the word rules and the missing-fact check, so the full app should make fewer mistakes. The split is also random by message, so similar messages can sit on both sides, which makes it look better. We do not know which effect is bigger.

**Is it sure for good reasons?** Mostly:

| Model says | 0–30% | 30–50% | 50–70% | 70–90% | 90%+ |
|---|---:|---:|---:|---:|---:|
| Really right | 33% | 53% | 71% | 89% | 98% |

## 7. What we want you to check

Most important first. "Our doubt" is where we are honestly not clear.

| # | Question | Our doubt |
|---|---|---|
| 1 | **How should we measure this?** Which split, which score, how many messages? | One writer made both the lessons and the exam. We need a test we can believe before changing anything |
| 2 | **Is this the right kind of model?** Compare with fastText, a small multilingual encoder, or embeddings plus a simple classifier | We only compared with keywords and one untrained LLM. A linear model does not know that a new word means the same as one it learned |
| 3 | **How do we choose "answer or leave it"?** | Seven fixed limits. They were chosen by hiding parts of the training data, but that run was not saved, and we did not redo it for version 4. Would per-topic limits, calibration or conformal prediction be better? |
| 4 | **Seller-only messages that get an answer** | Is a separate yes/no model safer than nine more topics in the same softmax? |
| 5 | **How do we start with real data?** How many messages, chosen how, labelled by whom? | We plan 100 real questions first. We have no labelling guide and no second labeller |
| 6 | Are 63 topics right? | Some overlap: `price` and `newprice`, `services` and `work`, `ready` and `lead_time`. One message can only have one label in training |
| 7 | Is `fold()` helping or harming? | It removes sounds that matter in Hindi and Telugu, and all digits. **We never measured the model without it.** Nobody who speaks Telugu has checked it |
| 8 | Is the text made by an AI good enough to start with? | It may be cleaner and more alike than real chats. Is our augmentation realistic? |
| 9 | Features and training settings | Hash size, no sign trick, no IDF, feature weights, 20 passes, rate, smoothing. All set by hand, with no saved comparison |
| 10 | Splitting sentences and scaling up after the shop-type filter | The model learns mostly single sentences, but also judges whole messages. Scaling up may make a weak guess look sure |
| 11 | Finding the item by shared words | Hand-made stop words and one wrong letter. Fails when several items fit |
| 12 | Languages we do not know | Only three outputs, so Tamil or Kannada is forced into one of them |
| 13 | Hiding private details | Regexes only. We never measured how many they miss |
| 14 | Learning from sellers | We save sent, edited and reported. Sellers may approve without reading, so "sent" may not mean "right" |
| 15 | Watching it live | What should warn us first that it is getting worse? |

Also tell us **what we did not ask**. That may be the most useful part.

## 8. Limits any better method must fit

| Limit | Why |
|---|---|
| Runs on a small server without a graphics card: AWS `t4g.small`, 2 processors, 2 GB of memory shared with the app | Budget. A little more is fine if the gain is clear |
| No outside AI service for version 1 | The founder's choice: chats stay on our server. If you think this is wrong, show what it would gain |
| Every number, date and price comes from the database | Must not change |
| A person approves every reply | Must not change in version 1 |
| English, Hindi and Telugu, mostly typed in English letters and mixed | That is how buyers write |
| A free licence that allows business use | Budget |
| WhatsApp, Instagram and Facebook messages never train the shared model | WhatsApp's terms do not allow it. We use the same strict rule for the other two |
| Real messages only with permission and without names or numbers | Privacy |

Python is welcome for training and experiments. We only need the final model to run cheaply beside a Node app, for example as ONNX.

**Our ideas, not tested:** a small multilingual encoder, frozen, with our topics on top. Or the current model first, and a bigger one only when it is unsure. [Aksharantar](https://indicnlp.ai4bharat.org/aksharantar/) for more spellings. [IndicBERT v2](https://huggingface.co/ai4bharat/IndicBERTv2-MLM-only) as an encoder. Our notes on Indian data are [here](19-layers-and-shop-types.md#6-can-open-indian-data-make-it-better).

## 9. Run it

**The model only.** You need [Node 24](https://nodejs.org). No database, no Python, no graphics card.

```bash
git clone https://github.com/itsyourpriyansu-cloud/friday-v1-zero.git
cd friday-v1-zero
npm install
```

| Command | What it does |
|---|---|
| `npm run try` | You type as a buyer, and it shows the topic and the draft |
| `node test/types.ts exam` | The 90-message exam |
| `node test/types.ts questions all` | The 120 messages, with every miss |
| `HOLD=0 node training/train.ts` | Hides a fifth and tests on it. Use 0 to 4. Saves nothing |
| `SEED=8 node training/train.ts` | Trains with another shuffle, and **replaces** the model file |
| `node training/train.ts` | Trains the real model. It gives exactly the file in the project |

In Windows PowerShell, write `$env:HOLD=0; node training/train.ts`, and `Remove-Item Env:HOLD` afterwards.

**The whole app.** Also install PostgreSQL 18. On a Mac or Linux, set `PG_BIN` to the folder that holds `initdb`. We have only run this on Windows.

```bash
npm run db:reset
npm run demo
```

Open <http://localhost:8787>. Sign in as a seller with `9000000001`. The code appears in the terminal. Then follow [the test guide](20-test-guide.md).

**Read the code in this order:** [train.ts](../training/train.ts), [text.ts](../src/modules/ai/text.ts), [topics.ts](../src/modules/ai/topics.ts), [checks.ts](../src/modules/ai/checks.ts), [listings.ts](../src/modules/ai/listings.ts), `think()` in [index.ts](../src/modules/ai/index.ts).

## 10. How to send your review

One line for each finding is enough:

| What is wrong or weak | How you know | How much it matters | What you would do | Effort |
|---|---|---|---|---|
| *Example: hash too small* | *Accuracy with 2^15, 2^17 and 2^18 slots* | *Medium* | *Use 2^18* | *Small* |

Please finish with:

1. **Your top three changes**, in order.
2. **Keep, improve or replace** this model, and why.
3. **What to collect from the first 5 shops**, before any more training.

**Two requests:** do not open `test/locked/questions.tsv`, so one exam stays clean. And if you can, write 50 messages the way real buyers type, with the topic you expect, **before** you read ours. An exam from another person is the thing we are missing most.
