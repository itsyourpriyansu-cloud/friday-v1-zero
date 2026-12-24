# SOP-03 · AI & ML Model Lifecycle

**Goal:** Improve our local CPU models (`topics-v4` & `commands`) using real buyer data while staying honest about accuracy, strictly obeying privacy/platform rules, and keeping instant rollback ready.

**Companion Docs:** [MODEL_CARD.md](../MODEL_CARD.md) · [blueprint/26-ml-review.md](../blueprint/26-ml-review.md)

---

## 1. Hard Red Lines (Never Violate)
1. **No platform training violations:** WhatsApp, Instagram, and Facebook messages **NEVER** train the shared model.
2. **Consent & zero PII:** Only explicit-consent messages stripped of names, phone numbers, emails, UPI IDs, addresses, and order codes may enter `training/`.
3. **No hallucinated facts:** Every price, date, and order status comes strictly from PostgreSQL (`src/modules/ai/facts.ts` + `checks.ts`).
4. **Mandatory human approval (v1):** Sellers approve every buyer draft and confirm every assistant command before execution.
5. **NEVER open locked exams:** Do not read, inspect, or tune directly against `test/locked/questions.tsv` or `test/types/exam.tsv`.

---

## 2. How to Collect & Label Real Buyer Questions (First 100 Messages)
1. Gather real questions from pilot calls or explicit opt-in web storefront chats (zero names/phones/prices).
2. Save a **human-written 50–100 message Golden Eval Set** written *independently* of `training/examples.txt` — this is our true benchmark (replaces synthetic optimism).
3. Label each message with `(topic, language)` using one clear rule: if a message asks for a refund, complaint, discount, health/allergy advice, or anything risky, label it `s_*` (seller-only).
4. Have a native Telugu/Hindi speaker spot-check `src/modules/ai/topics.ts` templates and `fold()` behavior before going live.

---

## 3. Safe Retrain → Evaluate → Promote Loop
Never overwrite production weights blindly. Follow these exact commands:

1. **Check honest 5-fold cross-validation first (saves nothing):**
   - PowerShell:
     ```powershell
     0..4 | ForEach-Object { $env:HOLD=$_; node training/train.ts }; Remove-Item Env:HOLD
     ```
   - Bash/macOS/Linux:
     ```bash
     for i in 0 1 2 3 4; do HOLD=$i node training/train.ts; done
     ```
2. **Verify Promotion Gate before accepting the candidate:**
   - 5-fold CV topic accuracy improves (or stays equal while fixing a real failure mode).
   - **Wrong-topic rate on answered messages** drops toward `<=2%` (currently `12%`).
   - **Seller-only (`s_*`) false-answer leak rate** does **NOT** increase (goal `<=1%`).
3. **Train the final artifacts & run full regression checks:**
   ```bash
   npm run ai:train
   npm run ai:report
   npm test
   ```
4. **Test interactively in your own words:** `npm run try`
5. **Update [MODEL_CARD.md](../MODEL_CARD.md)** with the new date, dataset size, and honest 5-fold CV score before committing.

---

## 4. Production Deployment & Zero-Restart Rollback
- **One model for all shops:** `ai_models.in_use` changes every shop at once; there is no per-shop model yet. Try the new version on the local demo first, then switch and watch the reported replies in `/admin/replies` and `npm run ai:report` for 48 hours.
- **Emergency stop (<10 seconds):** Flip the **AI Off-Switch** (single shop or global) in `/admin`, or point `ai_models.in_use` back to the previous model file. No server restart needed.
- **Tracking ML Engineer Feedback:** Convert recommendations from [blueprint/26-ml-review.md](../blueprint/26-ml-review.md) into `ml:` GitHub Issues (e.g., `fold()` ablation, hash size `2^17` vs `2^18`, separate binary `s_*` safety gate, fastText / frozen IndicBERTv2 comparison) and benchmark every experiment on the exact same 5-fold CV harness.
