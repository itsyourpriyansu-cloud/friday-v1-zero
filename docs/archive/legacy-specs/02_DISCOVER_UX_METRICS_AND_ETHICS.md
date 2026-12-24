# Stage 1 (Discover) — UX Metrics, Ethics, Governance & Source Ledger

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `1 — DISCOVER` (Ongoing Activities 07–11)

---

## 1. Stakeholders & RACI Governance (Activity 07)

| Role | Accountability | Review Cadence |
| --- | --- | --- |
| **Product Founder (`TheZeroApp`)** | **Accountable (A)** for pricing tiers, RBI/PG compliance structure, city launch scope, and phase gates. | Approves stage gates before moving into visual design and build. |
| **Product Designer** | **Responsible (R)** for research synthesis, information architecture, design system architecture, Desktop & Mobile PWA design, and usability audits. | Maintains 1:1 parity across research specs and product designs. |
| **Pilot Creator Advisors (Bakers & Home Chefs)** | **Consulted (C)** on custom cake quote realism, daily prep-sheet grouping, masked pickup safety, and fee-toggle framing. | 5-creator dry run before public launch. |
| **Platform Engineering** | **Consulted (C) & Informed (I)** on multi-tenant `@store_id` routing, RBI split-settlement webhooks, PWA WebView behavior, and RLS isolation. | Audits state machines (`05`) and event schema (`07`) before implementation. |

---

## 2. Expert Standards Library (Activity 08)

| Domain | Authority | Binding Rule for `TheZeroApp` |
| --- | --- | --- |
| **Mobile & Desktop Conversion** | **Baymard Institute** | Zero forced pre-browse login; upfront server-quoted INR totals (including transparent convenience fee if enabled); cart preserved across auth & retries. |
| **Accessibility** | **W3C WCAG 2.2 AA** | >=4.5:1 normal text contrast (`>=3:1` large text/UI); `>=44×44pt` touch targets (`>=48pt` kitchen actions); `2.4.11` Focus Not Obscured; `3.3.8` Accessible OTP Auth; `1.4.1` Non-Color Status. |
| **Payments & Payouts** | **RBI PA Master Directions / NPCI / Razorpay** | Strictly escrow split-settlement (`Razorpay Route` / `Cashfree Easy Split`) or BYO-PG; honest `/payment/checking` polling; zero double-charge traps. |
| **Privacy & Food Safety** | **India DPDP Act 2023 & FSSAI FoSCoS** | Explicit consent; strict store-level tenant isolation; masked residential pickup address until payment clears; clear FSSAI & dietary disclosures. |
| **Human-Centered Process** | **ISO 9241-210 / NN/g** | Research before visual styling; clear human microcopy with zero internal enums; measurable usability benchmarks (`SUS >= 82`, `SEQ >= 6.0`). |

---

## 3. Ethical Research, Home-Safety & Privacy Charter (Activity 09)

1. **Zero Dark Patterns:** No fake countdown urgency timers, no fake crossed-out discounts, no pre-checked marketing opt-ins, and no hidden checkout fees.
2. **Residential Address Protection (Creator Safety First):** A home creator's flat/house number and exact map pin are **never exposed publicly** on `@store_id`. Public pages display neighborhood/area only (e.g., *"Jubilee Hills · ~3 km"*); exact pickup directions unlock strictly after verified payment.
3. **Zero Forced Pre-Browse Login:** Buyers browse the creator's entire catalog, prices, eggless filters, and earliest open pickup date before entering a phone number.
4. **Strict Store Isolation (`store_id` RLS):** Buyer order histories, contact details, and saved notes belong strictly to the creator's store. Creator A can never view or message Creator B's buyers.
5. **Honest Allergy & Eggless Boundary:** Creators can mark items `100% Eggless` or `Contains Egg`, while buyer allergy notes display a clear notice (*"Prepared in a home kitchen that may handle nuts, dairy, or gluten — confirm severe allergies directly with the creator"*).
6. **Perishable Refund Honesty:** Non-refundable prep cutoffs (e.g., *24h prior to pickup*) are displayed plainly **before** payment—never hidden in fine print.
7. **Handover Photo Accountability:** For buyer-booked cabs/couriers, creators can attach a 1-tap timestamped *"Packed & Intact"* handover photo so fragile cake disputes are resolved fairly.

---

## 4. Verified Web Source Ledger (Activity 10)

| ID | Source | Evidence Extracted | Confidence |
| --- | --- | --- | --- |
| `SRC-01` | Market Reports (`thebakingtools.com`, `unicapp.in`) | India bakery market ~$16.4B (scaling to $30B+); cake market ~$2.38B (>13% CAGR); rapid home-baker rise. | `[WEB EVIDENCE]` |
| `SRC-02` | Indian Home-Baker VoC (`tezzu.in`, `trufflenationonline.com`, `mypadosi.in`) | Instagram discovery + WhatsApp checkout; "Price?" DM fatigue, late cancellations, buried notes, fragile cake delivery, eggless demand. | `[WEB EVIDENCE]` |
| `SRC-03` | Startup News (`indianstartuptimes.com`, `techcrunch.com`) | Swiggy Minis officially shut down; Dukaan & DIY storefronts fill partial gap without baker-specific workflows. | `[WEB EVIDENCE]` |
| `SRC-04` | Baker SaaS Benchmarks (`brevl.co`, `myporch.app`, `hotplate.com`, `bakeqo.com`) | Bakesy ($10–$20/mo, 0% fee, custom forms), Hotplate ($0/mo, buyer-passed 5%+$0.55, batch drops & prep lists), Castiron, Bake Diary. | `[WEB EVIDENCE]` |
| `SRC-05` | Razorpay & Cashfree Docs (`razorpay.com`, `cashfree.com`, `rbi.org.in`) | Standard PG fee 2% + 18% GST (2.36%), ₹0 setup/AMC; RBI PA Master Directions mandate escrow split-settlement (Route / Easy Split) & sub-merchant KYC. | `[WEB EVIDENCE]` |
| `SRC-06` | FSSAI FoSCoS (`fssai.gov.in`, `tableandfork.com`, `fandbos.com`) | Basic Registration ₹100/year for home bakers & cloud kitchens up to ₹1.5 Cr annual turnover. | `[WEB EVIDENCE]` |
| `SRC-07` | Baymard Institute Mobile Checkout Studies | 79%–80% mobile cart abandonment; 40% surprise fees, 18%–24% forced login, 17% form complexity. | `[WEB EVIDENCE]` |
| `SRC-08` | W3C WAI WCAG 2.2 AA & MeasuringU | `1.4.3` 4.5:1 contrast, `2.4.11` focus not obscured, `2.5.8` target sizes, `3.3.8` accessible OTP; SUS 68 average / 80+ top-tier. | `[WEB EVIDENCE]` |
| `SRC-09` | India DPDP Act 2023 & NPCI UPI UX Standards | Explicit consent, data minimization, multi-tenant segregation; honest UPI pending verification UX. | `[WEB EVIDENCE]` |
| `SRC-10` | Meta India WhatsApp Business Cloud API Pricing | Utility/Auth `₹0.115 + GST` (~`₹0.136`/msg); Marketing `₹0.863 + GST`; Service first 1,000/mo free; `₹0` BSP markup via direct Cloud API. | `[WEB EVIDENCE]` |

---

## 5. UX Metrics Tree — HEART + Operational Zero-Defect Targets (Activity 11)

### 5.1 Experience Metrics (HEART)
| Dimension | Metric | Target `[HYPOTHESIS]` |
| --- | --- | --- |
| **Happiness** | Buyer & Creator Single Ease Question (SEQ) + SUS | `SEQ >= 6.0 / 7` · `SUS >= 82` |
| **Engagement** | Bio-Link Click → Menu View → Checkout/Quote Start; Repeat Reorder Rate | `>= 35%` repeat buyer rate at 60 days |
| **Adoption** | Creator Time-to-First-Published-Link (`@store_id` live) | **`<= 10 minutes`** |
| **Retention** | Paid Creator 90-Day Retention (Active 15+ orders/mo cohort) | `>= 85%` |
| **Task Success** | Fixed Catalog Checkout (`<= 90s`); Custom Quote Submission (`<= 2m`); Quote-to-Pay Conversion | `>= 92%` task completion |

### 5.2 Zero-Defect Operational Guardrails
| Area | Guardrail Metric | Target |
| --- | --- | --- |
| **Home Safety** | Exact residential address shown before verified payment | **Strictly `0`** |
| **Oven Capacity** | Orders accepted past creator's daily batch cap | **Strictly `0`** |
| **Payments** | Duplicate charges or unpaid orders entering `Confirmed / Baking` | **Strictly `0`** |
| **Compliance** | Unverified sub-merchant payout bypasses or cross-store data leaks | **Strictly `0`** |
| **Handover** | Duplicate pickup code redemptions | **Strictly `0`** |
