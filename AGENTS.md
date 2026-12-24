# AGENTS.md — Shared Rules for All AI Agents (Claude, Antigravity, Codex, Cursor)

Read this file first before touching any code, SQL, AI model, or design file.

## 1. What This App Is
**TheZeroApp** (`friday-v1-zero`) is a 0% commission storefront, order engine, unified inbox, and human-approved AI reply helper for Indian Instagram sellers across 6 shop types (`boutique`, `bakery`, `salon`, `services`, `electronics`, `general`).
- **Status & next tasks:** [blueprint/00-progress.md](blueprint/00-progress.md)
- **Full SOP index:** [sops/README.md](sops/README.md)
- **Architecture decisions (why we rejected old plans):** [adrs/README.md](adrs/README.md)

## 2. Non-Negotiable Architecture Invariants
1. **Stack:** Node `>=24` + TypeScript (`src/`, `worker/`, `db/`, `test/`) + PostgreSQL 18 + vanilla ES-module frontend (`web/`). **One runtime dependency (`pg`)** — do not add frameworks (no Next.js, Express, FastAPI, Prisma, Drizzle, Supabase, Redis, or React).
2. **Payments:** Cashfree Embedded Payments only (money goes straight to the seller's merchant account). **Zero buyer fee** (never add 2.5% or convenience fees). **No Razorpay Route split.** Store all money in integer **paise**.
3. **Shop Types Are Rules, Not Forks:** Put vertical behavior in `src/shop-types.ts`. Never scatter `if (type === 'bakery')` conditionals across routes or UI.
4. **Tenant Isolation (RLS):** Every tenant table in `db/schema.sql` MUST have `store_id` + `ENABLE ROW LEVEL SECURITY` + policy verified in `db/schema.check.sql`. Server startup enforces `requireWall()`.
5. **Privacy & Pickup Safety:** Never expose a seller's exact address before payment, and never show the buyer's 4-digit pickup PIN to the seller. Never store PII in `ux_events` (`app_user` is append-only on `ux_events`).
6. **AI Safety & Data Ethics:** Every price, date, and fact comes strictly from PostgreSQL (`src/modules/ai/facts.ts` + `checks.ts`); the model never generates freeform numbers. Sellers approve drafts before sending in v1. **WhatsApp, Instagram, and Facebook messages never train the shared model.**
7. **Locked Exams Are Off-Limits:** NEVER open, inspect, or tune directly against `test/locked/questions.tsv` or `test/types/exam.tsv`. Use `HOLD=0..4 node training/train.ts` for evaluation.
8. **Design System:** Apple HIG Liquid Glass + self-hosted `Manrope` (`web/manrope.ttf`, `font-src 'self'`), `17px` body text, `#C81E56` primary WCAG AA buttons (`#FF3C75` accent highlights), `>=44px` touch targets, calm human copy (zero raw error codes, zero fake countdowns/XP streaks). Live source of truth: `web/app.css`, `docs/design-system.md`, and `test/screens.test.ts`.

## 3. Source-of-Truth Hierarchy (Ignore Legacy Specs!)
1. **Code + Tests (`src/`, `web/`, `db/`, `test/`)** — what actually runs.
2. **`blueprint/00..26` & `adrs/`** — active product, architecture, and ML plans.
3. **`sops/` & `MODEL_CARD.md` & `docs/design-system.md` & `docs/design-ledger.md`** — active SOPs, model card, and design specs.
4. **`docs/archive/` — STRICTLY DO NOT BUILD FROM HERE.** Contains superseded early plans (Next.js, Razorpay Route, Supabase, Redis, buyer fees, Duolingo XP).

## 4. Exact Verification Commands
Run these before finishing any code, SQL, UI, or model change:
```bash
npm run check       # TypeScript compiler (must be 0 errors)
npm test            # All 9 test suites / 107+ tests (requires PostgreSQL 18 via PG_BIN)
npm run ai:report   # AI classifier metrics across shop types (when touching src/modules/ai or training/)
npm run ux:report   # Zero-PII UX funnel summary (when touching ux_events or web/)
```
- **Windows sandbox note:** `npm test` starts local PostgreSQL on port `55432` via `db/local.ts` (`PG_BIN` defaults to `C:/Program Files/PostgreSQL/18/bin`). On Linux/macOS/CI set `PG_BIN=/usr/lib/postgresql/18/bin`.
- **Demo server:** `npm run db:reset` then `npm run demo` → `http://localhost:8787` (seller demo login: `9000000001`).

## 5. Multi-AI & Code-Over-Prose Rules
- **Enforce repeat rules in code:** If a mistake happens twice, add a test in `test/screens.test.ts`, `test/rules.ts`, or `db/schema.check.sql` instead of expanding this file. Keep `AGENTS.md` under **120 lines**.
- **Clean handoff between AI tools (Claude / Antigravity):** Check `git status` before starting; commit clean working trees; update `blueprint/00-progress.md` when completing a milestone.
- **No silent demo breakage:** Tests in `blueprint/20-test-guide.md` rely on seeded demo state (e.g., `glaze_atelier` starts with 1 chair in `db/demo.ts`). Always check `20-test-guide.md` before changing seed data.
- **Design files:** Brilliant `.bl` canvases live at `C:\Users\priyansu\Brilliant\test-1\`. Only Canvases `00` and `12–15` are active specs (see `docs/design-ledger.md` and `sops/07-product-design-and-files.md`).
