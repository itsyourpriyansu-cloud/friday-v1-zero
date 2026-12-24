# Security & Data Privacy Policy

## 1. Repository & Secret Hygiene
- **Repository visibility:** **Public today**, by the founder's choice while everything in it is made up. Make it **Private** before any real seller, key or customer detail exists. Treat everything pushed until then as already read by strangers.
- **Never commit secrets:** `.env*`, `*.pem`, `*.key`, AWS credentials, Cashfree partner keys, Meta WhatsApp tokens, Aadhaar/PAN/bank details, or real customer PII must never enter Git.
- **GitHub Secret Scanning + Push Protection:** Keep on while the repository is public. On a private repository GitHub sells it as a paid product, so then check for secrets before every push.

## 2. Built-In Application Security Controls
- **Strict Tenant Isolation:** PostgreSQL Row-Level Security (`RLS`) enforced on all tenant tables; server refuses to start if `requireWall()` fails.
- **Append-Only Telemetry:** `app_user` cannot `DELETE` or `UPDATE` `ux_events`, and `/api/usage` rejects payloads containing phone numbers, emails, or PII.
- **Address & PIN Privacy:** Exact pickup addresses unlock only after confirmed payment; sellers never see the buyer's 4-digit pickup PIN.
- **Strict CSP & Self-Hosted Assets:** Fonts (`web/manrope.ttf`) are served locally under `font-src 'self'`; zero external tracking scripts.
- **Webhook Verification:** All live payment and messaging webhooks verify HMAC signatures over raw request bodies before processing.

## 3. India DPDP & Platform Compliance Rules
- WhatsApp, Instagram, and Facebook chats are **never** used to train shared AI models.
- Buyer PII is stripped via regex (`src/modules/ai/checks.ts`) before model inference.
- The worker deletes chats 14 days after their order ends, and delivery addresses and usage numbers after 90 days (see the cleanup function in `db/schema.sql`).

## 4. Reporting a Security Issue
If you discover a vulnerability or potential data leak, **do not open a public issue**. Contact the founder directly via private channel and follow the P0 Data Leak runbook in [sops/05-ops-and-incidents.md](sops/05-ops-and-incidents.md).
