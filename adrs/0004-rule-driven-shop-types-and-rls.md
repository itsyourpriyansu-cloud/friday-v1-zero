# ADR-0004: Rule-Driven Shop Types & Mandatory PostgreSQL Row-Level Security

- **Status:** Accepted
- **Date:** 2026-12-24
- **Source Reference:** [blueprint/19-layers-and-shop-types.md](../blueprint/19-layers-and-shop-types.md), [db/schema.sql](../db/schema.sql)

## Context
TheZeroApp serves 6 distinct Indian Instagram seller verticals (`boutique`, `bakery`, `salon`, `services`, `electronics`, `general`). Hardcoding separate code paths per vertical multiplies bugs by 6×, while multi-tenant software carries catastrophic risk if one shop can ever read another shop's orders, addresses, or chats.

## Decision
1. Represent every shop vertical declaratively in **`src/shop-types.ts`** (capabilities, custom fields, quote/slot rules, allowed AI topics) so the core order engine and screens stay unified.
2. Enforce multi-tenant isolation **inside PostgreSQL** using `ENABLE ROW LEVEL SECURITY` on every tenant table (`db/schema.sql`), verified by `db/schema.check.sql`, `test/rules.ts`, and startup guard `requireWall()`.
3. Enforce strict privacy at the schema/API boundary: exact pickup addresses unlock only after payment; sellers never see buyer 4-digit pickup PINs; `ux_events` is append-only and rejects PII.

## Consequences
- **Positive:** Adding a 7th shop vertical is a small config change instead of a rewrite; even a bug in application SQL cannot leak cross-shop rows.
- **Trade-off:** Every new database table must include `store_id` and an RLS policy tested in `db/schema.check.sql`.

## Rejected Alternatives
- **Separate apps/codebases per vertical:** Unmaintainable for a solo founder.
- **Application-only `WHERE store_id = $1` filtering:** One missed `WHERE` clause would cause a P0 tenant data leak.
