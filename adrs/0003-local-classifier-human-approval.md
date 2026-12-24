# ADR-0003: Local CPU Classifier + PostgreSQL Fact Templates + Human Approval (v1)

- **Status:** Accepted
- **Date:** 2026-12-24
- **Source Reference:** [blueprint/18-architecture-and-audit.md](../blueprint/18-architecture-and-audit.md), [blueprint/26-ml-review.md](../blueprint/26-ml-review.md), [MODEL_CARD.md](../MODEL_CARD.md)

## Context
Calling external LLMs for every Instagram/WhatsApp inquiry risks leaking buyer chats to third parties, hallucinating wrong prices/dates, and blowing through the ₹1,000/month pre-revenue budget. Untrained local 2B LLMs (`Qwen3.5-2B`) scored only 48% and took ~4 seconds/reply.

## Decision
1. Run two tiny local CPU classifiers inside `worker/` (`topics-v4` 2.88 MB for buyer intent/language; `commands` 1.35 MB for seller assistant) at ~0.4 ms/message and ₹0 marginal cost.
2. **Never generate freeform prices or dates:** fill deterministic language templates strictly from PostgreSQL facts (`src/modules/ai/facts.ts` + `checks.ts`).
3. **Mandatory human approval in v1:** Every buyer reply is a draft approved by the seller (single or bulk), invalidated automatically if prices/orders change; every seller assistant action requires explicit confirmation.
4. **Never train on WhatsApp/IG/FB messages** (platform policy compliance); only explicit-consent, PII-stripped data may be used.

## Consequences
- **Positive:** Zero price hallucination, zero third-party API spend, strict data privacy, instant kill-switch in `/admin`.
- **Trade-off:** Linear hashed model struggles on unseen slang/synonyms (76% 5-fold CV, 12% wrong-topic on answered holdouts vs 2% target) — tracked openly in `blueprint/26-ml-review.md` for ML engineer review and real-buyer data collection.

## Rejected Alternatives
- **External LLM APIs for v1:** Higher cost, privacy concern, hallucination risk on live prices.
- **Auto-sending AI replies without seller approval:** Unacceptable risk of losing a customer on a wrong answer.
