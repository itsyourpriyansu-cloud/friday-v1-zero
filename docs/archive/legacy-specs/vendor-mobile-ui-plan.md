# TheZeroApp — Vendor Studio Mobile PWA UI Plan (`430×932`)

> **Canvas File:** `03 - Vendor Mobile PWA` (in Brilliant project `test-1`)  
> **Design System Source:** [docs/design-system.md](./design-system.md) · `00 - Design System` · `Styles/default.ds`  
> **Target Persona:** Ananya Rao (`@crumbstudio`, Jubilee Hills Road 12, Flat 402 Lotus Villa, FSSAI `#23624019000481`, HDFC Settlement Bank `**** 4418`, Razorpay Route T+1 Split).  
> **Kitchen Ergonomics:** Flour-safe `>=48pt` primary tap targets, high-contrast tabular INR numerals, Floating Liquid Glass Vendor Dock (`Home · Orders · Quotes · Menu · More`) strictly on primary hubs, and single sticky bottom action bars on focused composer/camera/PIN/onboarding sheets.

---

## Complete 28-Screen Vendor Mobile PWA Map (`VM01–VM28` · 5 Batches + Flow State Map)

| Batch | Screens | Core Studio Capabilities & Edge States |
| :--- | :--- | :--- |
| **Batch 1** | **VM01–VM06** | Baker `+91` OTP & Archetype · Claim `@crumbstudio` & Draft Preview · Non-Blocking PAN/HDFC/FSSAI KYC · Studio Home Overview (3D KPIs & Masked Map) · Bio-Link & 4×4 Box QR Sticker Kit · Brand & WCAG AA Accent Customizer |
| **Batch 2** | **VM07–VM12** | Orders Due-Date Queue · Auto-Summed Daily Baking Prep Sheet · 80mm Thermal KOT & Box Label · Timestamped Intact Box Proof Camera · 4-Digit PIN Handover Verifier (`7194`) · Unpaid `₹1,600` Balance Hard-Lock Warning |
| **Batch 3** | **VM13–VM18** | Custom Quote Inbox (`#QT-402`) · Custom Quote Composer (`₹3,200` / `50%` Advance / `24h`) · Alternate-Date Proposal & Expired Re-open · Menu `LIVE/PAUSED` Stock Switches · Multi-Photo Dish Uploader (`<=120 KB` WebP) · Timed Weekend Batch Drop Builder |
| **Batch 4** | **VM19–VM23** | Daily Oven Cap Calendar (`-1/+1`) · Vacation / Kitchen Pause Mode · Payouts & T+1 **Razorpay Route / HDFC** Split Ledger · Buyer-Pays-2% Fee Toggle & `<24h` Cutoff Policy · Late-Cancel & Fragile Cab Dispute Evidence Vault |
| **Batch 5** | **VM24–VM28** | Review-to-Reward Hook Manager (`CRUMB50` · `₹34,200` ROI) · Verified Reviews, Per-Dish Pinning & `3★` Recovery · Owned Buyer CRM & CSV Export · Pickup Pin Privacy (`~3 km`) & FSSAI `₹1.5 Cr` Compliance · Studio More Hub, Helper Seats & Plan Billing |
| **Flow Map** | **#vm_flowmap_board** | Master Vendor Mobile Flow State UI Map (`VM01–VM28`) across 5 studio lifecycle swimlanes with Customer Storefront Live-Sync indicators (`→ M01–M36`) |

---

## Verified Build Tracker (`03 - Vendor Mobile PWA.bl` — 2,890 Elements)

| Board Ref | Position `(x, y)` | Size | Screens / Scope | Status & High-Res Preview |
| :--- | :--- | :--- | :--- | :--- |
| `#vm_flowmap_board` | `(0, -1380)` | `2904 × 1295` | Master Flow State UI Map (`VM01–VM28` · 5 Swimlanes + 4 Guardrails) | Verified · [preview_vm_flowmap.png](./preview_vm_flowmap.png) |
| `#vm_batch1_board` | `(0, 0)` | `2808 × 1143` | `VM01–VM06` (Onboarding, Bio-Link, KYC, Studio Home, Box QR, WCAG Brand) | Verified · [preview_vm_batch1.png](./preview_vm_batch1.png) |
| `#vm_batch2_board` | `(0, 1280)` | `2808 × 1143` | `VM07–VM12` (Orders Queue, Prep Sheet, 80mm KOT, Box Camera, PIN, Hard-Lock) | Verified · [preview_vm_batch2.png](./preview_vm_batch2.png) |
| `#vm_batch3_board` | `(0, 2560)` | `2808 × 1143` | `VM13–VM18` (Quote Inbox, 50% Split Composer, Alt Date, Menu Switches, Dish Upload, Drop) | Verified · [preview_vm_batch3.png](./preview_vm_batch3.png) |
| `#vm_batch4_board` | `(0, 3840)` | `2350 × 1143` | `VM19–VM23` (Oven Capacity, Kitchen Pause, Payouts Ledger, 2% Fee & `<24h`, Dispute Vault) | Verified · [preview_vm_batch4.png](./preview_vm_batch4.png) |
| `#vm_batch5_board` | `(0, 5120)` | `2350 × 1143` | `VM24–VM28` (`CRUMB50` ROI, Reviews & `3★` Recovery, Buyer CRM, Privacy/FSSAI, More Hub) | Verified · [preview_vm_batch5.png](./preview_vm_batch5.png) |

---

## Multi-Vertical Expansion & Story-Based Social-Verified Onboarding (`48` New Screens + `4` Flow Maps)

> **Layout Architecture:** Mirrors `01 - Customer Mobile PWA` & `02 - Customer Desktop Web` side-by-side column grid (`Track 1 @ x=0`, `Story Onboarding @ x=3400`, `Track 2 Boutique @ x=6700`, `Track 3 Salon @ x=10000`, `Track 4 Services @ x=13300`). Every batch board matches Track 1's exact **`2808 × 1143`** (`6 × 430×932`) geometry, with Flow State UI Maps (`2904px`) aligned cleanly above `y = 0` (`y = -1040`).  
> **Consistency & Quality Guarantee:** 100% **Manrope**, **31 native Phosphor vector icons** (zero OS emojis), adapted 5-tab Floating Liquid Glass Vendor Dock strictly on primary hubs, kitchen/studio-safe `>=48pt` sticky CTAs on action sheets, Dark Obsidian-to-Pink Aura KPI/gate cards, zero Bakery/FSSAI leaks across Tracks 2–4, and **`0` layout overflows** verified by Brilliant's layout engine.

### Column 1 · Universal Story-Based Social-Verified Creator Onboarding (`OB01–OB12` · `x = 3400`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Screens & System Gates | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Onboarding Flow State Map** (`429a1e928f4f4e5b`) | `(3400, -1040)` | `2904 × 653` | 2-Stage Swimlane Map (`OB01–OB12`) + 4 Velvet-Rope & Activation Guardrails | `[x]` Verified (`0` overflows) |
| **Story Onboarding · Batch 1** (`aab01d4e2105fb46`) | `(3400, 0)` | `2808 × 1143` | **OB01** Velvet-Rope Welcome Story · **OB02** Social Handle Entry Gate (`IG / FB / YT`) · **OB03** Ownership Proof (`OAuth / Bio Code Z-4829 / DM`) · **OB04** Admitted (`OB03a`) & Private/New Curated Waitlist (`OB03b`) · **OB05** Track Selector (`OB04`) + Impersonation Guard (`OB03c`) · **OB06** Live Brand Preview & WCAG `>=4.5:1` Auto-Contrast (`OB05`) | `[x]` Verified (`0` overflows) |
| **Story Onboarding · Batch 2** (`785703f1e3809714`) | `(3400, 1280)` | `2808 × 1143` | **OB07** Capacity Clock, `~3 km` Flat Privacy & Cutoff (`OB06`) · **OB08** First Offerings & `<1p` Zero-Retention AI Receptionist (`OB07`) · **OB09** Live Brand Reveal, IG Story Card & `4×4` QR (`OB08`) · **OB10** Non-Blocking PAN/HDFC Route KYC & Conditional FSSAI Guard (`OB09`) · **OB11** Hybrid Tab Separation Guard · **OB12** Studio Ready Handoff (`OB10`) | `[x]` Verified (`0` overflows) |

### Column 2 · Track 2 Vendor Mobile (`/boutique` · `@zariandloom` · `VBT01–VBT12` · `x = 6700`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Screens & Live Customer Sync | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 2 Vendor Flow Map** (`687c5bd615ee27cd`) | `(6700, -1040)` | `2904 × 669` | 2-Stage Swimlane Map (`VBT01–VBT12`) + 4 Boutique Escrow Guardrails | `[x]` Verified (`0` overflows) |
| **Track 2 · Vendor Batch 1** (`916fc8b78d7c945e`) | `(6700, 0)` | `2808 × 1143` | **VBT01** Boutique Studio Home (`₹28.5k` KPIs) · **VBT02** Custom Stitch Inbox + `<1p` AI Triage (`#QT-814`) · **VBT03** `₹14.5k` 50% Quote Composer + Lighter `₹9.5k` Kundan Tier · **VBT04** Fabric Drop-Off PIN `3912` (`FABRIC_PENDING` Gate) · **VBT05** Karigar Craft & `₹0` Trial Alteration Queue · **VBT06** SHA-256 Garment Proof Camera & `₹7,250` Balance Hard-Lock | `[x]` Verified (`0` overflows) |
| **Track 2 · Vendor Batch 2** (`fa0a34c7319c6760`) | `(6700, 1280)` | `2808 × 1143` | **VBT07** Handover PIN `6248` Verifier & `72h` Post-Cut Dispute Packet · **VBT08** `4:5` Lookbook & Atomic Friday 6 PM Organza Drop · **VBT09** `12/mo` Bridal Cap & Season-Full Pause · **VBT10** 14d Ephemeral Designer Chat (Redis TTL) · **VBT11** `ZARI150` ROI (`₹46.8k`) & `T-30d` Bride CRM (`90d` DPDP) · **VBT12** Razorpay Route T+1 Payouts (`₹1.14L`) & Studio Prefs | `[x]` Verified (`0` overflows) |

### Column 3 · Track 3 Vendor Mobile (`/salon` · `@glazeatelier` · `VSL01–VSL12` · `x = 10000`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Screens & Live Customer Sync | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 3 Vendor Flow Map** (`ed12f3c04e465713`) | `(10000, -1040)` | `2904 × 661` | 2-Stage Swimlane Map (`VSL01–VSL12`) + 4 Women-Safe Studio Guardrails | `[x]` Verified (`0` overflows) |
| **Track 3 · Vendor Batch 1** (`646da0e65a2565ee`) | `(10000, 0)` | `2808 × 1143` | **VSL01** Women-Safe Salon Home (`₹11.4k` KPIs) · **VSL02** Atomic Chair Timeline + Locked `15m` UV Sanitization Buffer · **VSL03** Bridal Muhurtham & `>15 km` Outstation Travel Quote (`#QT-612`) · **VSL04** Client HEMA Allergy Waiver & Apt 3B Unlock Audit · **VSL05** Check-In PIN `8419` + `15m` Late Grace / No-Show Forfeit · **VSL06** Day-Of In-Studio Balance QR (`₹2,000`) | `[x]` Verified (`0` overflows) |
| **Track 3 · Vendor Batch 2** (`ddd2d606a416e517`) | `(10000, 1280)` | `2808 × 1143` | **VSL07** Services & Add-On Auto-Duration Math (`+15m / +20m`) · **VSL08** Venue Travel Slabs & `>15 km` Auto-Quote Guard · **VSL09** Dual Cancel (`>24h` Refund vs `7d` 1-Tap Free Bridal Shift) · **VSL10** 14d Ephemeral Artist Chat (`7d` Privacy Wipe) · **VSL11** `T+21d` Smart Refill Engine (`GLOW100` · `₹38.4k/mo` MRR) & Look Pinning · **VSL12** Razorpay Route Payouts (`₹84.2k`) & Women-Only Prefs | `[x]` Verified (`0` overflows) |

### Column 4 · Track 4 Vendor Mobile (`/services` · `@craftbymeera` · `VSV01–VSV12` · `x = 13300`)

| Board & Element ID | Position `(x, y)` | Size (`px`) | Covered Screens & Live Customer Sync | Status |
| :--- | :---: | :---: | :--- | :---: |
| **Track 4 Vendor Flow Map** (`890ab3a089e9ba14`) | `(13300, -1040)` | `2904 × 669` | 2-Stage Swimlane Map (`VSV01–VSV12`) + 4 Freelance Scope & IP Guardrails | `[x]` Verified (`0` overflows) |
| **Track 4 · Vendor Batch 1** (`e797175f365b7d0e`) | `(13300, 0)` | `2808 × 1143` | **VSV01** Solo Pro Studio Home (`₹1.48L` B2B KPIs) · **VSV02** Structured Briefs + `<1p` AI Check & Expired Re-Open · **VSV03** Immutable Scope & `50%` Kickoff Composer (`#PR-209`) · **VSV04** Sprint Board, `2/2` Revision Guard (`+₹1,500` Extra Pack) & `>48h` Auto-Pause · **VSV05** Watermarked R2 Proof Uploader & `₹12k` IP Escrow Lock · **VSV06** HD Vault Unlocked & B2B `SAC 998391` GST Auto-Minter | `[x]` Verified (`0` overflows) |
| **Track 4 · Vendor Batch 2** (`ba37176d65d0efc2`) | `(13300, 1280)` | `2808 × 1143` | **VSV07** `16:10` Packages, Rush 3d (`+₹3k`) & Cap-Full Call Monetization · **VSV08** `1:1` Auto-Meet (`₹1,499` · `0%` cut) & On-Site Shoot Ops · **VSV09** Dual Cancel (`>48h` Refund vs `+7d` Pause) & B2B Dispute PDF · **VSV10** 14d Ephemeral Project Chat (Redis TTL) · **VSV11** Pin `5.0★` Testimonial to Hero & `MEERA2K` Retainer ARR (`₹64k/mo`) · **VSV12** B2B Route Payouts, GST CSV & `$0` Egress R2 | `[x]` Verified (`0` overflows) |

> **Canvas Totals (`03 - Vendor Mobile PWA`):** **`76` Full `430×932` Vendor Mobile PWA Screens + `5` Master Flow State UI Maps** (`18` top-level boards · `7,079` elements · `0` QA issues · `0` layout overflows).

