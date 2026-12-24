# Standard Operating Procedures (SOPs)

Short, copy-paste, solo-founder runbooks for running **TheZeroApp** smoothly without enterprise bloat or AI confusion.

## Quick Finder ("I need to…")

| What you want to do | Open this SOP | Time needed |
|---|---|---|
| Start a chat with Claude, Antigravity, or another AI without confusion | [SOP-01 · Multi-AI Governance](01-ai-agents.md) | 2 min |
| Build a feature, fix a bug, change `db/schema.sql`, or roll out safely | [SOP-02 · Development & Database](02-dev-and-database.md) | 5 min |
| Collect real buyer questions, retrain AI models, or roll back bad drafts | [SOP-03 · AI & ML Lifecycle](03-ai-ml-lifecycle.md) | 10 min |
| Change CSS tokens, add a screen, or keep code & design tokens synced | [SOP-04 · Design System & Code Sync](04-design-system-sync.md) | 5 min |
| Run daily/weekly/monthly checks or fix a live P0/P1 outage | [SOP-05 · System Ops & Incidents](05-ops-and-incidents.md) | 2–30 min |
| Manage GitHub privacy, branches, CI checks, Dependabot, and releases | [SOP-06 · GitHub & Releases](06-github-and-releases.md) | 5 min |
| Run product design discovery, UX reviews, and maintain Brilliant `.bl` files | [SOP-07 · Product Design & Design Files](07-product-design-and-files.md) | 10 min |
| Test with your own Facebook, WhatsApp and Instagram | [SOP-08 · Real Accounts](08-test-with-real-accounts.md) | 1 hour |

## Golden Rules Across All 7 SOPs
1. **Automate instead of memorizing:** If a mistake happens twice, add a check to `test/` or `.github/workflows/ci.yml`.
2. **Never bypass `npm run check` and `npm test`:** All tests run locally in about two minutes — they are your virtual co-founder.
3. **Keep SOPs alive and short:** Every SOP stays ~1 page. When a command changes, update the SOP in the same commit.
