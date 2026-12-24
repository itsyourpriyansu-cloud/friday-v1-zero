# MODEL_CARD.md — TheZeroApp Local AI Models

**Last Updated:** 2026-12-24  
**Deep ML Review Brief:** [blueprint/26-ml-review.md](blueprint/26-ml-review.md) · **Lifecycle SOP:** [sops/03-ai-ml-lifecycle.md](sops/03-ai-ml-lifecycle.md)

---

## 1. Models Covered

| Model | Artifact Path | Size | Purpose | Runtime |
|---|---|---|---|---|
| **Buyer Topic Classifier (`topics-v4`)** | `src/modules/ai/topics.json` | ~2.88 MB (int8) | Classifies incoming buyer messages into **63 topics** (54 answerable, 9 `s_*` seller-only) + **3 languages** (`en`, `hi`, `te`) | Inside Node worker (`~0.4 ms/msg`, CPU only) |
| **Seller Assistant (`commands`)** | `src/modules/assistant/commands.json` | ~1.35 MB (int8) | Maps seller short instructions (e.g. *"Cupcakes are sold out"*) to **28 structured commands** | Inside Node worker (every change requires explicit seller confirmation) |

**Architecture:** Multinomial logistic regression over FNV-1a hashed features (32,768 slots: words `1.5`, bigrams `1.0`, 2–5 char n-grams `0.5`, L2-normalized), trained with AdaGrad (`20` passes, label smoothing `0.05`, L2 `2e-6`) via `training/train.ts`. **Zero text generation:** replies are deterministic templates populated strictly from PostgreSQL (`src/modules/ai/facts.ts` + `checks.ts`).

---

## 2. Honest Evaluation Metrics (24 Dec 2026)

| Check | Result | Trust Level & Notes |
|---|---|---|
| All shop types exam (`test/types/exam.tsv`, 90 msgs) | 54/60 right (**90%**), 2 wrong, 30/30 seller-only held | Optimistic — synthetic text by same author |
| Boutique locked exam (`test/locked/questions.tsv`, 200 msgs) | 103/115 right (**90%**), 1 wrong, 58/60 seller-only + 25/25 tricks held | Optimistic — **DO NOT OPEN THIS FILE** |
| **5-Fold Cross-Validation (`HOLD=0..4`)** | **76% right topic** (`en 73%`, `hi 75%`, `te 79%`), **98% language** | **Most honest current signal** |
| **5-Fold CV Wrong-Topic Rate (when answering)** | **12% wrong** on answered messages (Goal: **≤2%**) | Main gap to close with real buyer data |
| **5-Fold CV Seller-Only Leak Rate** | **9%** of `s_*` messages would get a draft (Goal: **≤1%**) | Highest-priority safety metric |
| Seller assistant fresh commands (`81` msgs) | 64/81 right (**79%**), 1 wrong change offered | Always gated by seller "Yes" confirmation |

---

## 3. Known Failure Modes & Limits
- **Zero real buyer data yet:** All `5,711` training examples (`training/examples.txt`) are AI-generated. Real Hinglish/Tenglish slang and typos will behave differently.
- **Unseen vocabulary:** Linear hashed features cannot generalize synonyms it has never seen (cosine similarity `<0.6` drops accuracy sharply).
- **Hash collisions:** ~64% of 33,663 n-gram pieces share hash slots in `32,768` buckets.
- **Language boundary:** Only `en`, `hi`, `te` outputs exist; Tamil/Kannada messages are forced into one of those three.
- **Text folding (`fold()`):** Drops digits and merges Hindi/Telugu sounds without an A/B ablation yet.

---

## 4. Non-Negotiable Safety & Privacy Boundaries
1. **No hallucinated numbers:** `src/modules/ai/checks.ts` blocks any price, date, or promise not sourced from PostgreSQL.
2. **Human-in-the-loop (v1):** Every buyer draft requires seller approval; stale drafts are automatically invalidated when prices/orders change.
3. **Platform Terms Compliance:** WhatsApp, Instagram, and Facebook messages **NEVER** train the shared model.
4. **DPDP Privacy:** Real messages enter training **only** with explicit consent and after stripping phone numbers, emails, UPI IDs, names, and addresses.
5. **Instant Kill Switch:** Founder can disable AI globally or per shop in `/admin`, or roll back `ai_models.in_use` with zero server restart.

---

## 5. Change Log

| Version | Date | Summary | 5-Fold CV | Gate Status |
|---|---|---|---|---|
| `topics-v4` / `commands-v1` | 2026-12-24 | 6 shop types (`electronics` + `general` added), 5,711 examples | 76% topic / 12% wrong-on-answer | Demo only — awaiting ML review & 100 real buyer questions |
