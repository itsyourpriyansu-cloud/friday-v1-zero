# Stage 4 (Listen) — Store-Scoped Analytics, Search Recovery & Continuous Loop

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `4 — LISTEN` (Methods 34–38 + Ongoing Activities 39–42)

---

## Full-Cycle Research Conclusive Statement

> With all 4 research stages (`42/42` UX methods & ongoing activities) complete, `TheZeroApp` is instrumented from Day 1 to measure creator launch friction, Instagram WebView checkout drop-offs, custom quote conversion, post-handover review-to-reorder lift, and repeat buying—without ever collecting invasive PII.

---

## 1. Three Non-Intrusive Contextual Micro-Surveys (Method 34)

| ID | Trigger Moment | Prompt | Format | Cap |
| --- | --- | --- | --- | --- |
| **SV-01 · Buyer Pickup Pulse** | 10–20 min after `Handed Over` | *"How smooth was ordering from `@store` today?"* | 1–7 SEQ + quick tags (*Menu · Customizing · UPI Pay · Pickup*) | Max 1× / 21 days |
| **SV-02 · Custom Quote Pulse** | After custom cake quote paid | *"Was requesting and booking your custom cake clear?"* | 1–7 SEQ + optional 1-line note | Max 1× / 30 days |
| **SV-03 · Creator Weekend Pulse** | Sunday 9 PM in Studio | *"Did TheZeroApp save you time during this weekend's orders?"* | 3-choice (*Saved Hours · Neutral · Slowed Me Down*) + note | Once weekly |

---

## 2. Day-1 Analytics Schema — 26 Zero-PII Store-Scoped Events (Method 35)

*Every event includes `{ store_id, creator_archetype, surface, browser_env (ig_webview|wa_webview|safari|chrome) }` and **strictly zero raw PII** (no phone, address, or PAN).*

- **Buyer Storefront & Checkout (10 Events):** `store_link_opened`, `category_or_eggless_filtered`, `item_personalizer_opened`, `inscription_preview_confirmed`, `slot_selected`, `slot_full_fallback_shown`, `checkout_otp_completed`, `payment_attempt_created (fee_mode: creator|buyer)`, `payment_checking_duration (hit_45s_recovery)`, `payment_verified`.
- **Custom Cake & Quote Funnel (6 Events):** `custom_request_started`, `custom_request_submitted (photo_count)`, `creator_quote_sent (deposit_pct)`, `quote_link_opened`, `quote_expired_reopen_clicked`, `balance_payment_completed`.
- **Creator Operations & Launch Health (10 Events):** `creator_store_claimed`, `first_link_published (elapsed_min)`, `kyc_step_completed`, `batch_drop_created`, `batch_cap_reached_sold_out`, `date_paused_by_creator`, `prep_sheet_viewed`, `order_status_advanced`, `pickup_code_verified (with_box_photo)`, `refund_processed (within_cutoff|override)`.

---

## 3. Bakery & Home-Food Search-Log Recovery (Method 36)

- **Top 30+ Predicted Indian Buyer Queries:**
  - *Cakes & Celebrations:* `eggless`, `bento cake`, `chocolate truffle`, `red velvet`, `biscoff`, `rasmalai cake`, `pineapple`, `fondant`, `theme cake`, `half kg`, `1 kg`, `sugar free`, `gluten free`, `pinata`
  - *Bakes & Hampers:* `brownies`, `cookies`, `sourdough`, `cheesecake`, `tiramisu`, `cupcakes`, `hamper`, `diwali box`, `tres leches`, `babka`
  - *Home Food & Cloud Kitchen:* `biryani`, `thali`, `jain`, `no onion`, `pickle`, `laddoo`, `home meal`, `tiffin`, `healthy bowl`, `weekend special`
- **Zero-Result Recovery:** Calm neutral copy (*"No exact match on `@store`'s menu"*) → Fuzzy dietary suggestion (e.g., `"theme cake"` / `"red velvet"` → **1-Tap Custom Cake Request**) + Store's Top 4 Bestsellers.

---

## 4. Support Taxonomy & Continuous Iteration Loop (Method 37–42)

| Tag Code | Theme | Owner | SLA |
| --- | --- | --- | --- |
| `IG_WEBVIEW_PAY_LAG` | UPI redirect stall inside Instagram in-app browser | Payments + UX | 24h |
| `KYC_PAYOUT_STUCK` | PAN / Bank / MSME / FSSAI split-account delay | Onboarding Ops | Same day |
| `QUOTE_EXPIRED_FRICTION` | Buyer missed quote timer or wants price edit | Studio UX | Weekly |
| `CAB_DAMAGE_DISPUTE` | Fragile cake transit claim (verify box photo) | Trust & Safety | Immediate |
| `SLOT_CAP_CONFUSION` | Creator unsure how lead time & daily cap interact | Calendar UX | Weekly |
| `FEE_TOGGLE_QUESTION` | Confusion over 2.36% PG vs Buyer Convenience Fee | Pricing Copy | Weekly |
| `ALLERGY_OR_EGG_MISS` | Dietary tag missed in Prep Sheet | Prep UX | **P0 — Immediate** |
| `ADDRESS_PRIVACY_ALERT` | Any unmasked home pin exposure | Security | **P0 — Immediate** |

- **Bi-Weekly Triage (38):** `Priority = Severity (1–4) × Weekly Impact (1–5) × Frequency (1–5)` (`>= 40` = Hotfix before weekend bake rush).
- **`<5 Min` Zero-Training Litmus Test (40):** Any first-time home baker creates their `@store_id` link, adds 3 items, and sends 1 test custom quote in under 10 minutes with zero manual.
- **Change-Impact Gate (41) & Opt-In Panel (42):** Unchecked DPDP-safe opt-in inside Creator Settings (*"Join our 10-min monthly Baker Advisory chats"*) feeds real Hyderabad & India metro creators back into Stage 1 Discover.
