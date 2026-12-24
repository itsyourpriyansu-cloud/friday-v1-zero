# TheZeroApp — Customer Desktop Web Storefront UI Plan (`1440×960`)

> **Canvas File:** `02 - Customer Desktop Web` (in Brilliant project `test-1`)  
> **Design System Source:** [docs/design-system.md](./design-system.md) · `00 - Design System` · `Styles/default.ds`  
> **Visual Parity:** Matches `01 - Customer Mobile PWA` 1:1 — Calm Surface (`#F2F2F2`) · Espresso Ink (`#1C1E1F`) · Core Pink (`#FF3C75` / Accessible `#C81E56`) · Soft Lilac (`#D6AAFF` / `#6B35B8`) · Blush (`#FEEAFF`) · Dark Obsidian-to-Pink Aura Gradients · **Manrope (SIL OFL 1.1)** · Apple HIG Liquid Glass · Continuous Squircles (`smooth: 0.60`) · Phosphor Icons · Authentic India Payment Marks (**GPay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC Bank**).

---

## 1. Desktop Browser & Storefront Shell Rules (`1440×960`)

1. **Browser Window Shell (`1440×960`):**
   - Crisp macOS/Web desktop frame (`rd(24, smooth(0.6))`), subtle `1px` specular border + soft ambient drop shadow, `38px` browser top bar with traffic lights, secure URL pill (`thezeroapp.store/@crumbstudio`), and PWA Install indicator.
   - Artboard caption pills (`CD0–CD13`) live strictly **above** each desktop frame—never leaked inside customer UI.
2. **Floating Liquid Glass Storefront Header (`68px`):**
   - Left: `42×42` circular `crumb-studio-logo.jpg` + `Crumb Studio` + `4.9 ★ (185)` + `0% Markup` + `FSSAI Verified`.
   - Center: Floating Glass Pill Nav (`All Bakes | Custom Cakes | Offers (3) | Messages (2) | Orders (2) | Settings`) with Blush `#FEEAFF` active indicator.
   - Right: `EN · HI · TE` chip + Express Bag pill (`Bag · ₹1,632`) + Verified `RK` profile badge.
3. **Proportional Multi-Column Bento Layouts (Zero Dead Space):**
   - Every desktop screen pairs a primary workspace (`~860–940px`) with a live contextual right rail (`~400–480px`)—sticky Bag Drawer, Checkout Summary, Quote Breakdown, Dual Cancel Comparison, or Recovery Sidekick—eliminating awkward vertical voids.

---

## 2. Complete Desktop Screen Map (`CD0–CD13` · 5 Batches + Master Flow State Map)

| Batch | Screens | Mobile Parity | Core Desktop Capabilities & Edge States |
| :--- | :--- | :--- | :--- |
| **Batch 1** | **CD0, CD1, CD2** | `M01–M08` | Welcome Hero + JIT `+91` OTP & Paused State · Storefront Home + Sticky Bag Drawer · Dish Personalizer + Zero-Match Search & Sold-Out Waitlist |
| **Batch 2** | **CD3, CD4, CD5** | `M12–M22` | Checkout Step 1 (Calendar, `~3 km` Shield, Slot-Full Hold) · Checkout Step 2 (UPI QR, Real Gateway Tiles, Calm Check & Timeout Retry) · Custom Photo Brief + `#QT-402` Split Pay, Alternate Date & Expired Re-open |
| **Batch 3** | **CD6, CD7, CD8** | `M23–M33` | Live 4-Stage Tracker + Road 12 Gate Map + Box Proof Balance Gate + Dark Aura `PIN 4829` + Tax Bill · Orders Hub + Dual Cancel (`>24h` HDFC Instant Refund vs `<24h` Baked Shield) · Review Prompt + Dark Aura `CRUMB50` Confetti + `₹816` Repeat Bag + `4.9★` Live Sync |
| **Batch 4** | **CD9, CD10, CD11** | `M06, M09–M11, M35` | Direct Buyer Account Wallet + Warm Empty Bag 1-Tap Reorder · Full 6-Card Filterable Catalog + Sticky Left Filter Rail · Studio Offers Vault + `<₹600` Min-Bag Progress Guard & History |
| **Batch 5** | **CD12, CD13** | `M34, M36` | Unified Baker Messages & Box Proof Feed w/ Ananya + WA Sync · Full Settings (`English / Hindi / Telugu`, Saved Gate Landmark, HDFC Refund UPI, Alerts, FSSAI, CSV Archive & Sign-Out) |
| **Flow Map** | **#cd_flowmap_board** | `M01–M36` | Master Desktop Flow State UI Map (`CD0–CD13`) across 5 lifecycle swimlanes with directional connectors, state grammar legend, mobile parity mapping, and architecture guardrails |

---

## 3. Delivery & Verification Tracker — COMPLETE (`14 / 14 Desktop Views + Master Flow State Map`)

| Canvas Board | Canvas Ref | Position (`x, y`) | Size (`px`) | High-Res Visual Preview | Status |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Master Desktop Flow State UI Map (`CD0–CD13`)** | `#cd_flowmap_board` | `(0, -1290)` | `3160 × 1185` | [preview_cd_flowmap.png](./preview_cd_flowmap.png) | `[x]` Verified |
| **Batch 1 (`CD0–CD2` · Welcome Auth, Home & Personalizer)** | `#cd_batch1_board` | `(0, 0)` | `4480 × 1179` | [preview_cd_batch1.png](./preview_cd_batch1.png) | `[x]` Verified |
| **Batch 2 (`CD3–CD5` · Slots, UPI Checkout & Custom Quotes)** | `#cd_batch2_board` | `(0, 1340)` | `4480 × 1179` | [preview_cd_batch2.png](./preview_cd_batch2.png) | `[x]` Verified |
| **Batch 3 (`CD6–CD8` · Tracker, Dual Cancel & Review Studio)** | `#cd_batch3_board` | `(0, 2680)` | `4480 × 1179` | [preview_cd_batch3.png](./preview_cd_batch3.png) | `[x]` Verified |
| **Batch 4 (`CD9–CD11` · Account Wallet, Catalog & Offers)** | `#cd_batch4_board` | `(0, 4020)` | `4480 × 1179` | [preview_cd_batch4.png](./preview_cd_batch4.png) | `[x]` Verified |
| **Batch 5 (`CD12–CD13` · Baker Messages & Full Settings)** | `#cd_batch5_board` | `(0, 5360)` | `3004 × 1179` | [preview_cd_batch5.png](./preview_cd_batch5.png) | `[x]` Verified |

---

## 4. Multi-Track Expansion — Tracks 2, 3 & 4 (`BT-D1..D6`, `SL-D1..D6`, `SV-D1..D6` + 3 Flow State UI Maps)

> **Layout Architecture:** Mirrors `01 - Customer Mobile PWA`'s exact **4-Track Side-by-Side Column Layout** (`Track 1 @ x=0`, `Track 2 @ x=4900`, `Track 3 @ x=9800`, `Track 4 @ x=14700`), placing each vertical's Desktop Flow State UI Map directly above `y = 0` (`y = -860`) and two full-density `4480 × 1173` Desktop Batch rows below (`y = 0` and `y = 1340`).  
> **Component & Visual Consistency:** 100% Track 1 **Manrope** typography, **31 native Phosphor vector icons** (zero OS emojis), Floating Liquid Glass storefront headers, Dark Obsidian-to-Pink Aura gradient cards, authentic 2-column UPI gateway selectors (**GPay / PhonePe / Paytm / BHIM + Razorpay Route**), zero Bakery/FSSAI domain leaks, zero empty 300px voids, and **100% state parity** with Mobile `BT01–BT18`, `SL01–SL18`, and `SV01–SV18`.

### Track 2 (`/boutique` · `@zariandloom` · `x = 4900`) — 100% Parity with Mobile `BT01–BT18`

| Canvas Board | Element ID | Position (`x, y`) | Size (`px`) | Covered Desktop Views & Mobile Parity | High-Res Visual Preview | Status |
| :--- | :--- | :---: | :---: | :--- | :--- | :---: |
| **Track 2 Desktop Flow State Map** | `97b2cd97ded831b8` | `(4900, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`BT-D1` to `BT-D6`) + 4 Boutique Guardrails | [preview_cd_t2_flowmap.png](./preview_cd_t2_flowmap.png) | `[x]` Verified |
| **Track 2 · Desktop Batch 1 (`BT-D1` to `BT-D3`)** | `326bf94a4c78c01e` | `(4900, 0)` | `4480 × 1173` | **BT-D1** Lookbook Home + Organza Drop + Season-Full + Sticky Bag (`BT01, BT02, BT12`) · **BT-D2** Detail + Fall/Pico + UPI Timeout Retry (`BT13–BT15`) · **BT-D3** Custom 34/28 Inches + AI Capacity Check + 50% Split / Alt Tier (`BT03, BT05, BT06`) | [preview_cd_t2_batch1.png](./preview_cd_t2_batch1.png) | `[x]` Verified |
| **Track 2 · Desktop Batch 2 (`BT-D4` to `BT-D6`)** | `cd26c680932d528b` | `(4900, 1340)` | `4480 × 1173` | **BT-D4** 4-Stage Tracker + Road 4 Map + SHA-256 Proof + Aura PIN `6248` (`BT04, BT08–BT10`) · **BT-D5** Orders Hub + `>72h` HDFC Refund vs Post-Cut Shield (`BT07, BT16, BT18`) · **BT-D6** 14d Redis Chat + `ZARI150` + `T-30d` Wedding Alert & DPDP (`BT11, BT17, BT18`) | [preview_cd_t2_batch2.png](./preview_cd_t2_batch2.png) | `[x]` Verified |

### Track 3 (`/salon` · `@glazeatelier` · `x = 9800`) — 100% Parity with Mobile `SL01–SL18`

| Canvas Board | Element ID | Position (`x, y`) | Size (`px`) | Covered Desktop Views & Mobile Parity | High-Res Visual Preview | Status |
| :--- | :--- | :---: | :---: | :--- | :--- | :---: |
| **Track 3 Desktop Flow State Map** | `5e670d769e6ad9c9` | `(9800, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`SL-D1` to `SL-D6`) + 4 Women-Safe Studio Guardrails | [preview_cd_t3_flowmap.png](./preview_cd_t3_flowmap.png) | `[x]` Verified |
| **Track 3 · Desktop Batch 1 (`SL-D1` to `SL-D3`)** | `9a2ebc74d5fc358d` | `(9800, 0)` | `4480 × 1173` | **SL-D1** Women-Safe Studio Home + Auto-Duration `90m → 140m` Drawer (`SL01, SL02`) · **SL-D2** Atomic `15m` UV Buffer Slots + Venue Slab + Slot-Race & `>15km` Guard (`SL03, SL04, SL13, SL14`) · **SL-D3** HEMA Allergy Waiver + `₹500` Deposit Escrow + Bridal Muhurtham + Retry (`SL05, SL06, SL15`) | [preview_cd_t3_batch1.png](./preview_cd_t3_batch1.png) | `[x]` Verified |
| **Track 3 · Desktop Batch 2 (`SL-D4` to `SL-D6`)** | `faf61e25115ae84c` | `(9800, 1340)` | `4480 × 1173` | **SL-D4** Post-Pay Apt 3B Unlock + PIN `8419` + `15m` Grace + `₹2,000` Studio QR (`SL07, SL08, SL10`) · **SL-D5** Bookings Hub + `>24h` HDFC Refund vs `7d` 1-Tap Free Reschedule (`SL09, SL12, SL16`) · **SL-D6** 14d Artist Chat + `T+21d` `GLOW100` Refill + Hygiene Vault (`SL11, SL17, SL18`) | [preview_cd_t3_batch2.png](./preview_cd_t3_batch2.png) | `[x]` Verified |

### Track 4 (`/services` · `@craftbymeera` · `x = 14700`) — 100% Parity with Mobile `SV01–SV18`

| Canvas Board | Element ID | Position (`x, y`) | Size (`px`) | Covered Desktop Views & Mobile Parity | High-Res Visual Preview | Status |
| :--- | :--- | :---: | :---: | :--- | :--- | :---: |
| **Track 4 Desktop Flow State Map** | `34a074d7ca31dcf4` | `(14700, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`SV-D1` to `SV-D6`) + 4 Freelance IP & B2B Guardrails | [preview_cd_t4_flowmap.png](./preview_cd_t4_flowmap.png) | `[x]` Verified |
| **Track 4 · Desktop Batch 1 (`SV-D1` to `SV-D3`)** | `1daed255b750e647` | `(14700, 0)` | `4480 × 1173` | **SV-D1** `16:10` Portfolio + Rush 3-Day Sprint + Cap-Full Waitlist (`SV01, SV02, SV13`) · **SV-D2** Structured Brief + Immutable Scope + `>24h` Expiry & B2B Finance Link (`SV03, SV04, SV14, SV15`) · **SV-D3** Sprint Tracker + `2/2` Revision Ledger + `+₹1,500` Extra Pack + `>48h` Auto-Pause (`SV05, SV06`) | [preview_cd_t4_batch1.png](./preview_cd_t4_batch1.png) | `[x]` Verified |
| **Track 4 · Desktop Batch 2 (`SV-D4` to `SV-D6`)** | `8a7ec2b9c0e0399b` | `(14700, 1340)` | `4480 × 1173` | **SV-D4** Watermarked R2 Proof Vault → HD Files & B2B `SAC 998391` GST (`SV07, SV08`) · **SV-D5** `1:1` Auto-Meet + On-Site Shoot + `>48h` Refund vs `+7d` Sprint Pause (`SV09, SV10, SV16`) · **SV-D6** 14d Project Chat + Pinned `5.0★` Testimonial + `MEERA2K` Retainer & GSTIN (`SV11, SV12, SV17, SV18`) | [preview_cd_t4_batch2.png](./preview_cd_t4_batch2.png) | `[x]` Verified (`0` overflows) |

> **Canvas Totals (`02 - Customer Desktop Web`):** **32 Full `1440×960` Desktop Views + 4 Master Flow State UI Maps** across all 4 vertical tracks (`15` top-level boards · `6,286` elements · `0` QA issues · `0` layout overflows).
