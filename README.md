# TheZeroApp (`friday-v1-zero`)

A **0% commission** storefront, order engine, unified inbox, and human-approved AI reply assistant for Indian Instagram sellers (boutiques, bakeries, salons, freelance services, electronics, and general shops).

> **AI Agents (Claude, Antigravity, Cursor, Codex):** Read [AGENTS.md](AGENTS.md) first. Never build from `docs/archive/`.

---

## Start Here (Find Anything in 10 Seconds)

| If you want to… | Open this |
|---|---|
| See current status & what waits for the founder | [blueprint/00-progress.md](blueprint/00-progress.md) |
| Follow step-by-step SOPs (dev, AI, design, ops, GitHub) | [sops/README.md](sops/README.md) |
| Understand *why* key architecture choices were made | [adrs/README.md](adrs/README.md) |
| Review the AI models (for an ML engineer) | [blueprint/26-ml-review.md](blueprint/26-ml-review.md) & [MODEL_CARD.md](MODEL_CARD.md) |
| Check the Design System & Brilliant canvas map | [docs/design-system.md](docs/design-system.md) & [docs/design-ledger.md](docs/design-ledger.md) |
| Read the deep technical & business blueprints | [blueprint/README.md](blueprint/README.md) |
| Run the manual tests by hand | [blueprint/20-test-guide.md](blueprint/20-test-guide.md) |

---

## Quick Start (Local Demo on Your PC)

**Requirements:** Node.js `>=24` and PostgreSQL `18` (on macOS/Linux set `PG_BIN` to the folder containing `initdb`).

```bash
npm install
npm run db:reset
npm run demo
```

Open **http://localhost:8787** and sign in as a seller with `9000000001` (the OTP code prints in your terminal).

### Everyday Commands

```bash
npm run check       # TypeScript type-check (0 errors required)
npm test            # Run all 9 automated test suites (107+ tests)
npm run try         # Type as a buyer and inspect AI topic + draft live
npm run ai:report   # Score AI models across all 6 shop types
npm run ux:report   # View zero-PII UX funnel & friction report
npm run ai:train    # Retrain both local AI models (see sops/03-ai-ml-lifecycle.md first)
```

---

## Repository Map

- `src/` — Modular monolith backend (`server.ts`, `src/routes.ts`, `src/shop-types.ts`, 13 modules)
- `worker/` — Background jobs, local AI inference, scheduled reminders, reports
- `web/` — Vanilla ES-module mobile & desktop UI + `app.css` + self-hosted `manrope.ttf`
- `db/` — `schema.sql` (strict PostgreSQL RLS), `schema.check.sql`, local DB runner & demo seeds
- `training/` — Synthetic training datasets & CPU trainer (`train.ts`)
- `test/` — Automated test suites (backend, RLS, shop flows, inbox, assistant, AI, UI design rules, load test)
- `blueprint/` — Active product, architecture, launch, and ML review specifications (`00`–`26`)
- `sops/` — 7 minimal-effort Standard Operating Procedures for solo-founder operations
- `adrs/` — Immutable Architecture Decision Records (MADR)
- `docs/` — Active design tokens & Brilliant canvas ledger (`docs/archive/` holds retired early specs)
- `assets/` — Local product & studio demo imagery
