## What changed
<!-- 1–2 plain-English sentences: what problem does this solve, and why? -->

## Verification Checklist
- [ ] `npm run check` passed with `0` errors
- [ ] `npm test` passed locally (all suites green)
- [ ] No secrets, `.env` values, real customer PII, or locked exam edits (`test/locked/questions.tsv`) included
- [ ] If database schema changed (`db/schema.sql`): RLS enabled & verified in `db/schema.check.sql`, follows Expand–Contract
- [ ] If UI changed (`web/`): checked Default / Loading / Empty / Error states on mobile (`390px`) & desktop (`1440px`), and updated `docs/design-ledger.md` if needed
- [ ] If AI model changed (`training/` / `src/modules/ai/`): ran 5-fold CV (`HOLD=0..4`) and updated `MODEL_CARD.md`
- [ ] Updated `blueprint/00-progress.md` if a milestone finished
