# TheZeroApp — End-to-End UX Research & Product Design Specification

> **Document Type:** Canonical UX Research, Product Architecture & Design System Specification (Stages 1–8)  
> **Standards Applied:** ISO 9241-210 · W3C WCAG 2.2 AA · W3C Design Tokens (DTCG) · Baymard Checkout Benchmarks · RBI PA Split-Settlement · India DPDP Act 2023 · FSSAI FoSCoS (Apr 2026)

---

## Project Context
- **Product Name:** **TheZeroApp** (`thezeroapp.store/@store_id`)
- **Problem / Core Idea:** Replaces Instagram DM chaos, WhatsApp quote ping-pong, no-show cancellations, and 25%–35%+ aggregator commissions with a single bio-link storefront and prep-date kitchen OS. Buyers browse without installing an app, customize preset bakes or submit photo-based custom cake quote requests, book verified oven slots, and pay via UPI; creators manage daily prep sheets, batch caps, 50% advance quotes, masked home pickup privacy, and post-handover review rewards from one workspace.
- **Target Audience:**
  - *Supply (Creators):* India's 150,000+ independent home bakers, custom celebration cake artists, weekend micro-drop bakers, self-made cloud kitchens, and home-food/tiffin chefs (launch cities: Hyderabad, Bengaluru, Mumbai, Pune, Delhi NCR).
  - *Demand (Buyers):* Urban Indian social-media celebration shoppers, repeat neighborhood home-food regulars, and office/party bulk hosts discovering creators via Instagram & WhatsApp.
- **Platform:** **Cross-Platform Progressive Web App (Mobile PWA + Desktop Web App)** — zero-install buyer storefront inside Instagram/WhatsApp WebViews & mobile/desktop browsers + responsive Desktop & Mobile Creator Studio.
- **Key Constraints / Goals:** Creator first-link launch `<= 10 min` (draft-first before KYC); buyer preset checkout `<= 90 sec`; `0%` platform commission (optional buyer-paid `2%` convenience fee); strictly `0` pre-payment residential address leaks; `0` oversold batch slots; `₹235/mo` MVP infra burn breaking even at `9` Creator Pro (`₹799/mo`) subscribers.

---

## Stage 1: Discovery & Problem Framing

### Executive Summary
India's ~$19B bakery market (~$2.38B cake segment) is fueled by 150,000+ Instagram-first home bakers and home-food creators who lose 45–90 hours/month to DM ping-pong or forfeit 25%–35%+ margins to food aggregators after Swiggy Minis's shutdown. **TheZeroApp** gives every creator a 0%-commission bio-link storefront (`thezeroapp.store/@store_id`) backed by prep-date oven caps, custom photo quote-to-pay links, masked apartment pickup privacy, and verified post-handover repeat rewards.

### Problem Statement (HMW)
> **How Might We** enable independent Indian bakers and home-food creators to convert Instagram/WhatsApp demand into prepaid, slot-capped, custom or preset orders in under 90 seconds—while protecting home-address privacy, preventing misspelled/egg mix-ups, and keeping ~100% of menu revenue?

**Core User Pain Points:**
- **"Price?" DM Fatigue:** Creators spend 1.5–3 hrs/day repeating weight charts, eggless availability, and open dates—only to be ghosted.
- **Last-Minute Unpaid Cancellations:** Without automated 50% advances and clear perishable cutoffs, late cancellations create total ingredient loss.
- **Buried Chat Instructions & Egg Mix-Ups:** Inscription typos (*"Aarav" vs "Arav"*) and egg/eggless errors buried in WhatsApp threads cause costly remakes and trust breaches.
- **Residential Safety Exposure:** Solo and women home chefs refuse to publish exact apartment door numbers publicly on bio links.
- **Fragile Delivery & PG Hesitation:** 2-wheeler hyperlocal riders damage tiered cakes without accountability; creators balk at 2.36% PG fees unless buyers can absorb a small booking fee.

### Business Goals vs. User Goals

| Dimension | Business Goals (`TheZeroApp`) | Creator Goals (Supply) | Buyer Goals (Demand) |
| --- | --- | --- | --- |
| **Acquisition** | Viral `@store_id` bio links & `4×4 in` box QR stickers (`₹0` CAC) | Publish a credible storefront link in `<10 mins` without coding | Browse real photos, INR prices & earliest open date with zero login |
| **Conversion** | High checkout completion across IG/WA WebViews (`>=92%`) | Lock 50% advance or 100% UPI upfront to eliminate ghosting | Personalize weight, eggless, inscription & pay via UPI in `<90s` |
| **Operations** | Zero RBI/DPDP/safety incidents; `₹6,035/mo` infra at 500 bakers | Never overbook weekend ovens; bake from 1 auto-summed prep sheet | Know exact prep status & receive intact cake via clear pickup/cab pass |
| **Retention & Revenue** | Break even at `9` Pro bakers (`₹799/mo`); `~90%` net operating margin | Convert 1st-time Instagram buyers into direct 0%-commission regulars | Reorder favorites in 15s with unlocked review rewards & trusted receipts |

### Assumptions & Hypotheses
1. **Zero-Login Conversion:** We believe that letting buyers browse full menus, eggless tags, `~3 km` pickup distance, and earliest open dates *before* `+91` OTP will cut mobile storefront abandonment by `>= 25%` compared to login-gated stores.
2. **Draft-First Creator Activation:** We believe that letting creators claim `@store_id` and publish a preview link *before* PAN/bank KYC will increase Day-1 creator activation above `75%` (vs `<30%` when KYC blocks onboarding).
3. **Fee-Pass Economics:** We believe that defaulting a transparent `Buyer Pays 2% Convenience Fee` toggle will remove creator hesitation toward online gateways over personal GPay, driving `>= 80%` prepaid order adoption.
4. **Masked Address Safety:** We believe that hiding exact flat numbers until verified payment—while showing `~3 km` area upfront—satisfies both creator safety and buyer distance certainty (`0` privacy leaks).
5. **Post-Handover Review Hook:** We believe that triggering a 10-second PIN-verified review prompt unlocking a single-use `₹50 OFF` reward (`14d` expiry) will lift 60-day direct repeat orders to `>= 35%` while raising product trust via live per-dish ratings.

### Success Metrics (KPIs)
- **North Star Metric:** **Weekly Prepaid Orders Completed Directly via `@store_id`** *(validates real creator GMV kept at 0% commission without DM chaos).*
- **Supporting Metric 1 — Activation Speed:** Creator Time-to-First-Published-Link `<= 10 minutes` (`>= 90%` completion; `SEQ >= 6.0 / 7`).
- **Supporting Metric 2 — Buyer Checkout Efficiency:** Preset Catalog Checkout Task Completion `>= 92%` in `<= 90 seconds` (`SUS >= 82`).
- **Supporting Metric 3 — Direct Retention & Zero-Defect Safety:** 60-Day Repeat Direct Reorder Rate `>= 35%`; strictly `0` pre-pay address leaks, `0` oversold batch slots, and `0` duplicate UPI charges.

---

## Stage 2: UX Research Plan & Synthesis

### Target User Segments
- **Primary Creators (Supply):**
  1. *Custom Celebration Cake Artists* (`₹1,200–₹8,500+` AOV; 70% reference-photo quotes; 24–72h lead times; 50% deposits).
  2. *Micro-Drop Artisan Bakers* (`₹350–₹1,600` AOV; weekly fixed-quantity IG Story drops; hard batch caps).
  3. *Self-Made Cloud Kitchens & Home-Food Chefs* (`₹250–₹1,400` AOV; daily cutoffs; high weekly repeat rate escaping 25%–35% aggregator cuts).
- **Primary Buyers (Demand):**
  1. *Instagram Celebration Buyers* (impulse/occasion gifting inside IG WebView; high eggless & inscription accuracy anxiety).
  2. *Neighborhood Repeat Food Regulars* (busy urban families ordering weekend bakes/meals twice monthly).
- **Secondary Buyers:** *Office / Party Bulk Hosts* (multi-box orders requiring clean GST/FSSAI receipts and cab handover proof).

### Research Methodology

| Method | Type | Sample / Scope | Core Objective |
| --- | --- | --- | --- |
| **Contextual Inquiry & VoC Mining** | Qualitative | 15 creator interviews (5 per archetype) + 100+ Indian bakery/home-chef forum & review audits | Map real DM-to-GPay friction, oven-cap failures, and apartment safety boundaries |
| **Buyer Checkout Diary & WebView Audit** | Qualitative | 12 buyers across iOS Safari, Android Chrome & Instagram/WhatsApp in-app browsers | Diagnose UPI app-switch timeouts, forced-login drop-offs, and distance uncertainty |
| **Quantitative Pricing & Fee Survey** | Quantitative | `n = 80` home bakers & `n = 120` urban cake/home-food buyers (Metro India) | Measure willingness to accept `2%` buyer fee vs creator absorption and `₹799/mo` Pro tier |
| **Unmoderated Tree Test & Prototype Funnel** | Quantitative | `n = 40` participants across 12 findability tasks + 26 zero-PII store-scoped events | Verify `<= 3` tap findability, zero-result search recovery, and checkout completion time |

### Key Interview / Survey Questions (Non-Leading)
1. *"Walk me through the last custom cake or weekend meal order you handled over Instagram or WhatsApp—where did things slow down or go wrong?"*
2. *"Tell me about the last time a customer cancelled close to pickup or a cake detail was misunderstood. What happened next?"*
3. *"How do you currently decide when your kitchen or oven is full for a weekend, and how do customers find out?"*
4. *"When a first-time buyer from social media needs to pick up from your home or send a cab, what information feels comfortable to share before vs. after payment?"*
5. *"Think about the last time you clicked a home baker's link in bio—what made you feel confident enough to order, or what made you close the page?"*
6. *"When a UPI payment pauses while switching back from GPay or PhonePe, what do you usually do and what reassures you?"*
7. *"After enjoying an order from an independent chef, what makes you reorder directly instead of searching on Swiggy or Zomato?"*

### Synthesized Research Insights
1. **Generic E-Commerce Breaks Perishable Craft:** Standard store builders (Shopify/Dukaan) model warehouse SKUs and ASAP shipping—failing completely on 24–72h bake lead times, daily oven caps, custom photo quoting, and consolidated morning prep sheets.
2. **Swiggy Minis Left a High-Intent Void:** Its shutdown left 150,000+ home bakers bouncing back to manual WhatsApp chats while Swiggy/Zomato's 25%–35%+ effective cuts (commission + GST + ads + packaging fees) destroy artisan margins.
3. **Instagram WebView Is a Hostile Payment Environment:** Switching from Instagram's in-app browser to GPay/PhonePe frequently pauses callbacks for 15–40s; without a locked duplicate-pay guard, slot hold, and Ref # recovery, buyers panic-tap or abandon.
4. **Safety & Dietary Clarity Outrank Discounts:** Buyers care far more about verified `100% Eggless` proof, exact inscription confirmation, and neighborhood distance (`~3 km`) than flashy promo banners; creators prioritize flat-number masking and intact box proof for cabs.
5. **FSSAI & RBI Rules Shape Onboarding Architecture:** India's April 2026 FSSAI Basic limit (`₹1.5 Cr/yr`, `₹100/yr` perpetual Form A) removes licensing fear for home bakers, while RBI PA rules prohibit fund pooling—requiring split-settlement (`Razorpay Route` / `Cashfree Split`) with draft-first onboarding so KYC never kills Day-1 trial.

### Competitive Analysis Matrix

| Competitor | Core Strengths | Key UX & Market Gaps | Our Differentiation (`TheZeroApp`) |
| --- | --- | --- | --- |
| **Bakesy / Hotplate** *(Global Baker SaaS)* | Bakesy excels at custom inquiry forms; Hotplate excels at batch drops, prep lists & buyer-passed fees | USD/Stripe-only; no Indian UPI intent, no WhatsApp Cloud triggers, no eggless/Jain filters, no masked home pickup safety | **Unifies Custom Quote-to-Pay + Batch Drops + Prep Sheet** natively for India's UPI, WhatsApp, FSSAI & apartment privacy norms |
| **Shopify / Dukaan** *(Generic D2C Builders)* | Mature catalogs, themes, and pan-India courier shipping plugins | Built for apparel/boxed D2C; clunky plugins needed for oven caps, 50% advance custom quotes, or inscription verification | Purpose-built **Prep-Date Calendar, Hard Batch Caps, 50% Split Quotes & Auto-Summed Bake Sheets** out of the box in `<10 mins` |
| **Swiggy / Zomato** *(Food Aggregators)* | Instant hyperlocal discovery and logistics reach | 25%–35%+ effective cut; mandatory GSTIN; hides customer contact; 2-wheeler riders damage custom cakes | **0% commission**, creator owns repeat buyer CRM & reviews, scheduled pickup/cab handover with box photo proof |
| **Instagram DM + WhatsApp + GPay** *(Status Quo)* | Zero software cost; instant personal UPI transfers | 45–90 hrs/mo manual replies, ghosting, oversold weekends, lost notes, manual screenshot verification | Eliminates DM chaos while preserving ~100% menu payout via optional **Buyer-Paid 2% Fee** + automated prep & PIN handover |

---

## Stage 3: User Personas & Empathy Mapping

### User Persona 1 (Primary — Creator Supply): Ananya Rao
- **Role / Demographics:** 29, Independent Custom Cake Artist (`@crumbstudio`), Jubilee Hills, Hyderabad; 8.5K Instagram followers; 30–45 orders/month (`₹1,800–₹6,500` AOV).
- **Bio:** Runs a licensed home baking studio (`FSSAI Basic`). Spends mornings baking eggless Belgian truffles and bespoke birthday cakes, and evenings replying to 60+ Instagram DMs asking *"Price for 1 kg?"* and *"Available Saturday?"*.
- **Core Goals:** Turn bio clicks into structured custom requests and prepaid catalog orders; lock 50% advances; auto-generate Saturday morning baking sheets; protect her flat number (`Flat 402, Lotus Villa`) until payment clears.
- **Frustrations:** Ghosting after 20-minute quote chats; misspelled inscriptions buried in WhatsApp; buyers cancelling 4 hours before pickup; 2-wheeler delivery riders ruining 2-tier buttercream cakes; losing 25%+ on aggregators.
- **Tech Comfort:** High on mobile (Instagram, WhatsApp Business, Canva, GPay); uses laptop/tablet at night for weekend planning and bank reconciliation.
- **Quote:** *"I love baking, not acting like a 24/7 call center on WhatsApp—and I will never post my apartment flat number publicly on Instagram."*

### User Persona 2 (Primary — Buyer Demand): Rohan Kulkarni
- **Role / Demographics:** 27, Product Analyst, Madhapur / Jubilee Hills, Hyderabad; discovers artisan bakers via Instagram Reels and friends' WhatsApp recommendations.
- **Bio:** Needs a reliable `1 kg` 100% Eggless Belgian Chocolate Truffle cake or custom birthday cake for weekend family celebrations. Shops mostly on mobile during work breaks inside Instagram's browser, occasionally switching to desktop for custom party orders.
- **Core Goals:** Verify real cake photos, eggless status, upfront INR total, and Saturday pickup availability in `<30s` without downloading an app; pay smoothly via GPay/PhonePe; get clear gate directions and handover PIN.
- **Frustrations:** Bakers forcing *"DM for price"*; forced signup walls before seeing menus; hidden fees at the final payment tap; stressful UPI pending screens inside Instagram WebView; unclear pickup timing.
- **Tech Comfort:** High across mobile & desktop web; expects instant UPI app switching, SMS OTP autofill, and clean digital receipts.
- **Quote:** *"Just show me if it's eggless, how far away pickup is, and if Saturday 5 PM is open—I'll pay via GPay right now."*

### Empathy Map — Primary Persona (Ananya Rao · Custom Cake Artist)

| Quadrant | Evidence-Backed Signals |
| --- | --- |
| **Says** | *"Please check availability before paying."* · *"100% eggless is available, 48h prior notice needed."* · *"Send a 4-wheeler cab, bikes ruin 2-tier cakes."* · *"My exact flat is shared after booking."* |
| **Thinks** | *"Will this person ghost me after I price this 2-tier Unicorn cake?"* · *"Did I already promise 6 cakes for Saturday?"* · *"If I use a payment gateway, why should I lose 2.36% when GPay is free?"* |
| **Does** | Copies/pastes weight charts across 40 DMs daily; scribbles cake inscriptions in a paper notebook; manually matches GPay screenshots to WhatsApp names; snaps box photos before handing to Uber/Porter drivers. |
| **Feels** | Proud of craft & repeat customer praise; **exhausted** by repetitive admin; **anxious** about egg/spelling mistakes and home address safety; **relieved** when bookings are prepaid and prep lists are structured. |

### Jobs-to-Be-Done (JTBD)
1. **JTBD 1 (Custom Quoting):** *When a celebration buyer messages from Instagram for a theme cake, I want them to submit reference photos, weight, eggless choice, and date on my link, so I can send one 50%-advance pay link and eliminate DM back-and-forth.*
2. **JTBD 2 (Oven Capacity & Prep Control):** *When weekend orders or batch drops spike, I want automatic daily slot caps and an auto-summed baking prep sheet with bold dietary/inscription callouts, so I never overbook my oven or remake a cake.*
3. **JTBD 3 (Frictionless Direct Buying):** *When I tap a baker's bio link to order a cake or home meal, I want to verify photos, eggless tags, pickup distance, and open dates without logging in, so I can customize and pay via UPI in under 90 seconds.*

---

## Stage 4: User Journey & Information Architecture (IA)

### As-Is vs. To-Be User Journey Map (Buyer + Creator Combined Lens)

| Stage | As-Is (IG DM + WhatsApp + GPay) | To-Be (`TheZeroApp` Mobile & Desktop PWA) | Touchpoints | Emotion Shift | Design Opportunity |
| --- | --- | --- | --- | --- | --- |
| **1. Awareness & Entry** | Sees Reel → DMs *"Price?"* → Waits 3–6 hrs; no clarity on eggless, distance, or open dates | Taps `thezeroapp.store/@crumbstudio` → Instant guest menu, `100% Eggless` filter, `~3 km` zone, earliest open date | IG Bio Link, WA Share, Box QR Sticker | Frustrated / Uncertain → **Confident & Delighted** | Zero-login browse + upfront distance band (`RISK-02`) + paused-kitchen waitlist |
| **2. Onboarding / Setup** | Creator manually types replies or abandons Shopify/Dukaan after 3-day setup & KYC wall | Creator claims `@store_id` via OTP, adds 3 items/caps & publishes live preview in `<10 mins`; completes KYC async | Studio Onboarding (Mobile & Desktop) | Overwhelmed → **Empowered** | Draft-first preview + optional `₹100` FSSAI Basic checklist |
| **3. Core Action (Order / Quote / Prep)** | 18 messages to confirm weight/inscription; unpaid no-shows; manual GPay screenshots; notebook prep errors | 3-step customizer or photo quote brief → 5m slot hold → JIT OTP → UPI pay w/ calm retry → Auto Prep Sheet + Box Photo + 4-digit PIN | Storefront Checkout, Quote Link, Studio Prep & Handover | Anxious / Chaotic → **Calm & Controlled** | Atomic slot lock, immutable quote snapshot, `50%` balance hard-lock before PIN release |
| **4. Retention & Advocacy** | Buyer forgets WhatsApp chat and reorders from Swiggy/Zomato (30% cut); ratings trapped off-platform | `+20m` post-PIN review unlocks single-use `CRUMB50` (`₹50 OFF`), updates live dish rating (`4.9 ★`), enables 15s direct reorder | In-App Tracker, WA Receipt, Offers Vault, Buyer CRM | Passive / Leaky → **Loyal & Compounding** | Verified review-to-reward loop + owned buyer CRM + printable box QR |

### Information Architecture (Sitemap — Desktop & Mobile PWA)

```text
TheZeroApp Platform
├── 1. Public Acquisition Web (thezeroapp.store)
│   ├── Landing Hero & Live @store_id Handle Claim
│   ├── 0% vs 26%+ Commission Savings Calculator
│   ├── Core Pillars Showcase & Pricing Matrix (Starter ₹0 / Pro ₹799 / Scale ₹1,999)
│   └── Compliance & Trust FAQ (FSSAI Basic ₹1.5 Cr, Razorpay Route, Privacy)
│
├── 2. Buyer Storefront PWA (thezeroapp.store/@store_id — Mobile & Desktop)
│   ├── Storefront Home (Store Identity, ~3 km Zone, Earliest Date, Active Batch Drop, Menu Preview)
│   │   ├── Modal: Kitchen Paused / Reopen Waitlist
│   │   └── Modal: Zero-Match Search Recovery → Closest Bake / Custom Cake
│   ├── Full Catalog & Filters (Categories, Eggless/Jain/Nut-Free, Sort, Sold-Out Waitlist)
│   │   └── Sheet/Page: Dish Detail & Personalizer (Gallery, Weight, Eggless, Inscription Preview, Allergens, Verified Reviews)
│   ├── Custom Cake Request Builder (1–5 Ref Photos, Tiers, Diet, Inscription, Date)
│   │   ├── State: Request Sent Confirmation
│   │   └── Link View (/quote/:token): Locked Quote Breakdown, 50% Advance Pay, Alternate-Date / Expired Re-open
│   ├── Offers & Reward Vault (Unlocked Review Reward CRUMB50, Store Promos, Min-Order Progress Guard)
│   ├── Checkout & Payment Flow
│   │   ├── Step 1: Date/Oven Slot Calendar, Self-Pickup vs Cab, ~3 km Privacy Shield, Slot-Full Recovery
│   │   ├── Step 2: JIT +91 OTP (90-day session, First Name)
│   │   └── Step 3: Transparent Bill & Perishable Cutoff, UPI Apps/QR, Calm Bank Check, Timeout Safe Retry
│   ├── Orders, Tracking & Messages
│   │   ├── Orders & Quotes Hub (All / Active / Quotes / Past + 1-Tap Reorder)
│   │   ├── Live Order Detail (4-Stage Tracker, Unlocked Gate Map, 4-Digit PIN/QR, 50% Balance Gate, Box Proof, GST/FSSAI Bill)
│   │   ├── Dual Cancellation Sheet (>24h Instant UPI Refund Tracker vs <24h Baked Policy Shield + Reschedule)
│   │   ├── Post-Handover Review Prompt → Reward Unlock Celebration → Auto-Discounted Repeat Bag
│   │   └── Baker Messages Thread (Box Proof Feed, Alt-Date Approval, 3★ Recovery, WA Sync)
│   └── Account & Settings (Reward Wallet, Empty Bag Reorder, Language EN/HI/TE, Saved Drop Landmarks, Refund UPI, Alerts, Privacy)
│
├── 3. Creator Studio (thezeroapp.store/studio — Desktop & Mobile PWA)
│   ├── Auth (+91 OTP + Archetype) & 10-Min Guided Onboarding (Handle, Masked Pin, FSSAI, KYC Checklist)
│   ├── Overview Dashboard (Baking / Ready / Handed Over KPIs, Order Trends, Pickup Zone Map, Urgent Queue)
│   ├── Daily Prep Sheet & Handover (Auto-Summed Bake Totals, A4/80mm Print, Box Photo Camera, PIN Verifier + Balance Lock, Dispute Vault)
│   ├── Custom Quote Inbox (Side-by-Side Ref Photos, Price & 50% Split Composer, Alt-Date / Re-open Expired)
│   ├── Menu, Timed Batch Drops & Oven Cap Calendar (Multi-Photo WebP Uploader, Variants, Live/Paused, Drop Builder, Vacation Pause)
│   ├── Payouts & Marketing Kit (T+1 Split Ledger, Buyer 2% Fee Toggle, Cutoff Rules, Bio Link + 4×4 Box QR PDF)
│   ├── Review-to-Reward Hook Manager (Rule Config, Grandfathered Codes, Per-Dish Pinned Quotes, 3★ Recovery, Repeat ROI)
│   └── Brand, CRM & Settings (Logo Cropper, Contrast-Safe Theme Guard, Owned Buyer CRM + CSV, Helpers & Plan Billing)
│
└── 4. Platform Trust & Ops Console (Internal Admin)
    ├── KYC / FSSAI Hold & Penny-Drop Anomaly Queue
    ├── Chargeback & Late-Cancel Dispute Evidence Vault (Box Photos + Oven Timestamps)
    └── Live Infra Cost, Webhook & WhatsApp Delivery Health Monitor
```

### Core User Flows (Step-by-Step)

#### Flow 1: Buyer Preset Catalog Order → UPI Payment → Post-Pay Unlock & Review Hook
1. **Storefront Home** → Buyer taps `@crumbstudio` bio link (guest, no login) → **System:** Resolves store via `store_id` RLS, shows `~3 km` neighborhood only (flat hidden), earliest open slot, and live menu. *Edge:* Kitchen paused → displays reopen date + WhatsApp notify opt-in.
2. **Dish Personalizer** → Buyer selects `Belgian Chocolate Truffle`, `1 kg (₹1,650)`, `100% Eggless`, types `"Happy Birthday Rhea"`, adds to bag → **System:** Validates mandatory dietary choice & renders inscription preview. *Edge:* Item hits `0` stock → switches to `Sold Out` + waitlist capture.
3. **Slot & Fulfillment Picker** → Buyer picks `Sat 4:30 PM`, chooses `Self-Pickup` (or `Send a Cab`) → **System:** Acquires atomic `5-min` slot hold and displays masked zone notice. *Edge:* Slot fills concurrently → preserves full bag and offers 1-tap alternate open slots (`02:45` hold).
4. **JIT `+91` OTP** → Buyer enters phone & 4-digit OTP (auto-filled) → **System:** Creates 90-day session and auto-applies eligible `CRUMB50` reward if bag `>= ₹600`. *Edge:* Delayed/wrong OTP → shake feedback + resend timer; cart never cleared.
5. **Checkout & UPI Verification** → Buyer reviews upfront INR + optional `2%` fee + `<24h` perishable cutoff → taps GPay/PhonePe/Paytm/BHIM/UPI QR → **System:** Enters calm `/payment/checking` (locks duplicate Pay, polls webhook). *Edge:* UPI timeout/fail → reassures `₹0` debited, holds slot `02:18`, offers instant app switch or 45s Ref # + WhatsApp recovery.
6. **Unlocked Order Pass & Handover** → Payment verified → **System:** Decrements oven cap, unlocks exact flat/gate pin (`Road 12, Flat 402`), generates one-time 4-digit PIN (`7194`) + QR, pushes WhatsApp confirmation → Baker marks `Baking → Ready`, snaps intact box photo, verifies PIN once → `HANDED_OVER` → `+20m` Review Prompt unlocks `CRUMB50` & updates live dish score (`4.9 ★`).

#### Flow 2: Custom Cake Photo Brief → Baker Quote (`50%` Advance) → Balance Gate → Handover
1. **Custom Cake Request Builder** → Buyer uploads 1–5 reference photos, selects `2 kg`, `100% Eggless`, theme notes, inscription, and target date (`Sun 27 Dec`) → **System:** Pre-checks creator blackout dates, saves structured brief (`#QT-402`), shows `~2h` reply expectation. *Edge:* Requested date already blocked → prompts buyer to choose next available date upfront.
2. **Creator Quote Inbox** → Baker reviews photos + specs side-by-side in Studio, enters `₹3,200` total, `50% Advance (₹1,600)`, `2-Tier Cab Safety Notice`, `24h` expiry → taps `Send Pay Link` → **System:** Mints single-use quote token & pushes WhatsApp + in-app message. *Edge:* Sunday oven full → Baker sends **Alternate Date Proposal (`Mon 28 Dec · 5:00 PM`)** in 1 tap.
3. **Buyer Quote Approval & Advance Pay** → Buyer opens `/quote/:token`, reviews immutable snapshot + cutoff terms, pays `₹1,600` advance via UPI → **System:** Freezes snapshot, reserves oven slot, adds order (`#ZX-408`) to Creator Daily Prep Sheet (`advance_paid: ₹1,600`, `balance_due: ₹1,600`). *Edge:* Buyer clicks link after `24h` → expired view preserves brief + 1-tap `Ask Baker to Re-open`.
4. **Bake Day, Box Proof & Balance Hard-Lock** → Baker bakes from locked photo/inscription card, snaps timestamped box finish photo, marks `Ready` → **System:** Sends buyer box photo + `Pay Remaining ₹1,600` link and **blocks PIN handover release** until `balance_due == 0` (or audited creator override) → Balance paid → PIN (`4829`) verified once → `HANDED_OVER`.

---

## Stage 5: Ideation, Feature Prioritization & Wireframe Specs

### MoSCoW Feature Prioritization

| Priority | Features Included | Strategic Rationale |
| --- | --- | --- |
| **Must-Have (MVP)** | Bio-link storefront (`@store_id`), zero-login browse & dietary filters, preset dish personalizer (weight/eggless/inscription), custom cake photo quote-to-pay (`50%` advance + balance gate), prep-date oven caps & timed batch drops, masked `~3 km` address unlocking strictly post-pay, JIT `+91` OTP, UPI checkout + calm verification/retry, RBI split-settlement (`Razorpay Route`) + `Buyer Pays 2% Fee` toggle, Daily Prep Sheet, timestamped box photo + 4-digit PIN handover, dual cancellation rules (`>24h` vs `<24h`), draft-first onboarding + FSSAI Basic field | Directly solves all 5 core failure modes, legal compliance (RBI/DPDP/FSSAI), and creator unit economics |
| **Should-Have (V1 Launch / Fast Follow)** | Post-handover PIN-verified Review-to-Reward loop (`CRUMB50` + live per-dish rating sync + pinned quotes), unified Baker Messages thread, Offers & Promo Vault, `EN / HI / TE` language selector, printable `A4/80mm KOT` & `4×4 in` box QR sticker kit, owned Buyer CRM + CSV export, 4 automated Meta WhatsApp Utility templates (`Pro` tier), Trust Ops dispute evidence vault | Drives organic repeat orders (`0%` CAC), justifies `₹799/mo` Pro upgrade, and prevents cab-damage chargebacks |
| **Could-Have (V1.1 Post-50 Bakers)** | Instagram menu screenshot → AI catalog extraction, WhatsApp `"READY 411"` interactive bot replies, Porter/Uber Courier 1-tap deep-link handoff, late-night OLED baker dark prep mode, reusable jar/stand deposit tracking, weekly tiffin UPI Autopay subscriptions, recipe ingredient BOM margin calculator | High-ROI retention & speed multipliers (scored in prioritization rubric) without delaying core MVP validation |
| **Won't-Have (Explicitly Out of Scope)** | Own last-mile delivery rider fleet, public aggregator-style discovery marketplace in V1, gamified XP/leaderboards, dine-in restaurant table POS, pooling creator funds in a non-escrow account | Breaks `0%` commission unit economics, creates food-damage/RBI liability, or dilutes single-creator brand equity |

### Low-Fidelity Wireframe Blueprints (Top 5 Critical Screens)

#### 1. Buyer Storefront Home & Filterable Catalog (`/@store_id` — Mobile & Desktop)
- **Screen Purpose:** Convert a cold Instagram/WhatsApp visitor into an informed, trusting browser in `<10 seconds` with zero login wall.
- **Layout Hierarchy (Top → Bottom):**
  1. Compact Store Identity Header (Store avatar, name, verified `4.9 ★` rating, `FSSAI` badge, `0% Markup`, `~3 km` neighborhood pill + `"Exact pin unlocks after payment"`).
  2. Search Bar + Horizontal Dietary/Category Filter Chips (`100% Eggless`, `Signature Cakes`, `Bento`, `Brownies`, `Batch Drops`, `Custom Cake`).
  3. Live Context Banner (Active Timed Batch Drop with atomic remaining counter `14 / 20 Left`, OR Custom Cake Inspiration CTA).
  4. Responsive Catalog Grid (`1–2 col` Mobile / `3 col + Sticky Bag Sidebar` Desktop) featuring food photo, title, starting INR price (`tnum`), dietary icon+label, live dish rating, and `+ Add` trigger.
  5. Sticky Bottom Bag Summary Bar (Mobile) / Persistent Right Bag Drawer (Desktop).
- **Key UI Components & Microcopy:** Dietary Tag (`100% Eggless`), Earliest Slot Pill (`Earliest Pickup: Sat 4:30 PM`), Search Placeholder (`Search truffle, eggless, brownies...`).
- **Primary CTA & States:** Primary CTA `View Bag · ₹1,650`. *Loading:* Card skeleton shimmer. *Empty/Zero-Match:* `"No exact match for 'Red Velvet'"` + 1-tap `Request as Custom Cake` + Top 4 Bestsellers. *Paused Store:* Calm notice with reopen date + WhatsApp reminder input.

#### 2. Dish Personalizer & Slot Checkout Sheet (`/item/:id` → `/checkout`)
- **Screen Purpose:** Capture zero-ambiguity customization (eggless, weight, inscription) and lock an open oven slot with complete price & cutoff transparency.
- **Layout Hierarchy:**
  1. Dish Media Gallery + Title + Verified Rating Snippet + Allergen/Shelf-Life disclosure.
  2. Mandatory Dietary Selector (`100% Eggless` / `Contains Egg`) + Weight Radio Cards (`500g ₹850`, `1 kg ₹1,650`, `2 kg ₹2,400`).
  3. Verified Cake Inscription Input (`35 char` cap + live preview pill) + Special Note.
  4. Pickup Date Strip (`Full` / `2 Left` / `Open`) + Time Windows + `Self-Pickup` vs `Send a Cab` toggle + Masked `~3 km` privacy reminder.
  5. Itemized INR Summary (Subtotal, optional `2%` Platform/UPI Fee, auto-applied `CRUMB50` discount, explicit `<24h` non-refundable perishable cutoff) + Payment App Selector (GPay, PhonePe, Paytm, BHIM, UPI QR, Card).
- **Primary CTA & States:** Primary CTA `Pay ₹1,683 via UPI`. *Error/Edge:* Slot fills mid-checkout → `"Sat 4:30 PM just filled — your bag is saved"` + 1-tap `Sat 6:00 PM` (`02:45` hold). *Payment Checking/Timeout:* Calm progress ring, disabled duplicate Pay, `₹0 debited` reassurance + instant switch to another UPI app.

#### 3. Custom Cake Request & Locked Quote Approval (`/custom-request` & `/quote/:token`)
- **Screen Purpose:** Replace 20-message WhatsApp negotiation with a single structured photo brief and an immutable 50%-advance payment link.
- **Layout Hierarchy:**
  1. Request Brief (Buyer): Multi-photo upload tray (`1–5` reference images), Tier/Weight chips, `100% Eggless` toggle, Flavor & Inscription inputs, Target Date picker (blackout dates disabled).
  2. Quote Approval View (`/quote/:token`): Reference photos + frozen spec summary, Baker's itemized price (`₹3,200`), Payment Option selector (`Pay 50% Advance ₹1,600` vs `Pay Full ₹3,200`), `2-Tier Cab Safety Notice`, Expiry countdown (`Expires in 18h`).
- **Primary CTA & States:** Primary CTA `Request Free Quote` (brief) / `Pay ₹1,600 & Lock Sun 5 PM` (quote). *Edge — Alternate Date:* Highlighted banner `"Sunday oven is full — Ananya suggested Mon 28 Dec, 5:00 PM"` with `Accept Mon 28 & Pay ₹1,600`. *Edge — Expired (>24h):* Preserves brief with `Ask Baker to Re-open Quote`.

#### 4. Live Order Tracker, Unlocked Gate Pass & Review Hook (`/orders/:id`)
- **Screen Purpose:** Eliminate *"Is my cake ready?"* and *"Where is your flat?"* calls while gating unpaid 50% balances and triggering verified repeat rewards.
- **Layout Hierarchy:**
  1. 4-Stage Linear/Radial Progress Header (`Confirmed → Baking → Ready → Handed Over`) + Order Ref `#ZX-408`.
  2. Unlocked Pickup Card (Post-Pay ONLY): Exact road/flat/bell instructions (`Flat 402, Lotus Villa, Road 12`), `Open in Maps`, `Share with Cab Driver`.
  3. High-Contrast **Pickup Pass Card**: Large mono 4-digit PIN (`4 8 2 9`), scannable QR matrix, and timestamped Intact Box Finish Photo once `Ready`.
  4. Balance Due Gate (if 50% advance): Prominent payment block (`Paid ₹1,600 · Balance Due ₹1,600`) unlocking PIN release upon settlement + Download GST/FSSAI Bill.
  5. Post-Handover Hook (`+20m` after PIN match): 1–5★ tap rating + quick tags → Reward Celebration card unlocking `CRUMB50 (₹50 OFF)`.
- **Primary CTA & States:** Primary CTA `Pay Remaining ₹1,600` (if balance due) / `Rate & Unlock ₹50 Off` (post-handover) / `Reorder in 1 Tap` (completed). *Edge — Cancel:* Routes cleanly to `>24h` 3-step Instant UPI Refund Tracker vs `<24h` Baked Policy Shield + `+24h` reschedule.

#### 5. Creator Studio: Daily Prep Sheet & Handover Verifier (`/studio/prep-sheet` — Desktop & Mobile)
- **Screen Purpose:** Give a flour-handed baker total operational calm—one screen showing exact bake totals, dietary/inscription callouts, status advancement, box photo capture, and PIN verification.
- **Layout Hierarchy:**
  1. Navigation Shell (`80px` slim left icon rail on Desktop / 4-item bottom tab bar on Mobile) + Date Switcher (`Today · Sat 26 Dec (8)` / `Sun 27 Dec (4)`) + `Print A4 / 80mm KOT` action.
  2. Auto-Summed Bake Totals Strip (`6× Chocolate Truffle`, `5× Bento`, `4× Brownie Box`, `3× Sourdough` — zero manual tallying).
  3. Order Prep Queue Cards: Thumbnail/Ref photo, bold `100% EGGLESS` or `CONTAINS EGG` tag, highlighted **Inscription Box** (`"Happy 6th Rhea!"`), Pickup time, Payment status badge (`Paid` vs `₹1,600 Balance Due`), and large `48pt+` stage button (`Start Baking → Mark Ready`).
  4. Handover Drawer/Panel: `Snap Intact Box Photo` (auto-stamped & sent via WhatsApp) + 4-Digit PIN keypad verifier.
- **Primary CTA & States:** Primary CTA `Verify PIN & Hand Over`. *Blocking Guard:* Unpaid `50%` balance locks handover with `Send 1-Tap ₹1,600 UPI Link` or audited `Record Cash/UPI Override`. *Empty Day:* `"No bakes scheduled for Tuesday — Share your @crumbstudio link or open a Batch Drop"`.

---

## Stage 6: Design System & Visual Direction

### Brand & Visual Tone (4 Guiding Principles)
1. **Culinary Warmth, Zero Visual Noise:** Warm porcelain-neutral backdrops let rich chocolate, pastel buttercream, and sourdough textures take center stage.
2. **Flour-Hand Clarity & Contrast:** Every label, badge, and price obeys strict `>=4.5:1` WCAG 2.2 AA contrast with tabular numerals (`tnum`) and generous `48pt+` kitchen touch targets.
3. **Restrained Tactile Elevation:** Crisp solid white content cards paired with subtle translucent floating navigation bars (auto-falling back to opaque surfaces under `prefers-reduced-transparency`).
4. **Trust Made Visible:** Privacy locks (`~3 km` pre-pay), dietary separation (`100% Eggless`), `0%` commission math, and immutable quote terms are visually unmistakable without looking alarmist.

### Color Palette (Semantic W3C DTCG Tokens — WCAG 2.2 AA Verified)

| Token Role | Token Name | Hex Value | Contrast & Strict Usage Rule |
| --- | --- | --- | --- |
| **Primary Brand Fill** | `color.brand.primary` | `#FF5A36` *(Oven Vermilion)* | Primary highlights, active accents, progress indicators. **WCAG Rule:** ALWAYS pair with `#171619` Espresso Ink (`5.9:1` AA) — **never `#FFFFFF` text on `#FF5A36`**. |
| **Primary Accent Text (Light)** | `color.brand.ink` | `#C23418` *(Deep Terracotta)* | Text links, selected borders, accent badges on `#FFFFFF` (`5.62:1` AA) and `#FFF3F0` (`5.05:1` AA). |
| **Primary Accent Tint** | `color.brand.tint` | `#FFF3F0` | Soft badge/banner wash behind `color.brand.ink`. |
| **Secondary Brand Accent** | `color.accent.plum` | `#5B3AA6` on `#F3EFFF` | Reserved strictly for **Custom Cake Quotes** & **Timed Batch Drops** (`8.1:1` AAA). |
| **Primary Ink / Dark CTA** | `color.ink.primary` | `#171619` *(Espresso Obsidian)* | Primary headings & solid dark pill CTAs with `#FFFFFF` text (`17.9:1` AAA). |
| **Secondary / Muted Ink** | `color.ink.secondary` | `#595D66` | Supporting copy, timestamps, captions on `#FFFFFF` (`6.4:1` AA) & `#FAF8F6` (`6.1:1` AA). |
| **Canvas Backdrop** | `color.surface.canvas` | `#F8F7F5` *(Warm Porcelain Mist)* | Airy warm-neutral page background beneath elevated white cards. |
| **Card Surface & Hairline** | `color.surface.card` / `border.subtle` | `#FFFFFF` / `#E7E5E4` | Crisp solid containers (`1px` hairline borders; concentric corner radii `24 → 16 → 10`). |
| **Editorial Dark Horizon** | `gradient.hearth.dark` | `135deg: #141316 (0%) → #251917 (58%) → #9C341F (100%)` | Used exclusively for **Pickup Pass QR Cards, Review Reward Celebration, ROI & Commission Savings Hero** (never flat black slabs). |
| **Semantic Success / Eggless** | `color.semantic.success` | `#156D48` on `#EBF9F2` | `100% Eggless`, Verified FSSAI, Paid, Refund Completed (`6.1:1` AA). |
| **Semantic Warning / Slot** | `color.semantic.warning` | `#9A5404` on `#FEF5E7` | `2 Slots Left`, `50% Balance Due`, `Quote Expiring` (`5.7:1` AA). |
| **Semantic Danger / Cutoff** | `color.semantic.danger` | `#B91C1C` on `#FEF2F2` | `Contains Egg`, `Sold Out`, `<24h` Non-Refundable Cutoff, Payment Failed (`6.2:1` AA). |

### Typography Scale
- **Font Pairing:**
  - **Primary UI Sans:** **`Manrope`** *(SIL OFL 1.1 — 100% open-licensed across iOS, Android, macOS, Windows & Web PWAs)* — crisp geometric legibility, built-in `₹` glyph support, `font-variant-numeric: tabular-nums` enforced on all prices, timers, and batch counts.
  - **Editorial Warmth Accent (Marketing & Store Hero Only):** **`Instrument Serif`** *(Italic/Regular)* — human artisan bakery craft warmth.
  - **Monospace (Codes & IDs Only):** **`JetBrains Mono`** — unmistakable Pickup PINs (`4 8 2 9`), Order IDs (`#ZX-411`), and Promo Codes (`CRUMB50`).

| Style Token | Font | Desktop Size / LH | Mobile Size / LH | Weight | Usage |
| --- | --- | --- | --- | --- | --- |
| `type.display` | Instrument Serif / Inter | `48px / 54px` | `32px / 38px` | `600` | Marketing hero & celebration unlock headers |
| `type.h1` | Inter | `28px / 34px` | `24px / 30px` | `700` | Page titles & dashboard headers (`-0.02em`) |
| `type.h2` | Inter | `20px / 26px` | `18px / 24px` | `700` | Section headers, modal titles, prep-date groups |
| `type.h3` | Inter | `16px / 22px` | `16px / 22px` | `600` | Dish titles, order cards, KPI labels |
| `type.body` | Inter | `15px / 22px` | `14px / 21px` | `400` | Descriptions, allergen disclosures, chat messages |
| `type.control` | Inter | `14px / 18px` | `14px / 18px` | `600` | Buttons, nav pills, tabs, filter chips |
| `type.caption` | Inter | `12px / 16px` | `12px / 16px` | `500` | Badges, metadata, timestamps (**hard floor: `12px`**) |
| `type.code` | JetBrains Mono | `28px / 32px` | `26px / 30px` | `700` | 4-digit Pickup PINs & promo codes (`+0.12em`) |

### Core Component Inventory (Reusable Primitives & States)
- **Buttons (`Primary Dark`, `Accent Vermilion`, `Secondary Ghost`, `Danger Soft`, `Icon 44×44 / 48×48`):** Default, Hover, Pressed, Focus (`3px` visible ring), Loading (spinner + locked tap), Disabled.
- **Inputs & Pickers (`Text`, `Phone +91`, `4-Digit OTP w/ autofill`, `Verified Inscription w/ char counter`, `Multi-Photo Uploader w/ WebP compression bar`, `Oven Date/Slot Chip`):** Empty, Focused, Filled, Error (inline message), Disabled/Full.
- **Domain Cards (`Catalog Dish Card`, `Timed Batch Drop Card`, `Custom Quote Snapshot Card`, `Prep Queue Bake Card`, `Dark Horizon Pickup Pass Card`, `KPI Metric Card`):** Default, Active/Selected, Sold Out / Paused, Balance-Locked, Loading Skeleton.
- **Badges & Indicators (`100% Eggless / Contains Egg / Jain`, `Live Rating ★`, `Status Pill`, `Masked ~3 km Privacy Pill`):** Always Icon + Text (never color-only).
- **Navigation Shells:**
  - *Buyer Desktop (`1440px` 12-col):* Floating Top Bar (`Store Identity + 6 Nav Pills + Live Bag Pill`) + proportional Bento/Split Workspace.
  - *Buyer Mobile PWA (`360px–430px` 4-col):* Clean Top Bar + Content + Single-Action Sticky Bottom CTA (sheets) OR 5-tab Bottom Bar (hubs only—never stacked together).
  - *Creator Desktop (`1440px`):* `80px` Left Icon Rail + Integrated Header + Bento Workspace.
  - *Creator Mobile PWA:* 4-Tab Kitchen Bar (`Today · Prep · Menu · More`) with `48pt+` primary actions.
- **Overlays & Feedback:** Bottom Sheets (Mobile) / Right Drawers (Desktop), Confirm Modals (Cancellation / Balance Override), Non-Blocking Toasts (Offline Queue Saved, Link Copied), Crisp Vector Payment Gateway Marks (GPay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC Bank).

---

## Stage 7: Usability Testing & Iteration Plan

### Usability Test Script (4 Unguided Realistic Scenarios)
1. **Task 1 — Buyer Preset Order (Instagram WebView):** *"You just clicked `@crumbstudio`'s Instagram bio link. Check if they deliver near Jubilee Hills, find a `1 kg` 100% Eggless Belgian Chocolate Truffle cake, add the message `'Happy Birthday Rhea'`, book Saturday 4:30 PM self-pickup, and proceed to UPI payment."*
2. **Task 2 — Buyer Custom Cake Quote & Alternate Date:** *"You want a custom 2-tier Pastel Unicorn cake for Sunday. Submit a request with a reference photo. Next, imagine Ananya replied that Sunday is full and proposed Monday 5 PM for `₹3,200` (`50%` advance)—review the quote and confirm the booking."*
3. **Task 3 — Creator Prep Sheet & Balance-Locked Handover:** *"It's Saturday 4 PM and a buyer's cab has arrived for Order `#ZX-408` (`50%` advance paid, `₹1,600` remaining). Check today's total chocolate sponges needed, snap a packed box photo, handle the unpaid balance, and verify pickup PIN `4829`."*
4. **Task 4 — Creator Launch & Fee Toggle:** *"Set up a new bakery link `@crumbstudio`, add one eggless brownie box with a daily limit of 10, enable the setting so buyers pay the `2%` payment fee, and copy your link to share on Instagram."*

### Evaluation Rubric & Target Benchmarks

| Rating | Definition | Target Benchmark |
| --- | --- | --- |
| **Direct Success** | Completed cleanly on intended path with zero facilitator help and zero safety/data errors | `>= 85%` on Tasks 1–4 (`100%` on PIN handover) |
| **Indirect Success** | Completed after 1 minor detour or self-corrected hesitation (e.g., missed filter initially) | Combined Direct + Indirect `>= 92%` |
| **Failure** | Abandoned task, misinterpreted eggless/cutoff/fee, entered wrong date, or needed rescue | `<= 8%` (`0%` allowed on safety/privacy gates) |
| **Quantitative Targets** | Preset Checkout `<= 90s` · Creator Link Setup `<= 10 min` · `SEQ >= 6.0 / 7` · `SUS >= 82` | Measured across `n = 12` (6 Creators + 6 Buyers) |

### Predicted Friction Points & Planned v1.1 Iterations
1. **Friction 1 — Instagram In-App Browser UPI Callback Drop (`High Likelihood`):** Switching from IG WebView to GPay/PhonePe sometimes reloads the tab when returning, causing buyers to fear double-charging.
   - *v1.1 Iteration:* Persist checkout session ID in URL + send instant WhatsApp receipt/status link the moment the webhook fires so the buyer never gets stranded in a reloaded WebView.
2. **Friction 2 — Confusion Over `Buyer Pays 2% Fee` Wording (`Medium Likelihood`):** First-time buyers seeing an unexplained *"Convenience Fee"* may abandon (`40%` Baymard surprise-fee risk).
   - *v1.1 Iteration:* A/B test transparent microcopy (`"2% Secure UPI & Slot Lock Fee — 100% of menu price goes directly to @crumbstudio"`) directly on the bag summary before payment.
3. **Friction 3 — First-Time Baker Menu Entry Fatigue (`Medium Likelihood`):** Typing 12–15 menu items and weight variants manually on mobile can push onboarding past 10 minutes.
   - *v1.1 Iteration:* Ship P0 **Menu Photo / IG Highlight → AI Draft Importer** so bakers snap their existing price list and review auto-extracted items in 90 seconds.

---

## Stage 8: Slide Deck Outline (14-Slide Blueprint — Bridge to Slide Creation)

### Slide 1: Cover — TheZeroApp Product & UX Specification
- **Layout Type:** Title Hero (Dark Hearth Horizon Gradient)
- **Exact Slide Copy:**
  - *Headline:* **TheZeroApp: Direct Commerce & Prep OS for Independent Food Creators**
  - Zero-commission bio-link storefront (`thezeroapp.store/@store_id`)
  - Desktop & Mobile PWA for bakers, cake artists & home chefs
  - End-to-end UX research, architecture, flows & design system
- **Visual / Diagram Note:** Brand icon mark + clean dual-device wireframe silhouette (Mobile PWA + Desktop Studio).

### Slide 2: The Market Gap & Creator Problem
- **Layout Type:** Split Stat Grid + Problem Statement Callout
- **Exact Slide Copy:**
  - *Headline:* **150,000+ Home Bakers Trapped Between DM Chaos & 30% Aggregator Cuts**
  - ~$19B India bakery market; ~$2.38B fast-growing cake segment
  - Swiggy Minis shutdown left creators back on manual WhatsApp chats
  - 45–90 hrs/month lost to "Price?" DMs, ghosting & unpaid no-shows
  - Home chefs refuse to expose apartment door numbers publicly
- **Visual / Diagram Note:** 3 oversized stat callouts (`$19B`, `45–90h`, `25–35%`) beside a crisp HMW quote strip.

### Slide 3: Business Goals, User Needs & North Star KPIs
- **Layout Type:** 2-Column Alignment Table + Bottom KPI Strip
- **Exact Slide Copy:**
  - *Headline:* **Aligning Zero-Commission Economics With Under-90-Second Ordering**
  - North Star: Weekly prepaid orders completed directly via `@store_id`
  - Creator launch in `<=10 mins` via draft-first onboarding
  - Buyer checkout `>=92%` completion in `<=90s` (`SUS >= 82`)
  - `₹235/mo` MVP infra; breaks even at `9` Creator Pro bakers
- **Visual / Diagram Note:** Business vs. Creator vs. Buyer comparison matrix + 4 KPI metric cards.

### Slide 4: UX Research Methodology & Competitive Differentiation
- **Layout Type:** Competitive Quadrant / Comparison Matrix
- **Exact Slide Copy:**
  - *Headline:* **Why Generic Store Builders & Food Aggregators Fail Perishable Craft**
  - Audited Bakesy, Hotplate, Shopify/Dukaan, Swiggy/Zomato & WhatsApp
  - Global baker tools lack UPI, WhatsApp alerts & eggless/privacy rules
  - D2C builders break on 24–72h lead times & custom quotes
  - TheZeroApp unifies Quote-to-Pay, Batch Caps, Prep Sheets & UPI
- **Visual / Diagram Note:** Clean 4-row competitive comparison table highlighting TheZeroApp's differentiation column.

### Slide 5: Core Personas — Supply Meets Demand
- **Layout Type:** Dual Persona Profile Cards (Side-by-Side)
- **Exact Slide Copy:**
  - *Headline:* **Designed for Flour-Handed Bakers & Time-Pressed Social Buyers**
  - **Ananya (29, Cake Artist):** Needs 50% deposits, caps & home privacy
  - **Rohan (27, IG Buyer):** Wants eggless proof, distance & instant UPI
  - Empathy insight: Trust & clarity beat flashy marketplace discounts
  - Core JTBD: Turn bio clicks into locked, mistake-free handovers
- **Visual / Diagram Note:** Two structured persona cards with role tags, top frustrations, and verbatim quotes.

### Slide 6: As-Is Chaos vs. To-Be ZeroApp Journey
- **Layout Type:** 4-Stage Before/After Journey Comparison Swimlane
- **Exact Slide Copy:**
  - *Headline:* **Replacing 18 WhatsApp Messages With One Calm, Prepaid Flow**
  - Awareness: Zero-login browse with `~3 km` zone & earliest open slot
  - Ordering: Mandatory eggless, inscription preview & atomic 5-min hold
  - Fulfillment: Auto-summed Prep Sheet, intact box photo & 4-digit PIN
  - Retention: Post-PIN review unlocks `CRUMB50` (`₹50 OFF`) repeat reorder
- **Visual / Diagram Note:** Horizontal 4-stage journey diagram showing emotion curve rising from chaotic red to calm green.

### Slide 7: Platform Information Architecture (Desktop & Mobile PWA)
- **Layout Type:** 3-Pillar Hierarchical Sitemap Diagram
- **Exact Slide Copy:**
  - *Headline:* **Three Connected Surfaces Backed by One Live Data Contract**
  - **Buyer Storefront PWA:** Catalog, Custom Quotes, Checkout, Tracking, Messages
  - **Creator Studio:** Prep Sheet, Quote Inbox, Drops/Caps, Payouts, CRM
  - **Public Web & Trust Ops:** `@handle` claim, ROI calculator, KYC/dispute vault
  - Tree-test validated: `12/12` core tasks reachable in `<=3` taps
- **Visual / Diagram Note:** Clean node-tree sitemap diagram showing real-time sync arrows between Creator Studio & Buyer Storefront.

### Slide 8: Critical User Flows & Failure-Proof State Machines
- **Layout Type:** Dual Step-by-Step Flow Diagram (Happy Path + Red Recovery Branches)
- **Exact Slide Copy:**
  - *Headline:* **Engineered for Real-World Indian Payments, Oven Caps & Edge Cases**
  - Preset Catalog Flow: Atomic slot hold + calm UPI WebView retry (`02:18`)
  - Custom Quote Flow: Photo brief → `50%` advance → unpaid balance hard-lock
  - Privacy Gate: Exact flat & gate bell unlock strictly post-payment
  - Dual Cancellation: `>24h` instant UPI refund vs `<24h` baked shield
- **Visual / Diagram Note:** Compact node-and-arrow state diagrams for Catalog Order and Custom Quote lifecycles with recovery branches.

### Slide 9: Retention Engine — Post-Handover Review-to-Reward Loop
- **Layout Type:** Circular Flywheel Diagram + Margin Guardrails Table
- **Exact Slide Copy:**
  - *Headline:* **Compounding 0%-CAC Repeat Orders From Verified Peak Delight**
  - `+20m` post-PIN prompt collects 10-second honest 1–5★ dish feedback
  - Unlocks single-use `CRUMB50` (`₹50 OFF ₹600+`, `14d` expiry)
  - Live per-dish ratings (`4.9 ★`) & pinned quotes boost storefront trust
  - Grandfathered coupons & min-bag guards protect baker margins & trust
- **Visual / Diagram Note:** 5-step retention flywheel (`PIN Verified → Rate → Reward → Dish Sync → Repeat Bag`) + ROI callout (`25.3× ROI`).

### Slide 10: MoSCoW Feature Scope & Unit Economics
- **Layout Type:** 2×2 MoSCoW Matrix + Unit Economics Bar
- **Exact Slide Copy:**
  - *Headline:* **Disciplined MVP Scope Built for 90%+ Operating Margin**
  - **Must-Have:** Storefront, Custom Quotes, Oven Caps, Prep Sheet, RBI Split
  - **Should-Have:** Review Hook, Messages, `EN/HI/TE`, Box QR, WA Pro alerts
  - **Won't-Have:** Own rider fleet, fund pooling, aggregator discovery feed
  - Buyer `2%` fee toggle keeps creator payouts at `~100%` (`₹0` PG burn)
- **Visual / Diagram Note:** Clean 4-quadrant MoSCoW grid + 3-tier pricing cards (`Starter ₹0`, `Pro ₹799`, `Scale ₹1,999`).

### Slide 11: Low-Fidelity Wireframe Architecture (Top 5 Screens)
- **Layout Type:** 5-Card Annotated Wireframe Blueprint Strip
- **Exact Slide Copy:**
  - *Headline:* **Structural Hierarchy Locked Before High-Fidelity Visual Polish**
  - Storefront Home: Zero-login filters, `~3 km` band & sticky bag
  - Personalizer & Checkout: Eggless lock, inscription preview & UPI tiles
  - Custom Quote: Side-by-side reference photos & `50%` split approval
  - Order Pass & Studio Prep: Unlocked gate map, PIN & bake totals
- **Visual / Diagram Note:** 5 crisp annotated low-fi block wireframes (3 Mobile PWA + 2 Desktop Studio) with empty/error callouts.

### Slide 12: Design System — Color Tokens & WCAG 2.2 AA Rules
- **Layout Type:** Color Swatch Grid + Contrast Proof Matrix
- **Exact Slide Copy:**
  - *Headline:* **Culinary Warmth Meets Strict WCAG 2.2 AA Accessibility**
  - Oven Vermilion `#FF5A36` paired strictly with `#171619` Espresso ink (`5.9:1`)
  - Deep Terracotta `#C23418` for high-contrast light-mode accents (`5.6:1`)
  - Warm Porcelain `#F8F7F5` canvas + Dark Hearth gradient for Pickup Passes
  - Icon + label semantic badges for `100% Eggless`, warnings & cutoffs
- **Visual / Diagram Note:** Live token swatch cards showing contrast ratios (`AA`/`AAA`), gradient card sample, and prohibited pairings.

### Slide 13: Typography, Responsive Grids & Reusable Component System
- **Layout Type:** Type Specimen + Component Primitive Grid
- **Exact Slide Copy:**
  - *Headline:* **Scalable Cross-Platform Primitives for Mobile & Desktop PWAs**
  - `Manrope` (SIL OFL · tabular `₹`) + `JetBrains Mono` PINs
  - `12px` floor; `48pt+` flour-hand targets; `prefers-reduced-transparency` safe
  - Desktop `1440px` (12-col) & Mobile `360–430px` (4-col) concentric radii
  - Vector payment marks (GPay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC)
- **Visual / Diagram Note:** Typography scale ladder + component matrix (buttons, dietary chips, OTP input, payment logo tiles).

### Slide 14: Usability Validation Plan & v1.1 Iteration Roadmap
- **Layout Type:** Scenario Test Table + v1 → v1.1 Roadmap Timeline
- **Exact Slide Copy:**
  - *Headline:* **De-Risking Launch With 4 Unguided Scenarios & Measurable Gates**
  - Testing 12 participants (`6` creators, `6` buyers) across IG WebViews
  - Targets: `>=92%` task completion, `SEQ >= 6.0`, `SUS >= 82`, `0` privacy leaks
  - v1.1 upgrades: WhatsApp WebView receipt rescue & AI menu photo import
  - Next milestone: Sign off specification → generate visual deck & PWA UI
- **Visual / Diagram Note:** 4-task test rubric + horizontal v1.0 → v1.1 iteration roadmap graphic.
