# TheZeroApp — Duolingo-Grade Gamification, Dynamic Offers, Success Metrics & Internal AI Microservices Blueprint (`v1.0`)

> **Document Status:** `Master Product Strategy, Behavioral Science & Engineering Parameter Spec (Pre-Design Sign-Off)`  
> **Product:** **TheZeroApp** (`thezeroapp.store/@yourhandle` · 4 Launch Verticals: `/bakery`, `/boutique`, `/salon`, `/services` + Hybrid)  
> **Design Philosophy:** **Quiet Luxury Gamification** — Duolingo's exact behavioral math (`CURR/NURR/RURR`, Loss Aversion, Streak Freezes, Endowed Progress, Quests, Multi-Armed Bandits, Birdbrain-style invisible AI) expressed strictly inside TheZeroApp's calm **Apple HIG Liquid Glass + Core Pink (`#FF3C75`) + Soft Lilac (`#D6AAFF`) + Obsidian Aura + `Manrope`** luxury aesthetic (zero childish mascots, zero spam, zero discount-devaluation).  
> **Companion Specs:** [THEZEROAPP_SYSTEM_ARCHITECTURE_TIERS_AND_PHASE1_PLAYBOOK.md](./THEZEROAPP_SYSTEM_ARCHITECTURE_TIERS_AND_PHASE1_PLAYBOOK.md) (`v3.0`) · [THEZEROAPP_V1_BRAND_IDENTITY_ONBOARDING_AND_ALL_VERTICAL_FLOWS.md](./THEZEROAPP_V1_BRAND_IDENTITY_ONBOARDING_AND_ALL_VERTICAL_FLOWS.md) · [BUSINESS_HOOKS.md](./BUSINESS_HOOKS.md) · [docs/design-system.md](./docs/design-system.md)

---

## 1. Executive Summary: Why "The Duolingo Way" Works — And What We Must NEVER Copy Blindly

Most startups fail at gamification because they copy **surface visuals** (cartoon badges, meaningless XP points, daily login popups) without copying **underlying behavioral physics**. Even Duolingo's *own* first gamification attempt (copying *Gardenscapes*' limited-moves counter) failed completely because it did not fit the user's real motivation.

Duolingo's historic turnaround (led by former CPO Jorge Mazal) succeeded because it fused **three disciplined pillars**:
1. **A Mathematical State-Based Growth Model (`CURR / NURR / RURR / SURR`):** Discovering that improving **Current User Retention Rate (`CURR`)** compounds far faster than chasing raw top-of-funnel signups.
2. **Psychology-Matched Mechanics:** Streaks + **Streak Freezes** (Kahneman & Tversky *loss aversion* without rage-quit burnout), **Endowed Progress & Micro-Quests** (clear next milestone), **Variable Celebration Rewards**, and **Healthy Cohort Recognition** (status without toxicity).
3. **"Protect the Channel" + Adaptive AI (`Multi-Armed Bandits` + `Birdbrain`):** Never increasing raw notification spam; instead letting lightweight ML/AI choose the **exact right message, timing, and difficulty** so users stay effortlessly in flow.

### The Golden Adaptation Law for TheZeroApp (Luxury Creator Commerce ≠ Daily Language Drills)
- **What we MUST NOT do:** Nobody buys a `₹1,650` Belgian truffle cake or a `₹14,500` Maggam bridal blouse every single morning. A "daily login streak" for buyers would feel desperate, noisy, and ruin a luxury creator's brand prestige.
- **What we DO instead:** Map every Duolingo mechanic onto **natural real-world Indian commerce cadences** across **BOTH sides of our network**:
  - **Buyer Side (Habit & Occasion Cadence):** `21-Day` Salon Glow Refill Streaks (w/ `7-day` Freeze), `3-Order` VIP Insider Stamp Cards (starting at `33%` endowed progress after Order #1!), Post-PIN Celebration Reward Unlocks (`CRUMB50 / ZARI150 / GLOW100 / MEERA2K`), Early-Access Drop Queues, and `T-7d` Occasion Memory (`90-day` DPDP auto-purge).
  - **Creator/Vendor Side (Operational Mastery & Zero-Commission Pride):** `OB01–OB10` Setup Quests, Live **"₹ Kept at 0% Commission"** Counter, Weekly Studio Momentum & Zero-Dispute Streaks (with **Vacation Freeze** so solo women creators never burn out!), `Verified Independent Studio` Trust Seal Ladder, and **Shareable Instagram Story Milestone Cards** (turning vendor pride into `₹0` CAC viral acquisition!).
  - **Internal AI Microservices (Our "Birdbrain"):** 6 lightweight, deterministic-first (`85%` `₹0` + `15%` `<1 paisa` zero-retention LLM) services running inside our modular monolith that remove 90% of vendor operational stress while keeping the **human creator 100% in control of pricing and custom feasibility**.

---

## 2. Deconstructing Duolingo's 8 Core Engines → Exact Mapping to TheZeroApp

| # | Duolingo Core Mechanic | Psychological Principle | How It Maps to **TheZeroApp Buyers** | How It Maps to **TheZeroApp Creators (Vendors)** | Hard Brand / Cost Guardrail |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Streaks** | Loss Aversion (`2×` stronger than gain) | **Cadence-Matched Streaks:**<br>• `/salon`: **21-Day Glow Streak** (refill on time)<br>• `/bakery`: **Weekend Drop / Celebration Streak**<br>• `/boutique`: **Festive Season Circle**<br>• `/services`: **Quarterly Brand Pulse** | **Studio Reliability Streak:** Consecutive weeks with `0` disputes, `100%` proof photos uploaded, and `<4h` quote response time | Buyer streaks use *natural* cadence (`21d–90d`), never daily login spam |
| **2** | **Streak Freeze & Repair** | Prevents catastrophic rage-quit after 1 miss | **7-Day Refill Grace Freeze** (Salon) + **1-Tap Reschedule Credit** (moves deposit cleanly inside cutoff without cash loss) | **Studio Vacation Freeze** (pausing store in Studio freezes streak cleanly — zero punishment for taking family/festival breaks!) | Max `2` freezes per quarter; protects mental health & studio warmth |
| **3** | **Quests & Progress Bars** | Endowed Progress & Goal-Gradient Effect (people speed up near finish) | **VIP Insider Stamp Card (`1/3 → 3/3`):** Order #1 immediately stamps `1/3` + unlocks `₹50–₹150` instant reward -> Order #3 unlocks **15-min Early-Access Drop Pass** | **Creator Launch & Mastery Quests:**<br>• Quest 1: Live `@handle` + `₹10` Test<br>• Quest 2: First `5` Verified Reviews<br>• Quest 3: `₹50,000` Kept at `0%` Cut | Always start progress bars with visible initial progress (`>= 20%`) |
| **4** | **Juicy Celebration & Variable Rewards** | Dopamine Reinforcement & Peak-End Rule | **Post-PIN Aura Confetti Unlock (`M30/CD8`):** Submitting an honest `1–5★` review triggers instant card flip -> Guaranteed Coupon + **Variable Surprise Perk** *(e.g. Free Bento / Free Nail Art Accent / Priority Revision)* | **Commission-Saved Celebration Card:** Every time a studio crosses `₹10k / ₹50k / ₹1L` GMV, Studio flashes *"You just saved ₹28,000 vs Swiggy/UC!"* + 1-tap **Share to IG Story** | Never gate rewards on `5★` only (honest `1–5★` reviews qualify — DPDP & trust compliant!) |
| **5** | **Leagues (Status Tiers)** | Social Proof & Belonging (without toxic rank anxiety) | **Studio VIP Circle Tiers:** `Member (1 order)` → `Regular (2 orders)` → `Inner Circle VIP (3+ orders)` — unlocks early drop window & priority custom dates | **Verified Trust Seal Ladder:** `Social Verified` → `Rising Studio (10+ PIN orders, 4.7★)` → **`Verified Solo Pro` (25+ PIN orders, 4.8★, 0 disputes)** displayed publicly on storefront | **NO public zero-sum leaderboards** pitting solo bakers against each other; purely personal mastery & verified trust seals |
| **6** | **Multi-Armed Bandit Notifications** | Optimal Timing + Forgetting Curve + **"Protect the Channel"** | AI Bandit picks best channel (`Push ₹0` / `Email ₹0` / `WA`), hour (`10 AM` vs `6 PM`), and copy angle (`Expiring Reward` vs `T-7d Birthday` vs `2 Slots Left`) | Smart digest batching: urgent `50%` quote & balance alerts push immediately; weekly ROI & offer tips bundle into 1 calm Monday 10 AM pulse | **Hard Channel Cap:** Max `2` promo nudges / buyer / 14 days; strict Quiet Hours `9 PM–9 AM IST`; zero WA burn on Free tier |
| **7** | **Birdbrain Adaptive AI** | Flow State (right challenge, zero overwhelm) | Auto-pre-fills saved dietary/size/allergy prefs & surfaces 1-tap `Reorder Favorite` or `Add ₹110 to unlock ₹50 off` dynamic cart nudge | **6 Internal AI Microservices** handle `<1p` stock triage, safe offer drafting, morning ops checklist, `<=3★` recovery reply drafts & churn alerts | `85%` deterministic `₹0` logic + `15%` zero-retention LLM (`store: false`, zero PII) |
| **8** | **CURR / NURR / RURR Growth Accounting** | Mathematical compounding on Current Active retention | Tracks `New Guest → Repeat Buyer → VIP Insider → At-Risk (45d) → Resurrected` per store | Tracks `New Studio → Current Active Studio (CURR) → At-Risk (14d silent) → Resurrected` across platform | All gamification features ship behind A/B flags measured strictly on retention & net margin |

---

## 3. Side A — Buyer Gamification & Dynamic Offer Architecture (All 4 Verticals)

Buyers should feel like **cherished insiders of an exclusive boutique studio**, never like coupon hunters on a discount marketplace. Every offer mechanic must **protect the creator's profit margin**!

### 3.1 The 5 Buyer Engagement Loops

1. **Loop 1 — Endowed First-Order Stamp & Instant Review Unlock (`Order #1 → #2` Bridge):**
   - Immediately upon 4-digit PIN handover (or HD Vault unlock on `/services`), at `T+20m`, buyer gets a calm celebration prompt (*"Rate in 10s to stamp Card #1/3 & unlock your Insider Perk"*).
   - Completing an honest `1–5★` review triggers:
     - **Visual Stamp (`1/3` filled)** on their Studio Insider Pass (goal-gradient pull toward Order #3!).
     - **Guaranteed Reward** (`CRUMB50` `₹50 OFF` on `₹600+` · `ZARI150` `₹150 OFF` on `₹3,000+` · `GLOW100` `₹100 OFF` on `₹1,200+` · `MEERA2K` `₹2,000 OFF` on `₹10,000+`) locked into `buyer_coupon_wallet` with `grandfathered_rules_json` and a visible `14-day` gentle countdown pill.
2. **Loop 2 — Smart Cart Threshold Meter (Dynamic Goal-Gradient Bar in Checkout Bag):**
   - Inside the bag drawer, if buyer's subtotal is `₹490` and minimum for `CRUMB50` is `₹600`, display a smooth pink-lilac progress bar (`82%` full): *"Add ₹110 more (e.g. Choco Cupcake ₹120) to auto-unlock ₹50 OFF!"*
   - Drives **+14%–22% Average Order Value (AOV)** without increasing vendor discount cost!
3. **Loop 3 — Vertical-Native Streak & VIP Early-Access Unlock (`Order #2 → #3+`):**
   - **`/salon` (21-Day Glow Streak):** Completing a nail/lash refill within `21–28 days` increments the buyer's **Glow Streak (`2×`, `3×`, `4×`)**, unlocking a free accent nail / brow tidy on Streak #3! Includes **1 automatic `7-day` Grace Freeze** so travel/illness never breaks momentum.
   - **`/bakery` & `/boutique` (3-Order Inner Circle Pass):** Reaching `3/3` stamps promotes the buyer to **Inner Circle VIP** -> unlocks **15-Minute Early Access** to limited Weekend Sourdough Drops / Festive Saree Drops before the public Instagram link opens (high status, **`₹0` margin cost** to the creator!).
   - **`/services` (Fast-Feedback & Retainer Track):** Approving milestone proofs within `24h` earns a *"Smooth Client"* badge + unlocks a **Priority Queue / 5% Quarterly Retainer Credit** on their next sprint.
4. **Loop 4 — Occasion & Celebration Memory (`90-Day` DPDP Auto-Purge):**
   - On the order success card (peak positive emotion!), offer a 1-tap optional card: *"Save this occasion? Get a gentle `T-7d` reminder before slots fill up."*
   - Stores *only* `MM-DD` + label (*"Rhea's Birthday"*) with a **strict `90-day` inactivity auto-purge** (unless renewed on opt-in), respecting India DPDP Act 2023 while beating Swiggy/Zomato to the next celebration.
5. **Loop 5 — Zero-Loss Reschedule Credit ("Commerce Streak Freeze"):**
   - When a buyer cancels inside the studio's cutoff window (`<24h` nails / `<72h` boutique / `<7d` bridal), instead of an angry hard rejection, offer a **1-Tap Reschedule Credit** valid for `30 days` (moves their deposit to an open slot once). Buyer avoids total loss; creator retains `100%` of cash!

### 3.2 Dynamic Offer Taxonomy & Margin-Protection Rules

| Offer Category | Exact Trigger | Default Reward Structure | Built-In Margin Guardrail | Available Tier |
| :--- | :--- | :--- | :--- | :---: |
| **1. Review-to-Repeat Hook** | First PIN-verified review (`1–5★`) | Flat `₹` off (`~6–8%` of AOV) · `14d` expiry | `min_order_paise >= 1.25 × AOV`; `1×` per `+91`; non-stackable | **Pro & Ultra** |
| **2. Cart Threshold Upsell** | Bag within `25%` of coupon/perk floor | Free low-COGS add-on (e.g., Candles / Topper / Accent Nail / 1 Extra Story Resize) | COGS `<= 3%` of cart value; increases AOV with near-zero cash burn | **Pro & Ultra** |
| **3. VIP Early-Access Drop** | `3/3` Insider Stamps (VIP Circle) | `15-min` private head-start on limited drops + priority custom calendar slot | **`₹0` discount cost!** Pure scarcity & status value | **Ultra** *(Pro: manual link)* |
| **4. Occasion / Refill Nudge** | `T-7d` Birthday/Anniversary or `T+21d` Nail Refill | `₹100 OFF` or Free Upgrade valid `10d` | Fires ONLY if opted-in + quiet hours respected + `last_active <= 90d` | **Pro (Push/Email)**<br>**Ultra (Auto WA)** |
| **5. Controlled Surprise Perk** *(Variable Reward)* | Every `3rd` verified order or streak milestone | Creator pre-approves 1 surprise micro-perk (`Free Bento / Tassel Upgrade / Mini Cuticle Oil / Priority Edit`) | **Strictly creator-capped** (e.g. max `10` perks/month) — AI never invents unauthorized freebies! | **Pro & Ultra** |
| **6. Day-45 Comeback Nudge** | Buyer inactive `45d` (before `90d` DPDP purge) | `₹75 OFF` comeback code valid `7d` | Triggers max `1×` per 90d cycle; auto-cancels if buyer already ordered | **Ultra** |

---

## 4. Side B — Creator (Vendor) Gamification & Operational Mastery Architecture

Solo creators abandon SaaS tools in Week 2 for two reasons: **(a) setup friction** and **(b) feeling alone managing daily ops**. We use Duolingo's mastery loop to turn studio operations into a **calm, deeply rewarding daily ritual** — without ever pressuring or burning out solo women founders.

### 4.1 The 5 Creator Engagement & Retention Loops

1. **Loop 1 — Endowed Story Onboarding Quests (`OB01 → First ₹10,000 Kept`):**
   - The moment a creator verifies their IG handle (`OB03a`), their **Studio Mastery Bar** opens already at **`25%` complete** (endowed progress!).
   - **4 Micro-Quests (5-Minute Wins):**
     - `Quest 1 (Launch):` Publish 1st offering or Custom Quote mode & copy bio link → unlocks **IG Story Launch Card**.
     - `Quest 2 (First Rupee):` Complete 1st live UPI order + PIN handover → unlocks **Live "₹ Saved vs Aggregators" Ticker**.
     - `Quest 3 (Social Proof):` Collect `5` PIN-verified reviews → unlocks **Google JSON-LD Star Snippet + Auto-Pin Best Quote**.
     - `Quest 4 (Momentum):` Hit `₹25,000` direct zero-commission revenue → unlocks **`Rising Studio` Badge** + shareable milestone card!
2. **Loop 2 — Live "₹ Kept at 0% Commission" Counter (Core Emotional Dopamine):**
   - Pinned permanently at the top of Creator Studio Overview (`VM / VD`):
     > **"₹41,280 kept in your bank this month · You saved ₹11,558 vs Swiggy/UC/Topmate!"**
   - Every time an order marks `HANDED_OVER`, a subtle animated counter ticks upward (`+₹495 saved on this order`). This constantly reminds the creator *why* `₹799/mo` Pro pays for itself `14×` over!
3. **Loop 3 — Studio Reliability Streak + Stress-Free Vacation Freeze:**
   - Tracks consecutive active weeks with **`100%` proof uploads + `0` unresolved disputes + `<4h` quote replies**.
   - **Critical Burnout Guard (Vacation Freeze):** Tapping *"Pause Studio (Festival / Family Break)"* automatically activates a **Streak Freeze** — preserving the creator's reliability streak while showing buyers a warm reopen date + Notify Me button!
4. **Loop 4 — Verified Independent Studio Trust Seal Ladder (Replaces Toxic Leaderboards):**
   - Instead of stressful rank tables, creators progress through **3 public buyer-facing Trust Seals** rendered right beside their `@handle`:
     - **Tier 1 · `Social Verified`:** Passed `OB03` IG/FB/YT verification.
     - **Tier 2 · `Rising Independent Studio`:** `10+` PIN-verified orders, `>= 4.7 ★`, `>= 80%` proof upload rate.
     - **Tier 3 · `Verified Solo Pro` (Gold/Aura Seal):** `25+` PIN-verified orders, `>= 4.8 ★`, `0` lost disputes, `>= 20%` repeat buyer rate — gives instant buyer conversion lift on Instagram bio clicks!
5. **Loop 5 — Shareable Milestone Celebration Cards (Built-In `₹0` CAC Viral Loop):**
   - At `10th order`, `50th verified 5★ review`, `₹50,000` / `₹1,00,000` saved at `0%`, or `Verified Solo Pro` unlock, Studio generates a **vertical `9:16` Liquid Glass Instagram Story Card** (branded with *their* logo + subtle `thezeroapp.store/@handle` footer).
   - Creators proudly post their milestone on IG Stories -> **both buyers AND fellow IG creators discover TheZeroApp organically at `₹0` ad spend!**

---

## 5. Internal AI Microservices Architecture ("TheZeroApp Birdbrain")

> **Architectural Discipline (Zero Infra Bloat):** Do **NOT** deploy 6 separate Kubernetes clusters! Implement all 6 AI Microservices as **strictly isolated domain modules (`packages/ai-services/*`)** invoked via serverless API routes, **Upstash QStash** async queues, and **Upstash Redis** fast state caches inside our unified Turborepo monolith.  
> **Cost & Privacy Rule:** **`85%` Deterministic TypeScript/SQL (`₹0.00`) + `15%` Stateless Zero-Retention LLM (`GPT-4o-mini` / `Gemini Flash-Lite` with `store: false`, `<₹0.01–₹0.025 / call`, ZERO PII — never send phone numbers, flat addresses, or full buyer names to any LLM!)**.

```text
                [ BUYER EVENTS ]                              [ CREATOR / STUDIO EVENTS ]
      (Brief, Bag, Checkout, PIN, Review)            (Morning Open, Quote, Proof, Pause, Offer)
                        │                                                 │
                        └───────────────────────┬─────────────────────────┘
                                                ▼
                      ┌───────────────────────────────────────────────────┐
                      │   EVENT BUS & POLICY GATE (Upstash QStash + RLS)  │
                      │   • Enforces Tier Entitlements (Free/Pro/Ultra)   │
                      │   • Enforces Quiet Hours (9PM–9AM IST) & WA Caps  │
                      │   • Strips ALL PII before any LLM call            │
                      └─────────────────────────┬─────────────────────────┘
                                                │
       ┌──────────────┬──────────────┬──────────┴──────────┬──────────────┬──────────────┐
       ▼              ▼              ▼                     ▼              ▼              ▼
  ┌─────────┐    ┌─────────┐    ┌─────────┐           ┌─────────┐    ┌─────────┐    ┌─────────┐
  │  MS-1   │    │  MS-2   │    │  MS-3   │           │  MS-4   │    │  MS-5   │    │  MS-6   │
  │ Quote   │    │ Offer & │    │ Bandit  │           │ Studio  │    │ Review  │    │ Churn & │
  │ Triage  │    │ Margin  │    │ Nudge   │           │ Ops     │    │ Recovery│    │ Streak  │
  │ Concier │    │ Guard   │    │ Engine  │           │ CoPilot │    │ Drafter │    │ Watch   │
  └────┬────┘    └────┬────┘    └────┬────┘           └────┬────┘    └────┬────┘    └────┬────┘
       │              │              │                     │              │              │
       └──────────────┴──────────────┴──────────┬──────────┴──────────────┴──────────────┘
                                                ▼
                      ┌───────────────────────────────────────────────────┐
                      │  STATE & TELEMETRY (Supabase PG + Redis + PostHog)│
                      │  • 14d Ephemeral Chat TTL · 90d Preference Purge  │
                      │  • Human-in-the-Loop Approval Gate (1-Tap UI)     │
                      │  • Real-Time Bandit Reward Feedback Loop          │
                      └───────────────────────────────────────────────────┘
```

### Detailed Blueprint of All 6 Internal AI Microservices

| Service ID & Name | Job for Vendor / Buyer | Deterministic (`85%` · `₹0`) vs. LLM (`15%` · `<2p`) | Human-in-the-Loop Safety Rule | Cost / 1,000 Runs | Tier Access |
| :--- | :--- | :--- | :--- | :---: | :---: |
| **`MS-1` · Minimal Quote Triage & Slot Concierge** | Instantly replies to incoming custom briefs (`Bakery / Boutique / Salon / Services`) with factual open dates/slots & lead-time rules | **Det:** Queries `capacity_caps`, `time_slot_locks`, `cutoff_hours`, `dietary/allergy rules`.<br>**LLM:** Formats a calm, warm 2-line minimal reply in `EN/HI/TE`. | **HARD BLOCK:** AI can NEVER quote `₹` prices or say *"Yes, I can make this!"* — **ONLY the creator** approves feasibility & sends the `50%` link. | **`₹9 – ₹22`** | Free: Det Template (`₹0`)<br>Pro/Ultra: Full AI |
| **`MS-2` · Offer & Margin Guard Optimizer** | Recommends 1-tap safe offers to fill slow weekdays, boost bag AOV, or revive `45d` silent buyers without hurting profit | **Det:** Calculates weekday occupancy gaps, buyer repeat intervals, and enforces **`effective_discount_pct <= max_margin_cap`** (default `<=10%`).<br>**LLM:** Generates crisp 1-line offer copy. | Creator clicks **`[Approve & Activate]`** in 1 tap; auto-blocks any offer violating `min_order_paise` or `max_monthly_budget_paise`. | **`₹6 – ₹15`** | Pro: Weekly Suggestions<br>Ultra: Auto-Segmented |
| **`MS-3` · Multi-Armed Bandit Nudge Scheduler** | Duolingo-style notification optimizer choosing optimal **Channel**, **Send Hour**, and **Message Arm** per user cohort | **Det:** Thompson Sampling / Epsilon-Greedy bandit updated nightly in Postgres/Redis + strict Quiet Hours & Frequency Cap filter.<br>**LLM:** Zero per-send LLM (uses pre-approved template arms!). | **Hard Channel Protection:** Max `2` promo nudges / buyer / `14d`; `0` WA calls on Free; auto-pauses if WA quality drops below `Green`. | **`₹0.00`** *(Pure Bandit Math!)* | Pro (Push/Email)<br>Ultra (Push/Email/WA) |
| **`MS-4` · Studio Co-Pilot & Daily Ops Summarizer** | Turns messy daily orders, quotes, fabric drops, salon buffers & revision counts into **1 calm morning 3-item priority card** | **Det:** Aggregates `Daily Prep Totals`, flags `balance_due > 0` before pickup, `FABRIC_PENDING > 48h`, `revisions_used == 2/2`, and `quote_expiring < 4h`.<br>**LLM:** Optional 1-sentence morning brief summary. | Purely advisory + 1-tap action chips (`Send Balance Link`, `Send Extra Revision Pack`); never mutates money/orders autonomously. | **`₹4 – ₹12`** | Free: Det Checklist (`₹0`)<br>Pro/Ultra: Full Co-Pilot |
| **`MS-5` · Review Sentiment & Recovery Drafter** | Protects studio rating by detecting `<=3★` reviews immediately, drafting an empathetic recovery reply, and picking the best `5★` quote to pin | **Det:** Star threshold router (`<=3★` -> Urgent Recovery; `5★ + photo` -> Pin Candidate) + keyword extractor (`sweetness`, `fit`, `timing`).<br>**LLM:** Drafts 2 calm, non-defensive reply options (with optional goodwill coupon). | **ONLY creator sends** the reply (1-tap Edit & Send) so tone stays 100% genuine and personal. | **`₹8 – ₹18`** | Pro & Ultra |
| **`MS-6` · Churn & Streak-Risk Early Warning Engine** | Predicts **At-Risk Creators** (`14d` zero orders / stalled onboarding) & **Lapsing Buyers** (`Day 25` salon refill miss / `Day 45` pre-purge) | **Det:** Rule + logistic risk score (`0.0–1.0`) from `days_since_last_event`, `streak_at_risk`, `unanswered_quotes`, `slot_utilization`.<br>**LLM:** Zero LLM needed (triggers pre-approved Freeze / Rescue flows). | Respects creator Vacation Mode (never nags paused studios!) and buyer opt-outs; cleans up strictly at Day 90 DPDP. | **`₹0.00`** *(SQL + Redis Cron)* | Platform-Wide (Admin + Studio) |

---

## 6. Complete Engineering Specification: Parameters (`X`, `P`, `S`) & Response Variables (`Y`)

Every gamification loop, offer engine, and AI microservice is governed by **four explicit variable classes** so Product, Design, and Engineering share one exact mathematical contract:
- **`X` — Input / Context Parameters:** Real-time signals read from user/store behavior.
- **`P` — Policy / Guardrail Parameters:** Configurable business, tier, margin, and DPDP hard limits.
- **`S` — Internal State Variables:** Persisted progression, streaks, bandit posteriors, and risk scores.
- **`Y` — Response / Output Variables:** Exact UI/API actions emitted AND measurable KPI outcomes logged to PostHog.

### 6.1 Master Parameter & Response Variable Ledger (All Engines)

#### A. Buyer Gamification & Dynamic Offer Engine

| Class | Parameter / Variable Name | Data Type & Range | Default / Formula | Exact Purpose & System Behavior |
| :---: | :--- | :--- | :--- | :--- |
| **`X`** | `buyer_vertical_archetype` | `enum('bakery','boutique','salon','services')` | From `stores.studio_archetype` | Selects cadence rules (`21d` salon vs `3-stamp` bakery/boutique vs `milestone` services) |
| **`X`** | `order_subtotal_paise` | `int >= 0` | Cart sum in integer paise | Drives Cart Threshold Meter & minimum-order eligibility |
| **`X`** | `completed_pin_orders_count` | `int >= 0` | Count of `HANDED_OVER` orders at store | Determines Insider Stamp (`0..3`) and VIP Tier (`Member / Regular / VIP`) |
| **`X`** | `days_since_last_order` | `int (0..90)` | `now() - last_order_at` | Triggers Refill Streak window (`21–28d`), Comeback (`45d`), or DPDP Purge (`90d`) |
| **`X`** | `days_to_saved_occasion` | `int \| null` | `occasion_mm_dd - today` | Triggers `T-7d` (custom lead time) and `T-2d` (preset) gentle reminders |
| **`X`** | `review_submitted_stars` | `int (1..5)` | Buyer rating on order | Unlocks review reward for *any* `1..5` honest rating; routes `<=3★` to `MS-5` |
| **`P`** | `min_order_multiplier` | `float (1.1..2.0)` | `1.25` (or explicit `min_order_paise`) | Prevents margin-negative micro-orders using flat coupons |
| **`P`** | `max_effective_discount_pct` | `float (0.03..0.15)` | `0.10` (`10%` hard cap) | Protects creator unit economics — blocks deep aggregator-style discounting |
| **`P`** | `reward_expiry_days` | `int (7..30)` | `14` days (Review) / `10` days (Occasion) | Creates gentle loss-aversion urgency without unfair 24h pressure |
| **`P`** | `streak_freeze_allowance` | `int (0..2)` | `1` freeze / quarter (Salon `7d` grace) | Prevents catastrophic streak loss on travel/illness |
| **`P`** | `dpdp_inactivity_ttl_days` | `int` | **`90` days (HARD LAW)** | Auto-deletes `buyer_store_preferences` & `buyer_occasions` at `03:00 AM IST` |
| **`S`** | `insider_stamp_progress` | `int (0..3)` | `completed_pin_orders_count % 3` | Renders `1/3`, `2/3`, `3/3` progress ring on Buyer Wallet & Celebration Card |
| **`S`** | `buyer_vip_tier` | `enum('member','regular','vip_insider')` | `1 -> member`, `2 -> regular`, `3+ -> vip_insider` | Unlocks `15m` Early-Access Drops & Priority Custom Dates |
| **`S`** | `active_cadence_streak` | `int >= 0` | Increments when rebooked within cadence + grace | Tracks consecutive refills/celebrations; displays flame/sparkle counter |
| **`S`** | `grandfathered_wallet_state` | `jsonb` | Locked `{code, value_paise, min_paise, expires_at}` | Guarantees unlocked buyer perks survive vendor pause/downgrade |
| **`Y`** | `cart_upsell_gap_paise` | `int >= 0` | `max(0, min_order_paise - subtotal_paise)` | **UI Output:** Renders progress bar *"Add ₹X more to unlock ₹Y OFF"* |
| **`Y`** | `emitted_offer_payload` | `jsonb \| null` | `{code, perk_type, expiry_countdown, auto_apply}` | **API Output:** Auto-applies best single non-stackable reward in bag |
| **`Y`** | `buyer_repeat_30d_rate` | `float (0..1)` | `%` buyers placing Order #2 within `30d` (`60d` Boutique) | **Primary KPI Response:** Target `>= 28%` Bakery/Salon, `>= 18%` Boutique/Services |
| **`Y`** | `review_completion_rate` | `float (0..1)` | `reviews_submitted / pin_handovers` | **KPI Response:** Target `>= 30%` (up from `~6%` industry baseline) |
| **`Y`** | `aov_lift_pct` | `float` | `(AOV_treatment - AOV_control) / AOV_control` | **KPI Response:** Target `+12%` to `+18%` from Cart Threshold Meter |

#### B. Creator (Vendor) Mastery & Retention Engine

| Class | Parameter / Variable Name | Data Type & Range | Default / Formula | Exact Purpose & System Behavior |
| :---: | :--- | :--- | :--- | :--- |
| **`X`** | `store_gmv_direct_paise` | `bigint >= 0` | Cumulative verified direct sales | Fuels live **"₹ Kept at 0% Commission"** ticker |
| **`X`** | `avg_quote_response_mins` | `int >= 0` | Median reply time on custom briefs | Drives Reliability Streak & `Verified Solo Pro` eligibility |
| **`X`** | `box_or_proof_upload_rate` | `float (0..1)` | `orders_with_verified_proof / total_orders` | Ensures dispute protection (`>= 80%` required for Seal) |
| **`X`** | `dispute_loss_count_90d` | `int >= 0` | Lost rulings in Admin Dispute Vault | Must be `0` for `Verified Solo Pro` Trust Seal |
| **`X`** | `is_vacation_paused` | `boolean` | Studio pause toggle (`stores.is_paused`) | Automatically engages **Studio Streak Freeze** (zero burnout!) |
| **`P`** | `benchmark_aggregator_cut` | `float` | `0.28` Bakery · `0.30` Salon · `0.15` Services · `0.22` Boutique | Transparent conservative baseline for *"₹ Saved vs Aggregators"* math |
| **`P`** | `pro_seal_thresholds` | `jsonb` | `{min_orders: 25, min_rating: 4.8, max_disputes: 0, min_repeat: 0.20}` | Strict cryptographic criteria for public `Verified Solo Pro` badge |
| **`S`** | `onboarding_quest_progress_pct` | `int (25..100)` | Starts `25%` after `OB03a` social verify | Endowed progress bar guiding creator to first ₹25k direct sales |
| **`S`** | `studio_reliability_streak_wks` | `int >= 0` | Consecutive compliant active weeks | Freezes cleanly during `is_vacation_paused = true` |
| **`S`** | `creator_lifecycle_bucket` | `enum('new','current','at_risk','dormant','resurrected')` | Duolingo state classifier (14d active window) | Drives `CURR / NURR / RURR` growth accounting & `MS-6` intervention |
| **`Y`** | `commission_saved_paise` | `bigint` | `round(store_gmv_direct_paise * benchmark_aggregator_cut) - saas_fee_paise` | **UI Output:** Live counter + shareable `9:16` IG Story Milestone Card |
| **`Y`** | `public_trust_seal_tier` | `enum('social_verified','rising_studio','verified_solo_pro')` | Evaluated nightly from `pro_seal_thresholds` | **Storefront Output:** Renders high-trust seal next to `@handle` |
| **`Y`** | `creator_curr_14d` | `float (0..1)` | `P(active in next 14d \| active in current 14d)` | **Platform North Star Lever:** Target `>= 85%` on Pro/Ultra creators |
| **`Y`** | `milestone_story_share_rate` | `float (0..1)` | `%` creators downloading/sharing `9:16` Milestone Card | **Viral KPI Response:** Target `>= 25%` -> drives `₹0` CAC organic signups |

#### C. Multi-Armed Bandit Nudge Engine (`MS-3`) & AI Microservices (`MS-1, MS-2, MS-4, MS-5, MS-6`)

| Class | Parameter / Variable Name | Data Type & Range | Default / Formula | Exact Purpose & System Behavior |
| :---: | :--- | :--- | :--- | :--- |
| **`X`** | `user_local_hour_ist` | `int (0..23)` | Current IST hour (`Asia/Kolkata`) | Input to Quiet Hours gate & optimal send-window arm |
| **`X`** | `channel_permissions` | `{push: bool, email: bool, wa_optin: bool}` | Buyer preferences + Store `plan_tier` | Restricts eligible arms (`wa` strictly disabled on `Free` tier!) |
| **`X`** | `store_wa_quota_remaining` | `int >= 0` | `plan_wa_cap - usage_meters.wa_sent` | Auto-falls back to `₹0` Push/Email when Pro/Ultra cap approaches `100%` |
| **`X`** | `nudge_arms[]` | `array<ArmID>` | e.g. `['arm_expiry_48h', 'arm_social_proof', 'arm_occasion_t7', 'arm_vip_drop']` | Pre-approved copy & timing templates (zero hallucinated outbound text!) |
| **`P`** | `quiet_hours_ist` | `[21, 9]` | `21:00 – 09:00 IST` (HARD BLOCK) | Zero notifications ever fire at night (protects Meta WA Green quality) |
| **`P`** | `max_promo_nudges_14d` | `int` | **`2` per buyer / 14 days** (Duolingo "Protect the Channel" Law) | Prevents Groupon-style fatigue & WhatsApp block reports |
| **`P`** | `bandit_exploration_epsilon` | `float (0.05..0.20)` | `0.10` (`10%` explore / `90%` exploit via Thompson Sampling `Beta(α, β)`) | Continuously learns best arm per vertical without wasting sends |
| **`P`** | `ai_llm_cost_cap_paise_per_call` | `int` | `<= 3` paise (`₹0.03`) · `max_output_tokens <= 120` | Guarantees `<1p–2.5p` unit economics even at 100k events/mo |
| **`P`** | `ai_pii_redaction_strict` | `boolean` | **`true` (Immutable)** | Regex + schema stripper removes phone, flat, email, PAN before LLM |
| **`S`** | `bandit_arm_posteriors` | `{alpha: float, beta: float}` | `alpha += reward`, `beta += (1 - reward)` per arm × vertical | Persisted in Redis/Postgres; updated at `T+24h` attribution window |
| **`S`** | `churn_risk_score` | `float (0.0..1.0)` | Weighted logistic score (`MS-6`) | Triggers Streak Freeze or gentle comeback nudge when `>= 0.65` |
| **`Y`** | `selected_nudge_decision` | `{send: bool, channel, arm_id, scheduled_ist}` | `argmax Beta(α, β)` filtered by `P` guardrails | **Action Output:** Queued into Upstash QStash delayed webhook |
| **`Y`** | `bandit_composite_reward` | `float (-1.0..+1.0)` | `+1.0` Ordered · `+0.3` Opened · `0.0` Ignored · **`-2.0` Opt-Out / WA Block** | **Learning Response:** Heavily penalizes spammy arms automatically! |
| **`Y`** | `ai_triage_acceptance_rate` | `float (0..1)` | `%` of `MS-1 / MS-5` drafts accepted by creator with `<=1` edit | **AI Quality KPI:** Target `>= 80%`; `0%` unauthorized price hallucinations |
| **`Y`** | `wa_quality_rating_guard` | `enum('GREEN','YELLOW','RED')` | Meta Graph API webhook health | **Kill-Switch Guardrail:** Instant auto-pause of marketing sends if `!= GREEN` |

### 6.2 Exact JSON Contract Example (`MS-1` Quote Triage + `MS-3` Bandit Response)

```json
// MS-1 Input (Sanitized — ZERO PII sent to LLM)
{
  "service": "ms1_quote_triage",
  "store_archetype": "salon",
  "requested_date": "2026-12-27",
  "requested_duration_min": 105,
  "deterministic_check": {
    "status": "REQUESTED_SLOT_FULL",
    "next_open_slots": ["2026-12-27T15:30+05:30", "2026-12-28T11:00+05:30"],
    "requires_hema_waiver": true
  },
  "language": "en"
}

// MS-1 Output (Response Variables — Strictly Blocked From Quoting ₹ Prices)
{
  "auto_reply_text": "Sat 12:30 PM is booked, but Sat 3:30 PM and Sun 11:00 AM are open for a 90m+15m session. Your nail inspo brief is with Nisha — she will confirm design feasibility and send your exact deposit link shortly.",
  "price_quoted": false,
  "feasibility_promised": false,
  "latency_ms": 420,
  "cost_paise": 0.9,
  "vendor_action_chips": ["Approve & Send ₹500 Deposit Link", "Propose Sun 11 AM", "Polite Decline"]
}
```

---

## 7. Duolingo-Style Retention Accounting & Master Success Metrics Dashboard

Just like Duolingo's Growth Model, we do **NOT** measure vanity metrics ("total signups", "total clicks"). Every sprint is evaluated against **one North Star Metric**, **4 Retention State Rates**, and **5 Hard Guardrails**.

### 7.1 North Star & Tier-1 Funnel Metrics

- **Platform North Star Metric:** **Weekly Verified Direct Handovers (`WVDH`)** — total PIN-verified or HD-Vault-unlocked bookings completed across active studios at `0%` commission. *(Captures buyer conversion, creator delivery reliability, and real GMV kept simultaneously!)*
- **Dual Retention Accounting (Duolingo `CURR / NURR / RURR / SURR` Adapted to Commerce):**

| Metric Code | Definition (Creator Side — `14-Day` Window) | Target Benchmark | Definition (Buyer Side — `45-Day` Window) | Target Benchmark |
| :---: | :--- | :---: | :--- | :---: |
| **`CURR`** *(Primary Multiplier)* | `%` of Current Active Studios (`>=1` order last 14d) remaining active next 14d | **`>= 85%`** | `%` of Repeat Buyers (`2+` orders) placing another order within 45d (or 28d Salon) | **`>= 42%`** |
| **`NURR`** | `%` of Newly Verified Studios (`OB03a`) completing their 1st real paid order within 14d | **`>= 60%`** | `%` of 1st-Time Buyers placing Order #2 within 30d (driven by Review Hook) | **`>= 28%`** |
| **`RURR`** | `%` of At-Risk Studios (`15–30d` silent) reactivated by `MS-6` staying active next 14d | **`>= 45%`** | `%` of Lapsing Buyers (`45d` nudge) returning & repeating within 45d | **`>= 22%`** |
| **`SURR`** | `%` of Dormant Studios (`>30d` silent) resurrected cleanly after Vacation/Pause | **`>= 20%`** | `%` of Pre-Purge Buyers (`Day 75` opt-in check) re-engaging before Day 90 | **`>= 12%`** |

### 7.2 Five Non-Negotiable Guardrail Metrics (Kill-Switches)

If ANY gamification experiment lifts engagement while hurting a guardrail below, the experiment **automatically fails and rolls back**:
1. **Creator Net Margin Guard:** Average creator net margin after discounts must remain **`>= 90%`** of list menu price (never let gamification train buyers to wait for discounts!).
2. **Meta WhatsApp Quality Rating:** Strictly **`GREEN`**; buyer opt-out / block rate must stay **`< 0.4%`** per 1,000 sends.
3. **AI Zero-Hallucination Guard:** **`0.00%`** unauthorized rupee prices or binding custom promises emitted by `MS-1`.
4. **Founder Unit Economics Guard:** Blended variable API cost (Meta WA + AI Microservices + R2) must stay **`<= ₹1.00 / order`** on Pro and **`<= ₹0.15 / order`** on Free.
5. **DPDP Compliance Guard:** **`100%`** of inactive behavioral preference rows (`>90d`) and expired chat threads (`>14d`) purged on schedule with zero audit drift.

---

## 8. Tier Segregation for Gamification & AI Microservices (`FREE` vs. `PRO` vs. `ULTRA`)

| Gamification / AI Feature | **FREE (`₹0/mo`)** | **PRO (`₹799/mo`)** | **ULTRA (`₹1,999/mo`)** |
| :--- | :---: | :---: | :---: |
| **Creator Onboarding Quests & `₹ Saved` Ticker** | Full (`₹0` compute) | Full + Shareable `9:16` IG Story Cards | Full + Custom Branded Milestone Cards |
| **Studio Reliability Streak + Vacation Freeze** | Full (`₹0` compute) | Full + `Verified Solo Pro` Seal | Full + Multi-Branch Seal |
| **Buyer Insider Stamp Card (`1/3 → 3/3`)** | View-only (`1` manual coupon) | Full Automated Stamp + Review Hook (`CRUMB50` etc.) + Cart Upsell Bar | Full + **VIP `15m` Early-Access Drops** + Controlled Surprise Perks |
| **Buyer Streaks (`21d` Glow / Occasion `T-7d`)** | Off | **Push + Email (`₹0` WA burn)** · Up to `3` Occasion Buckets | **Auto Meta WA + Push + Email** (`200` Mktg msgs/mo) · Unlimited Buckets + `Day 45` Win-Back |
| **`MS-1` Quote Triage & `MS-4` Ops Co-Pilot** | Deterministic `₹0` only | Full `<1p` Zero-Retention AI (`EN`) | Full AI + `EN / HI / TE` Bilingual Summarizer |
| **`MS-2` Offer Guard & `MS-5` Review Drafter** | Basic manual reply | Weekly Safe Offer Picks + `<=3★` Recovery Drafts + 1-Tap Pin | Auto-Segmented Cohort Offers + Unlimited Recovery & Testimonial Pins |
| **`MS-3` Bandit Nudge & `MS-6` Churn Watch** | `₹0` Push/Email transactional | Bandit-Optimized Push/Email | Full Multi-Channel Bandit (`Push + Email + WA`) |

---

## 9. Top 6 Controlled A/B Experiments to Run in Phase 1B (Duolingo Rigor)

| Exp ID | Hypothesis | Control vs. Treatment | Primary Metric (`Y`) | Guardrail Watched |
| :---: | :--- | :--- | :--- | :--- |
| **`EXP-01`** | Showing an endowed `1/3` Stamp Progress Ring on the `+20m` review prompt lifts reviews + repeat orders | Plain review prompt vs. **Endowed `1/3` Stamp + Aura Unlock Card** | `review_completion_rate` & `NURR (30d)` | Star rating honesty distribution (zero bias) |
| **`EXP-02`** | Showing the dynamic Cart Threshold Meter (`"Add ₹110 to unlock ₹50 OFF"`) lifts AOV without extra discount cost | Static coupon field vs. **Dynamic Progress Bar + 1-Tap Add-On Pill** | `aov_lift_pct` & checkout completion | Cart abandonment rate (`<=` control) |
| **`EXP-03`** | Giving Salon clients a `7-day` automatic Glow Streak Freeze cuts Day-35 churn vs. strict `21-day` reset | Strict `21d` streak vs. **`21d` Streak + `7d` Grace Freeze** | Salon `CURR (45d)` | Opt-out rate `< 0.4%` |
| **`EXP-04`** | Offering a `1-Tap 30d Reschedule Credit` inside cutoff recovers trust & keeps cash vs. hard no-refund wall | Hard policy shield vs. **Shield + 1-Tap Reschedule Credit** | Dispute rate & repeat rate | Creator calendar utilization |
| **`EXP-05`** | Sharing `9:16` *"₹50,000 Kept at 0% Commission"* Story Cards drives organic creator referrals | Static text KPI vs. **Celebration Modal + 1-Tap IG Story Export** | `milestone_story_share_rate` & organic `OB01` signups | Studio dismissal rate |
| **`EXP-06`** | Bandit-scheduled `T-7d` Occasion Nudges outperform fixed 10 AM blasts with fewer sends | Fixed `10 AM` broadcast vs. **`MS-3` Thompson Sampling Bandit** | Repeat conversion per `1,000` nudges | Meta WA Quality (`GREEN`) + `<=2` sends/14d |

---

## 10. Handoff Preview: Proposed UI Design Plan (WAITING FOR YOUR GO-AHEAD!)

> **No Brilliant screens have been touched yet.** Once you review this document and confirm, we will design a dedicated **`08 - Gamification, Offers & AI Microservices Studio`** canvas in Brilliant (`test-1`) using our locked Apple Liquid Glass + Core Pink/Lilac + Obsidian Aura + `Manrope` design system containing:

1. **Buyer Gamification & Offer UI (`Mobile 430×932` + `Desktop 1440×960`):**
   - **Studio Insider Pass & Stamp Wallet (`1/3 → 3/3` VIP Circle)** with `21-Day` Salon Glow Streak + `7-Day` Freeze badge and `90-Day` DPDP Privacy indicator.
   - **Dynamic Cart Threshold Upsell Bar** (*"Add ₹110 more to auto-unlock ₹50 OFF"*) + 1-Tap Add-On Suggestion.
   - **Post-PIN Tactile Aura Celebration & Variable Perk Unlock Sheet** + `1-Tap` Occasion Memory (`T-7d`) Opt-In Card.
   - **Zero-Loss Reschedule Credit Sheet** (Salon/Boutique inside-cutoff save).
2. **Creator Mastery & AI Co-Pilot UI (`Mobile 430×932` + `Desktop 1440×960`):**
   - **Studio Mastery Quests (`25% -> 100%`) + Live "₹ Kept at 0%" Ticker + Reliability Streak & Vacation Freeze Toggle**.
   - **Morning AI Co-Pilot Brief (`MS-4`) + 1-Tap Safe Offer Approval Card (`MS-2`) + `<=3★` Recovery Drafter (`MS-5`)**.
   - **Shareable `9:16` Instagram Story Milestone Card** (*"₹50,000 Kept at 0% Commission · Verified Solo Pro"*).
3. **Admin Growth & Bandit Telemetry Board (`Unified Admin Extension`):**
   - **Duolingo Retention Accounting Dashboard (`CURR / NURR / RURR / SURR`)**, **Bandit Arm Performance (`MS-3`)**, **AI `<1p` Cost & Zero-Hallucination Monitor**, and **Meta WA `GREEN` Channel Guardrail Kill-Switch**.
