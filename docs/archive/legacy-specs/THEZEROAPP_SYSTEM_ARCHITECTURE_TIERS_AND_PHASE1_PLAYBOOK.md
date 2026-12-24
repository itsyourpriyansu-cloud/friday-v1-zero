# TheZeroApp — Master System Design, Codebase Architecture, Tier Rules, Full Costing & Phase 1 Pilot Deployment Playbook

> **Document Version:** `v3.0 (Canonical Multi-Vertical V1 Production Architecture — Social Gate, 4-Archetype Polymorphism, Revision & Digital Vault, Zero-Retention AI, 90d DPDP, SEO/GEO & 4-Demo Pitch Routing)`  
> **Product:** **TheZeroApp** (`thezeroapp.store/@yourhandle` · Live Pitch Demos: `/bakery`, `/boutique`, `/salon`, `/services`)  
> **Scope:** Complete multi-vertical technical architecture, database & security model (`social_verifications`, `studio_archetype`, `capacity_mode`, `revision_ledger`, `digital_delivery_vault`), monorepo codebase structure, **Free / Pro / Ultra** tier segregation & enforcement rules, full INR CapEx/OpEx/unit-economics costing ledger, Phase 1 MVP cutline, low-fi wireframe skeleton, and real-world creator + buyer pilot playbook.  
> **Design & Research Sources:** [docs/design-system.md](./docs/design-system.md) · [THEZEROAPP_V1_BRAND_IDENTITY_ONBOARDING_AND_ALL_VERTICAL_FLOWS.md](./THEZEROAPP_V1_BRAND_IDENTITY_ONBOARDING_AND_ALL_VERTICAL_FLOWS.md) · [THEZEROAPP_MULTI_VERTICAL_WOMEN_CREATORS_SERVICES_AND_MOAT_BLUEPRINT.md](./THEZEROAPP_MULTI_VERTICAL_WOMEN_CREATORS_SERVICES_AND_MOAT_BLUEPRINT.md) · [THEZEROAPP_UX_RESEARCH_AND_PRODUCT_SPEC.md](./THEZEROAPP_UX_RESEARCH_AND_PRODUCT_SPEC.md) · [BUSINESS_HOOKS.md](./BUSINESS_HOOKS.md)

---

## 1. Executive Architecture Summary & 6 Non-Negotiable Invariants

TheZeroApp connects **four visual surfaces** (all designed and verified in Brilliant `test-1`: `Customer Mobile & Desktop PWA`, `Vendor Studio Mobile & Desktop PWA`, `Admin Ops Console`, and `Public Acquisition Site`) onto **one unified, multi-tenant TypeScript modular monolith**.

Before writing a single line of code, the architecture enforces **six hard engineering invariants**:

| # | Invariant | Technical Guarantee |
| :---: | :--- | :--- |
| **1** | **Zero RBI Fund Pooling** | Platform never holds customer money in a standard current account. Every UPI/card transaction settles directly via **Razorpay Route** (RBI-licensed PA split-settlement) to the vendor's verified linked bank account (`T+1`). |
| **2** | **Zero Pre-Pay Home Address Leaks** | Public storefront APIs return *only* neighborhood + `~3 km` fuzzy coordinates (`stores.public_area`). Exact flat/gate/bell instructions live in an isolated table (`store_private_locations`) unlocked strictly by a server-side RPC verifying `payment_status = 'VERIFIED'`. |
| **3** | **Zero Oversold Oven Slots or Batch Drops** | Checkout acquires an atomic `5-minute` hold (`Upstash Redis` lock + PostgreSQL `SELECT ... FOR UPDATE` counter check). Inventory decrements permanently only on verified webhook capture. |
| **4** | **Zero Duplicate UPI Charges in IG WebView** | Every checkout session carries a deterministic `idempotency_key` + URL-persisted `checkout_session_id`. Returning to a reloaded Instagram/WhatsApp in-app browser polls `/payment/checking` instead of creating a second order. |
| **5** | **Zero Paid API Burn on Free Accounts** | Free (`₹0/mo`) stores strictly use `₹0` channels (Browser Web Push, Email, manual `wa.me` deep links). Paid **Meta WhatsApp Cloud API** templates (`₹0.1357/msg`) execute only for **Pro** and **Ultra** stores within hard monthly caps. |
| **6** | **Sub-120 KB Edge Media Discipline** | All dish photos, custom cake inspiration uploads, and handover box proofs compress client-side to WebP (`<=120 KB`, logos `<=85 KB`) before uploading to **Cloudflare R2** (`$0` egress), reducing storage spend by `99%` and keeping 3G/4G loads `<1.5s`. |

---

## 2. Recommended Tech Stack (Phase 1 Speed + India Latency + Near-Zero Burn)

Selected specifically for **India mobile networks (Jio/Airtel 4G + Instagram/WhatsApp WebViews)**, **solo/small-team velocity**, and **`₹235–₹1,200/mo` Day-1 burn**:

| Layer | Recommended Choice | Why This Choice (vs. Alternatives) | Region / Scaling Path |
| :--- | :--- | :--- | :--- |
| **Framework & App Shell** | **Next.js 15 (App Router, React 19, TypeScript)** | Single codebase serves SSR/ISR SEO marketing + ultra-fast `/@handle` bio-link storefronts (critical for Instagram WebView cold loads) + Studio & Admin PWAs via Route Groups. | Global Edge + Mumbai (`bom1`) serverless functions |
| **Styling & Design Tokens** | **Tailwind CSS v4 + Radix UI Primitives + Phosphor Icons** | Maps 1:1 to `docs/design-system.md` tokens (`#F2F2F2`, `#1C1E1F`, `#FF3C75`, `#D6AAFF`, Liquid Glass `backdrop-filter` with `prefers-reduced-transparency` fallback). **`Manrope`** loaded via `next/font/google` (zero layout shift, SIL OFL 1.1). | Zero runtime CSS-in-JS overhead |
| **PWA & Offline Engine** | **Serwist (Workbox successor) + Web Push (VAPID)** | Offline-resilient Daily Prep Sheet for flour-handed bakers, offline review draft queue, home-screen install (`0/Z` squircle icon), and **`₹0` Push Alerts** for Free-tier vendors. | Client Service Worker |
| **Hosting & Edge CDN** | **Vercel (Hobby → Pro)** *(Alt: Cloudflare Workers/OpenNext)* | **Phase 1 Pick: Vercel** for zero-config Next.js ISR, preview deployments per PR, and `bom1` Mumbai edge. Switch to Cloudflare Workers later only if bandwidth egress exceeds Pro limits. | Mumbai (`bom1`) + Edge CDN |
| **Primary Database & Realtime** | **Supabase PostgreSQL 16 + Row-Level Security (RLS) + Realtime** | Relational ACID integrity for money/slots, strict `store_id` tenant isolation under **India DPDP Act 2023**, built-in Realtime subscriptions for live Prep Sheet & Order Tracker without managing WebSocket servers. | **Mumbai (`ap-south-1`)** — `<25ms` India RTT |
| **Atomic Locks & Rate Limiting** | **Upstash Redis (Serverless HTTP)** | Sub-10ms TTL locks for `5-min` checkout slot holds, OTP rate limiting (`3/hr/phone`), and `3/3` bank penny-drop abuse caps. Free up to `500k` cmds/mo. | **Mumbai (`ap-south-1`)** |
| **ORM & Migrations** | **Drizzle ORM + SQL Migrations** | Type-safe SQL with zero heavy runtime engine (cold starts `<50ms` vs Prisma's heavier binary), native support for Postgres `FOR UPDATE` transactions & RLS policies. | Monorepo `packages/db` |
| **Object Storage & Image Compression** | **Cloudflare R2 + `browser-image-compression` (WebP)** | **`$0` egress fees** (unlike S3/Supabase Storage egress traps), `10 GB` free tier (`~85,000` compressed cake photos free!). Presigned PUT URLs keep API servers off binary uploads. | Global R2 + custom CDN `media.thezeroapp.store` |
| **Payments & Payouts** | **Razorpay Standard + Razorpay Route + Razorpay Subscriptions** | Native India UPI Intent (GPay/PhonePe/Paytm/BHIM), RBI-compliant `T+1` Route split-settlement, bank penny-drop KYC API, and UPI Autopay/eMandate for Pro/Ultra SaaS billing. | India INR (all amounts stored in **integer `paise`**) |
| **Messaging & OTP Auth** | **Meta WhatsApp Cloud API (Direct) + Resend Email Backup (NO SMS / NO DLT)** | Direct Meta API eliminates `₹1,500–₹4,000/mo` BSP fees AND skipping SMS saves `₹5,900/yr` TRAI DLT compliance. Auth uses **90-day HTTP-only session cookies** + **Meta WA Auth OTP (`₹0.1357`)** with **Resend Email OTP (`₹0` up to 3,000/mo)** as zero-cost backup. | Direct Meta Graph API v21+ |
| **Background Jobs & Timers** | **Upstash QStash + Supabase `pg_cron`** | Reliable HTTP delayed callbacks for `5-min` hold expiry, `24h` quote expiry, `+20m` Review Hook, `14-day` ephemeral chat purge, and `90-day` inactive preference auto-purge. | Serverless HTTP webhooks |
| **Observability & Analytics** | **PostHog + Sentry + BetterStack + Axiom + CF Web Analytics** | **100% `₹0/mo` monitoring stack:** PostHog (1M events + 5k Session Replays to watch IG WebView drops), Sentry (5k errors/mo), BetterStack uptime, Axiom logs (500 GB/mo), and CF Web Analytics (Core Web Vitals). | Free tiers cover Phase 1 & Early Traction |

---

## 3. Complete System Design & High-Level Architecture

### 3.1 End-to-End Architecture Topology

```text
                                 [ BUYERS (IG/WA WebView, Mobile & Desktop PWA) ]
                                 [ CREATORS (Mobile Kitchen PWA & Desktop Studio) ]
                                 [ FOUNDER OPS (admin.thezeroapp.store + 2FA) ]
                                                        │
                                                        ▼
                            ┌───────────────────────────────────────────────────────┐
                            │   EDGE CDN & HOST-BASED MIDDLEWARE (Vercel / CF Edge) │
                            │   • thezeroapp.store            → (marketing)         │
                            │   • thezeroapp.store/@slug      → (storefront) ISR    │
                            │   • customdomain.in (Ultra)     → rewrite → /@slug    │
                            │   • thezeroapp.store/studio/*   → (studio) PWA        │
                            │   • admin.thezeroapp.store/*    → (admin) 2FA Guard   │
                            └───────────────────────────┬───────────────────────────┘
                                                        │
                      ┌─────────────────────────────────┼─────────────────────────────────┐
                      ▼                                 ▼                                 ▼
        ┌──────────────────────────┐      ┌──────────────────────────┐      ┌──────────────────────────┐
        │   STOREFRONT & CHECKOUT  │      │   STUDIO & PREP ENGINE   │      │  WEBHOOK & WORKER LAYER  │
        │  • Guest Catalog Read    │      │  • Menu / Drop Builder   │      │  • /api/webhooks/rzp     │
        │  • Atomic Slot Hold API  │      │  • Quote Composer        │      │  • /api/webhooks/meta-wa │
        │  • JIT +91 OTP Session   │      │  • Daily Prep Aggregator │      │  • QStash Delayed Jobs:  │
        │  • Order / Quote Actions │      │  • Box Proof + PIN Gate  │      │    - 5m Hold Release     │
        │  • Entitlement Guard     │      │  • Review Hook + CRM     │      │    - 24h Quote Expiry    │
        └─────────────┬────────────┘      └─────────────┬────────────┘      │    - +20m Review Trigger │
                      │                                 │                   └─────────────┬────────────┘
                      └────────────────────┬────────────┴─────────────────────────────────┘
                                           ▼
        ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
        │                                 CORE DATA & STATE LAYER (Mumbai ap-south-1)                 │
        │                                                                                             │
        │   ┌───────────────────────────────────┐    ┌──────────────────────┐   ┌──────────────────┐ │
        │   │  PostgreSQL 16 (Supabase + RLS)   │    │ Upstash Redis (TTL)  │   │  Cloudflare R2   │ │
        │   │  • Multi-tenant `store_id` RLS    │    │ • 5m Slot Holds      │   │  • <=120KB WebP  │ │
        │   │  • Isolated Private Address Table │    │ • OTP Rate Limits    │   │  • SHA-256 Box   │ │
        │   │  • ACID Transactions & Audit Log  │    │ • 3/3 Penny-Drop Cap │   │    Proof Vault   │ │
        │   │  • Realtime Prep/Tracker Push     │    │ • Edge Slug Cache    │   │  • $0 Egress CDN │ │
        │   └───────────────────────────────────┘    └──────────────────────┘   └──────────────────┘ │
        └──────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                                       │
                      ┌────────────────────────────────┼────────────────────────────────┐
                      ▼                                ▼                                ▼
        ┌──────────────────────────┐     ┌──────────────────────────┐     ┌──────────────────────────┐
        │   RAZORPAY ECOSYSTEM     │     │   MESSAGING & IDENTITY   │     │  OBSERVABILITY & SAFETY  │
        │  • Standard UPI Intent   │     │  • Meta WA Cloud Direct  │     │  • PostHog (26 Events)   │
        │  • Route T+1 Split API   │     │  • MSG91 DLT SMS OTP     │     │  • Sentry Error Tracking │
        │  • Penny-Drop Bank KYC   │     │  • VAPID Web Push (₹0)   │     │  • Admin Audit & Dispute │
        │  • SaaS Subscriptions    │     │  • Resend Transactional  │     │    Evidence Vault        │
        └──────────────────────────┘     └──────────────────────────┘     └──────────────────────────┘
```

### 3.2 Core Relational Database Schema (PostgreSQL + RLS)

> **Golden Money Rule:** Every currency column is stored as **`INTEGER` in `paise`** (`₹1,650.00 = 165000`) — never floating-point `FLOAT/NUMERIC` in application math.

| Table Group | Core Tables & Key Columns | Isolation & Concurrency Rules |
| :--- | :--- | :--- |
| **Tenancy, Archetype & Plans** | `stores (id, slug UNIQUE, custom_domain UNIQUE, owner_user_id, studio_archetype ['bakery','boutique','salon','services'], is_hybrid BOOL DEFAULT false, capacity_mode ['daily_count','time_slots','project_slots'], showcase_layout ['4:3','4:5','16:10'], intake_schema_json JSONB, plan_tier ['free','pro','ultra'], plan_status, razorpay_account_id, kyc_status, fssai_number NULL, fee_mode ['buyer_pays','studio_absorbs'], cutoff_hours DEFAULT 24, is_paused, reopen_at, public_area, public_lat_fuzzy, public_lng_fuzzy, accent_hex)`<br>`store_members (store_id, user_id, role ['owner','manager','helper_pin_only'])` | Public `SELECT` allowed ONLY on non-PII storefront columns of `stores`. Mutations strictly require `owner`/`manager` JWT claim matching `store_id`. **Conditional Compliance:** `fssai_number` required strictly when `studio_archetype = 'bakery'` (hidden on Boutique/Salon/Services). |
| **Social Verification Gate (`OB02–OB03c`)** | `social_verifications (id, user_id, store_id NULL, platform ['instagram','facebook','youtube'], handle_normalized UNIQUE, verify_method ['oauth','bio_code','dm_code','manual_waitlist'], bio_token_hash, public_posts_count INT, portfolio_urls TEXT[], status ['pending','verified','waitlisted','impersonation_flagged','rejected'], reviewed_by_admin NULL, verified_at)` | Hard gate enforced in `POST /api/onboarding/advance`: creator cannot enter `OB04` without `status = 'verified'`. Private/new accounts (`OB03b`) and handle conflicts (`OB03c`) route into the single unified Admin Social Admission Queue (`AD2 / AM03`). |
| **Private Address Vault** | `store_private_locations (store_id PK, exact_address, landmark, bell_note, exact_lat, exact_lng, gate_phone_masked)` | **ZERO public `SELECT` RLS policy.** Accessible ONLY via server-side `SECURITY DEFINER` RPC `get_unlocked_pickup_address(order_id)` that verifies `orders.buyer_id = auth.uid()` AND `orders.payment_status IN ('ADVANCE_PAID','FULLY_PAID')`. |
| **Catalog & Polymorphic Capacity** | `offerings (id, store_id, title, category, spec_flags JSONB, duration_min INT NULL, buffer_min INT DEFAULT 0, lead_time_hours, included_revisions INT DEFAULT 0, is_live, rating_avg, rating_count, pinned_review_id)` *(replaces bakery-only `dishes`)*<br>`offering_variants (id, offering_id, label, price_paise, extra_duration_min DEFAULT 0, spec_json JSONB)`<br>`batch_drops (id, store_id, title, opens_at, closes_at, max_units, remaining_units, max_per_phone)`<br>`capacity_caps (store_id, cap_date, max_units, booked_units, is_blocked)` *(serves `daily_count` & `project_slots`)*<br>`time_slot_locks (id, store_id, slot_start TIMESTAMPTZ, slot_end_with_buffer TIMESTAMPTZ, order_id NULL, hold_expires_at, EXCLUDE USING gist (store_id WITH =, tstzrange(slot_start, slot_end_with_buffer) WITH &&))`<br>`slot_holds (id, store_id, cap_date, drop_id, buyer_session_id, qty, expires_at, status)` | PostgreSQL **GiST exclusion constraint** on `time_slot_locks` mathematically prevents overlapping salon/MUA/1:1 call bookings (including `15m` UV sanitization or `45m` travel buffers!). `capacity_caps` & `batch_drops` mutate inside `SELECT ... FOR UPDATE` transactions. |
| **Revision Ledger & Digital Delivery Vault (Track 4)** | `revision_ledger (id, order_id, quote_id, included_revisions INT, revisions_used INT, extra_pack_price_paise INT, extra_packs_paid INT DEFAULT 0, feedback_paused_at TIMESTAMPTZ NULL, events_json JSONB)`<br>`digital_delivery_vault (id, order_id UNIQUE, store_id, preview_watermarked_urls TEXT[], hd_source_r2_keys TEXT[], hd_file_sha256 TEXT, unlocked_at TIMESTAMPTZ NULL)` | `POST /api/storefront/orders/:id/download-hd` verifies `orders.balance_due_paise = 0` server-side before minting short-lived (`15m`) R2 signed download URLs (`$0` egress). When `revisions_used >= included_revisions`, Studio issues 1-tap `Extra Revision Pack (+₹1,500)` link. |
| **Custom Quotes** | `custom_quotes (id, store_id, buyer_id, token UNIQUE, ref_photo_urls TEXT[], target_date, alt_date_proposed, specs_json, total_paise, advance_pct DEFAULT 50, cab_safety_required BOOL, status, expires_at, frozen_snapshot_json)` | Once buyer pays advance, `frozen_snapshot_json` becomes immutable (trigger prevents edits), guaranteeing baker and buyer see identical specs on bake day. |
| **Orders & Payments** | `orders (id, order_code UNIQUE, store_id, buyer_id, quote_id NULL, bake_date, slot_window, fulfillment_type ['self_pickup','buyer_cab'], status, subtotal_paise, discount_paise, buyer_fee_paise, total_paise, advance_paid_paise, balance_due_paise, handover_pin_hash, pin_verified_at, box_proof_url, box_proof_sha256, box_proof_captured_at)`<br>`order_items (id, order_id, dish_id, variant_snapshot, is_eggless BOOL NOT NULL, inscription_text, qty, unit_paise)`<br>`payment_transactions (id, order_id, idempotency_key UNIQUE, rzp_order_id UNIQUE, rzp_payment_id UNIQUE, rzp_transfer_id, type ['full','advance','balance','refund'], amount_paise, status, raw_webhook_hash)` | Orders enter `Prep Sheet` ONLY when `status IN ('CONFIRMED','BAKING','READY')`. `handover_pin_hash` is single-use (`pin_verified_at IS NULL`) and **hard-blocked** if `balance_due_paise > 0` unless an audited `balance_override_reason` is logged. |
| **Retention & Chat** | `reviews (id, order_id UNIQUE, store_id, buyer_id, rating_stars 1..5, tags TEXT[], comment, photo_url, baker_reply, is_pinned)`<br>`coupons (id, store_id, code, type, value_paise, min_order_paise, expires_at, max_uses, is_review_reward)`<br>`buyer_coupon_wallet (id, buyer_id, store_id, coupon_id, grandfathered_rules_json, redeemed_order_id NULL, expires_at)`<br>`messages (id, store_id, order_id, quote_id, sender_role, body, media_url, wa_message_id, read_at)` | `order_id UNIQUE` on `reviews` guarantees idempotent `1` review & `1` reward per order even on 3G retry. `grandfathered_rules_json` protects unlocked buyer rewards if the baker later pauses or downgrades. |
| **Trust, Ops & Billing** | `kyc_verifications (id, store_id, pan_masked, bank_last4, penny_drop_attempts INT CHECK <= 3, fssai_status, admin_reviewer_id, status)`<br>`disputes (id, order_id, store_id, reason_code, buyer_claim, box_proof_sha256_verified BOOL, ruling, ruled_by, ruled_at)`<br>`usage_meters (store_id, billing_month, orders_count, wa_utility_sent, wa_marketing_sent, quotes_sent)`<br>`admin_audit_logs (id, actor_id, action, target_type, target_id, diff_json, ip_hash, created_at)` | Append-only `admin_audit_logs` (no `UPDATE`/`DELETE` grants) for DPDP & financial compliance. `usage_meters` drives real-time Free/Pro/Ultra quotas & Admin Cost-Cap alerts. |

### 3.3 Six Mission-Critical Distributed Flows

1. **Atomic Slot & Batch Drop Locking (Anti-Oversell):**
   - Buyer taps *"Continue to Pay"* → API calls Postgres RPC `acquire_slot_hold(store_id, bake_date, drop_id, qty)` inside a transaction (`SELECT ... FOR UPDATE` on `oven_day_caps` / `batch_drops`, counting active `slot_holds` where `expires_at > now()`).
   - If capacity remains, inserts a `5-min` `slot_hold` row + mirrors key in Upstash Redis + schedules QStash cleanup at `T+5m`.
   - If full, returns `409 SLOT_FULL` with the next 3 open slots so the UI preserves the cart cleanly (`M11 / CD3`).
   - On Razorpay `payment.captured` webhook, transaction converts `slot_hold → CONFIRMED` order and increments `booked_orders` atomically.

2. **Instagram WebView Payment Resilience (Anti-Double-Charge):**
   - Before opening Razorpay UPI Intent, client creates an `idempotency_key = sha256(checkout_session_id + cart_hash + slot_hold_id)` and appends `?cs=<checkout_session_id>` to the URL.
   - If IG/WA in-app browser kills and reloads the tab after GPay switches back, the page reads `?cs=`, lands directly on `/payment/checking`, disables the Pay button, and polls `GET /api/payments/status?cs=...` (which checks DB first, then falls back to Razorpay Orders Fetch API after 15s).
   - Simultaneously, Razorpay webhook (`payment.captured`) fires async → triggers WhatsApp Template 1 (`Order Confirmed + PIN + direct link`), rescuing the buyer even if they closed the IG tab completely.

3. **50% Split Advance + Balance Hard-Lock + SHA-256 Box Proof:**
   - Custom cake quote (`#QT-402`, `₹3,200`) collects `₹1,600` (`50%`) via Razorpay Route (`advance_paid_paise = 160000`, `balance_due_paise = 160000`).
   - On bake day, baker snaps packed box photo → client compresses to WebP (`<=120 KB`), computes SHA-256 digest, uploads via presigned R2 URL, server verifies SHA-256 and stores immutable `box_proof_sha256` + UTC timestamp → auto-sends WhatsApp Template 2 (Box Photo + 1-Tap `Pay Remaining ₹1,600` link).
   - When cab arrives, `POST /api/studio/orders/:id/verify-pin` **rejects** with `402 BALANCE_DUE` if `balance_due_paise > 0`, unless the owner explicitly submits a logged `cash_or_direct_upi_override`.

4. **Post-Handover Review-to-Reward Loop (`BUSINESS_HOOKS.md`):**
   - `HANDED_OVER` transition enqueues a QStash delayed job (`delay: 20m`).
   - Job checks if store has Review Hook enabled (Pro/Ultra) and sends non-intrusive push/WA link (`"Rate in 10s to unlock ₹50 Off"`).
   - Buyer submits `1–5★` review (honest ratings of *any* star qualify) → DB transaction: (a) inserts `reviews`, (b) updates `dishes.rating_avg` & `rating_count` synchronously, (c) issues single-use signed `buyer_coupon_wallet` entry (`CRUMB50`, `14d` expiry, `grandfathered_rules_json` locked).
   - Next visit to `/@crumbstudio` with 90-day `+91` cookie auto-applies `CRUMB50` in bag when subtotal `>= min_order_paise` (or shows *"Add ₹110 more to unlock ₹50 off"*).

5. **Dual Cancellation & RBI Split Reversal:**
   - Server evaluates `hours_until_pickup = (order.slot_start - now())`.
   - `> store.cutoff_hours` (default `24h`): Auto-initiates Razorpay Route **transfer reversal + full UPI refund** (`refund_speed: optimum`), transitions to `CANCELLED_REFUNDED`, releases oven slot back to pool, shows live 3-step refund tracker (`M26 / CD7`).
   - `<= store.cutoff_hours`: Blocks auto-refund, returns **Baked Policy Shield** (`M21 / CD7`) offering `+24h Reschedule Request` or `Keep Order` (baker can manually approve goodwill override in Studio).

6. **Entitlement & Quota Gate (`Free / Pro / Ultra`):**
   - Centralized server-side `assertEntitlement(storeId, featureKey)` reads cached `stores.plan_tier` + `usage_meters` from Redis (`60s` TTL) backed by Postgres.
   - Enforces soft buffers on buyer-facing flows (never breaking a customer mid-checkout!) and hard caps on costly background APIs (WhatsApp Utility/Marketing, helper seats, custom domains).

---

## 4. Codebase Architecture (Production Turborepo Monorepo)

Use a **Modular Monolith inside a pnpm + Turborepo workspace**. For Phase 1, running one unified Next.js 15 app (`apps/web`) with strict Route Groups eliminates cross-repo drift, cuts CI/deploy time to `<90s`, and shares 100% of Zod schemas, pricing math, and UI tokens across Customer, Vendor, and Admin.

```text
thezeroapp/
├── package.json                        # pnpm workspaces + turbo scripts
├── turbo.json                          # Build/lint/test pipeline cache
├── .github/workflows/
│   ├── ci.yml                          # Typecheck + Lint + Unit/Contract Tests
│   └── deploy-prod.yml                 # DB migration dry-run + Vercel/CF deploy
│
├── apps/
│   └── web/                            # Unified Next.js 15 App Router PWA
│       ├── next.config.ts              # Serwist PWA + R2 image domains + security headers
│       ├── middleware.ts               # Multi-tenant routing (@slug, custom domain, admin 2FA)
│       ├── public/
│       │   ├── manifest.json           # Dynamic PWA manifest (0/Z squircle icons)
│       │   └── sw.ts                   # Offline Prep Sheet cache + VAPID Web Push
│       └── src/
│           ├── app/
│           │   ├── (marketing)/        # thezeroapp.store (Hero, @handle claim, 0% vs 26% Calc, Pricing)
│           │   ├── (storefront)/       # thezeroapp.store/@[slug] (M01-M36 & CD0-CD13)
│           │   │   └── @[slug]/
│           │   │       ├── page.tsx            # Storefront Home (ISR 60s)
│           │   │       ├── menu/page.tsx       # Full Filterable Catalog
│           │   │       ├── custom/page.tsx     # Custom Cake Photo Brief
│           │   │       ├── quote/[token]/      # Locked Quote Approval & 50% Pay
│           │   │       ├── checkout/           # Slot Hold, JIT OTP, UPI Pay, /checking
│           │   │       ├── orders/[id]/        # Live Tracker, Unlocked Gate Map, PIN, Review
│           │   │       ├── offers/page.tsx     # Promo & CRUMB50 Vault
│           │   │       ├── messages/page.tsx   # Unified Baker Thread
│           │   │       └── settings/page.tsx   # EN/HI/TE, Landmarks, Refund UPI, Privacy
│           │   ├── (studio)/           # thezeroapp.store/studio (VM01-VM28 & VD0-VD15)
│           │   │   └── studio/
│           │   │       ├── onboarding/         # 10-Min Draft-First Launch + KYC Checklist
│           │   │       ├── page.tsx            # Overview KPIs, Map, Urgent Queue
│           │   │       ├── prep/page.tsx       # Auto-Summed Prep Sheet + A4/80mm KOT Print
│           │   │       ├── quotes/page.tsx     # Side-by-Side Quote Composer
│           │   │       ├── menu/page.tsx       # Multi-Photo Dishes, Batch Drops, Oven Calendar
│           │   │       ├── payouts/page.tsx    # T+1 Route Ledger, 2% Fee Toggle, Box QR PDF
│           │   │       ├── reviews/page.tsx    # Review-to-Reward Hook & ROI Dashboard
│           │   │       ├── crm/page.tsx        # Owned Buyer CRM + CSV Export
│           │   │       └── settings/page.tsx   # Brand Contrast Guard, Helpers, Plan Billing
│           │   ├── (admin)/            # admin.thezeroapp.store (AD0-AD7 & AM01-AM12)
│           │   │   └── admin/
│           │   │       ├── login/              # Zero-Trust Passkey/TOTP Gate
│           │   │       ├── page.tsx            # Founder Command Pulse & Unit Economics
│           │   │       ├── kyc/page.tsx        # FSSAI & 3/3 Penny-Drop Hold Queue
│           │   │       ├── disputes/page.tsx   # SHA-256 Box Proof Adjudicator
│           │   │       ├── finance/page.tsx    # Razorpay Route Escrow & MRR Ledger
│           │   │       ├── messaging/page.tsx  # Meta WA Cost-Cap & Template Monitor
│           │   │       └── infra/page.tsx      # R2 Compression, Threat Shield, Flags, Audit
│           │   └── api/
│           │       ├── auth/                   # +91 OTP (WA/DLT), 90d Session, Admin 2FA
│           │       ├── storefront/             # Holds, Checkout, Unlocked Address RPC, Reviews
│           │       ├── studio/                 # Quotes, Prep, Box Proof Presign, PIN Verify, CSV
│           │       ├── admin/                  # KYC Approve, Dispute Ruling, Kill Switches
│           │       ├── webhooks/               # Razorpay (HMAC verified), Meta WA, QStash Jobs
│           │       └── billing/                # Razorpay Subscriptions (Free/Pro/Ultra)
│           └── components/                     # Feature-sliced UI modules per surface
│
├── packages/
│   ├── ui/                             # Shared Design System (docs/design-system.md)
│   │   ├── tokens.css                  # CSS variables (Surface #F2F2F2, Core Pink #FF3C75, Glass)
│   │   ├── primitives/                 # CapsuleButton, GlassCard, Squircle, Sheet, OTPInput
│   │   └── brand-marks/                # Crisp SVG marks: 0/Z Logo, GPay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC
│   ├── core/                           # 100% Pure TypeScript Business Logic (Unit Tested)
│   │   ├── pricing.ts                  # Integer-paise subtotal, 2% fee mode, 50% advance, CRUMB50 math
│   │   ├── entitlements.ts             # Single Source of Truth: FREE / PRO / ULTRA rules & limits
│   │   ├── state-machines.ts           # Order & Custom Quote legal state transitions
│   │   ├── cutoff.ts                   # Perishable >24h vs <24h cancellation calculator
│   │   ├── contrast.ts                 # WCAG 2.2 AA (>=4.5:1) store accent validator
│   │   └── schemas/                    # Shared Zod input/output contracts
│   ├── db/                             # Drizzle Schema, SQL Migrations, RLS & Atomic RPCs
│   │   ├── schema/                     # stores, locations, catalog, orders, quotes, hooks, ops
│   │   ├── rpc/                        # acquire_slot_hold.sql, get_unlocked_address.sql, verify_pin.sql
│   │   └── rls/                        # Strict tenant isolation SQL policies
│   └── integrations/                   # Thin External Provider Adapters
│       ├── razorpay.ts                 # Route linked accounts, split transfers, refunds, subscriptions
│       ├── whatsapp.ts                 # Direct Meta Cloud API + 4 approved template senders
│       ├── sms-dlt.ts                  # MSG91 DLT fallback OTP
│       ├── r2.ts                       # Presigned WebP upload + SHA-256 verification
│       ├── redis.ts                    # Upstash holds, rate limits, usage meters
│       └── analytics.ts                # PostHog 26 zero-PII event wrapper
└── tests/
    ├── unit/                           # Vitest: pricing paise math, entitlements, state machines
    ├── integration/                    # Concurrency slot-lock stress tests, RLS privacy leak tests
    └── e2e/                            # Playwright: Mobile 390px + Desktop 1440px critical flows
```

---

## 5. Complete Tier Segregation: FREE vs. PRO vs. ULTRA Accounts

> **Core Brand Promise Across ALL Tiers:** **`0%` Platform Commission forever.** We monetize workflow automation, WhatsApp API convenience, retention hooks, white-label branding, and multi-staff scale—never by taxing a baker's hard-earned food revenue.  
> *(Note: Maps 1:1 to our existing design labels: **Free** = Starter `₹0`, **Pro** = Creator Pro `₹799`, **Ultra** = Studio Scale `₹1,999`.)*

### 5.1 Master Feature & Limit Matrix

| Capability / Rule Area | **FREE** (`₹0 / mo`)<br>*Solo / Trial Baker* | **PRO** (`₹799 / mo` · `₹649/mo` annual)<br>*Active Home Studio (Core Revenue Driver)* | **ULTRA** (`₹1,999 / mo` · `₹1,599/mo` annual)<br>*High-Volume Bakery / Cloud Kitchen* |
| :--- | :--- | :--- | :--- |
| **Platform Commission** | **`0%`** | **`0%`** | **`0%`** |
| **Monthly Prepaid Orders** | **Up to `40` orders / mo** *(+ `5`-order soft grace buffer so live buyers never hit a dead checkout)* | **Unlimited orders** | **Unlimited orders** |
| **Active Menu Items** | Up to **`15` dishes** (max `2` photos/dish) | **Unlimited dishes** (`5` photos/dish) | **Unlimited dishes** (`8` photos/dish + video/reel preview link) |
| **Custom Cake Quote Inbox** | Up to **`5` quotes / mo** · Full 100% pay link only | **Unlimited quotes** · **`50%` Advance Split** + Balance Hard-Lock + Alternate-Date Proposal + Expired Re-open | Everything in Pro + **Saved Quote Templates** (e.g. 2-Tier Fondant Preset) + **Bulk/Corporate Multi-Box Quotes** |
| **Timed Batch Drops & Oven Caps** | Daily Oven Cap Calendar (`-1/+1`, block dates, vacation pause) · **`1` Batch Drop / mo** (manual waitlist list) | **Unlimited Timed Batch Drops** · Atomic `5-min` Hold + `Max/Phone` anti-hoarding + **1-Tap Waitlist Alert** | Everything in Pro + **VIP Early-Access Drop Links** (15m early window for repeat buyers) + **Scheduled Auto-Open Drops** |
| **Daily Prep Sheet & Kitchen Ops** | In-app Daily Prep Queue (`Confirmed → Baking → Ready`) | **Auto-Summed Daily Bake Totals** (`6× Truffle, 5× Bento`) + **Printable `A4` & `80mm` Thermal KOT** | Everything in Pro + **Multi-Station Prep Tags** (Baking / Frosting / Packing) + **Recipe Ingredient BOM Calculator (V1.1)** |
| **Safety, Privacy & Handover** *(Never Paywalled!)* | **Full Masked `~3 km` Privacy** · Post-pay address unlock · **4-Digit PIN Handover** · **Timestamped Box Finish Photo** (stored 30 days) | Full Privacy + PIN + **SHA-256 Box Proof Vault** (stored 1 yr) + Auto-send photo on WhatsApp | Full Privacy + PIN + **SHA-256 Box Proof Vault** (stored 3 yrs) + **Priority Dispute SLA (`<4h`)** |
| **AI Minimal Quote Triage & Ephemeral Chat** | Deterministic stock/date check (`₹0`) + Manual in-app chat (`14d` auto-purge) | **Zero-Retention AI Minimal Triage** (replies stock & open dates only; **ONLY Vendor confirms cake feasibility & price**) + `14d` ephemeral chat auto-purge | Everything in Pro + **Multi-Language (`EN/HI/TE`) AI Brief Summarizer** + Saved Quick Replies |
| **Occasion, Birthday & Offer Mapping (90d Auto-Purge)** | Verified `1–5★` ratings + `1` general store coupon (no auto birthday alerts) | **Automated `CRUMB50` Review Hook** + **Birthday/Occasion Preferences** (`T-7d / T-2d` via `₹0` Web Push & Email) + up to **`3` Occasion Offer Buckets** (`Birthday`, `First-Review`, `Drop`) | **Full Occasion CRM & Automated WA Birthday/Anniversary Engine** (uses `200` included WA Mktg msgs/mo) + **Unlimited Occasion Rules** (`Birthday / Anniversary / Festival / Corporate / 45d Win-Back`) |
| **Notifications & WhatsApp API** *(WhatsApp-Only · Zero SMS)* | **`₹0` Meta WA API burn:** Browser Web Push + Email + **1-Tap Manual `wa.me` Share** (pre-filled message baker taps Send on their own phone) | **Automated 4-Trigger Meta WA Cloud API** (Confirmed+PIN, Box Photo, Quote Link, Ready) — **up to `500` orders / mo (`2,000` utility msgs included)** | **Automated Meta WA Cloud API up to `1,500` orders / mo (`6,000` utility msgs)** + **`200` WA Marketing Birthday/Drop Broadcasts / mo** included *(overage top-up packs)* |
| **Payments, Fee Mode & Billing** | **Razorpay Route T+1 Split** · **Locked Default: Buyer Pays `2%` Convenience Fee** · Standard digital receipt | **Flexible Fee Toggle** (`Buyer Pays 2%` OR `Studio Absorbs`) · 1-Tap Remaining Balance Links · FSSAI Tax Receipt | Everything in Pro + **GSTIN Tax Invoice Headers (CGST/SGST)** + **1-Click GSTR-1 / Tally Accounting CSV** + Priority Payout Support |
| **Post-Handover Review-to-Reward Hook (`CRUMB50`)** | Collects PIN-verified `1–5★` ratings & displays live dish scores | **Full Automated Review-to-Reward Engine** (`₹50 OFF` / `%` / Free Add-On, min-order guard, `14d` expiry, auto-apply in bag, **Pinned Quotes**, `3★` Recovery, **Repeat ROI Tracker**) | Everything in Pro + **Multi-Offer Promo Vault** (Unlimited stacked/targeted codes like `PARTY100`, `BENTOFREE`) + **VIP Repeat Cohort Segments** |
| **Store Branding & Marketing Kit** | `thezeroapp.store/@slug` · 3 Preset Themes · *"Powered by TheZeroApp"* footer badge | Custom Accent w/ **WCAG AA Contrast Guard** · **Printable `4×4 in` Box QR Sticker PDF** + IG Story Drop Cards · Subtle footer | **Custom Domain (`crumbstudio.in`)** with auto-SSL · **100% White-Label** (zero ZeroApp footer) · Custom OG Social Preview Cards |
| **Team Seats & Multi-Location** | **`1` Owner** seat only | **`1` Owner + `1` Helper Seat** (`PIN & Prep Only` — zero access to bank/payouts/CRM) | **`1` Owner + up to `5` Staff Seats** (Granular RBAC: Manager / Baker / Packer) + **Up to `3` Pickup Branches** |
| **Buyer CRM & Data Ownership** | Last `30` days order list (view only) | **Full Owned Buyer CRM** (LTV, order count, dietary prefs) + **1-Click CSV Export** | Everything in Pro + **Lapse/Birthday Reorder Reminders** + **Webhooks / Zapier Export** |
| **AI & Power Accelerators** *(Phase 1.5+)* | Manual catalog entry | **IG Menu Photo → AI Catalog Importer** (`3` scans/mo) · **WhatsApp `READY 411` Status Bot** | Unlimited AI Menu Scans · WA Status Bot · **Weekly Tiffin/Meal UPI Autopay Subscriptions** |

### 5.2 Hard Behavioral & Billing Rules (Zero Edge-Case Chaos)

1. **Graceful Order Limit (Free Tier `40` Orders/Mo):**
   - At order **`32/40` (80%)**: In-app Studio toast + email nudge (*"You've kept ₹18,000+ in zero-commission sales! 8 Free orders left this month — upgrade to Pro for unlimited orders & auto WhatsApp."*).
   - At order **`40/40`**: Activate **`5`-order soft grace buffer (`41–45`)** so active weekend Instagram buyers never hit an embarrassing broken storefront. Disable *new* Batch Drop creation and *new* Custom Quotes until upgraded or the 1st of next month.
   - At order **`45/45`**: Storefront gracefully flips to *"Orders paused until 1st of next month (Notify Me)"* unless upgraded to Pro (instant unlock via UPI Autopay).
2. **Pro/Ultra WhatsApp Fair-Usage Cap:**
   - Pro includes `2,000` Meta Utility messages/mo (`500` orders × 4 triggers = `~₹271` max founder burn, keeping Pro contribution margin `>= 63%` even for a hyper-active Pro baker!).
   - If a Pro baker exceeds `500` orders/mo, system auto-switches additional orders to free **Web Push + Email + manual `wa.me`** OR offers a 1-click **`₹199` top-up pack (`1,000` WA Utility msgs)** / Ultra upgrade—preventing runaway founder API loss.
3. **Downgrade & Grandfathered Trust Rule:**
   - If a **Pro** baker downgrades to **Free**:
     - Existing paid orders and unlocked buyer `CRUMB50` coupons remain **100% grandfathered and honored** until expiry.
     - Extra dishes beyond `15` stay visible in Studio as `Archived` (never deleted!), and `1` helper seat is suspended until re-upgraded.
     - Custom domain (from **Ultra**) gracefully redirects `301` back to `thezeroapp.store/@slug` after a 7-day grace banner.
4. **Safety Is Never Paywalled:**
   - Masked `~3 km` home address privacy, mandatory `100% Eggless / Contains Egg` dietary separation, `4-digit PIN` verification, and timestamped Box Proof capture are **mandatory on Free, Pro, and Ultra alike** to protect solo women home chefs and eliminate platform legal/reputation risk.

---

## 6. Complete Costing — In and Out (INR Financial Ledger)

### 6.1 Pre-Launch & Annual Fixed Compliance / Setup Costs (Founder Out-of-Pocket)

| Cost Item | One-Time / Annual (INR) | Monthly Amortized | Notes & When Needed |
| :--- | :---: | :---: | :--- |
| **Domain (`thezeroapp.store` + DNS)** | `₹2,800 / yr` | `₹235 / mo` | Required Day 1 (Cloudflare Registrar / Porkbun) |
| **TRAI DLT SMS Compliance** | **`₹0` (SKIPPED)** | **`₹0`** | **WhatsApp-Only Decision:** Skipping SMS saves `₹5,900/yr` DLT & removes MSG91 complexity. Auth uses Meta WA Auth (`₹0.1357`) + Resend Email backup (`₹0`). |
| **Meta Business Verification & WABA Direct API** | **`₹0`** | `₹0` | Direct via Meta Developers Portal (needs Udyam / GST / Proprietorship docs — `₹0` fee) |
| **Razorpay Standard + Route Account Activation** | **`₹0`** | `₹0` | Zero setup fee, zero AMC (requires PAN + Current Bank Account + Website Policies) |
| **Business Entity Registration** | `₹0` (Sole Prop + Udyam) to `₹15,000` (Pvt Ltd) | One-time | Start Phase 1 Pilot as **Sole Proprietorship + Free Udyam + Current Account** (`₹0` reg); incorporate Pvt Ltd only after validating paid Pro demand. |
| **Phase 1 Pilot Printed Box QR Stickers (15 Bakers × 100)** | `₹2,500` one-time | One-time | Optional high-impact pilot seeding (`₹1.60/sticker` local print) |
| **Total Pre-Launch Cash Required (Lean Pilot)** | **`₹2,800` – `₹5,300`** | — | **Under `₹5,500` total cash** to launch a live, compliant India fintech/commerce pilot! |

### 6.2 Monthly Fixed Infrastructure Cost Scaling Ladder (INR — WhatsApp-Only Stack)

| Stack Component | **Phase 1 Pilot**<br>(`0–25 Vendors`<br>`<500 orders/mo`) | **Early Traction**<br>(`50–150 Vendors`<br>`~2.5k orders/mo`) | **Growth Target**<br>(`500 Vendors`<br>`~15k orders/mo`) | **City-Scale**<br>(`2,000 Vendors`<br>`~60k orders/mo`) |
| :--- | :---: | :---: | :---: | :---: |
| **Domain & DNS** | `₹235` | `₹235` | `₹235` | `₹235` |
| **Frontend + Edge (`Vercel` / `CF Pages`)** | `₹0` *(Hobby / CF Free)* | `₹1,700` *($20 Pro)* | `₹1,700` *($20 Pro)* | `₹5,100` *(Pro + bandwidth)* |
| **Database + Auth + Realtime (`Supabase`)** | `₹0` *(Free 500MB)* | `₹2,150` *($25 Pro)* | `₹2,150` *($25 Pro)* | `₹9,500` *(Pro + Medium/Large Compute)* |
| **Image Storage + CDN (`Cloudflare R2`)** | `₹0` *(<10 GB Free)* | `₹120` *(~8 GB)* | `₹450` *(~30 GB, $0 egress)* | `₹1,800` *(~120 GB, $0 egress)* |
| **Redis Locks + QStash Jobs (`Upstash`)** | `₹0` *(Free 500k cmds)* | `₹350` *(PAYG)* | `₹650` *(PAYG)* | `₹2,800` *(PAYG)* |
| **Monitoring, Errors & Email (`PostHog + Sentry + BetterStack + Axiom + Resend`)** | `₹0` *(All Free Tiers)* | `₹0` *(All Free Tiers)* | `₹1,500` *(Starter paid)* | `₹4,500` *(Growth)* |
| **Total Fixed Monthly Infra Burn** | **`₹235 / mo`** | **`₹4,555 / mo`** | **`₹6,685 / mo`** | **`₹23,935 / mo`** |

### 6.3 Variable Costs Per Order & Per Vendor (Verified Live India Rates)

| Variable Cost Line | Exact India Rate (incl. 18% GST) | Paid By | Founder Net Burn |
| :--- | :--- | :--- | :---: |
| **Razorpay Standard Gateway** | `2.00% + 18% GST = 2.36%` | **Buyer (`2.0%–2.5%` Convenience Fee)** when default `buyer_pays` is ON; otherwise **Vendor** when `studio_absorbs` is ON | **`₹0`** |
| **Razorpay Route Split Add-On** | `0.10%–0.25% + 18% GST` *(negotiable to `0%` on UPI/intro promo)* | Covered within `2.5%` buyer fee (or `₹2–₹4` max absorbed on `₹1,500` order if `2.0%` flat) | **`₹0` – `₹3.50/order`** *(set Buyer Convenience Fee to **`2.5%` capped at `₹45`** or `2.36% + ₹2` to guarantee exact `₹0` PG leak!)* |
| **Bank Penny-Drop KYC** | `~₹2.50` / attempt (capped `3/3` = max `₹7.50`) | Founder (one-time per vendor) | `₹2.50` one-time |
| **Meta WA Utility Message** *(4 triggers/order)* | `₹0.1150 + 18% GST = ₹0.1357` × 4 = **`₹0.543 / order`** | Included in **Pro** (`<=500` orders) & **Ultra** (`<=1,500` orders); **Disabled on Free** | `₹0` (Free) / `₹0.54/order` (Pro/Ultra) |
| **Meta WA Auth OTP** *(90-day session)* | `₹0.1357 / OTP` (avg `0.4` OTP/order due to 90-day cookie) | Founder | `~₹0.05 / order` |
| **Meta WA Marketing (Drop/Waitlist)** | `₹0.8631 + 18% GST = ₹1.018 / msg` | **Ultra** (`200/mo` included = `₹204` max); Paid top-up pack for Pro | Capped at `₹204/mo` per Ultra |
| **Zero-Retention AI Minimal Quote Triage** | **`~₹0.009 – ₹0.025 / quote`** (`GPT-4o-mini` / `Gemini Flash-Lite`, `85%` deterministic `₹0`) | Founder (Pro/Ultra) | **`₹9–₹25` / 1,000 quotes** |
| **Email OTP Backup (`Resend`)** | `₹0` (up to `3,000` emails/mo free) | Founder (No SMS/DLT!) | **`₹0`** |
| **SaaS Subscription PG Fee (`Razorpay`)** | `2.36%` of `₹799` (`₹19`) / `₹1,999` (`₹47`) | Founder | `₹19` (Pro) / `₹47` (Ultra) |

> **Critical Pricing Calibration Insight (PG Fee Leak Prevention):**  
> Because `Razorpay 2.00% + 18% GST = 2.36%` (plus `~0.15%` Route split = `~2.51%`), if a buyer pays a flat `2.0%` fee, either the vendor loses `0.51%` or ZeroApp loses `0.51%`. **Recommended Production Setting:** Default the Buyer Convenience Fee to **`2.5%` (clearly displayed as *"2.5% Secure UPI & Slot-Lock Fee — 100% of menu price goes to @crumbstudio"*)**, or pass exact `2.36%` (`₹39` on a `₹1,650` cake) so **both Vendor AND ZeroApp suffer `₹0.00` gateway bleed!**

### 6.4 Per-Tier Unit Economics & Platform P&L Projections

#### Unit Economics per Active Vendor / Month

| Metric | **FREE (`₹0/mo`)** | **PRO (`₹799/mo`)** | **ULTRA (`₹1,999/mo`)** |
| :--- | :---: | :---: | :---: |
| **Gross Monthly Subscription Revenue** | `₹0` | `₹799` | `₹1,999` |
| **Subscription Razorpay Fee (`2.36%`)** | `₹0` | `-₹19` | `-₹47` |
| **Avg Monthly Variable Burn** *(WA Utility/Marketing + OTP + R2)* | `-₹5` *(Web Push + OTP + R2)* | `-₹30` *(~45 WA orders + R2)* | `-₹265` *(~150 WA orders + 150 Mktg alerts + R2)* |
| **Net Contribution Margin / Vendor / Mo** | **`-₹5`** *(Acquisition Funnel)* | **`+₹750 / mo (93.9%)`** | **`+₹1,687 / mo (84.4%)`** |

#### Multi-Stage Platform P&L Forecast (INR / Month)

| Stage | Vendor Mix (`Free / Pro / Ultra`) | Gross MRR | Variable Burn | Fixed Infra | **Net Operating Profit / Mo** | **Operating Margin** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Phase 1 Pilot (Month 1–2)** | `15 / 0 / 0` *(15 Founding Free Trials)* | `₹0` | `-₹450` *(Pro trials)* | `-₹235` | **`-₹685 / mo`** | Pilot R&D |
| **Break-Even Milestone** | `30 / 10 / 0` *(10 Paid Pro)* | `₹7,990` | `-₹640` | `-₹4,555` | **`+₹2,795 / mo`** | **`35.0%`** *(Break-even at **`7` Pro** on Early stack!)* |
| **City Launch (150 Vendors)** | `100 / 45 / 5` | `₹45,950` | `-₹3,705` | `-₹4,555` | **`+₹37,690 / mo`** | **`82.0%`** |
| **Growth Target (500 Vendors)** | `350 / 130 / 20` | `₹1,43,850` | `-₹10,950` | `-₹6,685` | **`+₹1,26,215 / mo`** | **`87.7%`** |
| **Multi-City Scale (2,000 Vendors)** | `1,350 / 550 / 100` | `₹6,39,350` | `-₹49,750` | `-₹23,935` | **`+₹5,65,665 / mo`** | **`88.5%`** |

---

## 7. Phase 1 MVP Feature Cutline — What to Build FIRST vs. Defer

Do **NOT** build all 114 designed screens before putting real customers on live URLs. Ship the **core revenue + safety + retention spine** in **6 Weeks**, test with 15 real vendors, and unlock Phase 1.5 based on live PostHog drop-off data.

### Phase 1A — Core Live Pilot MVP (Weeks 1–6: Must Ship Before First Real Rupee)

| Surface | Exact Features Kept in Phase 1A | Mapped Brilliant Screens |
| :--- | :--- | :--- |
| **Buyer Storefront (Mobile-First + Responsive Desktop)** | • Zero-login bio-link storefront (`/@slug`), `~3 km` masked area, `100% Eggless` filter, search + zero-match fallback<br>• Dish Personalizer (`500g/1kg`, mandatory Egg/Eggless, verified inscription, allergens)<br>• Oven Slot Calendar (`5-min` atomic hold + slot-full recovery) & Self-Pickup vs Cab<br>• JIT `+91` OTP (90-day session) + Razorpay UPI Checkout + `/payment/checking` calm retry<br>• Custom Cake Photo Request (`1–5` WebP photos) + `/quote/:token` **`50%` Advance Pay** + Balance Pay Gate<br>• Live 4-Stage Tracker + Post-Pay Unlocked Gate Address + **4-Digit PIN/QR Pass** + Dual Cancellation (`>24h` vs `<24h`) | `M01–M22`, `M25–M27`<br>`CD0–CD7` (responsive) |
| **Creator Studio (Mobile Kitchen PWA + Desktop)** | • `+91` OTP + 10-Min Draft-First Onboarding (`@slug`, masked pin, FSSAI Basic field, async Razorpay Route KYC)<br>• Menu & Variant Manager (client-side `<=120 KB` WebP upload, live/pause toggles) + Oven Cap Calendar + `1` Batch Drop builder<br>• Custom Quote Inbox (side-by-side photos, `50%` split quote link, alt-date proposal)<br>• **Auto-Summed Daily Prep Sheet** + `Confirmed → Baking → Ready` taps + **Timestamped SHA-256 Box Finish Photo** + **PIN Verifier w/ Balance Hard-Lock**<br>• Payouts Ledger + `Buyer Pays Fee` toggle + Copy Bio Link / Printable `4×4 in` Box QR | `VM01–VM20`, `VM23–VM25`<br>`VD0–VD11` |
| **Messaging & Core Ops** | • Automated 4 Meta WA Utility templates (Pro/Pilot trials) + Free `wa.me` share + Web Push<br>• Minimal **Founder Admin Console**: KYC/FSSAI Approve Queue, Razorpay Route status, Dispute Box-Photo Viewer, Global Store Pause toggle | `AD0–AD3`, `AD7`<br>`AM01–AM06` |

### Phase 1B — Retention & Monetization Sprint (Weeks 7–9: Ship Immediately After First 50 Real Orders)
- **Post-Handover Review-to-Reward Loop (`CRUMB50`):** `+20m` post-PIN rating prompt → celebratory unlock → auto-applied repeat bag → live per-dish rating sync (`M29–M32`, `CD8`, `VD15`, `VM27`).
- **Offers & Promo Vault + Unified Baker Messages Thread + Full Customer Settings (`EN / HI / TE`)** (`M33–M36`, `CD10–CD13`).
- **Self-Serve Razorpay Subscriptions Billing (`Free → Pro ₹799 → Ultra ₹1,999`)** + Usage Meters + Owned Buyer CRM CSV export (`VD14`, `AD4–AD6`).
- **Public Acquisition Site (`thezeroapp.store`)** with live `@handle` claim & interactive `0% vs 26%` Savings Calculator.

### Phase 2 — High-ROI Accelerators (Post-50 Paying Vendors)
- Instagram Menu Screenshot → AI Draft Importer (`Score 4.00` P0 from `35_FUTURE_IDEAS_AND_DESIGN_RANKING.md`)
- WhatsApp Interactive Status Bot (`READY 411`) & Porter/Uber Courier 1-tap deep-link handoff
- Ultra White-Label Custom Domains (`crumbstudio.in`), Multi-Branch Pickup, Weekly Tiffin UPI Autopay, and Recipe BOM Margin Calculator.

---

## 8. Phase 1 Deployment & Real-World Testing Playbook (Real Vendors + Real Customers)

### 8.1 Pre-Development Compliance & External Approval Parallel Track (Start Week 1!)

> **Warning:** External approvals in India take 5–14 days. Start these on **Day 1 alongside coding** so you aren't blocked on launch week!

| Day | External Setup Task | Exact Action Required | Lead Time |
| :---: | :--- | :--- | :---: |
| **Day 1** | **Razorpay Live + Route Activation** | Register business account, publish Terms / Privacy / Perishable Refund Policy on `thezeroapp.store`, request **Razorpay Route** activation via support ticket citing *"Multi-vendor home baker T+1 split settlement (no escrow pooling)"*. | `5–10 business days` |
| **Day 2** | **Meta Business Verification & WABA Direct** | Verify Business Manager (Udyam/GST), attach dedicated WhatsApp Business number (never used on personal WA), submit **4 Utility Templates** + **1 Auth OTP Template** for Meta approval. | `3–7 business days` |
| **Day 3** | **Resend Domain DNS + Email OTP Backup** | Verify `mail.thezeroapp.store` SPF/DKIM on Resend (`₹0` free tier) for zero-cost OTP backup (replaces TRAI DLT SMS completely in Phase 1). | `15 mins` |
| **Day 4** | **Infra Provisioning (Mumbai `ap-south-1`)** | Provision Staging + Production Supabase (`ap-south-1`), Upstash Redis (`ap-south-1`), Cloudflare R2 bucket (`media.thezeroapp.store`), Vercel project, PostHog & Sentry. | `1 day` |

### 8.2 Mandatory Pre-Pilot Technical Smoke-Test Gate (12 Zero-Failure Checks)

Before onboarding Vendor #1, pass all 12 live tests on **real Android & iOS phones**:
1. **IG WebView Live ₹10 UPI Test (Android + iOS):** Open `thezeroapp.store/@testbaker` *from an actual Instagram bio link*, tap GPay/PhonePe, pay real `₹10`, switch back to Instagram → verify `/payment/checking` resolves cleanly with **zero duplicate order**.
2. **Tab-Kill Recovery Test:** Pay `₹10` in GPay, immediately force-close Instagram before switching back → verify WhatsApp Template 1 arrives within `10s` with live order link & PIN.
3. **Concurrent Slot Race Test:** Open checkout on 2 phones simultaneously for a `1 remaining box` batch drop, tap Pay at the exact same second → verify strictly `1` succeeds and the other gets `Slot Full (Cart Saved)` recovery.
4. **Zero-Leak Privacy Audit:** Call all public `/api/storefront/*` endpoints and inspect HTML SSR source via `curl` for an unpaid order → verify `Flat 402` / exact lat-lng appears **0 times** anywhere before verified payment.
5. **50% Balance Hard-Lock Test:** Create a `₹20` custom quote (`₹10` advance paid, `₹10` due), try verifying PIN in Studio → confirm server rejects `402 BALANCE_DUE`, pay remaining `₹10`, then confirm PIN verifies cleanly once (and rejects a 2nd replay).
6. **Box Proof SHA-256 Integrity Test:** Upload a `12 MB` iPhone camera photo → verify browser compresses to `<=120 KB` WebP before R2 PUT and server records matching SHA-256 hash.
7. **Dual Cancellation Test:** Cancel an order `>24h` out → confirm automated Razorpay Route reversal + instant UPI refund initiation. Try cancelling `<24h` out → confirm Baked Policy Shield blocks auto-refund.
8. **Route T+1 Payout Settlement Verification:** Confirm the `₹10` live test order actually settles to the test baker's real linked bank account on `T+1` with exact fee breakdown.
9. **Free-Tier Cost-Cap Verification:** Run a full order on a **Free** test store → verify `0` Meta WhatsApp API calls fired (only Web Push + Email + `wa.me` share button).
10. **Low-Network 3G Offline Prep Test:** Load Studio Daily Prep Sheet on Android Chrome, toggle Airplane Mode → confirm cached prep list remains readable and status tap queues cleanly.
11. **Accessibility & Typography Spot Check:** Verify `Manrope` loads with zero system fallback, `₹` tabular numbers align, WCAG `>=4.5:1` contrast holds on custom store accents, and `0` tofu (`□`) boxes appear on `EN/HI/TE` toggle.
12. **DPDP Cross-Tenant RLS Test:** Attempt to query Store B's orders/CRM using Store A's valid JWT token → confirm PostgreSQL RLS returns `0 rows`.

### 8.3 4-Week Real-World Pilot Protocol (`15 Real Vendors` + `150–300 Real Customers`)

Run the pilot in **one tight hyperlocal metro** (e.g., **Hyderabad — Jubilee Hills / Banjara Hills / Madhapur / Kondapur** or **Bengaluru — Indiranagar / Koramangala / HSR**) so you can physically visit bakers if needed and deliver printed box QR stickers.

#### Step 1: Recruit the "Founding 15" Balanced Cohort
- **5 Custom Celebration Cake Artists** (tests 50% advance quotes, reference photos, 2-tier cab box proof, balance hard-lock).
- **5 Micro-Drop Artisan Bakers** (tests weekend sourdough/brownie/cookie drops, atomic slot locks, sold-out waitlists).
- **5 Home-Food / Weekend Thali Chefs** (tests high-frequency repeat ordering, eggless/Jain filters, zero-commission savings vs Swiggy/Zomato).
- **Irresistible Pilot Offer:** *"Founding 15 Charter — 3 Months of **Pro (`₹799/mo`) completely FREE**, white-glove menu setup in 15 mins, 100 free printed `4×4 in` Box QR stickers, and direct founder WhatsApp support."*

#### Step 2: Week-by-Week Live Field Execution

| Week | Objective | Exact Field Activities | Metrics Watched Daily |
| :---: | :--- | :--- | :--- |
| **Week 1**<br>*White-Glove Setup & Dry Run* | All 15 stores live & KYC verified | • 15-min onboarding call with each baker (measure unassisted time for 5 bakers to validate `<=10 min` litmus test)<br>• Complete Razorpay Route bank KYC + FSSAI Basic entry<br>• Run 1 live `₹10` test order + PIN + Box Photo per baker & verify `T+1` bank credit | • Time-to-First-Published-Link (`<=10 min`)<br>• Razorpay Route KYC approval time (`<48h`) |
| **Week 2**<br>*First Real Buyer Orders (Bio Link + 1 Drop)* | Real rupees from real IG/WA customers | • Bakers replace Linktree/WA link with `thezeroapp.store/@handle` in IG bio & share 1 weekend drop story<br>• Founder watches Sentry + PostHog funnel live during peak Fri–Sat ordering hours<br>• Hotfix any IG WebView UX or payment friction within 24h | • IG WebView Checkout Completion (`>=85%`)<br>• Median Checkout Time (`<=90s`)<br>• Payment checking stalls `>45s` (`<5%`) |
| **Week 3**<br>*Custom Quotes, Box Proof & Repeat Hook* | Stress-test complex flows & retention | • Bakers route *all* weekend custom cake DMs to `/@handle/custom`<br>• Deliver physical `4×4 in` Box QR stickers to bakers for every outgoing cake box<br>• Enable `+20m` post-handover Review Hook (`CRUMB50` `₹50 OFF`) on 5–8 pilot stores | • Quote-to-50%-Advance Conversion (`>=40%`)<br>• Box Photo Proof upload rate (`>=80%`)<br>• Review submission rate (`>=25%`) |
| **Week 4**<br>*Unit Economics Audit & Pricing Validation* | Prove willingness to pay & Go/No-Go | • Conduct 15-min exit interviews with all 15 bakers (`SV-03` Weekend Pulse + real `₹` saved vs Swiggy/Zomato)<br>• Review actual Meta WA + Razorpay + Supabase + R2 invoices per order<br>• Present Founding Charter renewal: *"Continue on Free (`40` orders) or lock Pro at `₹599/mo` early-bird / `₹799/mo`?"* | • Real API Cost / Order (`<=₹0.75`)<br>• Baker Willingness-to-Pay (`>=35%` commit to Pro)<br>• Repeat Buyer Orders (`>=20%` within 30d) |

### 8.4 Phase 1 Exit Criteria (Strict Go / No-Go Gate for Public Launch)

Proceed to open self-serve city launch **only when all 6 gates turn green**:
1. **Zero Safety/Money Defects:** `0` home address leaks, `0` oversold slots, `0` unresolved duplicate UPI charges, `0` egg/eggless Prep Sheet mismatches across `>= 150` real orders.
2. **Buyer Funnel Health:** `>= 85%` checkout completion from slot-select to verified UPI payment inside real Instagram/WhatsApp WebViews (`<= 90s` median).
3. **Creator Self-Serve Velocity:** At least 5 unassisted bakers publish their live `@handle` link and 3 dishes in `<= 10 minutes`.
4. **Validated Unit Economics:** Actual Meta WA + R2 + OTP variable cost stays `<= ₹1.00 / order` on Pro and `<= ₹0.15 / order` on Free.
5. **Organic Pull Signal:** At least `3` non-recruited bakers ask to join organically after seeing a Founding 15 store's Instagram bio link or cake box QR sticker.
6. **Paid Pro Commitment:** At least `5+` of the 15 pilot bakers commit to paying for **Pro (`₹799/mo`)** (or annual `₹649/mo`) once their free trial ends.

---

## 9. Ephemeral Zero-Retention AI Quote Triage & Human-in-the-Loop In-App Chat

### 9.1 Core Design Philosophy (Zero Hallucination · Vendor Always Decides)
Home bakers **cannot** let an AI promise a complex 3-tier sculpted fondant cake or quote a binding rupee price—one hallucinated promise destroys kitchen margin and trust. Therefore, our AI operates strictly as a **Minimal Stock-Aware Receptionist**:

```text
[Buyer submits Custom Cake Brief (#QT-402) or asks in In-App Chat]
          │
          ▼
[Step 1 · Deterministic Stock & Calendar Engine (₹0.00 · <15ms)]
  Queries `oven_day_caps`, `lead_time_hours`, `dietary_rules` (Eggless-only?), `max_tier_cap`
          │
          ├── Requested Date FULL / Blackout? → Extracts next 2 open dates automatically
          ├── Requested < 48h Lead Time?      → Flags "Needs 48h custom prep; earliest Tue 5 PM"
          └── Available?                      → Marks "Date Open — Pending Baker Design Review"
          │
          ▼
[Step 2 · Minimal AI Auto-Reply (Zero-Retention LLM · <1 Paisa)]
  Sends calm, minimal 2-line reply ONLY stating factual slot status + confirming brief reached baker:
  "Hi Rohan! Sat 27 Dec is full, but Mon 28 Dec 5 PM is open. Your 2 kg Eggless Unicorn brief
   is with Ananya — she will confirm if the design is possible and send your exact quote shortly."
  (STRICT GUARDRAIL: AI is hard-blocked from quoting ₹ prices or saying "Yes, we can make this!")
          │
          ▼
[Step 3 · Human-in-the-Loop Vendor Gate (ONLY Vendor Decides)]
  Vendor sees structured card + ref photos in Studio Inbox -> taps:
  [✓ Possible — Send Quote & 50% Pay Link]  OR  [↻ Propose Alt Date]  OR  [✕ Not Possible (Polite Decline)]
```

### 9.2 Fast, Simple, Zero-Permanent-Storage Chat Backend (Ephemeral TTL)
To move **sub-50ms fast**, stay **simple to maintain**, and ensure **conversational chat data is NOT stored permanently**:

| Layer | Exact Architecture | How Zero-Retention & Speed Work Together |
| :--- | :--- | :--- |
| **Live Transport (Fast & Simple)** | **Supabase Realtime Broadcast** (WebSocket pub/sub channel `chat:store_id:thread_id`) + **Upstash Redis List (`RPUSH` + `EXPIRE`)** | Messages stream instantaneously (`<40ms`) between Buyer & Vendor without running a separate Socket.io/Node server. |
| **Ephemeral Storage (Not Permanently Stored)** | **Upstash Redis (`TTL = 14 days` sliding expiry)** for active chat threads. Once an order is `HANDED_OVER`, TTL shrinks to **`7 days`** (or `30 days` ONLY if an active Dispute flag is raised). | **Zero permanent chat table bloat!** Free-form messages evaporate automatically from Redis RAM when the TTL expires. Only the **structured immutable order/quote snapshot** (`weight`, `eggless`, `inscription`, `₹ total`, `SHA-256 box proof`) remains in Postgres for accounting/disputes. |
| **Zero-Data-Retention LLM API** | **Paid API tier of `GPT-4o-mini` or `Gemini Flash-Lite` (Vertex AI / AI Studio Paid)** with `store: false` / Zero-Data-Retention (ZDR) enabled | Commercial paid APIs contractually do **not** train on prompts or store conversation history. Pass **only stateless sanitized JSON** (`{ date_status, next_open_slots, brief_summary }`) — **zero phone numbers, zero addresses, zero names** sent to the LLM! |
| **Media Auto-Expiry** | Custom inspiration photos uploaded in chat go to R2 prefix `ephemeral-quotes/` with an **R2 Lifecycle Auto-Delete Rule at `30 days`** (except photos attached to a *paid* order's frozen snapshot). | Prevents stale reference photos from accumulating forever in storage. |

### 9.3 Exact INR Costing of AI Triage + Ephemeral In-App Chat
- **Deterministic Stock Check (`85%` of logic):** Pure TypeScript + Postgres/Redis = **`₹0.00`**.
- **Minimal AI Phrasing (`GPT-4o-mini` `$0.15/1M` in, `$0.60/1M` out · or `Gemini Flash-Lite`):**
  - Average call: `350` input tokens + `90` output tokens = **`$0.000106`** = **`₹0.009` (< 1 paisa per quote!)**.
  - **1,000 custom quote AI replies = `₹9` – `₹25` TOTAL.**
- **Upstash Redis Ephemeral Chat:** `100` messages/quote × `1,000` quotes = `100k` commands (fits completely inside **Upstash Free Tier `500k cmds/mo`**!).
- **Account Segregation:**
  - **Free (`₹0`):** Deterministic template auto-reply (`₹0` LLM) + 14-day Redis chat (`5` quotes/mo).
  - **Pro (`₹799`):** Zero-Retention AI minimal triage + unlimited 14-day ephemeral chat + 1-tap vendor Accept/Alt-Date/Decline chips.
  - **Ultra (`₹1,999`):** Everything in Pro + `EN / HI / TE` bilingual AI brief summarizer + saved quick-reply templates.

---

## 10. 90-Day Auto-Purge Personalization, Birthday/Occasion Reminders & Vendor Offer Segregation

### 10.1 Strict 90-Day Inactivity Auto-Purge (India DPDP Act 2023 Gold Standard)
Instead of hoarding customer preference profiles forever, store buyer personalization in one dedicated lightweight table `buyer_store_preferences` with a `last_active_at` timestamp:
- **Daily `pg_cron` Purge Job (`03:00 AM IST`):**
  ```sql
  DELETE FROM buyer_store_preferences WHERE last_active_at < now() - interval '90 days';
  DELETE FROM buyer_occasions WHERE last_active_at < now() - interval '90 days';
  ```
- **What Survives (Legal Requirement Only):** Minimal tax/invoice records (`orders` ledger required for FSSAI/GST accounting) stay separate; all behavioral choices, flavor preferences, saved occasions, and offer-affinity tags **vanish cleanly after 90 days of inactivity** (with an optional 1-time *"Still want Birthday reminders from @crumbstudio?"* nudge at Day 75 for Ultra stores).

### 10.2 What to Add Alongside Birthday Dates & Reminder Settings
Buyers rarely buy cakes only for their own birthday—most orders are for **loved ones and recurring moments**! Give buyers a joyful, 1-tap optional **"Never Miss a Cake Day"** card right on the post-order confirmation screen:

| Captured Preference (90d Sliding TTL) | Smart Trigger Timing | Buyer Value & Repeat Conversion Lift |
| :--- | :--- | :--- |
| **1. Saved Celebration Dates** (`Self Birthday`, `Kid/Partner Birthday`, `Anniversary`, `Parents' Day`) — stored as `MM-DD` + `Label` (e.g., *"Rhea's Birthday · Dec 27"*) | **`T-7 Days`** (for Custom Theme Cakes needing 48–72h design lead time!) + **`T-2 Days`** (for Preset Signature Cakes) | Reminds buyer *exactly* before they panic-order a generic cake from Swiggy/Zomato! |
| **2. Dietary & Flavor Affinity** (`100% Eggless`, `No Fondant`, `Walnut-Free`, `Favorite: Belgian Truffle`) | Auto-pre-selects filters & highlights matching occasion offers on next visit | Cuts repeat checkout time from 90s to **15 seconds**. |
| **3. Preferred Pickup/Cab Window & Quiet Hours** (`Evening 4–6 PM`, Quiet Hours `9 PM – 9 AM IST`, Opt-in Channel: `Web Push / Email / WhatsApp`) | Enforced by QStash scheduler so reminders NEVER ping at midnight | Zero spam complaints; protects Meta WhatsApp quality rating (`Green`). |
| **4. Festival Drop Early-Access Opt-In** (`Diwali Hampers`, `Christmas Plum Cake`, `Rakhi`, `Valentine Bento`) | `48h` before vendor's festival batch drop opens | Guarantees instant weekend sell-outs at `₹0` ad spend. |

### 10.3 Vendor Offer Segregation Engine (Occasion-Based Rules, Costing & Account Mapping)
Vendors configure segregated offer buckets in Studio (`/studio/offers`) without discounting indiscriminately:

| Occasion / Trigger Bucket | Offer Types Supported | Guardrails (Margin Protection) | Channel & Exact Cost | Account Tier |
| :--- | :--- | :--- | :--- | :---: |
| **First-Review Reward** (`CRUMB50`) | `Flat ₹ Off` / `% w/ Cap` / `Free Add-On` | `1×` per `+91` after PIN handover; min-order `₹600+`; `14d` expiry; grandfathered | In-App + WA Receipt (`₹0` extra) | **Pro & Ultra** |
| **Birthday / Anniversary Special** (`BDAY100`) | `Flat ₹100 Off` or `Free Bento / Candles / Topper` | Fires only on opted-in `T-7d` / `T-2d`; valid `10 days`; min-order `₹1,200+` | **Pro:** `₹0` Web Push + Email<br>**Ultra:** Meta WA Mktg (`₹1.02/msg`, `200` included) | **Pro (Push/Email)**<br>**Ultra (Auto WA)** |
| **Festival / Seasonal Drop** (`DIWALI10`) | Early-Access Link / Tiered Hamper Discount | Hard stock cap + `Max 2/phone` anti-hoarding | Pro: Push/Manual `wa.me` · Ultra: Included WA Mktg | **Pro (3 buckets max)**<br>**Ultra (Unlimited)** |
| **45-Day Win-Back (Before 90d Purge)** | `₹75 Off` comeback incentive | Triggers once at `Day 45` of inactivity; resets 90d clock if buyer reorders | Ultra: Included WA Mktg (`₹1.02`) or `₹0` Email | **Ultra Only** |
| **Corporate / Party Bulk Tier** (`PARTY100`) | Volume discount (`3+ boxes` or `₹4,000+`) | Auto-unlocks at cart threshold; non-stackable with `CRUMB50` | In-App Promo Vault (`₹0`) | **Pro & Ultra** |
| **General Store Coupon** | `1` basic active promo code | Manual entry in bag | In-App (`₹0`) | **Free (`1` max)** |

---

## 11. Zero-Cost Production Monitoring Stack + Staged SEO & AI-Search (GEO) Architecture

### 11.1 `₹0 / mo` Production Monitoring & Instant Error Resolution Stack
Install all 6 free tools on Day 1 so **zero production errors, slow pages, or broken UPI webhooks go unnoticed**:

| Tool | Free Tier Allowance | Exact Job in TheZeroApp | Alert Routing |
| :--- | :--- | :--- | :--- |
| **1. Sentry** | `5,000` errors/mo + Source Maps | Catches every React crash, Instagram/WhatsApp WebView JS exception, and Next.js `/api/*` 500 error with full stack trace & browser version. | Instant Slack / Discord / Email ping on any new error |
| **2. BetterStack (or UptimeRobot)** | `10–50` monitors (`1–3 min` checks) + Status Page | Pings `GET /api/health` (checks Supabase DB + Redis connectivity), `thezeroapp.store/@crumbstudio`, SSL expiry, and Razorpay webhook heartbeat. | Mobile push + email within `60s` of downtime |
| **3. PostHog** | **`1M` events/mo + `5,000` Session Replays/mo** | Tracks all 26 zero-PII funnel events (`ig_webview` vs `chrome`) + **anonymized Session Replays** (mask all inputs!) to *visually watch* where real buyers hesitate at checkout. | Daily funnel drop-off digest |
| **4. Axiom (Structured Logs)** | **`500 GB/mo` ingest** (`30d` retention) | Streams structured JSON logs from Vercel/Next.js APIs (Razorpay webhook payloads, slot-race rejections, Meta WA status codes) for instant 2-second debugging. | Query-based alert on `status >= 500` spike |
| **5. Cloudflare Web Analytics + Vercel Speed Insights** | Unlimited free RUM | Tracks real-user **Core Web Vitals** (`LCP < 2.0s`, `INP < 150ms`, `CLS < 0.05`) on Indian 4G Android devices with zero cookie banners required. | Weekly performance regression check |
| **6. Google Search Console + Bing Webmaster** | 100% Free | Monitors Google + Bing/ChatGPT indexation of `/@slug` storefronts, JSON-LD rich snippet validity, and mobile crawl errors. | Auto-email on crawl/schema warnings |

### 11.2 Staged Technical SEO + AI-Search (GEO / LLM Crawling) Playbook
Because you asked for clear staging without over-engineering Day 1, roll out SEO + AI Search (**GEO — Generative Engine Optimization** for ChatGPT Search, Perplexity, Google AI Overviews, and Claude) in **3 exact stages**:

| Stage | When | Exact Codebase Implementation | Why It Matters |
| :---: | :--- | :--- | :--- |
| **Stage 1 · Core Technical SEO & Social Cards** *(Mandatory Day 1)* | **Phase 1A (Weeks 1–6)** | • **Server-Side Rendering (SSR/ISR)** for all public `/@slug` and `/item/:id` pages (AI bots & Google read pure HTML immediately—never hide menus behind client-only spinners!).<br>• Dynamic `generateMetadata()` (`Title`, `Description`, **Canonical URLs** — vital for Ultra custom domains so Google never penalizes duplicates).<br>• **Rich OpenGraph (`og:image` `<300 KB`)** so sharing `thezeroapp.store/@crumbstudio` in WhatsApp & Instagram DMs renders a crisp cake card + rating.<br>• Dynamic `sitemap.xml` (auto-lists active public stores & dishes) + strict `robots.txt` (**ALLOW** `/` & `/@slug`; **DISALLOW** `/studio`, `/admin`, `/checkout`, `/orders`, `/quote/`).<br>• **JSON-LD Structured Data:** `Bakery` / `FoodEstablishment` (`areaServed: "Jubilee Hills, Hyderabad"` — never exact flat!), `Product` + `Offer` (`INR` prices), and live `AggregateRating` (`4.9 ★ · 185 reviews`). | Instant Google stars in search results, gorgeous WhatsApp link cards, and zero accidental indexing of private routes. |
| **Stage 2 · AI-Search / GEO & Crawling Optimization** | **Phase 1B (Weeks 7–10)** | • Serve **`/llms.txt`** and **`/llms-full.txt`** at root + `/@slug/llms.txt` — clean Markdown summaries of the studio's specialties, `100% Eggless` options, neighborhood (`~3 km`), lead times, and INR starting prices.<br>• Explicitly welcome search-retrieval AI crawlers in `robots.txt` (`OAI-SearchBot`, `PerplexityBot`, `Google-Extended`, `Claude-SearchBot`) on **public catalog pages only**.<br>• Add **`FAQPage` JSON-LD** on `thezeroapp.store` & store pages answering natural voice/AI prompts (*"Does Crumb Studio make 100% eggless custom birthday cakes in Jubilee Hills?"*).<br>• Enforce `suitableForDiet` schema (`VegetarianDiet`, `Eggless`) & concise factual entity tables that LLMs love citing verbatim. | When an urban buyer asks ChatGPT or Perplexity *"Best eggless custom cake home baker near Jubilee Hills Hyderabad"*, your bakers get cited with direct booking links! |
| **Stage 3 · Programmatic Local SEO Growth Engine** | **Phase 2 (100+ Live Stores)** | • Auto-generated high-intent local landing pages (`/eggless-cakes-hyderabad`, `/sourdough-bakers-bengaluru`) aggregating opted-in verified studios.<br>• Verified customer dish photo galleries + review snippet rich cards + **IndexNow API** ping (instant Bing/ChatGPT re-indexing within minutes of a baker launching a Weekend Batch Drop!). | Free, compounding organic customer acquisition (`₹0` paid ads) that turns TheZeroApp into a demand magnet. |

---

## 12. Managed Third-Party Stack vs. Self-Hosted AWS Mumbai (`ap-south-1`) + 7 SaaS Cost-Reduction Secrets

### 12.1 Honest Head-to-Head INR Cost Comparison (Verified Live `ap-south-1` Rates)

> **The Hidden AWS Trap Most Founders Miss:** On AWS Mumbai, even the smallest production-safe VPC architecture requires an **RDS `db.t4g.micro` (`₹1,500/mo`) + EC2 `t4g.small` (`₹860/mo`) + ALB (`₹1,550/mo`) + NAT Gateway (`₹2,825/mo` + `$0.045/GB`!) + S3/CloudFront Egress (`₹7.5/GB`) = `₹6,500–₹9,500/mo` BEFORE Vendor #1 signs up**, plus 15–25 hrs/month of DevOps/SSL/backup maintenance!

| Scale Stage | **Option A: Managed Hybrid Stack** *(Vercel/CF + Supabase + Upstash + R2)* | **Option B: Self-Hosted AWS Mumbai** *(EC2 + RDS + ALB + NAT + S3/CF)* | **Winner & Exact Reason** |
| :--- | :---: | :---: | :--- |
| **Phase 1 Pilot (`0–25` Vendors)** | **`₹235 / mo`** *(Zero DevOps)* | **`₹5,800 – ₹8,500 / mo`** *(or `₹2,500` risky single-box EC2 w/ no backups/ALB)* | **Managed Hybrid WINS by `25×` cheaper + ships 3 weeks faster.** |
| **Early Traction (`150` Vendors)** | **`₹4,555 / mo`** | **`₹9,500 – ₹14,000 / mo`** | **Managed Hybrid WINS (`2–3×` cheaper, instant previews, managed RLS & Realtime).** |
| **Growth (`500` Vendors)** | **`₹6,685 / mo`** | **`₹16,000 – ₹24,000 / mo`** *(S3 egress + RDS Multi-AZ + NAT)* | **Managed Hybrid WINS (`2.5–3.5×` cheaper + zero SRE salary needed!).** |
| **City Scale (`2,000` Vendors)** | **`₹23,935 / mo`** | **`₹28,000 – ₹38,000 / mo`** *(On-Demand)* / **`~₹17,500 / mo`** *(1-Yr Reserved + R2)* | **Inflection Point:** Stay Managed unless compute bill crosses `₹35k/mo`. |
| **National Scale (`10,000` Vendors)** | **`₹95,000 – ₹1,40,000 / mo`** | **`₹55,000 – ₹75,000 / mo`** *(AWS Reserved EC2/RDS + **Cloudflare R2**)* | **Hybrid Exit WINS:** Move compute/DB to Reserved AWS Mumbai or Coolify/Hetzner, **KEEP Cloudflare R2 (`$0` egress)!** |

**Clear Architectural Verdict:** **Start 100% on the Managed Hybrid Stack (`Vercel/CF + Supabase Mumbai + Upstash + Cloudflare R2`) through `1,500–2,000` vendors.** Because our codebase uses standard **PostgreSQL + Drizzle ORM + Next.js + S3-compatible R2**, you have **zero vendor lock-in** and can lift-and-shift to AWS Mumbai in 1 weekend *only* when you're making `₹5L+/mo` in recurring profit!

### 12.2 Seven Battle-Tested Cost-Reduction Secrets Real SaaS Companies Use

1. **Stack Free Startup Cloud Credits (`₹0` Infra for 12–24 Months!):** Apply as soon as your live MVP URL is up:
   - **AWS Activate Founders:** `$1,000` free credits (`$5,000–$25,000` via any Indian incubator like T-Hub / NSRCEL / Nasscom 10k).
   - **Microsoft for Startups Founders Hub:** `$1,000` → `$5,000` → `$25,000` Azure + OpenAI API credits (covers `GPT-4o-mini` AI triage at **`₹0`** for years!).
   - **Cloudflare for Startups:** Up to `$5,000` credits (Workers, R2, Images).
   - **PostHog for Startups:** `$50,000` analytics/replay credits for early-stage startups.
   - **Supabase / Vercel Startup Programs:** `$300–$2,000` credits via founder communities.
2. **Zero-Egress Storage Arbitrage (`Cloudflare R2`):** Never serve images directly from AWS S3 (`$0.09/GB` egress) or Supabase Storage (`$0.09/GB` overage). R2's `$0.00/GB` egress saves `₹15,000–₹80,000/mo` at scale on photo-heavy food catalogs.
3. **On-Demand ISR Edge Caching (`95%` Cache Hit Rate):** Cache `/@slug` storefronts at the CDN edge (`stale-while-revalidate`) and trigger `revalidateTag('store:' + slug)` *only* when the baker edits a dish or stock changes. `100,000` Instagram Story clicks hit **0 database queries**!
4. **Deterministic-First AI + Micro-Models:** Run 85% of quote date/stock checks in deterministic TypeScript (`₹0`), invoke `GPT-4o-mini` / `Gemini Flash-Lite` only for concise phrasing, and never pass raw images to multimodal LLMs for routine triage.
5. **Aggressive Data TTLs (`14d` Chat + `90d` Preferences):** Auto-purging expired slot holds, 14-day Redis chats, and 90-day inactive preference rows keeps PostgreSQL RAM working-set tiny so you stay on `$25/mo` Supabase Pro far longer.
6. **Modular Monolith Over Microservices:** Skipping Kubernetes (EKS = `₹6,200/mo` control plane alone), NAT Gateways (`₹2,825/mo`), and multiple ALBs saves `₹12,000+/mo` in pure cloud overhead.
7. **Annual Prepay Cash Float + Usage Top-Ups:** Offering `20%` off annual Pro (`₹7,788/yr`) & Ultra (`₹19,188/yr`) funds 12 months of infra upfront, while hard Meta WA caps + `₹199` overage packs guarantee no single whale account ever turns negative-margin.

---

## 13. Production Automatic Image Compression Pipeline (To Perfection)

Raw iPhone/Android cake photos are `6–18 MB` (`HEIC` or `JPG`). Uploading raw files kills Jio 4G UX, explodes storage costs, and slows Instagram WebView page loads. Implement this **2-Stage Zero-Server-CPU Pipeline** (`0` image-processing server cost!):

### Stage 1: Automatic Browser Web-Worker Compression (Runs *Before* Upload)
- **Exact Libraries (`packages/ui/lib/image-compress.ts`):**
  - **`browser-image-compression`** (`~25 KB` gzip, runs inside a background Web Worker so mobile UI never freezes, auto-fixes iPhone EXIF rotation, outputs crisp `image/webp`).
  - **`heic2any`** (lazy-loaded *only* when `file.type === 'image/heic'`, converting Apple HEIC seamlessly on older browsers).
- **Dual-Variant Zero-Cost Generation (in `<280ms` on phone):**
  1. **`thumb.webp`:** `maxWidthOrHeight: 400`, `maxSizeMB: 0.03` (`~20–30 KB`) — used in catalog grids & prep sheets for instantaneous scrolling.
  2. **`full.webp`:** `maxWidthOrHeight: 1280`, `maxSizeMB: 0.12` (`<=120 KB`, `initialQuality: 0.80`) — used in Dish Detail, Custom Quote inspection & Box Finish Proof (`<=85 KB` for studio logos at `512px`).
- **Tamper-Proof SHA-256 Digest (For Handover Box Proof):** Compute `crypto.subtle.digest('SHA-256', fullWebpArrayBuffer)` right in the browser before upload, then verify server-side on commit.

### Stage 2: Direct Presigned R2 PUT with Hard Server-Enforced Size Cap
```text
[Phone Camera 14 MB HEIC/JPG]
       │  (1. Lazy heic2any if HEIC -> 2. Web Worker browser-image-compression)
       ▼
[thumb.webp (~25 KB) + full.webp (<=120 KB) + SHA-256 Hash]  (99.2% smaller in <280ms!)
       │  (3. Request short-lived 60s Presigned PUT URL from /api/media/presign)
       ▼
[Cloudflare R2 Bucket (media.thezeroapp.store · $0 Egress · Immutable Cache-Control: 1 yr)]
  • Hard R2 Presigned Policy enforces: Content-Type = image/webp AND Content-Length <= 153,600 bytes
  • Tampered/bypassed clients attempting >150 KB uploads are rejected at the R2 edge automatically!
  • R2 Lifecycle Rule auto-deletes `ephemeral-quotes/*` after 30 days (unpaid briefs)
```

- **Why This Beats Server-Side `sharp` / Cloudinary:**
  - **Cloudinary / Imgix:** Costs `$89–$224/mo` once bandwidth grows.
  - **Server-side `sharp` on Vercel:** Burns serverless RAM/execution time and forces buyers to upload `15 MB` over flaky 4G first (causing timeouts!).
  - **Client Web Worker + Direct R2 Presigned PUT:** **`₹0.00` compute cost**, **`$0.00` egress**, `50×` faster upload on Indian 4G, and mathematically capped storage (`10,000` dishes = `<1.4 GB` total!).

---

## 14. V3 Multi-Vertical Reconciliation: 4-Demo Pitch Routing, Single Unified Admin & Low-Fi Wireframe Skeleton

### 14.1 Canonical 4-Demo Pitch Routing & Middleware Rewrite Map
One Next.js 15 deployment serves the acquisition landing page, all 4 live pitch demos, every verified creator storefront, Creator Studio, and the single unified multi-branched Admin Console:

| Host / Route Pattern | Middleware Target | Archetype / Surface | Purpose |
| :--- | :--- | :--- | :--- |
| `thezeroapp.store/` | `(marketing)/page.tsx` | Acquisition & Pitch Hub | Velvet-rope `@handle` claim, 4-vertical demo launcher, interactive `0% vs 26%` calculator, Free/Pro/Ultra pricing, 4 WA template previews |
| `thezeroapp.store/bakery` | Rewrite → `/@crumbstudio` | Track 1 (`bakery`) | Seeded live demo: Ananya Rao (`daily_count`, FSSAI Basic, SHA-256 box proof + PIN, `CRUMB50`) |
| `thezeroapp.store/boutique` | Rewrite → `/@zariandloom` | Track 2 (`boutique`) | Seeded live demo: Kavya Reddy (`daily_count`, `4:5` lookbook, measurements, Fabric Drop PIN `3912`, Handover PIN `6248`, `ZARI150`) |
| `thezeroapp.store/salon` | Rewrite → `/@glazeatelier` | Track 3 (`salon`) | Seeded live demo: Nisha Verma (`time_slots` + `15m` UV buffer, women-only flat unlock, HEMA waiver, Check-In PIN `8419`, `T+21d` `GLOW100`) |
| `thezeroapp.store/services` | Rewrite → `/@craftbymeera` | Track 4 (`services`) | Seeded live demo: Meera Nair (`project_slots` + `1:1` Auto-Meet, `2/2` Revision Ledger, Watermarked R2 -> HD Vault, B2B `SAC 998391`, `MEERA2K`) |
| `thezeroapp.store/studio/*` | `(studio)/*` | Creator Mobile & Desktop PWA | Story onboarding `OB01–OB10` + archetype-adaptive Studio (`Prep / Craft / Timeline / Project Board`) |
| `admin.thezeroapp.store/*` | `(admin)/*` (2FA Guard) | Single Unified Admin Console (`AD0–AD8`, `AM01–AM12`) | Global vertical filter pills (`All | Bakery | Boutique | Salon | Services | Hybrid`) + branched Social Gate, Conditional KYC, 4-Branch Dispute Vault & WA/AI/Infra Ops |

### 14.2 Reconciled V1 Low-Fi Wireframe Blueprint (Shared Shell + 15% Archetype Slots)

| Surface | Fixed 85% Universal Wireframe Shell | Polymorphic 15% Archetype Slot |
| :--- | :--- | :--- |
| **Buyer Mobile (`430×932`) & Desktop (`1440×960`)** | Floating Glass Header (Avatar + Verified Badge + `0% Markup` + Nav Tabs + Bag) → Promo/Hero Strip → 2-Col Bento / Card Grid → Sticky Checkout Rail (JIT `+91` WA OTP + UPI Tiles + `2.5%` Fee) → Live 4-Stage Tracker + Unlocked Pin/Vault + `+20m` Review Hook | **Slot A (Card Aspect):** `4:3` Bakery · `4:5` Boutique/Salon · `16:10` Services<br>**Slot B (Intake Form):** Weight/Eggless · Bust/Waist/Fabric Drop · Add-On Duration/HEMA Waiver · Brand Brief/Deadline<br>**Slot C (Capacity Picker):** Oven Day · Craft Week · Exact `90m+15m` Time Grid · Project Start Week<br>**Slot D (Proof Gate):** Box Photo+PIN · Garment Photo+PIN · Unlocked Flat+Check-In PIN · Watermarked Preview -> HD Vault |
| **Creator Onboarding (`OB01–OB10`)** | Fullscreen Story Card + Top Progress Bar + 1 Decision Per Screen + Persistent Bottom Capsule CTA | `OB02–OB03c` Social Gate runs FIRST -> `OB04` Track Selection auto-wires `OB05` Layout, `OB06` Capacity/Privacy, `OB07` Offerings/AI, and `OB09` Conditional KYC (FSSAI shown ONLY for Bakery) |
| **Creator Studio (`VM / VD`)** | `78px` Left Icon Rail (Desktop) / 5-Tab Glass Bar (Mobile) + Integrated Header + KPI Strip + Action Queue + Right Context Drawer | Swaps Daily Ops Board between **Auto-Summed Baking Totals**, **Cutting/Fabric/Trial Queue**, **Appointment Clock Timeline**, and **Active Milestone & Revision Counter (`2/2`)** |
| **Admin Ops (`AD0–AD8` / `AM01–AM12`)** | **Single Console:** Left Rail (9 views) + Global Vertical Filter Pills + Compact Action Queue + Right Audit Drawer | Branched drawers for **Social Admission (`OB03b/c`)**, **Conditional Compliance (FSSAI only on Bakery)**, and **4-Branch Proof Adjudicator (Box / Garment / Check-In / Watermark Vault)** |

---

## 15. Immediate Next Action Checklist (Start Tomorrow Morning)

1. **Lock Legal & External APIs (Day 1 — Zero SMS/DLT Needed!):** Buy `thezeroapp.store` (`₹2,800`), initiate **Razorpay Live + Route** activation, submit **Meta Business Verification + 4 Dynamic WA Utility + 1 WA Auth OTP templates**, and verify **Resend** DNS (`₹0` email OTP backup).
2. **Apply for Startup Credits (Week 1):** Submit to **Microsoft for Startups Founders Hub** (`GPT-4o-mini` + Azure credits), **Cloudflare for Startups**, and **PostHog for Startups**.
3. **Scaffold Monorepo (Day 1–3):** Initialize `pnpm + Turborepo` (`apps/web`, `packages/ui`, `packages/core`, `packages/db`, `packages/integrations`) with `docs/design-system.md` Tailwind tokens, `browser-image-compression` + R2 presign helper, Sentry/PostHog/BetterStack hooks, and Drizzle + Supabase `ap-south-1` schema (`social_verifications`, `stores.studio_archetype`, `time_slot_locks` GiST constraint, `revision_ledger`, `digital_delivery_vault`, RLS & `90-day` purge `pg_cron`).
4. **Build Vertical Slice + 4 Live Pitch Demos First (Week 1–3):** Ship the shared checkout/quote/proof spine + seeded `/bakery`, `/boutique`, `/salon`, `/services` demos and `thezeroapp.store` marketing page so pitching and creator onboarding start immediately.
5. **Recruit Founding 15 Across Waves 1–3 (Week 3–5):** DM 40 local Hyderabad/Bengaluru/Mumbai IG creators (10 Bakers/Chefs + 5 Boutique/Salon/Service beta testers) with a 45-second screen recording of their exact vertical demo route to lock in 15 committed pilot studios before Week 6 launch.
