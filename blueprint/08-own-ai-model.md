# 08. Your own AI model

**Update, 23 December 2026:** we found a cheaper way than teaching a big model. A small model of our own understands the question, and our code writes the reply. It scored 78% against 48%. See [14](14-ai-training-and-vendor-data.md). The plan below stays as the backup.

Real scores, problems and edge cases are kept separately in [12](12-ai-limits-and-edge-cases.md).

**Your decision:** no outside AI API. Your own model writes draft replies, and the seller checks and sends them.

**What you gain:** chats stay on your AWS setup in Mumbai, no AI company can change the price or switch it off, and you own your training examples.

**What it costs you:** your time. Someone must write and check hundreds of example replies. That work decides the quality more than the choice of model.

## 1. Three ways to have "your own model"

| Way | What it means | Cost | Good enough for sellers? |
|---|---|---|---|
| **A. Use an open model as it is** | Download a free model and run it yourself | ₹0 to train | Maybe. This is our starting score to beat |
| **B. Teach an open model your job** (recommended) | Start from a free model and train it on your examples | ₹0 on free online graphics cards, if they are available | Most likely |
| **C. Build one from zero** | Make the tokenizer and train every part yourself | About $100 (₹9,300 before tax) for a learning-size model with [nanochat](https://github.com/karpathy/nanochat) | No. It reaches roughly the level of GPT-2, a 2019 model |

Big companies spend far more than your budget on way C. Way B still gives you a model that is yours to run, change and keep. Way C is a good course for learning how it all works, separate from the product.

## 2. How a language model works, in plain words

| Part | What it does | What we do with it |
|---|---|---|
| **Tokenizer** | Cuts text into small pieces and gives each a number. "Blouse ready?" may become 3 or 4 pieces | Keep the one that comes with the model |
| **Weights** | Millions of numbers that hold what the model has learned | Start from the free model's weights |
| **Pre-training** | Learning language from a huge amount of text | Already done by the maker |
| **Fine-tuning** | Extra lessons on one job, using examples | **This is our work** |
| **LoRA adapter** | A small add-on file that holds only the new lessons | This is the file you own |
| **Quantising** | Shrinking the numbers so the model fits on a cheap server | We do this after training |
| **Inference** | Using the finished model to write a reply | Runs on AWS Mumbai |

### Why the tokenizer matters in Hyderabad

If a tokenizer cuts Telugu into many pieces, replies are slower and cost more. One [2026 study](https://arxiv.org/pdf/2611.13058) measured pieces per word:

| Tokenizer | Hindi | Telugu |
|---|---|---|
| Sarvam-1 (Indian model) | 1.14 | 1.16 |
| Qwen2.5 | 4.43 | 7.02 |

It also found that Sarvam-1 is worse at Hindi or Telugu typed in English letters, which I expect many of your buyers will use. So we measure on your own sample messages before choosing.

**Do not change the tokenizer at first.** Each added piece starts with no meaning and must be learned from your examples, and a few hundred are too few. Consider it only if real Telugu messages prove slow.

## 3. Which model to start from

Both are free for business use under the Apache 2.0 licence.

| | [Qwen3.5-2B](https://huggingface.co/Qwen/Qwen3.5-2B) | [Gemma 4 E2B](https://huggingface.co/google/gemma-4-E2B-it) |
|---|---|---|
| Size after shrinking | 1.28 GB | 3.11 GB |
| Languages | Maker claims 201 | Multilingual. Check Telugu yourself |
| Memory needed to train | [About 5 GB of graphics memory](https://unsloth.ai/docs/models/qwen3.5/fine-tune.md) | [8 GB of graphics memory](https://unsloth.ai/docs/models/gemma-4/train.md) |
| Best for | Lowest running cost | Possibly better replies |

Start with Qwen3.5-2B because it is smallest. Test both on the same 100 questions and keep the cheaper one unless the other is clearly better. I found no trustworthy Telugu comparison of the two.

## 4. What the model may and may not do

The model writes polite sentences. **The database supplies every fact.**

1. Buyer sends a message.
2. The seller taps **Suggest reply**. Nothing runs until then, which saves money.
3. Our code hides phone numbers, emails, addresses and names it can detect.
4. Our code looks up the facts: item, status, due date, balance, free dates, refund rule.
5. The model gets the message and those facts, and returns a draft plus "needs seller: yes or no".
6. **The model leaves blanks for facts**, such as {{ready_date}}, and our code fills them from the database. If the model writes any number, price or date itself, the draft is thrown away and the seller sees "Please answer this one yourself".
7. The seller edits and sends. Nothing is ever sent by itself.

It must refuse to draft for complaints, refunds, discounts, new prices and new dates. A buyer may also type tricks such as "ignore your rules". The model can only write text for the seller. It has no power to change an order.

## 5. Step by step

**The build order, settings and final targets are in [10](10-ai-and-backend-first.md). Where the two differ, 10 wins.**

### Step 1. Write the examples
Each example has three parts: buyer message, facts, ideal reply.

- **Start:** 300 good ones. [One training guide](https://unsloth.ai/docs/get-started/fine-tuning-llms-guide/datasets-guide.md) suggests at least 100, and prefers over 1,000.
- **Mix:** order status, measurements, fabric, trial, delivery, payment, plus about one in five where the right answer is "the seller must reply".
- **Style:** English, and Hindi or Telugu typed in English letters, with real spelling mistakes.
- **Source:** written by you, or given by boutiques who agree in writing, with all personal details removed.
- **Never use customers' app chats by default.** You chose to delete them after 14 days, and buyers did not agree to training.
- **Do not copy replies from ChatGPT, Claude or similar** without checking their terms. Many restrict using their answers to train other models.

### Step 2. Lock away a test
Keep 100 extra examples the model never sees in training. Without them you cannot tell if it learned or only memorised.

### Step 3. Score the untrained model
Run way A on the test. If it already passes, skip training.

### Step 4. Train
Use LoRA at normal precision, not the 4-bit QLoRA method, which the [Qwen3.5 guide](https://unsloth.ai/docs/models/qwen3.5/fine-tune.md) advises against. Run it on a free Google Colab or Kaggle notebook. Kaggle's free limit is widely reported as about 30 hours a week. Your own PC has no graphics card for this. If free cards are not available, a rented AWS one costs about ₹63 an hour, and new accounts may need to ask for access.

Only made-up or cleaned examples may be uploaded there. Never customer data.

### Step 5. Score again, then have people check
| Test | Must reach |
|---|---|
| Wrong price, date or promise **after the check in section 4** | 0 in 100 |
| Correctly says "seller must reply" | 95 in 100 |
| Seller would send it with little or no change | 70 in 100 |
| Private details repeated in a draft | 0 in 100 |
| Trick messages that change its behaviour | 0 in 30 |

These targets are my proposal. If it fails, fix the examples, not the settings.

### Step 6. Shrink and package
Convert to a 4-bit file, then **run the same test again**, because shrinking can lower quality. Save the model file, tokenizer, examples and scores together under one version number, such as `draft-v1`.

### Step 7. Release group by group
Your test store, then 1 friendly boutique, then 5, then everyone. Watch how often sellers send, edit or ignore drafts. **Rollback:** switch the version number back to the last good one. If the model is down, the button hides and chat works as normal.

### Step 8. Improve every few weeks
Collect the kinds of question it failed on, write new clean examples, train again from the start, and release only if the score is better.

## 6. Where it runs and what it costs

It becomes a separate service, `ai-draft`, using [llama.cpp](https://github.com/ggml-org/llama.cpp), free software that runs models without a graphics card.

| Option in Mumbai, with GST | Monthly | Note |
|---|---|---|
| **AWS Lambda, pay per use** (recommended) | **₹0 for about 2,200 drafts, then about 26 paise each** | First draft after a quiet time is slow |
| Small server, 4 GB (`t4g.medium`) | ₹1,791 | Always on, but its speed can drop under steady load |
| Fast server without graphics card (`c8g.xlarge`) | ₹8,632 | Quick replies |
| Smallest graphics card server (`g4dn.xlarge`) | ₹46,294 | Not needed at this size |

**How I got the Lambda figure:** 6 GB of memory for an assumed 30 seconds a draft, using AWS's free 400,000 GB-seconds a month. The 30 seconds is a guess until we measure it. New AWS accounts also start with lower Lambda limits, so 6 GB may need a request.

On a faster 4-processor server, Arm measured a 4.5-billion-size model at [about 24 pieces a second](https://learn.arm.com/learning-paths/servers-and-cloud-computing/arcee-foundation-model-on-aws/07_evaluating_the_quantized_models/). Lambda will be slower.

**Honest comparison:** an outside API would cost about 6 to 12 paise a draft and need no training. Your own model wins on privacy and control, not on price.

**Limits:** Free sellers get 20 drafts a month (my suggestion). A daily cap for the whole platform stops a surprise bill.

## 7. When to do it

You chose to build and test the model on your PC first, before the screens. The table below is about when **sellers** get it.

| Stage | AI work |
|---|---|
| Demo | No AI |
| Boutique calls | Collect the real questions buyers ask. This gives you the best examples |
| On your PC, before the screens | Steps 1 to 6 |
| First live orders | Chat works **without** AI |
| After the first live orders run smoothly | Step 7, group by group |

**AI must never delay the launch.** Sellers will pay for orders, advances and dates working properly. Drafts are extra.

## 8. Stop and rethink if

- sellers send fewer than 3 in 10 drafts after a month
- a draft takes more than 20 seconds most of the time
- it costs more than ₹500 a month before 50 paying sellers
