# TheZeroApp (V1 Master Blueprint) — Brand Identity, Social-Verified Story Onboarding & All-Vertical Flows & States

> **Document Version:** `V1.0 Canonical Product & Flow Specification (All-Vertical Launch)`  
> **Brand & Domain:** **TheZeroApp** (`thezeroapp.store/@yourhandle`)  
> **Locked Design System (100% Preserved):** [docs/design-system.md](./docs/design-system.md) — Calm Surface (`#F2F2F2`), Page BG (`#F6F6F8`), Espresso Ink (`#1C1E1F`), Core Pink (`#FF3C75` / `#C81E56`), Soft Lilac (`#D6AAFF` / `#6B35B8`), Blush (`#FEEAFF`), Obsidian-to-Pink Aura Gradients, Apple HIG Liquid Glass, **`Manrope`** (SIL OFL 1.1), and native **`0/Z` Squircle Monogram**.  
> **Launch Demo Showcase Routes:** `thezeroapp.store/bakery` · `thezeroapp.store/boutique` · `thezeroapp.store/salon` · `thezeroapp.store/services`

---

## Part 1 · Rewritten Canonical Brand Identity (Zero Confusion)

### 1.1 Who We Are (The Single Unmistakable Positioning)
- **One-Line Identity:** **TheZeroApp is the invite-verified, `0%`-commission Operating System for India's Instagram, Facebook & social creators—turning bio clicks into prepaid bookings, bespoke quotes, and repeat clients without DM chaos.**
- **Category We Own:** **Social Creator Business OS** *(not a food aggregator, not a generic warehouse e-commerce builder, not a link-in-bio list).*
- **Who It Is Built Exclusively For:** Active **Instagram, Facebook & Social Creators, Solo Home-Studio Founders, Bespoke Artisans, and Independent Service Pros** who already earn trust on social media and refuse to lose `20%–36%` to aggregators or waste 3 hours/day replying *"Price please?"* in DMs.
- **Why Our System Cannot Be Denied:**
  1. **Effortless Solo Management:** One person manages inquiries, schedules/capacity, `50%` advances, balance collection, proof-of-delivery, WhatsApp alerts, and repeat offers from one calm phone workspace—zero team required.
  2. **Museum-Grade Brand Showcase UI:** Every creator gets an Apple-grade Liquid Glass storefront that elevates their personal brand, never burying them inside a noisy marketplace.
  3. **Smart Automation & Zero-Retention AI:** Instant `<1 paisa` AI slot/availability triage (while the creator keeps 100% control over custom feasibility & pricing), automated WhatsApp Direct lifecycle updates, and `90-day` privacy-first occasion/refill reminders.
  4. **`0%` Commission Forever:** Transparent flat SaaS (`Free ₹0` · `Pro ₹799` · `Ultra ₹1,999`) while competitors tax creators `5%–36%`.
  5. **Exclusivity & Trust (Social Verification Gate):** Only verified social creators (`Instagram / Facebook / YouTube`) are admitted as `thezeroapp.store/@handle` members—keeping the ecosystem high-trust, spam-free, and aspirational.

### 1.2 Brand Voice & Vocabulary Discipline (Zero "Bakery-Only" Leakage)
Keep our visual tokens **100% untouched**, and replace hardcoded food terminology across the platform shell with **universal core concepts** that dynamically adapt to each creator's selected Track:

| Universal Platform Concept | Track 1: `/bakery` *(Food & Cakes)* | Track 2: `/boutique` *(Apparel, Florists & Craft)* | Track 3: `/salon` *(Nails, MUA, Beauty & Studio)* | Track 4: `/services` *(Freelance, Photo, Coaching)* |
| :--- | :--- | :--- | :--- | :--- |
| **Storefront Nav Primary** | `Menu` | `Lookbook` | `Services` | `Packages` |
| **Custom Inquiry Tab** | `Custom Cakes` | `Custom Order` | `Bridal / Custom` | `Custom Project` |
| **Booking / Order Tab** | `Orders` | `Orders` | `Bookings` | `Projects` |
| **Capacity Model** | `Daily Oven Cap` (`daily_count`) | `Daily Craft Cap` (`daily_count`) | `Exact Time Slots` (`time_slots`) | `Project / Call Slots` (`project_slots` + `time_slots`) |
| **4-Stage Progress** | `Confirmed → Baking → Ready → Handed Over` | `Booked → Crafting → Proof Ready → Delivered` | `Booked → Confirmed → Check-In Ready → Done` | `Booked → In Progress → Proof Ready → Delivered` |
| **Proof-of-Delivery Gate** | Intact Box Photo (SHA-256) + 4-Digit PIN | Finished Item/Garment Photo + 4-Digit PIN | Unlocked Studio Pin + 4-Digit Check-In PIN | **Watermarked Digital Proof -> HD Vault Unlock** |
| **Daily Ops Board** | Daily Baking Prep Sheet | Daily Crafting & Trial Queue | Daily Appointment Timeline | Active Milestone & Revision Board |
| **Compliance Pill** | `FSSAI Verified` | `Verified Craft Studio` | `Hygiene Verified · Private Studio` | `Verified Solo Pro` |

---

## Part 2 · Story-Based Creator Onboarding & Mandatory Social Verification Gate (`OB01 – OB10`)

Every creator enters through a **fullscreen, Story-style progressive onboarding flow** (1 focused decision per screen, smooth top progress bar, instant visual feedback—**never** a boring multi-section dashboard form). **Social Creator Verification happens FIRST** before customization or link publishing.

### 2.1 Screen-by-Screen Story Flow (`OB01 – OB10`)

| Screen ID | Story Step | Core UI & Interaction | System Rules & Validation |
| :---: | :--- | :--- | :--- |
| **`OB01`** | **Velvet-Rope Welcome Story** | Dark Obsidian-to-Pink Aura full-bleed card · `0/Z` squircle logo · *"Built exclusively for verified social creators & solo studios. Keep 100% of every booking."* · Primary CTA: `Verify My Social Handle` + `+91` WhatsApp OTP quick sign-in | Sets immediate premium positioning; explains why only active IG/FB/Social creators are admitted. |
| **`OB02`** | **Social Handle Entry Gate** | Platform pills (`Instagram` [Default] · `Facebook Page` · `YouTube`) + `@handle` input + optional profile URL · Live format validation (`@zariandloom`) | Checks reserved/blocked handles and existing ZeroApp members in `<150ms` via Redis/Postgres. |
| **`OB03`** | **Mandatory Social Eligibility & Ownership Verification** | Live creator profile card fetched (DP, display name, public bio, post count) + **Ownership Verification** via 1 of 3 fast paths:<br>1. **1-Tap Instagram / Facebook OAuth** *(Instant)*<br>2. **4-Char Bio Code** (`Add Z-4829 to bio -> Tap Verify -> Remove after 10s`)<br>3. **DM Verification Code** (Send code to `@thezeroapp.official`) | **Hard Gate Criteria:** Public creator/business account + active social footprint (e.g. `>= 5` posts / real portfolio) + ownership match. **Cannot proceed to `OB04` without passing!** |
| **`OB03a`** | **State: Verified & Admitted** | Celebratory Pink-Aura unlock card: *"Welcome to TheZeroApp, @zariandloom! Your handle `thezeroapp.store/@zariandloom` is locked."* · Auto-imports DP & bio snippet | Writes `social_verified = true`, `verified_platform`, `reserved_slug` to DB. |
| **`OB03b`** | **State: Private / New Account -> Curated Waitlist** | Calm, aspirational velvet-rope card: *"Your account is private or just getting started. Switch to public temporarily OR submit 3 work photos / portfolio link for 24h Creator Review."* | Routes cleanly to **Admin Console Social Verification Queue** (`AD2 / AM03`) instead of dead-ending genuine offline/new creators, while blocking bots/spammers! |
| **`OB03c`** | **State: Handle Already Claimed / Impersonation Guard** | Calm conflict card: *"This handle is already verified on TheZeroApp. Own this brand? Submit trademark/Instagram proof for urgent recovery."* | Prevents handle squatting; logs security flag in Trust Ops. |
| **`OB04`** | **Choose Your Creator Track (Story Cards)** | 3 bold tactile Liquid Glass cards + Hybrid toggle:<br>1. **Products & Bespoke Craft** (`Bakery & Food` · `Boutique & Ethnic Wear` · `Florist, Hampers & Handmade`)<br>2. **Appointments & Home Studio** (`Nail, Lash & Salon` · `Bridal MUA, Hair & Mehendi` · `Wellness / Studio`)<br>3. **Solo Freelance & Services** (`Design, Photo, Video & UGC` · `Coaching, Consulting & 1:1 Calls`)<br>Toggle: *"I offer BOTH products & bookings/services"* | Persists `studio_archetype`, `sub_category`, and `is_hybrid`. Automatically pre-configures UI labels, intake templates, capacity mode, cutoff defaults & compliance fields. |
| **`OB05`** | **Brand Identity & Visual Showcase Story** | Live interactive mini-preview of `thezeroapp.store/@handle` at top + bottom controls:<br>• **Logo / DP:** Keep imported IG DP OR upload new logo (auto-compressed `<=85 KB` WebP)<br>• **Brand Accent Color:** 6 curated luxury swatches + custom hex with live **WCAG `>=4.5:1` Auto-Contrast Guard**<br>• **Showcase Layout:** `4:5 Editorial Lookbook` (Boutique/Salon) · `4:3 Crisp Catalog` (Bakery/Craft) · `16:10 Portfolio Cards` (Services) | Zero ugly unreadable storefronts: contrast guard auto-adjusts button ink between `#1C1E1F` and `#FFFFFF`. |
| **`OB06`** | **How You Work (Capacity, Privacy & Cutoff)** | Smart-preloaded controls based on `OB04` Track:<br>• **Capacity Mode:** Daily Limit (`6/day`) OR Exact Time Slots (`10 AM–7 PM · 90m`) OR Weekly Project Slots (`2/week`)<br>• **Privacy Shield (Default ON for home studios):** Enter area (`Jubilee Hills ~3 km`) + private flat/pin (`Unlocks strictly post-pay`) OR toggle `Remote / Online Only`<br>• **Fulfillment Modes:** Toggle `Studio Visit/Pickup` · `Buyer Cab` · `Travel to Venue (+₹ Fee)` · `Digital Vault`<br>• **Cutoff Shield:** `24h` / `72h` / `7d` | Writes public fuzzy zone to `stores` and exact flat strictly to isolated `store_private_locations` table (zero public RLS). |
| **`OB07`** | **First Offerings & AI Triage Setup** | Add `1–3` flagship items/packages in 60s (Title, INR Price, Auto-WebP Photo, Spec tag) OR tap **"Start with Custom Quotes Only"** · Toggle: **Zero-Retention AI Minimal Receptionist** (`Replies open dates only; ONLY you confirm feasibility & price`) | Lets bespoke MUAs, boutiques, and freelancers launch in `<3 mins` even with 0 fixed catalog SKUs! |
| **`OB08`** | **Live Brand Reveal & Bio-Link Launch** | Full-screen shareable brand card (`thezeroapp.store/@handle`) + **1-Tap Copy Bio Link** + **Download IG Story Launch Card** + **Download `4×4` Packaging/Desk QR** | Storefront enters `LIVE_PREVIEW` immediately (buyers can browse & send custom briefs Day 1!). |
| **`OB09`** | **Non-Blocking Payouts & Compliance Checklist** | Razorpay Route Bank KYC (`PAN + Bank Penny-Drop` — `3/3` retry cap) + `Buyer Pays 2.5% Fee` toggle (default ON) + **Conditional Compliance:** Shows `FSSAI Basic (₹100/yr)` **ONLY** if `sub_category == 'bakery_food'`; hidden for Boutique/Salon/Services! | Draft-first activation guarantees `>=75%` Day-1 launch without KYC abandonment; live UPI checkout unlocks once Route KYC clears. |
| **`OB10`** | **Studio Ready -> Archetype Workspace** | Smooth transition into tailored Creator Studio (`Prep Sheet` / `Craft Queue` / `Salon Timeline` / `Project Board`) with 1-tap `Preview My Live Store` pill. | Fires PostHog `creator_onboarding_completed (elapsed_min, archetype)`. |

---

## Part 3 · Complete V1 Flows & State Matrices Across All 4 Launch Verticals

Every vertical runs on the **same unified V1 codebase**, activating its dedicated capacity mode, intake schema, fulfillment rules, and proof gate.

---

### Track 1 · `/bakery` — Food, Home Bakers & Custom Cakes (`@crumbstudio`)

- **Archetype Config:** `capacity_mode: daily_count` · `layout: 4:3_catalog` · `fulfillment: [studio_pickup, buyer_cab]` · `cutoff_default: 24h` · `compliance: fssai_basic` · `proof_gate: sha256_box_photo + 4_digit_pin`.
- **End-to-End Flow:**
  - *Preset Flow:* `/bakery` Showcase → Dietary Filter (`100% Eggless`) → Dish Personalizer (`500g / 1kg`, Mandatory Egg/Eggless, Verified Inscription) → Oven Date Picker (`5m` atomic hold) → WA Auth OTP → UPI Pay (`2.5%` fee) → Unlocked Gate Map + PIN → `Confirmed → Baking → Ready` → SHA-256 Box Photo → PIN Handover → `+20m` Review unlocks `CRUMB50` (`₹50 OFF`) + Birthday `T-7d` preference capture.
  - *Custom Cake Flow:* Photo Brief (`1–5` WebP pics, tiers, eggless, date) → Zero-Retention AI Checks `oven_day_caps` (`<1p`) → Vendor-Only Quote (`₹3,200 · 50% Advance ₹1,600 · 2-Tier Cab Notice`) → Advance Paid → Ready Box Photo + Balance Hard-Lock (`₹1,600`) → PIN Release.

| State ID | Scenario / Edge Case | Exact System & UI Behavior |
| :---: | :--- | :--- |
| **`B01–B03`** | Guest Browse · Kitchen Paused · Zero-Match Search | Zero-login menu; Paused shows reopen date + WA notify; Zero-match suggests closest bake + 1-tap Custom Cake. |
| **`B04–B06`** | Eggless Mandatory Gate · Sold-Out Drop · Slot-Full Race | Checkout blocked until Egg/Eggless chosen; Atomic drop hits `0` -> Waitlist; Mid-checkout full slot saves cart & holds alt slot (`02:45`). |
| **`B07–B09`** | IG WebView UPI Lag · Custom Quote Alt-Date · Expired `>24h` | `/payment/checking` locks duplicate Pay + WA receipt rescues tab kill; Alt-date proposal card; Expired quote preserves brief + 1-tap Re-open. |
| **`B10–B12`** | `50%` Balance Hard-Lock · Dual Cancel (`>24h` vs `<24h`) · Cab Damage Claim | PIN verify rejects `402` if balance `>0`; `>24h` auto Route UPI refund vs `<24h` Baked Shield; SHA-256 box photo protects baker in Dispute Vault. |

---

### Track 2 · `/boutique` — Maggam/Aari Bridal Blouses, Custom Ethnic Wear, Florists & Handmade Craft (`@zariandloom`)

- **Archetype Config:** `capacity_mode: daily_count` (crafting/stitch slots/week) · `layout: 4:5_lookbook` · `fulfillment: [studio_pickup_visit, buyer_cab_courier, pan_india_shipping_optional]` · `cutoff_default: 72h (post-cutting/craft start)` · `compliance: verified_studio` · `proof_gate: finished_item_photo + 4_digit_pin`.
- **End-to-End Flow:**
  - *Ready-to-Ship Drop Flow:* `/boutique` `4:5` Editorial Lookbook → Limited Drop (`Organza Saree · 6/10 Left`) → Size/Blouse Piece Selector → Dispatch/Pickup Date (`5m` atomic hold) → WA Auth OTP → Full UPI Pay → Unlocked Studio Address or Tracking → PIN/Delivery Handover → Review Reward (`ZARI150`).
  - *Custom Stitch / Bespoke Craft Flow:* Buyer taps `Custom Stitch / Bespoke` → Uploads `1–5` Reference Photos (Saree + Embroidery inspo) + Structured **Measurement & Spec Intake** (`Standard Size S–XXL` OR `Custom Bust/Waist/Sleeve` OR `Book In-Studio Measurement Drop-off`) + Target Event/Trial Date → **AI Minimal Triage (`<1p`)** checks Jan bridal crafting capacity → **ONLY Designer (Kavya)** confirms design feasibility, fabric requirement & sends **`₹14,500` Quote (`50%` Advance `₹7,250`)** → Advance Paid unlocks exact Banjara Hills studio flat for fabric drop-off → `Booked → Cutting & Embroidery → Trial / Proof Ready → Delivered` → Designer uploads **Finished Garment SHA-256 Proof Photo** -> Buyer pays remaining `₹7,250` -> Trial/Pickup PIN unlocks!

| State ID | Scenario / Edge Case | Exact System & UI Behavior |
| :---: | :--- | :--- |
| **`BT01–BT02`** | Editorial Lookbook Showcase · Bridal Season Full | `4:5` vertical lookbook cards + *"Only 3 Jan Wedding Slots Left"* banner; Full month shows Next Open Month + Waitlist. |
| **`BT03–BT04`** | Measurement Input vs. Studio Drop-Off · Fabric Pending Gate | Buyer can enter exact inches OR pick *"I'll drop fabric & measure at studio"* -> Studio tracks `FABRIC_PENDING` status before starting cutting clock! |
| **`BT05–BT06`** | AI Capacity Triage · Designer Feasibility Decline | AI checks monthly bridal slot cap only; Designer can politely decline overly complex work or suggest a simpler embroidery tier (`₹9,500` vs `₹14,500`). |
| **`BT07–BT08`** | Post-Cutting `72h` Cutoff Shield · Trial Alteration Loop | Once status = `CUTTING_STARTED`, auto-refund locks cleanly (non-refundable bespoke shield); `TRIAL_ALTERATION` micro-status tracks minor fitting tweak with 0 extra payment friction. |
| **`BT09–BT10`** | Finished Garment Proof + Balance Hard-Lock · Fragile Courier/Cab Proof | Designer uploads embroidery close-up proof -> triggers final `50%` UPI link -> PIN/dispatch strictly locked until `balance_due == 0`. |
| **`BT11–BT12`** | Wedding/Anniversary `T-30d` Reminder · Sold-Out Craft Drop | Captures festival/wedding season preferences (90d auto-purge); Atomic Friday craft drop (`18 ceramic mugs`) prevents overselling. |

---

### Track 3 · `/salon` — Home Nail/Lash Studios, Bridal MUA, Hair, Saree Draping & Mehendi (`@glazeatelier`)

- **Archetype Config:** `capacity_mode: time_slots` (`duration_min + buffer_min` atomic lock!) · `layout: 4:5_lookbook` · `fulfillment: [studio_visit_masked, venue_travel_with_fee]` · `cutoff_default: 24h (nails) / 7d (bridal)` · `compliance: hygiene_verified_women_only` · `proof_gate: unlocked_studio_flat + 4_digit_checkin_pin`.
- **End-to-End Flow:**
  - *Direct Appointment Flow (Nails / Lashes / Draping):* `/salon` Showcase → Pick Service (`Russian Manicure + Soft Gel · ₹1,800 · 90m`) + Add-Ons (`Nail Art +₹400`, `Gel Removal +₹300` -> auto-adds `+20m` to duration!) → Optional Look Inspo Photo + **Skin/Nail Allergy Disclosure** → **Exact Time-Slot Calendar** (`10:30 AM · 12:30 PM · 3:30 PM` — blocks `90m + 15m` sanitization buffer atomically!) → Choose `Private Home Studio (~3 km Indiranagar)` OR `Artist Travels to Venue (+₹500 Travel Slab)` → Pay Booking Deposit (`₹500` or `50%`) via UPI → **ONLY NOW Does Exact Apartment Flat, Building Name & Bell # Unlock!** → Day-of WhatsApp `T-2h` Reminder → Client arrives & shares **4-Digit Check-In PIN** → Service completes -> 1-Tap Remaining Balance UPI QR (`₹1,300`) → **`T+21 Days` Automatic Nail Refill Reminder + `GLOW100` Reward!**
  - *Bridal MUA / Muhurtham Quote Flow:* Bride submits event date, Muhurtham timing, venue pincode, look photos, and guest count → AI checks calendar availability (`<1p`) → **ONLY Artist (Nisha)** confirms availability & sends `₹18,000` Quote (`50%` Non-Refundable Muhurtham Lock `₹9,000` + Outstation/Early-Morning Travel Fee) → `T-24h` auto-balance link before wedding morning!

| State ID | Scenario / Edge Case | Exact System & UI Behavior |
| :---: | :--- | :--- |
| **`SL01–SL02`** | Women-Safe Studio Privacy Hero · Add-On Auto-Duration Math | Clearly displays *"Women-Only Private Home Studio · Exact Indiranagar Flat Unlocks Post-Booking"*; adding `Gel Removal` dynamically extends slot from `90m` -> `110m`. |
| **`SL03–SL04`** | Atomic Time-Slot + Buffer Collision · Venue Pincode Travel Slab | `acquire_time_slot_hold()` locks `[start, end + buffer]` in Postgres/Redis so double-booking is impossible; entering venue pincode auto-calculates travel fee or flags *"Outside 15 km radius — request custom travel quote"*. |
| **`SL05–SL06`** | Allergy / Hygiene Waiver · `₹500 / 50%` No-Show Deposit Gate | Mandatory skin/allergy checkbox before pay; zero unpaid calendar holds beyond `5m` checkout timer—eliminates 35% weekend no-shows! |
| **`SL07–SL08`** | Post-Pay Flat Unlock & Check-In PIN · Late Arrival Grace (`15m`) | Exact flat + Google Maps gate pin unlocks strictly post-deposit; Studio has 1-tap `Mark Late (+15m)` or `Mark No-Show (Retain Deposit)` audit button. |
| **`SL09–SL10`** | `7-Day` Bridal Cutoff + **1-Tap Reschedule Credit** · Day-Of Balance QR | Instead of cash refunds inside cutoff, client can move deposit 1× to an open date within 30d (keeps 100% cash in studio!); Studio displays crisp in-person UPI QR for remaining balance. |
| **`SL11–SL12`** | **`T+21d` Refill / Touch-Up Hook** · Verified Look Photo Review | Nail/lash/brow bookings trigger a `T+21d` refill nudge (`GLOW100` ₹100 off) via Push/WA—driving automatic monthly recurring revenue! |

---

### Track 4 · `/services` — Solo Freelancers: Design, Photography, Video/UGC, Coaching & 1:1 Calls (`@craftbymeera`)

- **Archetype Config:** `capacity_mode: project_slots + time_slots (for 1:1 calls)` · `layout: 16:10_portfolio` · `fulfillment: [remote_digital, on_site_shoot]` · `cutoff_default: 48h (before kickoff)` · `compliance: verified_solo_pro + optional_gstin` · `proof_gate: watermarked_digital_vault + balance_hard_lock`.
- **End-to-End Flow:**
  - *Fixed Package / 1:1 Call Flow:* `/services` `16:10` Portfolio Showcase → Client picks `Instagram Brand Identity Kit (₹12,000 · 7d · 2 Revs)` OR `1:1 Brand Audit Call (₹1,499 · 45m)` → Fills Structured **Project Brief** (Brand URL, Goals, Moodboard files `<=120KB` WebP) → Selects **Project Start Week** (`Week of Dec 28 · 1 Slot Left`) or Call Time Slot → Pays `50%` Kickoff Advance (`₹6,000`) or `100%` Call Fee → Auto-generates Kickoff Confirmation + Google Meet link (for calls) + Optional B2B GSTIN Invoice.
  - *Custom Project Brief → Watermarked Delivery Vault Flow:* Client submits Custom Project Brief → AI checks Meera's `weekly_project_slots` (`<1p`) → **ONLY Meera** scopes deliverables, sets **`included_revisions: 2`**, turnaround (`10d`), and sends **`₹24,000` Immutable Scope Quote (`50%` Advance `₹12,000`)** → `Booked → In Progress → Proof Ready → Delivered` → Meera uploads deliverables to **R2 Digital Delivery Vault** -> Client views **Watermarked Preview Gallery** & requests revisions (`Revision 1/2 Used`) -> Once approved, client pays final `₹12,000` UPI -> **Original Unwatermarked HD / Source Files (Figma/ZIP/MP4) Unlock Instantly!**

| State ID | Scenario / Edge Case | Exact System & UI Behavior |
| :---: | :--- | :--- |
| **`SV01–SV02`** | `16:10` Case-Study Portfolio Hero · Monthly Project Cap Full | Shows 3–6 crisp portfolio thumbnails + *"2 Project Slots Open for Jan"*; When `0` slots left, flips to *"Next Open Start: Feb 3 — Reserve Waitlist"*. |
| **`SV03–SV04`** | Structured Intake Brief (No Raw "Hi") · Immutable Scope Snapshot | Replaces messy 40-msg DMs with mandatory Goal/Deadline/Budget brief; Once `50%` paid, deliverables & `included_revisions` freeze cleanly. |
| **`SV05–SV06`** | **Revision Counter (`2/2`) + Paid Extra Revision** · Client Feedback Pause | At `2/2` revisions used, creator taps `Send Extra Revision Pack (+₹1,500)` in 1 tap (zero awkward confrontation!); If client delays feedback `>48h`, turnaround clock auto-pauses cleanly. |
| **`SV07–SV08`** | **Watermarked Proof Vault -> Final 50% Unlock** · B2B GST/SAC Invoice | Preview images/videos carry automatic subtle watermark/low-res lock; **HD download URL mints ONLY when `balance_due_paise == 0`**! Auto-captures client GSTIN for B2B SAC invoices. |
| **`SV09–SV10`** | 1:1 Paid Call Auto-Meet + `24h` Reschedule · On-Site Shoot Travel Fee | Calls auto-attach Meet/Zoom link + `T-1h` WA reminder (1 free reschedule `>24h`); Product/Portrait shoots support venue address + travel add-on. |
| **`SV11–SV12`** | Retainer / Repeat Booking Prompt · Testimonial Portfolio Pin | Post-delivery `+20m` review lets creator **1-Tap Pin Verified Client Testimonial** directly onto their portfolio hero! |

---

### Hybrid Track · Creators Offering BOTH Products & Services (Clean Separation Rule)
- Example: `@crumbstudio` sells Cakes (`Products`) AND hosts 1-on-1 Baking Workshops (`Appointments`), OR `@zariandloom` sells Ready Sarees (`Products`) AND books Bridal Styling Calls (`Services`).
- **Golden UX Guardrail:** **Products Cart** and **Time-Slot / Custom Quote Bookings** NEVER mix into one chaotic checkout! The storefront shows clean segmented tabs (`Shop / Drops` | `Book a Session` | `Custom Quote`), each running its own razor-sharp checkout sheet while sharing the buyer's single `+91` session, reward wallet, and Orders/Bookings Hub!

---

## Part 4 · Universal V1 Systems (100% Shared Across All 4 Tracks)

| Shared Engine | How It Adapts Automatically Across All 4 Tracks |
| :--- | :--- |
| **1. Zero-Retention AI Triage + `14d` Ephemeral Chat** | Reads `oven_day_caps` (Bakery), `craft_week_caps` (Boutique), `time_slots` (Salon), or `project_slots` (Services) -> replies factual open availability (`<1 paisa`, zero PII) -> **ONLY Creator approves custom feasibility & price**. Redis chat auto-purges in `14d` (`7d` post-completion). |
| **2. WhatsApp-Only Auth & 4 Dynamic Templates** | `Meta WA Auth` (`₹0.1357`) + `Resend Email` backup (`₹0`, zero SMS/DLT). The 4 approved Utility Templates use dynamic `{item_or_service}` and `{proof_or_address_note}` variables so the exact same 4 Meta templates power Bakery, Boutique, Salon, and Services! |
| **3. `90-Day` Auto-Purge Occasion & Refill Engine** | Daily `3 AM IST` `pg_cron` deletes inactive preferences `>90d`. Triggers: `T-7d` Birthday/Anniversary (Bakery/Boutique/Florist), `T+21d` Refill (Salon/Nails), `T+45d` Quarterly Brand/Shoot Refresh (Services). Segregated cleanly across Free / Pro / Ultra. |
| **4. 2-Stage Browser-to-R2 Auto-Compression** | `browser-image-compression` + `heic2any` outputs `25 KB` thumb + `<=120 KB` full WebP + SHA-256 hash (`₹0` server CPU, `$0` R2 egress) for Dish photos, Lookbook shots, Nail inspo, Garment proofs, and Portfolio work! |
| **5. Admin Ops Console (V1 Additions)** | Adds **Social Creator Verification Queue** (reviewing `OB03b` waitlisted private/new IG handles & `OB03c` handle claims) alongside KYC/FSSAI Hold Queue and Multi-Vertical Dispute Vault (Box Photo / Garment Proof / Check-In PIN / Watermarked Proof). |

---

## Part 5 · Next Design & Engineering Build Sequence (Ready on Your Go!)

This document is now your **single clean V1 specification** for the next 3 build milestones inside **`test-1`**:

1. **Milestone A — Story Onboarding Canvas (`07 - Creator Story Onboarding & Social Gate`):**
   - Design all **`10` Story Onboarding screens (`OB01–OB10` + `OB03a/b/c` Verified / Waitlist / Impersonation states)** in Mobile (`430×932`) + Desktop split preview (`1440×960`) using our locked Liquid Glass + `Manrope` + Core Pink/Lilac system.
2. **Milestone B — 4-Vertical Pitch Demo Showcase & Track-Specific Screens (`08 - 4-Vertical Pitch Demos & Service Flows`):**
   - Design the **4 Hero Brand Showcases (`/bakery`, `/boutique`, `/salon`, `/services`)** side-by-side (Mobile + Desktop) PLUS the **Track-Specific Delta Screens**:
     - *Boutique:* Measurement/Fabric Brief + Finished Garment Proof Gate (`BT03 / BT09`)
     - *Salon:* Duration+Buffer Time-Slot Picker + Post-Pay Studio Flat Unlock & Check-In PIN + `T+21d` Refill Hook (`SL03 / SL07 / SL11`)
     - *Services:* Structured Project Brief + Revision Counter (`2/2` + Extra Revision Pay Link) + Watermarked Digital Proof Vault -> HD Unlock (`SV03 / SV05 / SV07`)
3. **Milestone C — Final Reconciled V1 System Architecture & Low-Fi Wireframe Master Update:**
   - Update `06 - System Architecture, Tiers, Costing & Phase 1` (and DB schema) with `social_verifications`, `studio_archetype`, `capacity_mode` (`daily_count | time_slots | project_slots`), `revision_ledger`, and `digital_delivery_vault` so code scaffolding starts with 100% alignment.
