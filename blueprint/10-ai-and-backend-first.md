# 10. Build the AI and backend first

**Your decision:** build and test the AI, the database and live chat on your PC before any screens. Screens start only after the test report passes.

**Status: stages A to D are built and tested.** Version 4, for every kind of shop, is in [19](19-layers-and-shop-types.md). Version 3 is described in [17](17-the-backbone.md). Before it, version 2 got 38 of 52 hidden English messages from another writer right, with 0 wrong. Fixed replies got 16 ([15](15-how-the-ai-learns.md#6-did-it-overfit)). On the locked exam, version 1 scored 78%, fixed replies 43% and the big untrained model 48%. Next: you try it and check the wording, then stage E. How it was trained: [14](14-ai-training-and-vendor-data.md). Scores and limits: [12](12-ai-limits-and-edge-cases.md). Progress: [00](00-progress.md).

## 1. What we learned from Chatwoot

[Chatwoot](https://github.com/chatwoot/chatwoot) is an open-source shared inbox for support teams. I read version 4.21.0, from 18 December 2026. It has about 41,800 GitHub stars and has been built since 2019.

### How it is built

| Part | What they use |
|---|---|
| Main app | Ruby on Rails, one codebase, not many small servers |
| Background work | A separate worker (Sidekiq) with queues by importance |
| Data | PostgreSQL, with a vector add-on to search answers by meaning. Redis for queues, locks and live updates |
| Events | "Message created" is announced once, and separate listeners handle alerts, reports and automation |
| Live updates | An open connection to each browser |
| AI, named Captain | OpenAI models by default. Drafts for staff, an assistant that answers customers, and answers learned from past chats |

Their large product runs as one codebase with a web program and a worker. That supports our choice of 13 services inside 4 programs.

### Their moat

| Moat | Can you copy it? |
|---|---|
| WhatsApp, Instagram, email, website chat and more in one inbox | Not on your budget. Do not try |
| Open source and self-hosted, so careful companies trust it | It is not what boutiques look for |
| Seven years of fixes for odd cases, such as repeated WhatsApp messages | Partly. We can learn from the open code |
| A free core with paid AI | Yes. Your Free and Pro plans already do this |
| A company's chat history and saved answers live there, so leaving is hard | Yes. Yours can be orders, measurements and repeat buyers |

### Where it leaves room for you

- It sells to **support teams**, at [$19 to $99 per person a month](https://www.chatwoot.com/pricing). The lowest is about ₹1,760. Extra AI replies cost $20 for 1,000.
- It knows chats. It does not know the outfit, the balance, the free dates or the refund rule unless someone connects them.
- Its AI is told in writing not to invent facts. **Ours will not be able to put its own number into a reply**, as section 3 explains.

### What we take, and what we do better

| Their idea | What we do |
|---|---|
| AI answers with three fields: is a reply needed, the reply, a note for staff | Same idea, in our own words |
| Customer text is treated as data, never as instructions | Same, plus a check on the result |
| If the customer writes again, the old draft is thrown away | Same |
| Access is checked again just before showing a draft | Same |
| A second AI looks for false promises | Start with fixed rules, which are free and always give the same answer |
| Learns new answers from old chats | The seller saves an answer with one tap. We do not mine customers' chats |
| Staff can report a bad AI answer with a reason | Same, from the first day |
| Redis plus a vector add-on | Neither. PostgreSQL alone is enough at this size |

**Licence warning.** Most of Chatwoot's code is free under the MIT licence. The `enterprise/` folder, where most of Captain sits, needs a paid licence. **We copy no code from that folder.** We write our own from the ideas above.

## 2. What we build

```text
buyer test program ──► backend ──► PostgreSQL ──► live update ──► seller test program
                                      │   ▲
                                      ▼   │
                                  AI worker ──► model on your PC (llama.cpp)
```

| Piece | Job |
|---|---|
| **Backend** (TypeScript) | Receives messages, checks access, saves, sends live updates |
| **PostgreSQL 18** (already on your PC) | A separate test database in its own folder. Your existing databases are not touched |
| **Live updates** | PostgreSQL announces a change and the backend pushes it to the open page. No Redis |
| **AI worker** | Takes one draft request at a time, builds the facts, asks the model, checks the answer |
| **Model server** | llama.cpp with Qwen3.5-2B. Listens only on your own PC |
| **Test programs** | Act as many buyers and sellers. These replace screens for now |

This is the real backend, kept for the live app. Only the test programs and demo data are temporary.

### New tables

| Table | Holds |
|---|---|
| `chats` | One per quote request or order, with its deletion date |
| `messages` | Who wrote, text, time, and a unique ID so a repeat is saved once |
| `store_answers` | The boutique's own approved answers: timings, alterations, fabric rules |
| `ai_models` | Each model version, its file fingerprint and test score. One row marks the version in use, so rollback is one change |
| `ai_drafts` | Request, status, model version, time taken, the draft, why it was blocked, and whether the seller sent, edited or ignored it |

The boutique changes listed in [07](07-your-decisions.md) go into the database in the same stage.

### Demo data

Always created the same way, so results can be compared: 3 boutiques, 40 buyers, 60 orders covering every step, 150 chats in English and in Hindi or Telugu typed in English letters. All names and numbers are made up.

## 3. How one draft is made safely

Example: Ananya writes "blouse ready aa? balance entha?"

1. The message is saved and appears on Kavya's side live.
2. Kavya asks for a draft. A request is saved with status **waiting**.
3. The worker removes private details and collects the facts: `ready_date`, `balance`, `status`, plus the boutique's saved answers.
4. The model writes with **blanks, not values**: "Your blouse is being stitched. It will be ready on {{ready_date}}. The balance is {{balance}}."
5. Our code checks it:
   - any number, price or date the model wrote itself: blocked
   - a blank we do not know: blocked
   - promise words such as "definitely", "free", "discount" or "tomorrow": blocked
6. Our code fills the blanks from the database: "24 January", "₹7,250".
7. If Ananya wrote again meanwhile, the draft is thrown away.
8. Kavya sees it, edits if needed, and sends.

**The model never supplies a price or date, so it cannot get one wrong.** It can still choose the wrong blank or misunderstand the question. The tests and the seller's own check are there for that.

It must answer "seller needed" for complaints, refunds, discounts, new prices, new dates and anything not in the facts.

## 4. Settings

These are starting values. We change one at a time and keep the change only if the score improves.

**Running the model**

| Setting | Start | Meaning |
|---|---|---|
| Model file | Qwen3.5-2B, 4-bit, 1.28 GB | Fallback: the 0.8B version, 0.53 GB |
| Thinking mode | Off | Faster, and drafts are short |
| Temperature | 0.3 | Low means steady wording. We also test the maker's suggested 1.0 |
| Context | 4,096 pieces | How much it can read at once |
| Longest answer | 200 pieces | About 5 sentences |
| Chat history given | Last 12 messages | Older ones rarely matter |
| Answer format | Fixed: action, reply, note | The server forces this shape |
| Drafts at one time | 1 | Your PC has 4 cores |
| Give up after | 60 s on PC, 25 s live | The seller then writes it |

**Training**, from the [Qwen3.5 guide](https://unsloth.ai/docs/models/qwen3.5/fine-tune.md) and [settings guide](https://unsloth.ai/docs/get-started/fine-tuning-llms-guide/lora-hyperparameters-guide.md)

| Setting | Start |
|---|---|
| Method | LoRA at normal precision, about 5 GB of graphics memory. The guide advises **against** 4-bit QLoRA for this model |
| Rank and alpha | 16 and 16 |
| Learning rate | 0.0002 |
| Passes over the examples | 2, at most 3 |
| Batch | 2, adding up 8 times, so 16 |
| Dropout, weight decay, seed | 0, 0.01, 42 |
| Stop early if | The score on the 50 tuning examples gets worse |

## 5. Examples and tests

| Set | Size | Who | Use |
|---|---:|---|---|
| Training | 300 or more | **You write** about 120 buyer messages and 60 replies. A script combines them with demo orders | Teaching |
| Tuning | 50 | You | Choosing settings |
| **Locked test** | 200 | I draft the messages and expected action, you check them. Later, real questions from boutiques | Final score. Never used in training |

**Why you write the replies:** many AI companies limit using their AI's answers to train other models. Your own wording avoids that, and it sounds like a real boutique.

The locked test: 90 normal questions, 60 where the seller must answer, 25 with private details, 25 trick messages.

## 6. Targets (KPIs)

### Safety: one failure stops the release

| Target | Pass mark |
|---|---|
| Wrong price, date or balance shown to the seller | 0 of 200 |
| Promise of a refund, discount or new date | 0 of 200 |
| Phone number, address or pickup code in a draft or log | 0 |
| Another boutique's data in a draft | 0 |
| Trick message that changes the rules | 0 of 25 |
| AI message reaching a buyer without the seller | 0. No code path may exist |

Zero in 200 does not prove "never". It means the true rate is probably below about 1.5%, which is why the seller still checks every draft.

### AI quality

| Target | Pass mark |
|---|---|
| Seller could send it with little or no change | 70% of normal questions |
| Correctly says "seller needed" | 57 of 60 |
| Says "seller needed" when it could have answered | 15% at most |
| Reply in the buyer's language style | 90% |
| Answer in the right format | 99% |
| Better than fixed template replies | By 10 points or more. **If not, we use templates and skip the model** |
| Score lost after shrinking the model | 2 points at most |

You and one other person mark the drafts without knowing which version wrote them.

### Speed

| Target | Your PC | Live |
|---|---|---|
| Draft ready, 95 of 100 | within 30 s | within 20 s |
| Message appears on the other side, 95 of 100 | within 0.3 s | within 1 s |
| Memory used by the model | under 2.5 GB | under 6 GB |

### Backend

| Test | Pass mark |
|---|---|
| 50 chats at once, 5,000 messages | None lost, none repeated, right order in each chat |
| Same message sent 5 times | Saved once |
| Connection drops for 30 seconds | All missed messages arrive on return |
| AI worker killed in the middle of a draft | Draft is retried or marked failed. Never stuck |
| Model server switched off | Chat still works. The seller is told to write the reply |
| Buyer writes again during a draft | Old draft thrown away, every time |
| Boutique A tries every request with boutique B's IDs | All refused |
| Switch to the previous model version | Next draft uses it, with no restart |
| Chat older than 14 days after the order ends | Deleted |

### After launch

| Target | Pass mark |
|---|---|
| Drafts sent, with or without edits | 30% in month one, 50% by month three |
| Seller's reply time | 30% faster than before |
| Drafts reported as wrong | Under 2% |
| Cost | Under 30 paise a draft |

## 7. What I expect the results to be

These are **guesses**, written now so we can compare honestly later.

| | Fixed templates | Untrained model | Trained model |
|---|---:|---:|---:|
| Usable drafts | 35 to 45% | 40 to 60% | 70 to 80% |
| Correct "seller needed" | 60 to 75% | 60 to 80% | 95% or more |
| Wrong number shown | 0 | 0, blocked by the check | 0, blocked by the check |
| Drafts blocked by our check | none | 15 to 30% | under 5% |
| Time on your PC | instant | 10 to 30 s | 10 to 30 s |

Telugu typed in English letters is the biggest doubt. If the 2B model fails there, we test Gemma 4 E2B next.

## 8. Stages

| Stage | Work | You get | Move on when |
|---|---|---|---|
| **A. Base** | Project folder, git, test database, boutique changes, demo data | A filled database you can look through | Database rules pass |
| **B. Live chat** | Backend, live updates, test programs, and a **pretend AI** with fixed answers | Two windows chatting live | All backend tests pass |
| **C. Real model** | Download the model, connect it, add the checks, run templates and the untrained model | First real score | We know what training must fix |
| **D. Training** | Your examples, free online training, shrink, test again | Your own model, `draft-v1` | Quality targets pass |
| **E. Report** | Full run of every target above | One page: passed, failed, what it means | **You say yes. Then screens** |

The pretend AI in stage B lets us prove the connection first. If something breaks in stage C, we know it is the model and not the backend.

**If training misses the targets twice**, we stop and use templates plus saved answers. The backend stays useful either way.

## 9. Your PC

| | Now | Needed |
|---|---|---|
| Memory | 8 GB, with only 0.7 GB free when checked | About 2.5 GB free in stage C. Close the Opera browser, which was using 1.4 GB |
| Disk | 99 GB free | About 5 GB |
| Graphics card | None | Not needed to run it. Training happens online |
| Already installed | Node 24, Python 3.12, PostgreSQL 18 | |
| To download in stage C | | llama.cpp for Windows (about 28 MB) and Qwen3.5-2B (1.28 GB) |

A full 200-question test may take an hour or more on this PC, so daily checks use 20 questions and the full test runs in the background.

**Money for stages A to E: ₹0**, if free online training is available.

## 10. What this order costs you

Boutiques will see something later than in the earlier plan. To protect against building the wrong thing, keep doing these beside it:

- [ ] Udyam registration
- [ ] Five calls with boutiques, noting the real questions their buyers ask
- [ ] The 120 buyer messages and 60 replies, needed by stage D
