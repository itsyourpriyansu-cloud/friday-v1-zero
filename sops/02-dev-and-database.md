# SOP-02 · Development, Database Migrations & Safe Rollout

**Goal:** Ship features and fixes fast in our Node 24 + TypeScript + PostgreSQL 18 modular monolith without breaking tenants, demo tests, or live orders.

---

## 1. Everyday Feature / Bug-Fix Workflow (5 Steps)
1. **Start clean from `main`:**
   ```bash
   git checkout main
   git pull
   git checkout -b feat/short-name   # or fix/short-name
   ```
2. **Respect architecture boundaries:**
   - Shop-vertical rules belong in `src/shop-types.ts` (never scatter `if (type === 'bakery')` checks).
   - Keep zero new runtime dependencies (`pg` only in `dependencies`) unless approved in a new ADR.
   - Store all money in integer **paise** (never rupee floats).
   - Check [blueprint/20-test-guide.md](../blueprint/20-test-guide.md) before changing seed data in `db/demo.ts`.
3. **Write/update a test** in `test/` that fails before your fix and passes after it.
4. **Run the full local gate:**
   ```bash
   npm run check
   npm test
   ```
   *(If you changed UI screens, also run `npm run db:reset && npm run demo` and eyeball mobile `430px` and desktop `1440px` at `http://localhost:8787`.)*
5. **Merge via PR** once GitHub Actions CI is green (see [SOP-06](06-github-and-releases.md)).

---

## 2. Database Migration SOP (Expand–Contract Pattern)
Never make a destructive schema change that breaks running code or weakens tenant isolation.

### Mandatory Rules for `db/schema.sql`
1. **Expand first, contract later:**
   - Release 1 (*Expand*): Add new column/table as nullable or with a safe default; update code to read/write both.
   - Release 2 (*Contract*): Only drop an old column after the previous release is fully replaced.
2. **Row-Level Security (RLS) on every tenant table:**
   - Every table storing shop data MUST have `store_id`, `ENABLE ROW LEVEL SECURITY`, and an RLS policy.
   - Add a negative cross-shop isolation test to `db/schema.check.sql` (verified by `test/rules.ts`).
3. **Append-only telemetry:** Never grant `app_user` `UPDATE` or `DELETE` on `ux_events`.
4. **Always test from a clean reset:**
   ```bash
   npm run db:reset
   npm test
   ```

---

## 3. Staged Rollout & 2-Minute Rollback (Once Live on AWS)
1. **Stage 1 (Internal):** Verify on your own demo shop first.
2. **Stage 2 (Founding Cohort):** Enable for 2–3 friendly Hyderabad pilot shops; watch `/admin` & `/admin/numbers` for 24 hours.
3. **Stage 3 (All Shops):** Roll out to all active shops.
4. **Instant Rollback:** Every release has a Git tag (`v0.x.y`). If 5xx errors or payment failures spike, redeploy the previous tag immediately — because migrations follow Expand–Contract, the previous version still runs cleanly against the database.
