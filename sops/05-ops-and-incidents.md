# SOP-05 · Solo-Founder System Maintenance & Incident Runbook

**Goal:** Keep the entire live system healthy, secure, and under budget in **under 30 minutes per week**, with calm copy-paste recovery steps if anything breaks.

---

## 1. Minimal-Effort Maintenance Cadence

### Daily Check (2 Minutes — Once Live)
- [ ] Open `/admin` → verify **0 stuck payments/refunds** and scan any buyer/seller **reported AI drafts**.
- [ ] Check email/phone for any **AWS billing alarm** (keep budget alarm set at ₹1,000 demo / ₹4,500 live) or **CloudWatch 5xx alert**.
- [ ] Glance at `/admin/numbers` → confirm checkout completions look normal.

### Weekly Check (15 Minutes — Every Sunday)
- [ ] Run UX & AI health summaries:
  ```bash
  npm run ux:report
  npm run ai:report
  ```
- [ ] Review and merge green **Dependabot** security PRs on GitHub.
- [ ] Update [blueprint/00-progress.md](../blueprint/00-progress.md) (5 lines max: what shipped, what's next).
- [ ] Back up active Brilliant `.bl` design files if edited that week (see [SOP-07](07-product-design-and-files.md)).

### Monthly Check (30 Minutes — 1st of Every Month)
- [ ] **Backup restore drill:** Restore the latest RDS PostgreSQL snapshot into a temporary DB and confirm tables/orders read cleanly *(a backup you never tested is not a backup)*.
- [ ] **DPDP retention check:** Confirm the worker's cleanup ran with zero errors (chats 14 days after the order ends, addresses and usage numbers after 90 days).
- [ ] **Repo hygiene:** Delete old merged Git branches and check `AGENTS.md` is still `<120 lines`.
- [ ] **Cost check:** Review AWS Cost Explorer & Cashfree/Meta statements against the ₹3,625/mo target.

---

## 2. Calm P0 / P1 Incident Runbook

**Rule #1 in any outage:** Stabilize users first (stop data loss or money confusion), capture logs second, fix root cause third.

| Severity & Symptom | Immediate Stabilization (<2 min) | Root Cause & Permanent Fix |
|---|---|---|
| **P0 · Buyer paid, order stuck "Unpaid"** | 1. Open `/admin` stuck-payment queue.<br/>2. Check Cashfree Partner Dashboard for that order ID.<br/>3. Reconcile the order status so buyer gets their link & address. | Check raw-body HMAC signature verification in `src/modules/payments/` and replay the missed Cashfree webhook. Add regression test. |
| **P0 · AI sending/drafting wrong replies** | 1. Open `/admin` and flip the **AI Off-Switch** (single shop or global).<br/>2. Sellers continue replying manually with zero downtime. | Inspect `reported` drafts, roll back `ai_models.in_use` to prior version, add failing message to eval set (SOP-03). |
| **P0 · Suspected tenant or address leak** | 1. Stop the server immediately (`systemctl stop` / take offline).<br/>2. Check startup logs for `requireWall()`. | Run `db/schema.check.sql` + `test/rules.ts` to isolate missing RLS policy. Patch, verify `npm test`, then restore. |
| **P1 · App or Worker down / 5xx spike** | 1. Check EC2/CloudWatch logs & RDS CPU/storage.<br/>2. Restart `server` / `worker`, or redeploy last green Git tag (`v0.x.y`). | Save error logs before restart. Inspect `worker/index.ts` queue backlog and add monitoring alert. |
| **P1 · WhatsApp / Meta alerts failing** | Buyers still have working private web links (`/o/:link`). Rotate Meta System User token in AWS Secrets Manager / `.env` and restart worker. | Switch to permanent Meta System User token or set a calendar reminder 7 days before token expiry. |
| **P2 · AWS bill spike unexpectedly** | Check AWS Cost Explorer by service (NAT Gateway, CloudWatch logs, S3 egress, or runaway Lambda retries). | Cap CloudWatch log retention to 14 days and tighten rate limits (`20 msgs/min` buyer cap). |

---

## 3. Free / Low-Cost Observability Stack (Pre-Launch & Launch)
- **Built-in (₹0):** `/admin`, `/admin/numbers`, `npm run ux:report`, `npm run ai:report`, PostgreSQL `ux_events` (zero PII).
- **AWS Free Tier:** CloudWatch Alarms (5xx error spike, EC2 CPU >80%, RDS free storage <20%, AWS Budgets email alert).
- **Free External Uptime:** UptimeRobot or Better Stack free tier pinging `/health` every 5 minutes with instant alert if the site drops.
