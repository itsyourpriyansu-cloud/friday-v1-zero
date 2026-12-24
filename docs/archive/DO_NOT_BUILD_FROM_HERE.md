# STOP — DO NOT BUILD FROM THIS FOLDER (`docs/archive/`)

**For Humans and AI Agents (Claude, Antigravity, Cursor, Codex):**

Everything inside `docs/archive/legacy-specs/` and `docs/archive/previews/` is **historical exploration material** preserved only so no past research is lost.

## Why You Must NOT Build From Here
Many files in this archive contain **retired technical and product decisions** that are explicitly forbidden in our live codebase, including:
- ❌ Razorpay Route payment splitting (replaced by **Cashfree Embedded Payments** — see [ADR-0001](../../adrs/0001-cashfree-embedded-zero-buyer-fee.md))
- ❌ 2.5% buyer convenience fee (replaced by **0% buyer fee** — see [ADR-0001](../../adrs/0001-cashfree-embedded-zero-buyer-fee.md))
- ❌ Next.js 15 / React / Drizzle / Neon / Supabase / Upstash Redis / FastAPI (replaced by **Node 24 + TypeScript + PostgreSQL 18 + `pg` only** — see [ADR-0002](../../adrs/0002-modular-monolith-node-postgres.md))
- ❌ Duolingo XP points, leaderboards, or fake countdown timers (replaced by **calm, ethical UX** — see [blueprint/25-screen-check-and-numbers.md](../../blueprint/25-screen-check-and-numbers.md))

## Where to Look Instead
- **AI rules:** [AGENTS.md](../../AGENTS.md)
- **Active product & architecture plans:** [blueprint/README.md](../../blueprint/README.md)
- **Active SOPs:** [sops/README.md](../../sops/README.md)
- **Active Design System & Canvas Ledger:** [docs/design-system.md](../design-system.md) and [docs/design-ledger.md](../design-ledger.md)
- **Reusable psychology reference notes:** [docs/research/psychology/](../research/psychology/)
