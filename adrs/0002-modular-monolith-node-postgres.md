# ADR-0002: Node 24 + TypeScript + PostgreSQL 18 Modular Monolith

- **Status:** Accepted
- **Date:** 2026-12-23
- **Source Reference:** [blueprint/03-high-level-design.md](../blueprint/03-high-level-design.md), [blueprint/19-layers-and-shop-types.md](../blueprint/19-layers-and-shop-types.md)

## Context
Early architecture specs proposed a multi-service stack (Next.js 15, FastAPI, Drizzle, Neon/Supabase, Upstash Redis, QStash, separate microservices). Running 10+ always-on services would cost ~₹40,500/month before the first paying customer and create severe maintenance overhead for a solo founder.

## Decision
1. Build one clean **modular monolith** in **Node.js `>=24` + TypeScript** with **one runtime dependency (`pg`)** and vanilla ES-module frontend (`web/`).
2. Keep clear internal boundaries (`13` modules under `src/modules/`, `server.ts`, `worker/index.ts`, `db/schema.sql`) so any hot module can be split later without rewriting.
3. Deploy on **AWS Mumbai** (`t4g.small` EC2 + `t4g.micro` RDS PostgreSQL + S3 + CloudFront + SQS/Lambda, ~₹3,625/mo post-credits) **only after** 5 of 20 sellers agree to pay.

## Consequences
- **Positive:** Sub-second startup, the full test suite runs locally in about two minutes, near-zero dependency vulnerabilities, tiny AWS bill, easy for both humans and AI agents to reason about.
- **Trade-off:** Requires discipline to keep modules clean and UI helpers tidy without a frontend framework.

## Rejected Alternatives
- **Next.js + Supabase + Redis + FastAPI microservices:** Over-engineered for pre-revenue validation, high monthly cost, heavy dependency churn.
