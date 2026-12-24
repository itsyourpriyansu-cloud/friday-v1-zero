# SOP-01 · Multi-AI Agent Governance (Claude, Antigravity, Codex, Cursor)

**Goal:** Ensure multiple AI tools working on this repository never contradict each other, never resurrect retired specs, and never silently break working features.

---

## 1. The Single Shared Contract
- **[AGENTS.md](../AGENTS.md)** is the **only** root AI rulebook (strictly `<120 lines`).
- **[CLAUDE.md](../CLAUDE.md)** is a 5-line pointer to `AGENTS.md` so Claude Code reads the exact same rules with zero drift.
- **`docs/archive/`** is strictly off-limits as a build spec. If any AI cites Next.js, Supabase, Redis, Razorpay Route, or 2.5% buyer fees, stop it and point it to `AGENTS.md` + `adrs/`.

## 2. How to Start Any New AI Task (30-Second Checklist)
1. Confirm `git status` is clean (commit or stash unfinished work from the previous tool first).
2. State **one concrete goal** and point to the exact file or `blueprint/` doc if relevant.
3. For medium/large changes, start in **plan mode** (`/plan`) before editing code.
4. Never let two AI tools edit the same branch at the same time.

## 3. How to Finish Any AI Session (Zero-Drift Handoff)
Before closing a chat or switching between Claude and Antigravity:
1. Run both verification commands:
   ```bash
   npm run check
   npm test
   ```
2. Check `git diff --stat` to confirm only intended files changed.
3. Commit cleanly with a Conventional Commit message (see [SOP-06](06-github-and-releases.md)).
4. If a project milestone finished, add 1 line to [blueprint/00-progress.md](../blueprint/00-progress.md).

## 4. "Code Over Prose" Rule (Stop Prompt Bloat)
Never let `AGENTS.md` grow into a 500-line essay — AIs ignore bloated instruction files.
- **Wrong fix:** Adding another paragraph to `AGENTS.md` saying *"please remember to use Manrope 17px"*.
- **Right fix:** Adding a deterministic test in `test/screens.test.ts`, `test/rules.ts`, or `db/schema.check.sql` so `npm test` catches it automatically forever.

## 5. Monthly Audit (5 Minutes)
On the 1st of each month:
- Check `AGENTS.md` line count (`(Get-Content AGENTS.md).Count` in PowerShell) — keep it **under 120 lines**.
- Remove any rule that is already enforced by a test or no longer applies.
