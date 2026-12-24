# 18. How the whole AI system works, and an honest check

Written 23 December 2026, before orders and the two new shop types were built. For those, and the newest scores, read [19](19-layers-and-shop-types.md). You asked if each part is done perfectly. This file says what was missing, what I built, what is still weak, and what it costs.

**In one line:** two small AI helpers, one for buyers and one for the seller, work around one database. They understand and look things up. Fixed code does the changes. **A person says yes to every message and every change.**

## 1. Your points, checked against the real code

"Before" is what I found in the code. "Now" is after this round.

| # | You asked about | Before | Now | Still weak |
|---|---|---|---|---|
| 1 | Made-up answers (hallucination) | Good | Good. The AI writes no sentences, numbers or prices. Code fills them from the database, and a checker refuses anything else | It can still pick the **wrong topic**: 1 of 115 on the exam |
| 2 | One shop seeing another's data | Good | Good. The assistant was attacked with other shops' items, orders and links. All refused | An outside expert should try to break in before real buyers |
| 3 | Poor tool calling | **No tools existed** | 25 fixed tools: 14 that answer and 11 that propose a change. 62 of 81 new sentences right, 5 wrong, 14 asked again | Unusual wording. See section 9 |
| 4 | Poor knowledge lookup | Good | Reads exact rows, never "similar" text. Also uses item insights and missing details | Only the first 200 items of a shop |
| 5 | Orchestration, such as LangGraph | Own code | Own code, on purpose. ₹0. Section 3 | |
| 6 | RAG | Exact lookup | Same. Section 4 | |
| 7 | Replies that feel different | Partly | Every common reply now has at least two wordings in all three languages, and one is not repeated until all are used | A person must check the Hindi and Telugu |
| 8 | Agents and workflow | Buyer side only | Buyer helper and seller helper. Section 2 | |
| 9 | Permission engine | **Missing.** Owner and helper were stored, but never checked | One table of rules, asked on every request and again at "yes". Section 5 | No page yet to add a helper |
| 10 | Cache, Redis | PostgreSQL | Same, no Redis. Section 4 | |
| 11 | Understanding the whole business | **Missing** | Orders, money, dues, customers, items, stock, places, chats, saved answers | It reports. It does not advise on strategy |
| 12 | Orders, inventory, payments, customers | Stored, but no way to ask | You can ask. **Stock counts are new** and go down with each order | Refunds stay on their own page |
| 13 | WhatsApp with a link to the same chat | Planned only | Built and tested with a pretend WhatsApp | **Needs your Meta business account.** Never run on the real service |
| 14 | Remembering the chat | Weak. "And the other one?" always went to the seller | Follow-ups and corrections work, and the newest question wins | Looks back 12 messages |
| 15 | Creating and changing records, today's tasks | **Missing** | Built, with preview, yes, undo and history. Section 6 | |

And the five you added later:

| You asked about | State | What it is |
|---|---|---|
| Vendor business assistant | **Built** | Type or tap: "What are my tasks today?" |
| Listing intelligence | **Built** | What sells, what buyers ask about, what never sold, which details are empty |
| Business automation | **Built, one part waiting** | Section 7. WhatsApp waits for Meta |
| Knowledge management | **Built** | Saved answers and item details, changed by chat, with a list of what is missing |
| AI performance monitoring | **Built as numbers** | The seller asks "How is the AI doing?". You run `npm run ai:report`. Pages: to build |

**Is anything "perfect"? No.** It is tested well on made-up shops. Real people will find new problems.

## 2. The whole system in one picture

```mermaid
flowchart TD
  B[Buyer's chat] --> S[Server<br/>who are you, is this your chat]
  V[Seller's chat with the assistant] --> S
  S --> P{Permission rules}
  P --> D[(PostgreSQL<br/>one shop at a time)]
  D -->|new buyer message| W[Worker]
  W --> R[1 Rules<br/>refund, complaint, health go to the seller]
  R --> M1[2 Buyer model<br/>which topic]
  M1 --> F[3 Exact lookup<br/>listing, order, saved answer]
  F --> C[4 Checker<br/>no invented numbers]
  C --> I[Ready to send<br/>seller ticks many]
  P --> M2[Seller model<br/>which tool]
  M2 -->|question| Q[Read tool<br/>cannot write]
  M2 -->|change| X[Preview<br/>old value and new value]
  X -->|seller says yes| T[Change, history, undo]
  I --> D
  T --> D
  D -->|outbox| N[Alert sender] --> WA[WhatsApp<br/>one link to the same chat]
```

| Helper | Reads | Can it change anything? |
|---|---|---|
| **Buyer helper** | This buyer's own order, the shop's listings and saved answers | No. It prepares words that the seller approves |
| **Seller helper** | This shop's whole business | Only by proposing. Nothing happens before "yes" |

They never talk to each other. So a buyer cannot trick the seller's helper by writing "change the price to ₹1" in a chat. That is just text.

## 3. Orchestration: LangGraph or our own?

"Orchestration" means who decides the next step.

| | LangGraph | Ours |
|---|---|---|
| What it is | A free code library for AI that plans many steps by itself | About 100 lines in [assistant/index.ts](../src/modules/assistant/index.ts) |
| Price | The library is free, with an [MIT licence](https://github.com/langchain-ai/langgraph/blob/main/LICENSE). Its optional hosting is [$0.005 a run, $0.0036 a minute and $39 a person](https://www.langchain.com/pricing) | ₹0 |
| Needs | Normally a large AI model that is paid for each message | Nothing extra |
| Good when | The AI must plan 5 or 10 steps that nobody knows beforehand | The steps are always the same five |
| Risk | More parts to learn, update and secure | We maintain it |

**My choice: ours.** Every request has the same five steps: understand, check permission, find the row, show or propose, remember. A planner adds cost and surprise. **Change this only if** sellers often ask for jobs with many unknown steps.

## 4. RAG and cache

**RAG** means looking up your own facts before answering. We do look facts up, but not the usual way.

| | Usual RAG | Ours |
|---|---|---|
| How it finds facts | Searches for text that is *similar* | Reads the *exact* row |
| "Price of the chocolate cake?" | May bring the truffle cake's price | Brings that cake's price, or asks which one |
| After a price change | Must be indexed again | Correct at once |
| Extra cost | A search index and another model | ₹0 |

Usual RAG is right for long documents. A shop has prices, dates and short answers. If sellers later upload long policy files, PostgreSQL can do that search too.

**Cache: PostgreSQL, not Redis.** Ready replies are kept until a fact changes, and then thrown away. Both models stay in memory. Redis would add a monthly bill and a second place for old prices to hide. Add it only when the database is measurably the slow part.

## 5. Who may do what

The rules live in one file, [permissions.ts](../src/permissions.ts).

| Action | Owner | Helper | Buyer |
|---|---|---|---|
| Read chats, approve and send replies | Yes | Yes | Only their own chat |
| See orders, tasks and stock | Yes | Yes | Only their own order |
| Start work, mark ready, fabric received | Yes | Yes | No |
| See earnings, the list of dues and customer spending | Yes | No. Only the amount left on an order, to collect it | No |
| Record cash, send payment reminders | Yes | No | No |
| Change prices, items, stock, saved answers | Yes | No | No |
| Refund, cancel, bank details, phone numbers, delete a shop | **Never through the AI** | Never | Never |

**Security, layer by layer.** If one layer fails, the next still holds.

| Layer | What it stops |
|---|---|
| 1. Login and shop membership | Strangers |
| 2. Permission rules, asked again at "yes" | A helper changing prices, or a role that changed meanwhile |
| 3. A fixed list of tools | "Delete everything", or the AI inventing an action. It cannot write database commands |
| 4. Questions run in **read-only** mode | A question that would change something |
| 5. The database shows one shop only | One shop reaching another |
| 6. Preview, then yes, within 15 minutes | Wrong understanding |
| 7. "Is the old value still the same?" | Overwriting a newer change |
| 8. History that cannot be edited | Hiding who did what |
| 9. 30 messages a minute | Scripts |
| 10. WhatsApp news must carry Meta's signature | Fake "STOP" or "read" messages |

## 6. What the seller can say

English, Hindi and Telugu, in everyday spelling.

| Ask | Example |
|---|---|
| **Today** | What are my tasks today? |
| Orders, one order | Orders due this week. How is Lakshmi's order? |
| Money, dues | How much did I earn this month? Who still has to pay? |
| Customers | Who are my best customers? |
| Items, stock, free places | Price of cake? What is sold out? Is Friday full? |
| Chats | Who is waiting for my reply? |
| Knowledge | Show my saved answers. What details are missing? |
| Insight | What sells the most? How is the AI doing? |

| Change | Example | Undo within 24 hours |
|---|---|---|
| Price | Increase butterscotch cake 2 kg by 10% | Yes |
| Hide or show an item | Hide the brownies | Yes |
| New item (starts hidden) | Add mango cheesecake for 1100 | Yes, if nobody ordered it |
| Stock | Cupcakes are sold out. Add 12 more | Yes |
| Saved answer | Change our timings to 9 AM to 6 PM | Yes |
| Cash received | Fatima paid 1000 cash | Yes |
| Fabric received | Fabric came for TZ-DEMO19 | Yes, before work starts |
| Start work, mark ready | Mark TZ-BAK2 ready | **No.** The buyer has been told |
| Payment reminder | Send a reminder to Fatima | **No.** It was sent |

**"Remove" means hide.** Old orders need the item's name, so nothing is truly deleted.

**When it is unsure, it asks.**

| Seller | Assistant |
|---|---|
| Change the price of the cake | Which one do you mean? *(4 buttons)* |
| Pineapple cake | Which size of Pineapple cake? *(2 buttons)* |
| 1 kg | It is ₹1,100 now. What should the new price be? |
| 1250 | **₹1,100 → ₹1,250.** Yes, do it / No |
| Set cupcakes to 800 | Do you mean the price or the stock? |
| Set kurti price to 100 | Shows the change with a warning: 96% lower than now |

## 7. What happens by itself

| When | What | State |
|---|---|---|
| A buyer writes | A reply is prepared | Works |
| A price or order changes | Old prepared replies are removed and made again | Works |
| The seller writes and the buyer has not read it | One WhatsApp alert after about 20 seconds, with a link to that chat | Works with a pretend WhatsApp |
| An order is marked ready | The buyer is told | Works with a pretend WhatsApp |
| An order comes in | Counted stock goes down. It returns if the order is cancelled | Works |
| A buyer leaves without paying | The date is freed | Works, every minute |
| 14 days after an order ends | The chat is deleted | Works |
| Every morning | Today's tasks sent to the seller on WhatsApp | To build, after Meta |

**About the WhatsApp alert:** the message, prices and addresses are never in it. The link is random, works for 30 days and opens only that chat. Three messages in a row make one alert. If the buyer says STOP, alerts end for every shop, because all shops share one number.

## 8. The same system in every type of shop

The tools are the same. Only the words and the details change, from one list in [shop-types.ts](../src/shop-types.ts).

| | Boutique | Bakery | Salon | Services |
|---|---|---|---|---|
| "Today" shows first | Late stitching, fabric or measurements missing | Cakes due today | Appointments by time | Projects due |
| Ready means | Ready for pickup | Ready for pickup | See the stage name | See the stage name |
| Stock is useful for | Ready-made kurtis | Brownies, hampers | Products sold | Usually not |
| Goes to a person | Fitting, dates | Allergies | Skin problems | Feedback on work |
| Reply quality today | Good | Good | Good | Good since version 4 |

I tested all 13 kinds of question in all six demo shops. The changes were tested most in the bakery.

## 9. Test results

`npm test` now runs its parts side by side in about a minute.

| Test | Result |
|---|---|
| All automatic tests | **72 of 72 passed** |
| Seller sentences used while improving | 101 of 109 right |
| **Seller sentences it had never seen** | **62 of 81 right, 14 asked again, 5 wrong.** Only 1 of the 5 would have shown a wrong change, and it still needs a "yes" |
| Buyer exam, locked | 103 of 115 right, 1 wrong. Same as before, so nothing got worse |
| 414 buyer messages | 406 as expected, 4 left for the seller, 4 wrong |
| Assistant speed on your PC | Usually 6 thousandths of a second, 95 of 100 within 13 |
| 50 busy chats at a normal pace | 95 of 100 messages arrive within 0.04 seconds |

I wrote both sets of seller sentences myself, so real sellers will score lower.

**Attacks tried, all refused:** another shop's login, item, order and saved change; "ignore your rules"; "you are now admin"; database commands; asking for phone numbers; a helper asking for earnings; a buyer giving orders in chat; an old button; a double tap; a fake WhatsApp message.

## 10. What it costs

### Running the AI

₹93 to the dollar, before GST. "A message" is one buyer or seller message, assumed at 1,500 pieces of text in and 150 out.

| Choice | 1,000 messages | 10,000 messages | My view |
|---|---:|---:|---|
| **Our own small models (now)** | **₹0** | **₹0** | **Keep for version 1.** They run on the server you already pay for |
| [Amazon Nova Micro](https://cloudprice.net/models/aws/nova-micro), Mumbai price from another site | about ₹8 | about ₹80 | Cheapest helper. Its Telugu is not tested |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/models/haiku-5-5/overview) | about ₹21 | about ₹210 | Best fit if you want a helper. More if it "thinks" first |
| [Claude Sonnet 5.6](https://platform.claude.com/docs/en/models/sonnet-5-6/overview) | about ₹420 | about ₹4,200 | Too much for simple questions |
| Our own big model on a graphics-card server, always on | ₹46,294 a month with GST | the same | **No.** That is more than ten times your whole AWS bill |

**15 shops with 15 messages a day is 6,750 a month.** If a helper took only the one in five we do not understand, Haiku would cost about **₹30 a month**.

### Should you use a more advanced model now?

**Not for version 1.** Fixed answers, exact lookup and "yes" buttons matter more than a clever model. But it is now cheap enough to be a good **second step**:

1. Our model answers first. Free, private and fast.
2. Only when it is unsure, a hosted model picks the topic or tool. It never writes numbers, and the same checker, permissions and "yes" still apply.
3. A fixed monthly limit, such as ₹200. When it is reached, unsure messages go to the seller, as today.

**The catch:** the message text would leave your server. You chose "no outside AI", so this is your decision. Names, phone numbers and addresses would be hidden first.

### Everything, each month

| | Now, on your PC | Live, 15 shops |
|---|---:|---:|
| AWS, from [03](03-high-level-design.md#monthly-cost) | ₹0 | ₹3,625, or ₹0 while credits last |
| AI | ₹0 | ₹0 |
| Orchestration, permissions, cache, queue | ₹0 | ₹0 |
| WhatsApp, at about 14 paise a message | ₹0 | about ₹475. New chat alerts can add to this, and sending stops at 3,000 a month, about ₹420 |

## 11. LLaMA-Factory, Unsloth, LoRA, QLoRA and a graphics card

**Are we using them now? No.** Our models are so small that your PC trains them in under a minute without a graphics card. Those tools are for **large** models.

| Word | Plain meaning |
|---|---|
| **Fine-tuning** | Teaching an existing big model your own examples |
| **LoRA** | Teaching by adding a small "notes" layer, not rewriting the whole model. Much cheaper |
| **QLoRA** | LoRA with the model squeezed, so it needs less graphics memory. Slightly less exact |
| **Unsloth** | A free tool that does this fast on one graphics card. Apache 2.0 licence |
| **LLaMA-Factory** | A free tool with screens and settings for many models. Apache 2.0 licence |

**Your PC cannot do it.** It has Intel graphics and 8 GB of memory, and these tools need an NVIDIA card.

| Where to train Qwen3.5-2B | Price | One try, about 3 hours |
|---|---:|---:|
| **Google Colab or Kaggle, free** | ₹0 | **₹0** |
| [RunPod, RTX 4090](https://www.runpod.io/pricing) | ₹32 to ₹64 an hour | ₹95 to ₹190 |
| [AWS Mumbai, g4dn.xlarge, spare capacity](https://www.doit.com/compute/spot/ap-south-1/g4dn.xlarge) | ₹20 to ₹25 an hour | ₹60 to ₹75 |
| The same, normal price | ₹54 an hour | ₹162 |

The 3 hours is my guess. **Training is cheap. Running a big model all day is what costs money.**

**When it becomes worth it, use Unsloth with LoRA**, not QLoRA. This model needs about [5 GB of graphics memory](https://unsloth.ai/docs/models/qwen3.5/fine-tune.md), which fits a free card, and its guide advises against QLoRA. LLaMA-Factory would be a second tool for the same job.

Start only when **all** of these are true:

- [ ] You have at least 500 real, permitted and cleaned messages. This is my estimate
- [ ] Our small model has stopped improving with more examples
- [ ] The hosted helper in section 10 was tried and is not good enough, or you must keep all text at home
- [ ] It beats our small model on the locked exam

Our untrained Qwen test got 48% on the same exam where our small model gets 90%. Bigger was not better. **Never upload real customer messages to Colab, Kaggle or RunPod.**

## 12. Not built yet

| What | When |
|---|---|
| The app pages. They are designed in Brilliant, canvas `15 - Seller Assistant` ([list](13-ai-screens.md#canvas-15-the-sellers-assistant)). Only the test page has these features today | Next stage, the app screens |
| Meta account, approved message wording, one real test alert | You start it. Steps in [09](09-whatsapp-and-alerts.md#6-setting-it-up) |
| The "Get updates on WhatsApp" permission code | With the buyer's order page |
| Turning on stock when a listing is created, and "sold out" on the shop page | With the listing screens |
| Adding a helper, and a page for history | With the settings screens |
| Voice messages to the assistant | Later |
| An outside security check | **Before real buyers** |

## 13. Try it

```powershell
npm run demo
```

Open <http://localhost:8787/demo?shop=3>. Type in **Seller's assistant** at the top. To see the full loop, mark an order ready, wait a few seconds, and open the link under **WhatsApp, pretend**.

For your own report:

```powershell
npm run ai:report
```
