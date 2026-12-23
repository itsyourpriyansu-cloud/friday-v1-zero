# Stage 2 (Explore) — Information Architecture, Tree Audit, Flows, State Machines & Threat Model

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `2 — EXPLORE` (Methods 16–18 + Ongoing Activities 19–23)

---

## 1. Functional Information Architecture — Three Connected Surfaces (Method 16)

### 1A. Buyer Storefront PWA (`thezeroapp.store/@store_id` — Mobile & Desktop Web)
1. **Storefront & Catalog (`/`, `/menu`)** — Store Identity (Name, Verified FSSAI/Eggless tags, Neighborhood distance band only, Earliest Available Pickup Date) → Search & Dietary/Category/Sort Filters (`All`, `Signature Cakes`, `Bento`, `Brownies`, `Batch Drops`, `Home Meals`; `100% Eggless`, `Walnut-Free`, `Jain`) → Active Timed Batch Drops → Custom Cake Request entry.
2. **Item Personalizer & Custom Cake Brief (`/item/:id`, `/custom-request`)** — Multi-photo gallery, Weight/Size options, Egg/Eggless selection, Flavor/Filling, Verified Cake Inscription input + preview, Allergen & shelf-life disclosures, verified buyer reviews; Custom Cake flow adds 1–5 reference photo uploads, tier/budget brief, and preferred pickup date.
3. **Offers, Slot, Cart & Checkout (`/offers`, `/cart`, `/checkout`, `/payment/checking`, `/quote/:token`)** — Store promo & unlocked review-reward vault (with minimum-order progress guard), Calendar Date & Time Window Picker (showing open/limited/full states), Fulfillment Choice (*Self-Pickup* or *Buyer-Booked Cab*), Transparent Fee Line, Perishable Cutoff Summary, JIT `+91` 4-digit OTP (90-day session), UPI/Card Checkout + timeout-safe retry.
4. **Orders, Messages, Tracking & Account (`/orders`, `/orders/:id`, `/messages`, `/account`, `/settings`)** — Live 4-stage Prep Tracker (`Confirmed → Baking → Ready → Handed Over`), Unlocked Exact Pickup Pin & Gate Note (post-payment only), 4-Digit Handover Code / QR Pass, Remaining Balance Pay gate (for 50% deposits), Digital Tax/FSSAI Receipt, Dual Cancellation (`>24h` instant UPI refund vs `<24h` baked cutoff), Baker Messages thread (box photos, alternate-date proposals, recovery replies), Post-Handover Review & Reward unlock, 1-Tap Reorder, and Full Settings (`EN / Hindi / Telugu`, saved drop landmarks, saved UPI refund handle, notification channels, privacy/session reset).

### 1B. Creator Studio (`thezeroapp.store/studio` — Desktop & Mobile PWA)
1. **Onboarding & Overview (`/studio/onboarding`, `/studio`)** — `+91` OTP & archetype selector, `@store_id` handle availability check, draft-first preview, non-blocking guided KYC (PAN + penny-drop bank + optional ₹100 FSSAI Basic), Today KPIs (`Baking`, `Ready`, `Handed Over`), Order Trends, Masked Pickup Zone, Live Orders & Quote Inbox.
2. **Orders, Daily Prep Sheet, Handover & Quotes (`/studio/orders`, `/studio/prep-sheet`, `/studio/quotes`)** — Due-date grouped queue, auto-summed Daily Baking Totals (sponges, boxes, dietary/inscription callouts), printable `A4 / 80mm KOT` sheet, Custom Quote composer (`50% Advance` / `100%`, `24h` expiry, `2-Tier Cab` rule, Alternate-Date suggestion, Expired Quote re-open), Timestamped Intact Box Photo capture, 4-Digit PIN Verifier + Unpaid Balance Hard-Lock, and Late-Cancel Dispute Vault.
3. **Menu, Timed Drops & Oven Calendar (`/studio/menu`, `/studio/drops`, `/studio/calendar`)** — Multi-photo dish uploader (up to 5 photos, auto-WebP compression `<=120 KB`), weight/price variants, instant `LIVE / PAUSED` stock switches, Timed Batch Drop builder (`Max Boxes`, `Max / Phone`, atomic oversell lock, waitlist notify), Daily Oven Cap calendar (`-1/+1` slot, block date, Vacation Pause Mode).
4. **Payouts, Review Hook, CRM, Brand & Settings (`/studio/payouts`, `/studio/reviews`, `/studio/crm`, `/studio/brand`, `/studio/settings`)** — T+1 RBI Split Settlement Ledger (`Razorpay Route` / `Cashfree Split`), `Buyer Pays Fee` vs `Studio Absorbs` toggle, Perishable Cutoff Rules, Bio Link + Printable Box QR Sticker Kit, Review-to-Reward Hook Manager (reward type, min-order, expiry, grandfathered code protection, ROI tracking, per-dish pinned quote & 3★ recovery), Owned Buyer CRM & CSV export, Pickup Pin Privacy & FoSCoS FSSAI guide, Store Branding & Contrast-Safe Customizer, Helper Seats & Subscription Plan (`Starter ₹0` / `Pro ₹799` / `Scale ₹1,999`).

### 1C. Public Acquisition Site (`thezeroapp.store`) & Platform Trust Ops
- **Marketing Site:** Value proposition + live `@store_id` handle claim, interactive `0% vs 26%+` aggregator savings calculator, 4 core feature proofs, transparent INR pricing tiers, FSSAI Basic (`₹1.5 Cr`) & payout compliance FAQ.
- **Platform Trust & Ops Console:** KYC / FSSAI verification hold queue, penny-drop retry anomaly flags, chargeback / late-cancel dispute evidence vault (box photos + oven timestamps), and live infrastructure cost/health monitor.

---

## 2. Text-Only Tree Test — 12 Findability Tasks (Method 17)

| # | User / Creator Task | Target IA Path | Taps / Clicks | Result |
| --- | --- | --- | --- | --- |
| T-01 | Check earliest available cake date & eggless items without signing in | `/@store` → Earliest Date / Eggless Filter | 1 | **PASS** |
| T-02 | Customize a 1 kg eggless cake with inscription & book Saturday 5 PM | `/@store` → Item → Personalize → Checkout | 3 | **PASS** |
| T-03 | Upload reference photos to request a custom 2-tier cake quote | `/@store` → Custom Cake → Submit Brief | 2 | **PASS** |
| T-04 | Pay 50% advance from a creator's quote link | `/quote/:token` → Review Snapshot → Pay UPI | 2 | **PASS** |
| T-05 | Find exact apartment pickup address & 4-digit code after paying | `/orders/:id` → Unlocked Pickup Details & Code | 1 | **PASS** |
| T-06 | Pay remaining 50% balance before sending a cab | `/orders/:id` → Pay Balance | 1–2 | **PASS** |
| T-07 | Creator: Quote a pending custom cake request with 50% advance | `/studio` → Quote Inbox → Enter INR → Send Link | 2 | **PASS** |
| T-08 | Creator: See total sponges & boxes to bake for Saturday morning | `/studio/prep-sheet` → Select Saturday | 2 | **PASS** |
| T-09 | Creator: Block Sunday because oven is fully booked | `/studio/calendar` → Select Sunday → Close Date | 2 | **PASS** |
| T-10 | Creator: Verify pickup code & attach packed-cake photo for cab | `/studio/orders/:id` → Verify Code + Snap Photo | 2 | **PASS** |
| T-11 | Creator: Turn on Buyer-Paid Convenience Fee so menu payout is ~100% | `/studio/payouts` → Fee Toggle On | 2 | **PASS** |
| T-12 | Creator: Copy Instagram bio link & download packaging QR | `/studio/payouts` or `/studio/settings` → Share Link/QR | 1–2 | **PASS** |

---

## 3. Six Core System User Flows & Authoritative State Machines (Method 18)

### Core Flows
1. **FLOW 01 — Creator 10-Min Launch & KYC Gate:** Claim `@store_id` → Set Masked Area, Lead Time, Oven Caps → Draft Menu → Publish Bio Link (Instant Preview) → Guided PAN/Bank/FSSAI KYC unlocks Live Payouts.
2. **FLOW 02 — Buyer Preset Catalog & Slot Checkout:** Bio Link → Zero-Login Browse → Personalize (Weight/Eggless/Inscription) → Open Slot Hold → JIT `+91` OTP → `/payment/checking` → Verified Order + Exact Address Unlock.
3. **FLOW 03 — Custom Cake Request → Quote → 50% Advance → Balance:** Photo Brief → Creator Quote Composer → Time-Bound Pay Link → Immutable Snapshot Lock → Prep Calendar → Ready Box Photo + Balance Gate → Settled.
4. **FLOW 04 — Timed Batch Drop & Atomic Inventory Lock:** Drop Open → Atomic Stock Decrement on Verified Pay (`5-min` checkout hold) → Auto `Sold Out` → Waitlist Notify.
5. **FLOW 05 — Prep-Date Workflow, Handover Code & Review Hook:** Prep Sheet Grouping → `Confirmed → Baking → Ready` → 4-Digit Code Verify + Timestamped Intact Box Photo → `Handed Over` → `+20m` Verified Review Prompt → Reward Unlock & Per-Dish Rating Sync.
6. **FLOW 06 — Cutoff Cancellation, Split Refund & Reorder:** Cutoff Policy Check (`>24h` Full Instant UPI Refund vs `<24h` Baked Shield + Reschedule / Dispute Vault) → RBI Split Reversal / Creator Override → Revalidated 1-Tap Reorder.

### Authoritative State Machines

#### Preset Catalog Order Lifecycle
`DRAFT_CART` → `SLOT_HELD (5m)` → `PAYMENT_CHECKING` → `CONFIRMED (Paid & Address Unlocked)` → `BAKING_OR_PREPPING` → `READY_FOR_PICKUP` → `HANDED_OVER (Code Verified Once + Optional Box Photo)` → `COMPLETED` → `REVIEW_REWARD_ELIGIBLE`  
*(Recovery Branches: `PAYMENT_FAILED` holds slot briefly for instant retry or releases back to pool without entering Prep Sheet; `CANCELLED_REFUNDED` follows creator cutoff rule via RBI split reversal.)*

#### Custom Cake Quote-to-Pay Lifecycle
`QUOTE_REQUESTED` → `QUOTED (Single-Use 24h Link Sent)` → `ADVANCE_PAID (50% Locked & Slot Reserved)` → `BAKING` → `READY_BALANCE_DUE` → `FULLY_PAID` → `HANDED_OVER (Code + Box Photo)`  
*(Recovery Branches: `QUOTE_DECLINED_ALT_DATE` proposes next open date; `QUOTE_EXPIRED` preserves brief with 1-tap Re-open Request.)*

---

## 4. Explore Ongoing Standards & Threat Model (Activities 19–23)

- **19. Evidence-Based UX Principles:** Baymard zero-login browse & upfront pricing; Hick's Law concise navigation; Fitts's Law forgiving touch targets (`>=48pt` for kitchen use); error prevention over post-facto apologies.
- **20. Functional Accessibility From Day 1 (WCAG 2.2 AA):** Minimum `4.5:1` contrast for normal text (`3:1` large text/UI), `>=12px` readable minimum body/meta text, tabular numerals on all INR prices & timers, `44×44pt+` touch targets, visible focus rings, `autocomplete="one-time-code"` + paste on OTP, and non-color-only dietary/status indicators.
- **21. Feature-to-Need Governance (Scope Discipline):** P0 = Bio-Link Storefront, Personalizer, Custom Quote-to-Pay, Timed Drops, Prep Calendar/Caps, UPI PG + Fee Toggle, Masked Pickup & Code Handover, Post-Handover Review-to-Reward Loop. **Explicitly Excluded from V1:** Own delivery rider fleet, gamified leaderboards, dine-in table POS, and aggregator-style public marketplace discovery feeds.
- **22. Indian Cultural & Creator Context:** Strict `100% Eggless` vs `Contains Egg` separation, Jain/No-Onion-Garlic tags for home-food chefs, festival hamper drops (Diwali, Rakhi, Christmas), WhatsApp-first buyer notifications, regional language preferences (`English`, `Hindi`, `Telugu`), and apartment-gate pickup etiquette.
- **23. Six-Vector Security, Safety & Compliance Threat Model:**
  1. *Home Address Doxxing:* Public API returns area/radius (~3 km) only; exact street/flat field is server-gated strictly to authenticated `payment_status == VERIFIED` order owners.
  2. *Fake Orders & Unpaid Baking Loss:* No order reaches `Confirmed` or `Prep Sheet` without verified advance/full payment webhook.
  3. *Egg / Severe Allergy Liability:* Explicit mandatory Egg/Eggless selection + non-allergen-free home-kitchen disclosure before checkout.
  4. *RBI Payment Aggregator Violation:* Zero fund pooling in platform current account; strictly RBI-licensed split-settlement (`Razorpay Route` / `Cashfree Easy Split`) or creator-owned PG keys.
  5. *Fragile Cab Delivery Disputes:* Explicit buyer-risk 2-tier cab notice + timestamped creator *"Intact Box Handover Photo"* stored with order record.
  6. *Cross-Creator Data Isolation:* PostgreSQL Row-Level Security (`store_id`) prevents any cross-store buyer, pricing, or payout leakage under DPDP Act 2023.
