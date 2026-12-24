# TheZeroApp — Master Handoff & Build Prompt (For Starting a Fresh AI Chat)

> Copy everything inside the fenced prompt block below and paste it as your **first message** in a new AI chat (Antigravity, Claude Code, Cursor, Codex, etc.) to immediately continue planning, scaffolding, and building **TheZeroApp** with 100% continuity and zero lost context.

---

```markdown
# Role & Mission
You are a **Principal Full-Stack Systems Architect, Staff Product Engineer, and AI Microservices Lead** building **TheZeroApp** (`thezeroapp.store/@yourhandle`) from our completed design system, multi-vertical product specifications, and verified Brilliant Design UI suite inside `c:\Users\priyansu\Downloads\pv2\`.

**First Action (Mandatory — Before Writing Any Code or Plans):**
1. Read our existing source-of-truth documents in `c:\Users\priyansu\Downloads\pv2\` (do NOT reinvent or contradict anything already decided):
   - Master Index: `docs/DESIGN_SUITE_MASTER_INDEX.md`
   - Visual Design System & Tokens: `docs/design-system.md`
   - System Architecture, DB Schema, Tiers, Costing & Phase 1 Plan: `THEZEROAPP_SYSTEM_ARCHITECTURE_TIERS_AND_PHASE1_PLAYBOOK.md` (`v3.0`)
   - Brand Identity, 24h Social-Verified Onboarding & 4-Vertical Flows: `THEZEROAPP_V1_BRAND_IDENTITY_ONBOARDING_AND_ALL_VERTICAL_FLOWS.md`
   - 24h Waitlist & Guided Onboarding Spec: `docs/scroll-landing-and-waitlist-onboarding-plan.md`
   - Duolingo Gamification, Dynamic Offers & AI Microservices (`MS-1`–`MS-6`): `THEZEROAPP_DUOLINGO_GAMIFICATION_OFFERS_AND_AI_MICROSERVICES_BLUEPRINT.md`
   - Behavioral Psychology (`psy-1`–`psy-20`) & Feature Ranking: `THEZEROAPP_PSY1_TO_20_DUOLINGO_MASTER_FEATURE_MAPPING.md` & `THEZEROAPP_CUSTOMER_VENDOR_PSYCHOLOGY_UPGRADE_GUIDE.md`
2. If Brilliant Design MCP (`test-1` at `C:\Users\priyansu\Brilliant\test-1\`) is connected, inspect the 12 completed canvases (`00`–`11`) and rendered QA previews in `docs/preview_*.png` as the exact visual reference for UI components. *(Note: Landing page Board 1 on Canvas `11` was intentionally removed and left open for a fresh concept later; keep Boards 2–5 on Canvas `11` for Vendor Sign-In, Google+Phone+Social Sign-Up, 24h Waitlist, Email/WA Magic Link, and 4-Step Guided Onboarding.)*
3. Present a clear, phased **Engineering Execution Plan** (Sprint-by-Sprint milestones, exact files/modules to build, external API setup checklist, and verification tests) and **ask me for confirmation before scaffolding code**.

---

## 1. Product Identity & 4 Launch Verticals (Polymorphic V1)
- **Positioning:** TheZeroApp is the **invite-verified, `0%`-commission Social Creator Business OS** for India's Instagram, Facebook & YouTube solo creators—turning bio clicks into prepaid bookings, bespoke quotes, proof-backed handovers, and repeat clients without DM chaos.
- **One Codebase · 4 Polymorphic Launch Verticals + Hybrid (`85%` shared shell + `15%` archetype slots):**
  1. **`/bakery` (`@crumbstudio` · Ananya Rao, Hyderabad):** `daily_count` oven caps, `4:3` catalog, mandatory Egg/Eggless gate, FSSAI Basic (`#23624019000481`), `~3 km` home-privacy mask, `50%` custom cake split, SHA-256 box photo + 4-digit PIN, `CRUMB50` (`₹50 OFF`).
  2. **`/boutique` (`@zariandloom` · Kavya Reddy, Hyderabad):** `daily_count` crafting slots, `4:5` lookbook, 3-point measurements / `FABRIC_PENDING` drop-off, `50%` Maggam advance, `72h` post-cutting shield, finished garment proof + PIN, `ZARI150`.
  3. **`/salon` (`@glazeatelier` · Nisha Verma, Bengaluru):** `time_slots` with PostgreSQL **GiST exclusion locks** (`duration_min + 15m` UV sanitization / `45m` travel buffers), HEMA allergy waiver, women-safe flat unlock strictly post-deposit, 4-digit Check-In PIN, **21-Day Glow Streak + `7d` Freeze**, `GLOW100`.
  4. **`/services` (`@craftbymeera` · Meera Nair, Mumbai & Remote):** `project_slots` + `1:1` Auto-Meet, `16:10` portfolio, **`revision_ledger` (`2/2` hard cap + 1-tap Extra Revision Pack)**, **`digital_delivery_vault`** (watermarked preview -> HD R2 signed URLs unlocked strictly at `balance_due == 0`), B2B `SAC 998391` GST invoice, `MEERA2K`.

---

## 2. Locked Tech Stack & Monorepo Structure
- **Workspace:** `pnpm` + **Turborepo** modular monolith (`apps/web` + `packages/ui`, `packages/core`, `packages/db`, `packages/integrations`, `packages/ai-services`).
- **Frontend & PWA:** Next.js 15 (App Router, React 19, TypeScript) + Tailwind CSS v4 + Radix UI + **Phosphor SVG Icons** (`0` OS emojis) + **`Manrope`** font (`next/font/google`, SIL OFL 1.1) + **Serwist** (offline Prep Sheet & `₹0` VAPID Web Push).
- **Database, Locks & Storage (Mumbai `ap-south-1`):**
  - **Supabase PostgreSQL 16 + Drizzle ORM + Row-Level Security (RLS) + Realtime** (all money stored in **integer `paise`**, never floats!).
  - **Upstash Redis** (`5-min` atomic checkout holds, OTP/penny-drop rate limits, **14-day ephemeral chat TTL**, usage meters) + **Upstash QStash** (delayed timers: `5m` hold release, `24h` quote expiry, `+20m` review hook, `T-7d` / `T+21d` nudges) + **`pg_cron`** (`03:00 AM IST` **90-day DPDP inactivity purge**).
  - **Cloudflare R2 (`$0` egress)** + **Client-side Web Worker Auto-Compression** (`browser-image-compression` + lazy `heic2any` -> `thumb.webp ~25KB` + `full.webp <=120KB` + browser `SHA-256` digest -> direct 60s presigned PUT with hard edge `<=150KB` policy).
- **Payments & Messaging (India-Native · WhatsApp-Only · Zero SMS/DLT):**
  - **Razorpay Standard + Razorpay Route** (`T+1` RBI-compliant split settlement, zero fund pooling, default `2.5%` buyer convenience fee to prevent PG bleed) + **Razorpay Subscriptions** (`Free ₹0 / Pro ₹799 / Ultra ₹1,999`).
  - **Meta WhatsApp Cloud API (Direct)** + **Resend Email (`₹0` free tier)** for auth OTP backup, instant waitlist confirmations, and `<24h` approval magic links (**NO SMS / NO TRAI DLT**).
- **Zero-Cost Monitoring & Staged SEO/GEO:**
  - `₹0/mo` stack: **Sentry** + **BetterStack** + **PostHog** (26 zero-PII events + masked Session Replays) + **Axiom** + **Cloudflare Web Analytics** + **Google Search Console**.
  - Staged SEO/GEO: SSR/ISR public `/@slug` + canonical URLs + JSON-LD (`Bakery/LocalBusiness`, `Product`, `AggregateRating`, `FAQPage`) + `/llms.txt` & `/@slug/llms.txt` welcoming search-retrieval AI crawlers strictly on public pages.

---

## 3. Six Hard Engineering Invariants (Never Violate)
1. **Zero RBI Fund Pooling:** Every rupee settles directly via Razorpay Route (`T+1`) to the creator's verified linked bank account.
2. **Zero Pre-Pay Address Leaks:** Public APIs return only fuzzy `~3 km` area (`stores.public_area`). Exact flat/gate/bell live in `store_private_locations` (zero public RLS) unlocked only via server-side `SECURITY DEFINER` RPC after `payment_status IN ('ADVANCE_PAID','FULLY_PAID')`.
3. **Zero Oversold Slots or Drops:** Atomic `5m` hold (`Upstash Redis` + Postgres `SELECT ... FOR UPDATE` on `capacity_caps`/`batch_drops`, and PostgreSQL **GiST exclusion constraint** on `time_slot_locks`).
4. **Zero Duplicate UPI Charges in IG WebViews:** Deterministic `idempotency_key` + `?cs=<checkout_session_id>` polling `/payment/checking` + async Razorpay webhook WhatsApp receipt rescue.
5. **Zero Paid API Burn on Free Accounts:** Free (`₹0/mo`, up to `40` orders/mo + `5` soft grace) uses strictly `₹0` channels (Web Push, Email, manual `wa.me`). Meta WA Utility (`<=2,000/mo` Pro, `<=6,000/mo` Ultra) and Marketing (`200/mo` Ultra) enforced centrally via `assertEntitlement()`.
6. **Zero Cross-Vertical Compliance Leakage:** `FSSAI Basic` shows strictly for `bakery`; Boutique/Salon/Services dynamically show Craft Policy / HEMA Hygiene Pledge / optional B2B GSTIN (`SAC 998391`).

---

## 4. Vendor Auth, 24-Hour Verified Waitlist & Guided Onboarding Flow
Build the exact admission & activation flow designed on Canvas `11`:
1. **Existing Creator Sign-In (`/login`):** 1-tap **Google OAuth** (primary) or **`+91` WhatsApp OTP** (90-day HTTP-only session).
2. **New Creator Application (`/apply`):** Captures **Google Account** (email verification) + **`+91` WhatsApp Phone** + **Studio Name, Vertical, City, Platform (`IG/FB/YT`) & `@handle`** (`social_verifications`).
3. **Instant Waitlist Confirmation (`/waitlist/status`):** Immediately sends confirmation email via Resend + shows live `<24h` verification tracker + inline **"Private/New IG? Upload 3 Original Craft Photos"** fast-track edge recovery.
4. **Admin Backend Verification (`AD2 / AM03` within 24h):** Founder reviews social authenticity/EXIF/impersonation claims and taps **Approve** -> automatically dispatches **72-hour signed Magic Activation Link** simultaneously to **Gmail (Resend)** AND **Registered `+91` WhatsApp** (with `>72h` expired-link 1-tap resend).
5. **Post-Approval 4-Step Guided Onboarding (`/onboarding/*`):**
   - `Step 1/4`: Brand Logo (`Auto-WebP <=85KB`), confirmed `@handle`, WCAG AA (`>=4.5:1`) auto-contrast accent picker & studio tagline.
   - `Step 2/4`: Universal PAN + Bank (`Razorpay Route T+1`, `3/3` penny-drop cap) + conditional vertical documents.
   - `Step 3/4`: 4 vertical-tailored Studio Operations Questions (Daily/Slot capacity, `~3 km` privacy mask, `50%` split + `2.5%` buyer fee, AI receptionist + First-Review gift & `9 PM–9 AM` quiet hours).
   - `Step 4/4`: Storefront Live reveal, 1-tap Copy Bio Link, downloadable `4×4` Packaging QR PDF, Founding 15 Pure Gift activation (`3 Months Pro Free`, zero card).

---

## 5. Internal AI Microservices (`packages/ai-services/*` — "TheZeroApp Birdbrain")
Implement as **strictly isolated domain modules inside the monorepo** (NO Kubernetes!), adhering to **`85%` Deterministic TypeScript/SQL (`₹0`) + `15%` Stateless Zero-Retention LLM (`GPT-4o-mini` / `Gemini Flash-Lite`, `store: false`, `<2p/call`, ZERO PII ever sent to any LLM)**:
- **`MS-1` · Minimal Quote Triage & Slot Concierge:** Deterministic date/slot/cutoff check (`₹0`) + calm 2-line `EN/HI/TE` reply. **HARD BLOCK:** AI can NEVER quote `₹` prices or say *"Yes, I can make this"* — ONLY the creator confirms custom feasibility & price.
- **`MS-2` · Offer & Margin Guard Optimizer:** Detects slow weekday gaps & AOV lift opportunities, enforces `max_effective_discount_pct <= 10%` & `min_order_paise >= 1.25× AOV`; creator approves in 1 tap.
- **`MS-3` · Multi-Armed Bandit Nudge Scheduler (`₹0` LLM):** Thompson Sampling / Epsilon-Greedy bandit selecting optimal channel, send hour, and pre-approved copy arm under hard channel caps (`<=2` promo nudges/`14d`, strict `9 PM–9 AM IST` quiet hours).
- **`MS-4` · Studio Co-Pilot & Daily Ops Summarizer:** Morning 3-item priority card flagging unpaid balances before pickup, `FABRIC_PENDING > 48h`, `revisions_used == 2/2`, and expiring quotes.
- **`MS-5` · Review Sentiment & Recovery Drafter:** Auto-routes `<=3★` PIN-verified reviews into 2 calm, non-defensive reply drafts (human creator always edits/sends) + surfaces best `5★` photo review to pin.
- **`MS-6` · Churn & Streak-Risk Early Warning Engine (`₹0` SQL/Redis):** Scores at-risk creators (`14d` silent, honoring Vacation Freeze!) and lapsing buyers (`Day 25` salon refill / `Day 45` pre-90d-purge) to trigger ethical rescue flows.

---

## 6. Locked Visual Design System & 6 Zero-Damage UI Laws
- **Visual Tokens (`docs/design-system.md`):** Apple HIG Liquid Glass (`ultraThin` → `thick` with `prefers-reduced-transparency` fallback), Calm Surface `#F2F2F2`, Page BG `#F6F6F8`, Espresso Ink `#1C1E1F`, Core Pink `#FF3C75` / `#C81E56`, Soft Lilac `#D6AAFF` / `#6B35B8`, Blush `#FEEAFF`, Obsidian-to-Pink Aura gradients (`#0E0C12 -> #1D1024 -> #5A163D`), **`Manrope` strictly**, Phosphor SVGs (`0` OS emojis), `>=44pt` touch targets, `0/Z` squircle logo.
- **6 Zero-Damage Behavioral Laws (Enforce in Code & Tests):**
  1. Zero fake ticking countdown timers `>60s` (use calm holds & static dates).
  2. Pure gift framing for Founding 15 (`3 Months Pro Free`, zero card required) — never dark-pattern paywall traps.
  3. Max `2` promo nudges per buyer per `14 days`.
  4. Strict `9 PM – 9 AM IST` quiet hours enforced server-side in QStash/Bandit.
  5. Strict `90-day` DPDP auto-purge on `buyer_store_preferences` & `buyer_occasions` + `14-day` Redis chat TTL.
  6. `2-tap` Noble Edge `₹0` Vacation Freeze + 1-click CSV export (zero creator lock-in).

---

## 7. How We Will Work Together (Execution Rules)
1. **Start by reading the listed specs** and outputting a crisp **Phase 1 Build Plan (Weeks 1–6)** broken into shippable vertical slices:
   - **Slice 0:** Monorepo scaffold + `packages/ui` design tokens + `packages/db` Drizzle schema, RLS policies, GiST constraints & atomic RPCs + monitoring (`Sentry/PostHog/Health`).
   - **Slice 1:** 24h Waitlist Auth (`Google + +91 WA + Social ID`), Admin Verification (`AD2`), Dual Gmail/WA Magic Link & 4-Step Guided Onboarding (`LP-O1..O4`).
   - **Slice 2:** Polymorphic Buyer Storefront (`/@slug` + 4 live seeded pitch routes `/bakery`, `/boutique`, `/salon`, `/services`), Atomic Checkout, IG WebView `/payment/checking` resilience, Razorpay Route `T+1` split & Unlocked Private Address RPC.
   - **Slice 3:** Creator Studio Mobile/Desktop PWA (Prep/Craft/Timeline/Project Boards, SHA-256 Proof Upload w/ Web-Worker WebP compression, PIN Handover w/ Balance Hard-Lock, Revision Ledger & HD Vault).
   - **Slice 4:** Internal AI Microservices (`MS-1`–`MS-6`), Ephemeral Redis Chat (`14d` TTL), Post-Handover Review-to-Reward Hook (`+20m`), `90d` DPDP `pg_cron` Purge, and Staged SEO/GEO (`/llms.txt` + JSON-LD).
   - **Slice 5:** 12 Mandatory Pre-Pilot Live Smoke Tests (IG WebView ₹10 UPI, concurrent slot race, zero-leak RLS, balance hard-lock, Free-tier zero-WA verification).
2. Keep every PR/module cleanly unit-tested (`Vitest` for paise math, entitlements, cutoff & state machines; `Playwright` for mobile `390px` + desktop `1440px` E2E).
3. Whenever we need a fresh **Landing Page** concept later, we will design and approve it separately before implementing `(marketing)/page.tsx`.

**Now: read the workspace specs, verify all files exist, and present our detailed Sprint 1–6 Engineering & AI Services Execution Plan for my approval.**
```
