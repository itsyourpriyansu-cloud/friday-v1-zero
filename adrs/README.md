# Architecture Decision Records (ADRs)

This folder records **why** major product, engineering, AI, and design decisions were made — and why older ideas were rejected.

**Rule (MADR Standard):**
- ADRs are **append-only**. Never delete or rewrite an old ADR.
- If a decision changes in the future, create a new numbered ADR (`0006-...md`) and mark the old one `Superseded by ADR-0006`.
- Keep every ADR under **1 page** (Context → Decision → Consequences → Rejected Alternatives).

## Index

| ADR | Decision | Status | Date |
|---|---|---|---|
| [0001](0001-cashfree-embedded-zero-buyer-fee.md) | Use Cashfree Embedded Payments with 0% buyer fee (no Razorpay Route split) | Accepted | 2026-12-23 |
| [0002](0002-modular-monolith-node-postgres.md) | Build as a Node 24 + TypeScript + PostgreSQL 18 modular monolith (`pg` only) | Accepted | 2026-12-23 |
| [0003](0003-local-classifier-human-approval.md) | Use local CPU classifier + PostgreSQL templates + mandatory seller approval (v1) | Accepted | 2026-12-24 |
| [0004](0004-rule-driven-shop-types-and-rls.md) | Model all 6 shop verticals as declarative rules + enforce tenant isolation with PostgreSQL RLS | Accepted | 2026-12-24 |
| [0005](0005-liquid-glass-manrope-design-system.md) | Standardize UI on Apple HIG Liquid Glass + self-hosted Manrope + WCAG AA `#C81E56` | Accepted | 2026-12-24 |
