# ADR-0001: Cashfree Embedded Payments with 0% Buyer Fee

- **Status:** Accepted
- **Date:** 2026-12-23
- **Source Reference:** [blueprint/01-corrections.md](../blueprint/01-corrections.md), [blueprint/07-your-decisions.md](../blueprint/07-your-decisions.md)

## Context
Early plans proposed splitting buyer payments via Razorpay Route and charging buyers a ~2.5% convenience fee. Under Indian RBI payment aggregator rules, collecting and splitting third-party funds requires licensing/turnover thresholds far beyond an early sole proprietor, and passing UPI surcharges onto buyers violates UPI zero-MDR rules.

## Decision
1. Use **Cashfree Embedded Payments** so each seller completes KYC as their own merchant and buyer money settles **directly to the seller** — TheZeroApp never holds or splits buyer funds.
2. Charge **0% convenience fee to buyers**. TheZeroApp earns strictly from seller monthly subscriptions (`₹399` founding / `₹799` standard).
3. Store all monetary amounts in integer **paise** across database and APIs.

## Consequences
- **Positive:** Eliminates RBI payment-aggregator compliance risk; matches our "0% commission" positioning honestly; simplifies seller trust.
- **Trade-off:** Sellers must complete merchant onboarding inside the app; refunds settle from the seller's own Cashfree balance (UI copy reflects this honestly instead of promising "instant" refunds in all cases).

## Rejected Alternatives
- **Razorpay Route marketplace split:** Blocked by RBI PA rules for an unregistered/early startup.
- **2.5% buyer convenience fee:** Violates UPI rules and hurts checkout conversion.
