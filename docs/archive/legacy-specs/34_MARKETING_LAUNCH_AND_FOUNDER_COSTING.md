# TheZeroApp — Go-To-Market Scope & Founder Costing Ledger

**Status:** Canonical Business, Compliance & Financial Data for `thezeroapp.store` + Off-App Lifecycle Touchpoints

---

## Part 1 · Acquisition Website & Off-App Lifecycle Touchpoints

### A. Public Acquisition Website (`thezeroapp.store`)

| Section | Core Functional Content |
| :--- | :--- |
| **1. Hero & `@handle` Claim** | Value proposition: *"Sell direct from your Instagram bio. Keep 100%."* + live `@handle` availability checker + live storefront preview. |
| **2. Interactive 0% vs 26% Commission Calculator** | Monthly order slider (`₹25k` to `₹3L/mo`): compares `Swiggy / Zomato (26%+ cut)` vs `TheZeroApp (0% commission · T+1 Bank)` and calculates annual `INR` savings + box-count equivalent. |
| **3. Four Core Product Pillars** | (a) Custom Cake Quote Inbox & 50% Split Advance · (b) Timed Batch Drops & Atomic Waitlist · (c) Timestamped Box Finish Photo Proof + 4-Digit PIN · (d) Contrast-Safe Store Branding & Masked Home Address Privacy. |
| **4. Pricing Matrix (Transparent INR)** | **Starter `₹0/mo`** (40 orders/mo, bio link + QR + buyer 2% fee mode) · **Creator Pro `₹799/mo`** (Unlimited orders, Quote Composer, Timed Drops, Prep Sheet, 4 automated WhatsApp triggers) · **Studio Scale `₹1,999/mo`** (3 helper seats, custom domain, GST CSV). |
| **5. Baker Compliance & Trust FAQ** | Plain-English answers on **FSSAI Basic Registration (`up to ₹1.5 Cr/yr` turnover effective Apr 2026 · `₹100/yr` via FoSCoS Form A · no home kitchen pre-inspection)**, Razorpay Route T+1 payout safety, and masked pre-pay pickup zones. |

### B. Off-App Distribution & Lifecycle Touchpoints

| Touchpoint | Format & Content | Trigger Event |
| :--- | :--- | :--- |
| **WhatsApp Template 1 — Order Confirmed + PIN** | Meta Utility Template (`Order #ZX-411 · ₹1,650 Paid · Pickup 4:30 PM · Code 7194 · View Address`) | Buyer UPI payment captured |
| **WhatsApp Template 2 — Box Finish Photo Proof** | Meta Utility Template with `<=120 KB` image header (`Your Belgian Truffle is packed! Photo before dispatch + balance check`) | Baker captures box finish photo |
| **WhatsApp Template 3 — Quote / Alt Date Pay Link** | Meta Utility Template (`Crumb Studio priced your 2 kg cake at ₹3,200 · Pay 50% Advance (₹1,600) in 1 tap · Expires 24h`) | Baker sends custom quote |
| **WhatsApp Template 4 — Waitlist Back-in-Stock Alert** | Meta Utility/Marketing (`3 Weekend Sourdough Boxes just opened! Grab before 4 PM`) | Baker adds drop stock / reopens batch |
| **Instagram Story & Box Sticker Kit** | Drop countdown share asset + printable `4×4 in` packaging QR sticker (`thezeroapp.store/@crumbstudio`) | Exported from Creator Studio |

---

## Part 2 · Founder Costing & Financial Management Plan (INR)

### 1. Fixed Monthly Infrastructure Stack (Founder Out-of-Pocket)

| Component | MVP / Day-1 (`0–50 Bakers`) | Growth (`500 Active Bakers`) | How Cost Stays Near Zero |
| :--- | :--- | :--- | :--- |
| **Domain (`thezeroapp.store`)** | `₹235 / mo` (`~₹2,800/yr`) | `₹235 / mo` | Fixed annual registrar spend |
| **Frontend + Edge CDN (`Cloudflare Pages / Vercel`)** | `₹0 / mo` (Hobby / Free) | `₹1,700 / mo` (`$20/mo` Pro) | Cache public `@handle` menus at edge (`stale-while-revalidate`) |
| **Database + Auth (`Supabase Postgres`)** | `₹0 / mo` (Free tier) | `₹2,150 / mo` (`$25/mo` Pro) | Index `store_slug`, `order_date`, archive old carts >30 days |
| **Image Storage + CDN (`Cloudflare R2`)** | `₹0 / mo` (`<10 GB` free) | `₹450 / mo` (`~30 GB`, `$0` egress) | **Enforced `<=120 KB` WebP compression cuts storage by 99% vs 18 MB raw photos** |
| **Monitoring, Email & Analytics (`PostHog + Sentry + Resend`)** | `₹0 / mo` (Free tiers) | `₹1,500 / mo` | Log errors cleanly without bloat |
| **Total Fixed Founder Burn** | **`₹235 / mo`** | **`₹6,035 / mo`** | Covered completely by **9 Creator Pro bakers** |

---

### 2. Variable Per-Baker & Per-Order Costs (`INR` — Verified Live Rates)

| Cost Item | Verified India Unit Rate | Who Pays / Recovery Rule |
| :--- | :--- | :--- |
| **Payment Gateway (`Razorpay Standard + Route Split`)** | `2.00% + 18% GST = 2.36%` gateway fee (+ `~0.1%–0.25% + GST` Route sub-transfer add-on; 0% platform promo up to ₹5L / 90 days on eligible new merchant accounts) | **Recommended Default:** Buyer pays flat `2% Convenience Fee` so the baker keeps ~100% and ZeroApp suffers **`₹0` PG burn**. |
| **Bank Penny-Drop KYC** | `~₹2.50` / verification (one-time) | Absorbed by founder once per verified bank account (retry capped at 3 attempts/baker). |
| **WhatsApp Business Cloud API (`Meta India Direct Per-Message Model`)** | **Utility / Auth:** `₹0.1150` + GST (`~₹0.1357`) per delivered message (× 4 triggers = **`₹0.54 / order`**)<br>**Marketing (Waitlist):** `₹0.8631` + GST (`~₹1.02`)<br>**Service (24h window):** First `1,000/mo` FREE, then `₹0.1150`<br>**BSP Fee:** **`₹0`** via direct Meta Cloud API | **Creator Pro (`₹799/mo`) & Scale (`₹1,999/mo`):** Includes up to `500 orders/mo` (`~₹270` max Meta burn).<br>**Starter (`₹0/mo`):** Uses free **browser Web Push + Email + manual `wa.me` share** (`₹0` Meta API burn). |
| **DLT SMS OTP Fallback** | `~₹0.15 / OTP` | Primary buyer/baker auth uses 90-day session persistence + Meta Auth (`₹0.115`), keeping SMS near zero. |
| **Aggregator Commission Anchor (`Swiggy / Zomato` Benchmark)** | `18%–28%` base (`20–30%` small home kitchens) + `18% GST on commission` + `~2% PG` + packaging fee cut + ads (`35–40%+` total cut) + mandatory GSTIN under Section 9(5)/52 | ZeroApp charges **`0%` commission**, takes `₹0` cut on packaging, and requires **no GSTIN below statutory threshold** (only FSSAI Basic `₹100/yr`). |

---

### 3. Unit Economics & Founder Break-Even Math

| Metric | Starter (`₹0/mo`) | Creator Pro (`₹799/mo`) | Studio Scale (`₹1,999/mo`) |
| :--- | :--- | :--- | :--- |
| **Subscription Revenue** | `₹0` | `₹799` | `₹1,999` |
| **Subscription PG Fee (`2.36%`)** | `₹0` | `-₹19` | `-₹47` |
| **Monthly Messaging & Storage Est.** | `-₹4` (Web Push + R2) | `-₹25` (~40 WhatsApp orders + R2) | `-₹65` (~120 orders + helpers) |
| **Net Contribution Margin / Baker** | **`-₹4`** (Acquisition funnel) | **`+₹755 / mo` (94.5%)** | **`+₹1,887 / mo` (94.4%)** |

- **Fixed Break-Even Point:** At `₹6,035/mo` production infra -> **`9` Creator Pro bakers** (`9 × ₹755 = ₹6,795`) makes the entire platform cash-flow positive.
- **At 500 Bakers (`350 Starter`, `130 Pro`, `20 Scale`):**
  - Gross Monthly Recurring Revenue: `(130 × ₹799) + (20 × ₹1,999) = ₹1,43,850`
  - Less Variable Costs (`₹7,350`) + Fixed Infra (`₹6,035`) = **`₹1,30,465 / mo` Net Operating Profit (~90.7% margin)** before founder salary/support.

---

### 4. Operational Cost-Management Guardrails (Founder Rules)
1. **Strict Starter Tier Cost Cap:** Keep Starter (`₹0/mo`) free of paid Meta WhatsApp Utility messages (use Web Push + Email + manual `wa.me` share); reserve automatic 4-trigger WhatsApp API alerts for `Creator Pro (₹799)` upgrades.
2. **Client-Side WebP Compression Before Upload:** Compress all dish photos (`<=120 KB`) and logos (`<=85 KB`) in the browser before touching R2 storage so `10,000` cake photos consume `<1.2 GB`.
3. **Penny-Drop & Quote Rate Limits:** Cap unpaid bank verification retries to `3` attempts (flag anomalies in Trust Ops) and auto-expire quotes at `24h` to keep active DB locks light.
4. **Keep `Buyer Pays 2% Convenience Fee` Default On:** Clearly labeled in checkout so bakers keep ~100% of menu prices without ZeroApp subsidizing Razorpay fees.
