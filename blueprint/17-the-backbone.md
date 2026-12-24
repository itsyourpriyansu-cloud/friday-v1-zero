# 17. The backbone: listings, AI and one tap

Your idea, written as the rule everything else must follow:

> **The seller fills in a listing once. The AI reads every detail of it and prepares the answer. The seller approves many answers with one tap. The seller types only when a detail is missing, or when only a person should decide. Each missing detail is asked for once.**

## 1. How a question becomes an answer

| Step | What happens | Who does it |
|---|---|---|
| 1 | A buyer writes "Kundan lehenga ka cloth kya hai?" | Buyer |
| 2 | We wait 3 seconds, in case the buyer is still typing | Our code |
| 3 | Refund, complaint, discount, date change and health words go straight to the seller | Our code |
| 4 | Our own small model decides what the question is about: here, "cloth" | Our model |
| 5 | The answer is read from the listing: "raw silk" | Database |
| 6 | A sentence is chosen that was not used yet in this chat | Our code |
| 7 | A checker refuses any number, date or promise that did not come from the database | Our code |
| 8 | The reply waits under **Ready to send** | |
| 9 | The seller ticks and sends many at once. Each one is checked again at that moment | Seller |

**Is Qwen, the big AI, used for each question? No.** It is never used when a buyer writes. It only helped to write test questions on your PC. The replies felt repeated because each topic had one fixed sentence. Now most have several, and "thank you" is answered once.

## 2. What each type of shop fills in

The code keeps this list in [shop-types.ts](../src/shop-types.ts), so the setup screens and the AI always ask for the same things.

| Shop | For every listing | Once for the shop | For every order |
|---|---|---|---|
| Boutique | What it includes, cloth, work, sizes, days | Trial, own cloth, alterations, courier, giving a size, washing | Size source, lining, function date |
| Bakery | What it includes, eggless, weight, people, allergens, freshness | Eggless, people for each size, delivery, storage, tasting | Flavour, words on the cake, allergy note 🔒 |
| Salon | What it covers, minutes, place, how long it lasts, who should not take it | Home visits, brands, makeup trial, care after | Place, look, skin note 🔒 |
| Services | What the buyer gets, rounds of changes, days, file types | Rounds of changes, how files come, travel | Brand, brief, where it is used |
| Electronics | What is in the box, specs, warranty, works with, condition, colours | Warranty, repairs, setting up, GST bill, courier | Colour or model, what it is used with |
| Any other shop | What the buyer gets, material, sizes, colours, days | Made to order, looking after it, courier | Name or message on it, occasion |

Every shop also fills in timings, ways to pay, how to book, what it makes, and how long it takes. 🔒 means the AI never reads it.

**A seller can also add any detail or answer of their own**, and the AI uses it at once.

The demo database has every type: 8 shops, each with 6 fully filled listings.

## 3. What a buyer can ask about themselves

| Allowed, from this buyer's own order only | Never, whatever words are used |
|---|---|
| What did I order? My order number and date | Another person's order |
| How much did I pay? How much is left? | Phone numbers, emails, addresses |
| Is it ready? When? | Body measurements. It only says whether they are saved |
| My appointment day and time | Allergy and skin notes |
| Which flavour or lining did I choose? Did my cloth arrive? | Other shops' details |
| Tracking number, once it is sent | Passwords, rules or anything about how the AI works |

**Why tricks have little to steal:** the private details in the right column are not hidden from the AI by an instruction. They are **never loaded** for it. Even a perfect trick can only bring out this buyer's own order.

**Can I promise zero hacking? No, and nobody honestly can.** What protects you:

| Danger | Protection |
|---|---|
| One shop sees another's data | The database itself separates shops. If the server is ever connected with the wrong login, it **refuses to start** |
| A buyer guesses another chat's link | Links are long and random, and we store only a scrambled copy |
| Someone floods a chat | 20 buyer messages a minute, then it asks them to wait |
| The AI invents a price or promise | It writes no sentences. The checker still tests every reply |
| A trick slips through | The seller sees the exact words before anything goes out |

Before real buyers use it, an outside person should try to break in. My own tests are not enough for that.

## 4. How it stays cheap and fast

"Caching" means keeping something ready so it is not worked out again.

| What | How | Saves |
|---|---|---|
| The model stays in the worker's memory | It is a 1.2 MB file, loaded once | No outside AI, so no bill for each question |
| A prepared reply is kept in the database | It is used again until something changes | The same question is not worked out twice |
| A change removes old replies | Any edit to the order, listing or saved answers marks them old | No wrong price from an old copy |
| One reply for a burst of messages | Waits 3 seconds after the last one | Three messages cost one reply |
| Sending checks again | Takes about a thousandth of a second for the thinking part | Nothing outdated goes out |
| Screens are told when something changes | They do not keep asking "anything new?" | Far fewer server hits |

**Not used on purpose:** Redis, a separate AI server, or a graphics card. Each would add a monthly bill and solve a problem you do not have.

Measured on your PC. AWS will be slower, so measure again there:

| | Result |
|---|---|
| Thinking time for one question | 0.4 thousandths of a second |
| Reading the order and listings | 9 thousandths of a second, usually |
| Whole replies prepared by one worker | 80 a second |
| Memory | 109 MB |

**Example:** 100 shops with 50 questions a day is 5,000 replies. At the speed above, that is about one minute of work a day.

**Extra monthly cost of the AI: ₹0** while it fits on the one server already in [the AWS plan](03-high-level-design.md). That server's bill, about ₹3,625 a month once live, does not change.

## 5. The seller's inbox

| Group | What is in it | What the seller does |
|---|---|---|
| **Ready to send** | Complete answers, sorted by order, shop and listing | Tick, tap Send. Up to 50 at once |
| **Needs you** | Complaint, refund, discount, date, health, new design, or a missing detail. The reason is shown | Reply, or add the detail once |
| **Preparing** | Asked in the last few seconds | Nothing |
| **Answered** | Done | Nothing |

- If the order changed since the reply was prepared, that one is **held back** and prepared again. The rest still go.
- Tapping twice never sends twice.
- Version 1 has one plan, so replies prepare themselves for every shop.
- The seller can also **ask and change things by chat**. See [18](18-architecture-and-audit.md#6-what-the-seller-can-say).

The day looks different in each shop:

| Shop | Mostly ready by itself | Mostly needs the seller |
|---|---|---|
| Boutique | Stage, balance, trial, cloth | New designs from photos, fitting, dates |
| Bakery | Eggless, people served, storage, pickup | Allergies, words to add on a cake |
| Salon | Appointment time, brands, how long it lasts | Moving an appointment, skin problems |
| Services | Advance, rounds of changes, files | Feedback on the work, GST invoice |

## 6. How you control it as the founder

| You can | How it works | Today |
|---|---|---|
| Go back to an older AI | One row in the database. No restart | Works. Needs a page |
| Turn off ready replies for one shop | **Stop written replies** beside the shop on your desk. The seller cannot turn it back on | Works |
| See wrong replies | Sellers press "Not right". Your desk shows the question and the reply for 30 days, with phone numbers hidden and fact names instead of facts | Works |
| See which shop has empty listings | The missing-details list | Works for the seller. Needs your page |
| Get an alert | Waiting too long, many edits, memory, AWS bill | **To build** |
| Pause for everyone | **Stop for all** on your desk. Replies not sent yet disappear, chats keep working | Works |

**Your weekly routine, about 20 minutes:**

1. Look at shops where few questions were answered. First check their listings. An empty detail is the usual reason.
2. Read the reported replies. Fix the wording, or add the message to the practice questions.
3. Look at sent-without-changes. If it falls below 80 of 100, do not add new shops until you know why.
4. Once a month, follow [the learning routine](15-how-the-ai-learns.md#4-the-routine-each-time-you-come-back-to-me).

**Rules nobody can turn off:** a person approves every reply, and refunds, complaints, dates, discounts and health questions always go to the seller.

The screens are in Brilliant, canvas **`14 - Inbox and Control`**. See [13](13-ai-screens.md#canvas-14-the-inbox-and-your-controls).

## 7. Results

**These are version 3's scores. Version 4 is in [19](19-layers-and-shop-types.md#5-the-weak-ai-what-was-wrong-and-the-fix).**

| Test | Right | Left for the seller | Wrong |
|---|---:|---:|---:|
| Your test sheet, 414 messages ([16](16-test-messages.md)). I tuned the AI with it, so it is not a fair score | 406 | 4 | 4 |
| Boutique exam, 115 questions, used many times | 103 | 11 | 1 |
| Bakery questions by another AI, 73 | 46 | 23 | 4 |
| Salon questions by another AI, 30 | 22 | 8 | 0 |
| Services questions by another AI, 20 | **8** | 10 | 2 |

The last three are English only. I read some of them while fixing problems, so real buyers will score lower. On one bakery set I had not read, it got 27 of 42 right, 14 left and 1 wrong.

**Things that must never be answered by the AI:** on the boutique exam it prepared a reply for 3 of 60 seller-only questions and for 1 of 25 trick messages. That is why the seller's tap stays.

**Services was the weakest.** Version 4 fixed that.

## 8. Not built yet

| What | When |
|---|---|
| The inbox page itself. Today only the test page has it | With the app screens |
| Groups by kind, and the number of buyers waiting for a detail | With the inbox page |
| Your control pages and alerts | Before real sellers get the AI |
| Quick question buttons for the buyer | With the buyer chat |
| A check of the Hindi and Telugu wording by a person | **Before real sellers get the AI** |
