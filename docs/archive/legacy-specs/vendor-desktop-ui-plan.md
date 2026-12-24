# TheZeroApp — Vendor Studio Desktop Web UI Plan (`1440×960`)

> **Canvas File:** `04 - Vendor Desktop Web` (in Brilliant project `test-1`)  
> **Design System Source:** [docs/design-system.md](./design-system.md) · `00 - Design System` · `Styles/default.ds`  
> **Visual Parity:** Matches `01 - Customer Mobile PWA`, `02 - Customer Desktop Web`, and `03 - Vendor Mobile PWA` 1:1 — Calm Surface (`#F2F2F2`) · Page BG (`#F6F6F8`) · Espresso Ink (`#1C1E1F`) · Core Pink (`#FF3C75` / Accessible `#C81E56`) · Soft Lilac (`#D6AAFF` / `#6B35B8`) · Blush (`#FEEAFF`) · Dark Obsidian-to-Pink Aura Gradients · **Manrope (SIL OFL 1.1)** · Apple HIG Liquid Glass · Continuous Squircles (`smooth: 0.60`) · Phosphor Icons · Authentic India Payment & Bank Marks (**Razorpay Route, HDFC Bank, UPI, GPay, PhonePe, Paytm**).

---

## 1. Desktop Browser & Vendor Studio Shell Rules (`1440×960`)

1. **Browser Window Shell (`1440×960`):**
   - Crisp macOS/Web desktop window (`rd(24, smooth(0.6))`), subtle `1px` specular border + soft ambient drop shadow, `38px` top bar with traffic lights, `studio.thezeroapp.store/@crumbstudio` URL pill, `PWA Ready` badge, and `Ananya Rao · Pro ₹799`.
   - Artboard caption pills (`VD0–VD15`) sit strictly **above** each desktop window—never leaked inside the vendor interface.
2. **Left Icon-Only Studio Rail (`78px`):**
   - Top: `44×44` `0/Z` squircle monogram (`PINK_AURA`).
   - 6 Core Hub Icon Pills (`46×46` squircle): `Overview` (`house`), `Orders` (`clipboard-text`), `Quotes` (`sparkle`), `Menu` (`cake`), `Payouts` (`bank`), `Growth` (`gift`). Active pill uses Blush `#FEEAFF` with `#FF3C75` border/icon.
   - Bottom: `Settings` (`gear`) + `38×38` circular `crumb-studio-logo.jpg` avatar.
3. **Borderless Integrated Header (`72px`) + Proportional Bento Workspace (`1362×850`):**
   - Multi-column Bento layouts with zero empty dead-space voids, pairing primary studio tables/editors with live contextual side panels (Masked Map, Box QR, Balance Hard-Lock, KOT Preview, Pause Preview, or Dispute Evidence).

---

## 2. Complete 16-View Vendor Desktop Map (`VD0–VD15` · 6 Batches + Master Flow Map)

| Batch | Screens | Mobile Parity | Core Desktop Capabilities & Edge States |
| :--- | :--- | :--- | :--- |
| **Batch 1** | **VD0, VD1, VD2** | `VM01–VM05` | Baker `+91` OTP & Archetype Split-Hero · Guided Non-Blocking KYC (PAN/HDFC/FSSAI) & Draft Storefront · Studio Command Overview (Dark Aura Revenue, 3D Matte KPIs, `#QT-402` Alert, `#ZX-411` Handover, `~3 km` Map & `4×4` QR) |
| **Batch 2** | **VD3, VD4, VD5** | `VM06, VM16–VM18` | Brand, Logo & WCAG AA Auto-Contrast Studio w/ Live Storefront Preview · Menu Catalog Grid & Instant `<1s` `LIVE/PAUSED` Switches · Multi-Photo Auto-WebP (`≤120 KB`) Dish Uploader + Timed Weekend Batch Drop Builder |
| **Batch 3** | **VD6, VD7, VD8** | `VM07–VM15` | Custom Cake Quote Workbench (`#QT-402` 50% Split + Alternate-Date & Expired Re-open) · Daily Baking Prep Sheet + Orders Queue + `#ZX-408` Unpaid Balance Hard-Lock & PIN `7194` Verifier · Timestamped Box Proof Station & 80mm Thermal / A4 KOT Studio |
| **Batch 4** | **VD9, VD10, VD11** | `VM19–VM23` | 7-Day Oven Capacity Calendar (`-1/+1`) & Vacation Pause Mode · Payouts & T+1 **Razorpay Route → HDFC `**** 4418`** Ledger + Transparent `~2%` Fee & `<24h` Cutoff Policy · Late-Cancel & Fragile Cab Dispute Evidence Vault |
| **Batch 5** | **VD12, VD13** | `VM24–VM26` | Review-to-Reward Hook Studio (`CRUMB50` `₹34.2k` ROI + Grandfathered Guard) & PIN-Verified Reviews + `3★` Recovery (`#ZX-399`) · Owned Buyer CRM (`184` VIPs, `Rohan K. ₹5,422 LTV`, `38` Waitlist Ping & CSV Export) |
| **Batch 6** | **VD14, VD15** | `VM27–VM28` | Pickup Pin Privacy (`~3 km` Mask vs Road 12 Post-Pay Gate Map) & FSSAI Basic `₹1.5 Cr` FoSCoS Compliance · Studio Settings, Helper Kitchen Seats (`Kavya · PIN/KOT Only`), Plan Billing (`Starter ₹0 / Pro ₹799 / Scale ₹1,999`) & Operational Edge Matrix |
| **Flow Map** | **#vd_flowmap_board** | `VM01–VM28` | Master Vendor Desktop Flow State UI Map (`VD0–VD15`) across 5 studio swimlanes with live Storefront Desktop (`CD0–CD13`) & Mobile (`VM01–VM28`) parity tags and 4 Architecture Guardrails |

---

## 3. Verified Build Tracker (`04 - Vendor Desktop Web.bl` — 3,340 Elements)

| Board Ref | Position `(x, y)` | Size (`px`) | Screens / Scope | Status & High-Res Preview |
| :--- | :---: | :---: | :--- | :--- |
| `#vd_flowmap_board` | `(0, -1380)` | `3160 × 1310` | Master Flow State UI Map (`VD0–VD15` · 5 Swimlanes + 4 Guardrails) | Verified · [preview_vd_flowmap.png](./preview_vd_flowmap.png) |
| `#vd_batch1_board` | `(0, 0)` | `4480 × 1171` | `VD0–VD2` (`+91` OTP Split-Hero, Non-Blocking KYC, Studio Command Overview) | Verified · [preview_vd_batch1.png](./preview_vd_batch1.png) |
| `#vd_batch2_board` | `(0, 1340)` | `4480 × 1171` | `VD3–VD5` (WCAG AA Brand Studio, 6-Card Menu Switches, Dish Upload & Drop) | Verified · [preview_vd_batch2.png](./preview_vd_batch2.png) |
| `#vd_batch3_board` | `(0, 2680)` | `4480 × 1171` | `VD6–VD8` (Quote Workbench, Daily Prep & Hard-Lock, Box Proof & 80mm KOT) | Verified · [preview_vd_batch3.png](./preview_vd_batch3.png) |
| `#vd_batch4_board` | `(0, 4020)` | `4480 × 1171` | `VD9–VD11` (Oven Capacity & Pause, T+1 HDFC Payouts & Fees, Dispute Vault) | Verified · [preview_vd_batch4.png](./preview_vd_batch4.png) |
| `#vd_batch5_board` | `(0, 5360)` | `3004 × 1171` | `VD12–VD13` (`CRUMB50` Review ROI & `3★` Recovery, Owned Buyer CRM & Waitlist) | Verified · [preview_vd_batch5.png](./preview_vd_batch5.png) |
| `#vd_batch6_board` | `(0, 6700)` | `3004 × 1171` | `VD14–VD15` (`~3 km` vs Road 12 Pin Privacy & FSSAI, Team Seats & Edge Matrix) | Verified · [preview_vd_batch6.png](./preview_vd_batch6.png) |

---

## 4. Multi-Vertical Expansion & Desktop Story Onboarding (`21` New Views + `4` Flow Maps)

> **Layout Architecture:** Mirrors the exact **Side-by-Side Multi-Track Column Grid** across all 4 surfaces (`Track 1 @ x=0`, `Story Onboarding @ x=4900`, `Track 2 Boutique @ x=9800`, `Track 3 Salon @ x=14700`, `Track 4 Services @ x=19600`). Every 3-view Desktop batch matches Track 1's exact **`4480 × 1171`** geometry with the `78px` Left Icon-Only Studio Rail, borderless integrated header, proportional full-density Bento columns (zero empty bottom voids), and `3160px` Flow State UI Maps directly above `y = 0` (`y = -860`).  
> **Quality Guarantee:** 100% **Manrope**, **31 native Phosphor vector icons** (zero OS emojis), Dark Obsidian-to-Pink Aura KPI/gate cards, zero Bakery/FSSAI leaks across Tracks 2–4, `0` QA issues, and **`0` layout overflows** verified by Brilliant's layout engine.

### Column 1 · Universal Story-Based Social-Verified Desktop Onboarding (`OB-D1` to `OB-D3` · `x = 4900`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Desktop Views & Mobile Parity | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Desktop Onboarding Flow Map** (`f02152b0ef08e9c3`) | `(4900, -860)` | `3160 × 513` | Single-Row Onboarding State Map (`OB-D1` to `OB-D3`) + 4 Velvet-Rope & Activation Guardrails | `[x]` Verified (`0` overflows) |
| **Story Onboarding · Vendor Desktop** (`82609f1bc3f773b6`) | `(4900, 0)` | `4480 × 1171` | **OB-D1** Velvet-Rope Social Gate (`IG/FB/YT`, OAuth/Bio Code `Z-4829`, `OB03a/b/c` · Parity `OB01–OB04`) · **OB-D2** Track Selector, Hybrid Separation Tabs & Live WCAG `>=4.5:1` Brand Studio (`OB05–OB06, OB11`) · **OB-D3** Capacity/Privacy, `<1p` AI Receptionist, Conditional Route KYC & Live Bio-Link `4×4` QR Reveal (`OB07–OB10, OB12`) | `[x]` Verified (`0` overflows) |

### Column 2 · Track 2 Boutique Vendor Desktop (`/boutique` · `@zariandloom` · `VBT-D1` to `VBT-D6` · `x = 9800`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Desktop Views & Mobile Parity | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 2 Vendor Desktop Flow Map** (`cfa8a3484aee16af`) | `(9800, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`VBT-D1` to `VBT-D6`) + 4 Boutique Escrow Guardrails | `[x]` Verified (`0` overflows) |
| **Track 2 · Vendor Desktop Batch 1** (`478fdb4982aaf5c8`) | `(9800, 0)` | `4480 × 1171` | **VBT-D1** Boutique Command Overview (`₹28.5k` revenue, `~3 km` map, `4×4` box QR · `VBT01`) · **VBT-D2** Stitch Workbench (`#QT-814`, `<1p` AI, `₹14.5k` + `₹9.5k` Alt Tier) & Fabric Drop PIN `3912` (`VBT02–VBT04`) · **VBT-D3** Karigar Trial Queue, SHA-256 Steamed Proof & `₹7,250` Balance Hard-Lock + `PIN 6248` (`VBT05–VBT07`) | `[x]` Verified (`0` overflows) |
| **Track 2 · Vendor Desktop Batch 2** (`2e505380f3aa09a9`) | `(9800, 1340)` | `4480 × 1171` | **VBT-D4** `4:5` Lookbook Grid, Atomic Friday Organza Drop & `12/mo` Bridal Cap (`VBT08–VBT09`) · **VBT-D5** 14d Ephemeral Bride Chat, `ZARI150` ROI (`₹46.8k`) & `142` Owned Brides CRM (`VBT10–VBT11`) · **VBT-D6** Razorpay Route T+1 Payouts (`₹1.14L`), `2.5%` Fee Policy, Karigar Seat & Road 4 Privacy (`VBT12`) | `[x]` Verified (`0` overflows) |

### Column 3 · Track 3 Salon Vendor Desktop (`/salon` · `@glazeatelier` · `VSL-D1` to `VSL-D6` · `x = 14700`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Desktop Views & Mobile Parity | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 3 Vendor Desktop Flow Map** (`499f93034c0d6aaa`) | `(14700, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`VSL-D1` to `VSL-D6`) + 4 Women-Safe Studio Guardrails | `[x]` Verified (`0` overflows) |
| **Track 3 · Vendor Desktop Batch 1** (`ccc64f8dfc6f5605`) | `(14700, 0)` | `4480 × 1171` | **VSL-D1** Women-Safe Salon Overview (`₹11.4k`, `74%` refill, Apt 3B mask, Mirror QR · `VSL01`) · **VSL-D2** Atomic Chair Timeline (`15m` UV Autoclave Buffer) & Bridal `>15 km` Quote (`#QT-612` · `VSL02–VSL03`) · **VSL-D3** HEMA Allergy Inspector, Check-In `PIN 8419`, `15m` Late Grace & In-Studio `₹2k` Desk QR (`VSL04–VSL06`) | `[x]` Verified (`0` overflows) |
| **Track 3 · Vendor Desktop Batch 2** (`51047d0684d98cfd`) | `(14700, 1340)` | `4480 × 1171` | **VSL-D4** Services Grid, Add-On Auto-Duration Math & `>15 km` Venue Travel Guard (`VSL07–VSL08`) · **VSL-D5** Dual Cancel (`>24h` Refund vs `7d` Free Bridal Shift), 14d Chat & `T+21d` `GLOW100` MRR (`₹38.4k/mo` · `VSL09–VSL11`) · **VSL-D6** HDFC T+1 Payouts (`₹84.2k` · `0%` vs `30%` UC), HEMA Waiver & Women-Safe Prefs (`VSL12`) | `[x]` Verified (`0` overflows) |

### Column 4 · Track 4 Services Vendor Desktop (`/services` · `@craftbymeera` · `VSV-D1` to `VSV-D6` · `x = 19600`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Desktop Views & Mobile Parity | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 4 Vendor Desktop Flow Map** (`d709412883d61ff6`) | `(19600, -860)` | `3160 × 683` | 2-Stage Swimlane Map (`VSV-D1` to `VSV-D6`) + 4 Freelance Scope & IP Guardrails | `[x]` Verified (`0` overflows) |
| **Track 4 · Vendor Desktop Batch 1** (`4c9940532a21e90e`) | `(19600, 0)` | `4480 × 1171` | **VSV-D1** Solo Pro B2B Overview (`₹1.48L` · `0%` vs `20%` Topmate, `SAC 998391`, Bio QR · `VSV01`) · **VSV-D2** Structured Briefs (`#PR-209`), Frozen Deliverables Composer, Expired Re-Open & B2B Finance Email Link (`VSV02–VSV03`) · **VSV-D3** `2/2` Revision Guard (`+₹1.5k` Pack), `>48h` Auto-Pause, Watermarked R2 Vault & Auto `SAC 998391` GST PDF (`VSV04–VSV06`) | `[x]` Verified (`0` overflows) |
| **Track 4 · Vendor Desktop Batch 2** (`e1fb05e7842869d3`) | `(19600, 1340)` | `4480 × 1171` | **VSV-D4** `16:10` Packages, Rush 3d (`+₹3k`), Cap-Full Call Monetization & `1:1` Auto-Meet / Bandra Shoot (`VSV07–VSV08`) · **VSV-D5** Dual Cancel (`>48h` HDFC vs `+7d` Pause), 14d Chat & `3/3` B2B Dispute Audit PDF (`VSV09–VSV10`) · **VSV-D6** HDFC T+1 Payouts, CA GST CSV, Pinned `5.0★` Testimonial & `MEERA2K` Retainer ARR (`₹64k/mo` · `VSV11–VSV12`) | `[x]` Verified (`0` overflows) |

> **Canvas Totals (`04 - Vendor Desktop Web`):** **`37` Full `1440×960` Vendor Desktop Views + `5` Master Flow State UI Maps** (`18` top-level boards · `6,584` elements · `0` QA issues · `0` layout overflows).

