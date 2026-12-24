# Stage 2 (Explore) — Competitive Analysis & Hierarchical Task Analysis

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `2 — EXPLORE` (Methods 12 & 13)

---

## 1. Competitive Analysis — 3-Tier UX & Business Teardown (Method 12)

### Tier 1: Global Home-Baker Platforms `[WEB EVIDENCE]`
| Dimension | Bakesy | Hotplate | Castiron | Bake Diary | **`TheZeroApp` Advantage (India-First)** |
| --- | --- | --- | --- | --- | --- |
| **Core Strength** | Mobile custom inquiry forms + invoices; flat $10–$20/mo, 0% cut. | Weekly pre-order drops, SMS alerts, hard batch caps, automated prep lists; $0/mo (buyer-passed 5%+$0.55). | Ongoing boutique e-commerce storefront & shipping. | Simple digital order logbook. | **Unifies Bakesy's Custom Quote-to-Pay + Hotplate's Batch Caps & Prep Sheet + Buyer-Passed Fee Toggle** tuned for Indian UPI, WhatsApp & Home-Food chefs. |
| **Gap for India** | USD/Stripe-only; no UPI, WhatsApp, eggless/Jain filters, or masked home pickup safety. | Built for US SMS drops; weak on bespoke custom theme-cake quoting. | Heavy e-commerce setup; overkill for home kitchens. | No customer-facing storefront or payment gateway. | Native **UPI + Razorpay Route / Cashfree Split**, WhatsApp utility alerts, **Masked Home Address until Paid**, and 10-min mobile setup. |

### Tier 2: Indian Storefront & Link-in-Bio Tools `[WEB EVIDENCE]`
| Dimension | Swiggy Minis *(Shut Down)* | Dukaan / Shopify | WhatsApp Business Catalog | **`TheZeroApp` Advantage** |
| --- | --- | --- | --- | --- |
| **Status & Fit** | Permanently shut down—proved generic zero-workflow bio links churn. | Built for T-shirts & D2C shipping—clunky for 24–72h cake lead times, custom quotes, or prep sheets. | Zero slot limits, zero prep calendar, manual GPay screenshot chasing. | Purpose-built **Prep-Date Calendar, Oven Batch Caps, Inscription Lock, and 50% Advance Quote Links**. |

### Tier 3: Indian Food Delivery Aggregators `[WEB EVIDENCE]`
| Dimension | Zomato / Swiggy Marketplace | **`TheZeroApp` Direct Bio Link** |
| --- | --- | --- |
| **Economics & Control** | 25%–35%+ effective take rate (18%–28% base + 18% GST + PG + packaging cut + ads) + mandatory GSTIN; instant ASAP model breaks custom cakes; platform owns the customer relationship; fragile bike delivery ruins cakes. | **0% aggregator commission** (optional buyer-paid convenience fee); creator owns repeat buyers; scheduled pickup & buyer-arranged car/cab handover with timestamped box photo proof; FSSAI Basic (`₹100/yr`) sufficient below GST threshold. |

---

## 2. Hierarchical Task Analysis (HTA) — 10 Core Journeys (Method 13)

| ID | Journey & Actor | Happy-Path Atomic Sequence | Authority / Safety Gate | Mandatory Recovery Branch |
| --- | --- | --- | --- | --- |
| **J-00** | **Bio-Link Store Resolution** (`System`) | Tap `thezeroapp.store/@store_id` → Resolve `store_id` → Load store identity, Veg/Eggless tags, Neighborhood area only, Earliest Available Pickup Date, Catalog & Custom Quote entry | Strict `store_id` RLS; **exact home address hidden** | Unknown/paused store → clear notice showing next reopen date + WhatsApp *"Notify Me"* opt-in + track existing order shortcut. |
| **J-01** | **Creator 10-Min Store Launch** (`Creator`) | Sign up (Phone OTP) → Claim `@store_id` → Set Pickup Area, Lead Time & Daily Cap → Add 3+ items or enable Custom Quote → Copy Bio Link | Instant draft & preview **before** heavy KYC | KYC pending → storefront live for browsing & quote collection; guided PAN/Bank/FSSAI checklist unlocks live PG payouts. |
| **J-02** | **Fixed / Personalized Catalog Order** (`Buyer`) | Browse without login → Pick Cake/Meal → Select Weight, Egg/Eggless, Flavor, Inscription, Allergy Note → Pick Date & Slot → Review upfront INR (incl. fee if toggled) → Quick OTP → Pay UPI/Card | Server owns quote (paise/INR) & slot inventory; **no unpaid order enters Prep Queue** | Slot fills during checkout → cart preserved, next open slot suggested; UPI pending → calm `/payment/checking` (15s reassurance, 45s Ref # exit, locked Pay). |
| **J-03** | **Custom Cake Request → Quote → Pay** (`Buyer` + `Creator`) | Buyer starts Custom Cake brief → Uploads 1–5 ref photos, date, weight, eggless, budget → Creator reviews in Studio → Enters Price + 50% Advance (or 100%) + Cutoff → Buyer receives 1-tap Pay Link → Pays | Quote locks immutable snapshot (photos + text + price + cutoff); quote expires if unpaid past 24h timer | Creator unavailable for date → 1-tap alternate date suggestion; Expired quote → buyer taps *"Ask Creator to Re-open Quote"*. |
| **J-04** | **Daily Prep Sheet & Oven Workflow** (`Creator`) | Open **Prep View** grouped by Due Date (`Today / Tomorrow / Sat`) → Review auto-summed ingredients/sponges + explicit Eggless/Inscription tags → Advance `Confirmed → Baking → Ready` | Sequential status transitions; triggers buyer progress update | Last-minute capacity spike → 1-tap **Pause Date / Close Batch** stops new orders without breaking active ones. |
| **J-05** | **Masked Address Unlock & Code Handover** (`Buyer` + `Creator`) | Payment verified → Buyer sees Exact Pickup Pin + Gate Instructions + 4-digit Pickup Code / QR → Arrives or sends cab → Creator verifies code + optional *Packed Photo* → `Handed Over` | One-time handover lock; photo proof timestamped for cab/courier handoffs | Wrong code blocks handover; Cab pickup logs driver/vehicle note + intact box photo. |
| **J-06** | **Weekly Drop / Batch Cap Run** (`Creator` + `Buyer`) | Creator creates Timed Drop (*"Sat Sourdough — 20 Loaves"*, max per phone) → Shares `@store_id` on IG Stories → Inventory decrements atomically per verified payment → Hits `0` → Auto `Sold Out` | Atomic inventory lock during payment window (5-min hold) | Abandoned payment releases batch slot back to pool automatically; Sold-Out captures waitlist alerts. |
| **J-07** | **Balance Collection (50% Deposit Orders)** (`Creator` + `Buyer`) | Order hits `Ready` → System prompts remaining 50% balance via 1-tap UPI link (or marks paid at pickup) → Full balance settled before `Handed Over` | Server tracks `advance_paid`, `balance_due`, `total_inr` in integer paise | Balance unpaid at handover → clear blocking warning; creator sends instant UPI link or records audited cash/UPI override. |
| **J-08** | **Cancellation, Cutoff & Split Refund** (`Buyer` + `Creator`) | Buyer requests cancel → System evaluates creator's cutoff rule (`>24h/48h full refund`, `<24h non-refundable`) → Creator approves/processes via PA split reversal | Automated Razorpay Route / Cashfree Split reversal + immutable ledger entry | Inside non-refundable window → explains baked-ingredient policy + reschedule option; creator retains override / goodwill refund option with reason tag. |
| **J-09** | **Creator Analytics, Payouts & Repeat Reorder** (`Creator` + `Buyer`) | Creator views KPI counts (`Baking / Ready / Handed Over`), Order Trends, Pickup Zone, Payout Ledger, Buyer CRM & Review-to-Reward ROI; Returning buyer triggers 1-tap Reorder | Current-menu & open-date revalidation on reorder | Discontinued seasonal item → notifies buyer cleanly and suggests creator's current specials. |
