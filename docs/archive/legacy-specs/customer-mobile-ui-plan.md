# TheZeroApp — Customer Mobile PWA UI Design Plan (`430×932`)

> **Canvas File:** `01 - Customer Mobile PWA` (in Brilliant project `test-1`)  
> **Design System Source:** [docs/design-system.md](./design-system.md) · `00 - Design System` · `Styles/default.ds`  
> **Visual Direction:** Calm Surface (`#F2F2F2`) · Espresso Ink (`#1C1E1F`) · Core Pink Pulse (`#FF3C75` / Accessible `#C81E56`) · Soft Lilac (`#D6AAFF`) · Light Blush (`#FEEAFF`) · ZeroApp Aura Gradient · **Manrope (SIL OFL 1.1)** · Apple HIG Liquid Glass (`material.ultraThin` → `thick`) · Continuous Squircles (`smooth: 0.60`) · Phosphor SF-Style Icons  
> **Canonical Demo Story:** `@crumbstudio` (Ananya Rao · Jubilee Hills, Road 12, Flat 402 Lotus Villa, Ring Bell `#402`, FSSAI `#23624019000481`) · Buyer `Rohan K.` (`+91 98480 12345`) · Ready Order `#ZX-411` (`PIN 7194`, Belgian Chocolate Truffle `500g ₹850` / `1 kg ₹1,650`, `4.8 → 4.9 ★ (185 Verified)`) · Custom Order `#ZX-408` / `#QT-402` (`2 kg Pastel Unicorn`, `₹3,200`, `₹1,600` 50% Advance, `PIN 4829`) · Brownie Box `₹540` (`3★` recovery `#ZX-399`) · Reward `CRUMB50` (`₹50 OFF` on `₹600+`, `14d` expiry).

---

## 1. Mobile PWA Layout & Modern UI Architecture Rules

1. **Device Frame & Safe Areas (`430×932`):**
   - Outer obsidian bezel (`#141517`, `rd(52, smooth(0.6))`, `10px` bezel padding) framing an inner `410×912` screen (`rd(42, smooth(0.6))`, `clip`).
   - Authentic iOS `9:41` status bar + Dynamic Island pill (`96×24`) + crisp signal/Wi-Fi/battery vectors.
   - `44×44pt` minimum touch targets (`48–52pt` primary capsule CTAs), `16–20pt` side margins, `8pt` spatial rhythm, and `96pt` bottom clearance above floating glass docks (`WCAG 2.4.11`).
2. **Navigation Discipline (Zero Clutter):**
   - **Primary Hub Screens** (*Storefront Home, Full Catalog, Offers Vault, Orders Hub, Account*) use the floating **Liquid Glass Bottom Tab Bar** (`Menu · Custom · Offers · Orders · Account`).
   - **Focused Single-Action Sheets & Flows** (*Auth OTP, Dish Personalizer, Slot Picker, Checkout, Custom Request, Live Order Pass, Cancel Sheet*) use a crisp `44×44` Back Button + Title Header + **Single Sticky Bottom Action Bar** (never mixing a bottom tab bar onto a focused checkout sheet!).
3. **Zero Internal Jargon Leaked:** Screen IDs (`M01–M36`) appear **strictly** on the canvas artboard caption pill above each phone frame—never inside buyer-facing UI.
4. **Photography & Vector Integrity:** Reuse pre-generated local photography from `assets/` (`food-truffle-cake.jpg`, `truffle-cake-slice.jpg`, `food-bento-cake.jpg`, `food-brownie-box.jpg`, `food-sourdough-box.jpg`, `custom-unicorn-2tier.jpg`, `cake-box-finish-proof.jpg`, `thezeroapp-oven-3d.jpg`, `crumb-studio-logo.jpg`, `pickup-zone-map.jpg`, `unlocked-gate-pin-map.jpg`) paired with Phosphor SF-style icons and authentic vector payment gateway logos (**GPay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC Bank**).

---

## 2. Complete Customer Mobile PWA Screen & State Map (36 Screens · 7 Phases)

### Batch 1 — First 5 Screens (Build & Review Gate First!)

| # | Screen Title | State / Scenario Covered | Key Visual & Functional Elements |
| :---: | :--- | :--- | :--- |
| **M01** | **Storefront Home (`/@crumbstudio`)** | Guest zero-login landing · Active Batch Drop · Signature Menu | Soft `#FEEAFF → #F2F2F2` top blush wash, circular `crumb-studio-logo.jpg`, `4.9 ★ (185)` + `FSSAI`, masked `Jubilee Hills · ~3 km` lock pill, dismissible 3-step onboarding strip (`1. Pick Bake → 2. Pick Day → 3. UPI & Gate PIN`), frosted search + `100% Eggless` filter pill, active `Weekend Sourdough Drop (14/20 Left)` lilac-accent card, Belgian Truffle & Bento cards w/ real food photos + `#FF3C75` `+ Add`, Floating Liquid Glass Tab Bar. |
| **M02** | **Kitchen Paused / Oven Full** | Recovery / Empty Entry State | Serene frosted squircle card featuring `thezeroapp-oven-3d.jpg`, `Oven Full for Sat 26 Dec`, `Reopens Mon 28 Dec · 10:00 AM` lilac badge, `+91` WhatsApp reopen alert input + `#FF3C75` `"Notify Me on WhatsApp"`, plus secondary `"Already ordered? Track #ZX-411 →"` card so active buyers are never blocked. |
| **M03** | **Just-in-Time `+91` Phone Sign-In** | JIT Zero-Password Auth (Bag Preserved) | Triggered right before checkout/Orders; `44×44` back button, `0/Z` optical mini logo, `Sign in with phone` Large Title, `"Your bag (₹1,650) is saved · No passwords"` trust bar, `+91 98480 12345` focused field (`2px #FF3C75` ring), DPDP privacy note, `"Need help? Chat on WhatsApp"` fallback, `52px` `#FF3C75` `"Send 4-Digit Code"` CTA. |
| **M04** | **4-Digit OTP + First Name Setup** | SMS Auto-Fill · Delayed Resend Recovery | `44×44` back, `Enter 4-digit code` (`+91 98480 12345 · Edit`), 4 large squircle OTP digits (`7 · 4 · 9 · 2`) w/ `#FF3C75` active ring + `SMS Auto-Filled` green pill, `Resend in 00:24 · Delayed? Send on WhatsApp`, optional First Name (`Rohan K.` for cake box label), 90-day session pill, `52px` `"Continue to Checkout · ₹1,650"` CTA. |
| **M05** | **Dish Detail & Personalizer** | Weight · Mandatory Eggless · Verified Inscription · Reviews | Full-bleed `food-truffle-cake.jpg` hero w/ floating frosted `44×44` back & favorite glass buttons + `truffle-cake-slice.jpg` / `cake-box-finish-proof.jpg` thumbs, `100% Eggless` & `4.9 ★ (185)` pills, Weight cards (`500g ₹850`, `1 kg ₹1,650` active, `2 kg ₹2,400`), Verified Cake Inscription (`"Happy 6th Rhea!"` `15/35` + preview), Allergen & 24h notice, pinned Rohan K. review, sticky frosted `− 1 +` + `"Add to Bag · ₹1,650"` bar. |

---

### Batch 2 — Discovery Edge States, Full Listing & Offers Vault (`M06–M11`)
- **M06 · Full Filterable Catalog Listing:** Category tabs (`All`, `Signature`, `Bento`, `Brownies`, `Drops`), multi-diet filters (`100% Eggless`, `Walnut-Free`, `Jain`), sort (`Top Rated 4.9★`), active filter clear chip, 2-column food cards.
- **M07 · Search Zero-Match Recovery:** `"No exact match for 'Red Velvet'"` calm empty state → 1-tap `Request as Custom Cake` lilac card + Top 3 Eggless Bestsellers.
- **M08 · Batch Drop Sold-Out & Waitlist:** `20/20 Sold Out` badge on `food-sourdough-box.jpg`, next drop countdown (`Fri 6:00 PM`), 1-tap WhatsApp restock notify + `"Browse Available Bakes"`.
- **M09 · Studio Offers & Promo Vault:** Unlocked `CRUMB50` (`₹50 OFF ₹600+`, `14d`), `PARTY100`, `BENTOFREE`, manual code field, `Apply to Bag ✓`.
- **M10 · Offer Min-Order Guard (`<₹600`) & Expired History:** Friendly progress bar (`"Add ₹110 more to unlock CRUMB50"`) + greyed expired/used coupon history.
- **M11 · Empty Bag & 1-Tap Reorder Favorites:** Warm 3D oven illustration, 1-tap reorder favorite cards showing `₹800 w/ CRUMB50` + `"Request Custom Cake"`.

### Batch 3 — Slot Selection, Bag Checkout & UPI Edge Recovery (`M12–M17`)
- **M12 · Oven Slot & Fulfillment Picker:** Visual date tiles (`Fri Full`, `Sat 2 Left`, `Sun Open`), time windows, `Self-Pickup` vs `Send a Cab`, masked `~3 km` (`pickup-zone-map.jpg`) privacy lock card.
- **M13 · Express Bag & Real UPI Gateway Checkout:** Item steppers, applied `CRUMB50`, transparent `2%` fee toggle copy, `<24h` perishable cutoff disclosure, **authentic vector payment tiles** (`GPay`, `PhonePe`, `Paytm`, `BHIM`, `UPI QR`, `Razorpay`).
- **M14 · Slot-Full Mid-Checkout Recovery:** Preserves full cart when `Sat 4:30 PM` fills concurrently + offers 1-tap alternate slots (`Sat 6:00 PM`, `Sun 1:00 PM`) with `02:45` hold timer.
- **M15 · Calm UPI Bank Verification (`/payment/checking`):** Circular `00:18` verification indicator, 3-step handshake, disabled duplicate-pay CTA, and 45s Order Ref # + WhatsApp recovery link.
- **M16 · Payment Failed / Timeout Safe Retry:** Reassures `₹0 Debited`, holds slot `02:18`, 1-tap `Retry GPay` or instant switch to `PhonePe` / `Paytm` / `Card` (real vector marks).
- **M17 · Instant UPI QR Scan View:** Crisp dynamic QR matrix + `Pay ₹1,650 to Crumb Studio` + Razorpay verified badge + `Copy UPI ID`.

### Batch 4 — Custom Cake Photo Brief & Quote-to-Pay (`M18–M22`)
- **M18 · Custom Cake Photo Inspiration Brief (`#QT-402`):** Upload 1–5 reference photos (`custom-unicorn-2tier.jpg`), tiers/weight chips, `100% Eggless`, inscription, target date picker (blackout dates disabled).
- **M19 · Custom Request Sent Confirmation:** Checkmark hero, `~2 hours` WhatsApp reply timeline, locked brief summary, `Back to Menu`.
- **M20 · Custom Quote Approval & 50% Split Pay:** Frozen brief + `₹3,200` breakdown, `Pay 50% Advance (₹1,600)` vs `Pay Full (₹3,200)`, `2-Tier Cab Safety Notice`, `24h` countdown.
- **M21 · Alternate-Date Quote Proposal:** Sunday full → Ananya's note suggesting `Mon 28 Dec · 5:00 PM` + 1-tap `Accept Mon 28 & Pay ₹1,600`.
- **M22 · Expired Quote (`>24h`) Recovery:** Retains full submitted brief & photos with 1-tap `"Ask Baker to Re-open Quote"`.

### Batch 5 — Live Tracking, Gate Pin Unlock, Balance Gate & Cancellations (`M23–M29`)
- **M23 · Live 4-Stage Order Tracker & Aura Pickup Pass (`#ZX-408`):** `Confirmed → Baking → Ready → Handed Over` bar, dark **ZeroApp Aura** Liquid Glass Pickup Pass (`PIN 4829` + QR), `Share Pass with Cab Driver`.
- **M24 · Post-Pay Unlocked Gate Map & Directions:** Full `unlocked-gate-pin-map.jpg` (`Road 12 · Flat 402 Lotus Villa · Ring Bell #402`), `Open in Maps`, `Call Gate`.
- **M25 · Order Ready Box Proof & 50% Balance Hard-Lock:** Timestamped `cake-box-finish-proof.jpg` from Ananya, `Paid ₹1,600 / Balance Due ₹1,600`, locked PIN state + `"Pay ₹1,600 & Unlock PIN"`.
- **M26 · Digital GST / FSSAI Tax Bill Receipt:** Clean downloadable invoice (`#ZX-411`, FSSAI `#23624019000481`, Razorpay ref, `0%` markup summary, `Download PDF`).
- **M27 · Orders & Quotes Hub:** `All / Active / Quotes / Past` segmented tabs, live active card, pending quote card, past orders w/ 1-tap `Reorder`.
- **M28 · `>24h` Cancellation & Instant UPI 3-Step Refund Tracker (`#ZX-419`):** `100% Refund Eligible (₹1,650)` → 3-step live tracker (`Approved → Razorpay Split Reversal → HDFC **** 9102`).
- **M29 · `<24h` Baked Policy Shield Cancellation:** Clear perishable ingredient explanation, `+24h Reschedule Request` option, and safe `Keep My Order` primary CTA.

### Batch 6 — Post-Handover Review-to-Reward Hook, Messages & Settings (`M30–M36`)
- **M30 · Post-PIN Review Prompt (`+20m`):** `"How was your Belgian Chocolate Truffle?"` 5-star tap selector + quick tags (`Super Tasty`, `Neat Box`, `100% Eggless`) + optional photo + `"Unlock ₹50 Off"` teaser.
- **M31 · Reward Unlock Celebration (`CRUMB50`):** Dark **ZeroApp Aura** celebratory glass card with subtle geometric sparkle confetti, `CRUMB50 · ₹50 OFF on ₹600+ · 14d`, auto-saved to `+91` wallet.
- **M32 · Auto-Discounted Repeat Bag (`₹816`):** Returning buyer sees `"First-Review Reward Applied (−₹50)"` automatically in bag for 15-sec repeat UPI checkout.
- **M33 · Live Dish Rating Sync (`4.8 → 4.9 ★ (185)`):** Storefront & dish modal reflecting newly submitted verified review & pinned quote.
- **M34 · Baker Messages & Box Proof Feed:** Unified thread with Ananya (`#ZX-408` box photo, `#QT-402` alternate date pill, `#ZX-399` `3★` brownie recovery apology + goodwill credit, WA sync badge).
- **M35 · Direct Buyer Account & Reward Wallet:** Verified `+91` profile, `CRUMB50` active wallet card, saved favorites, `Show 100% Eggless First` toggle.
- **M36 · Full Customer Settings (`EN · HI · TE` & Privacy):** Language selector (`English / Hindi (HI) / Telugu (TE)`), saved gate landmarks, saved HDFC refund UPI (`**** 9102`), notification toggles, FSSAI/DPDP privacy, reset onboarding guide & sign-out.

---

## 3. Delivery & Verification Tracker — COMPLETE (`36 / 36 Screens + Master Flow State Map`)

| Board / Milestone | Canvas Ref | Position (`x, y`) | Size (`px`) | Visual Preview Export | Status |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Master Flow State UI Map (`M01–M36`)** | `#flowmap_board` | `(0, -1370)` | `2904 × 1285` | [preview_m_flowmap.png](./preview_m_flowmap.png) | `[x]` Verified |
| **Batch 1 (`M01–M05` · Entry, Auth & Dish Personalizer)** | `#batch1_board` | `(0, 0)` | `2350 × 1143` | [preview_m_batch1.png](./preview_m_batch1.png) | `[x]` Verified |
| **Batch 2 (`M06–M11` · Catalog, Search Recovery & Offers Vault)** | `#batch2_board` | `(0, 1280)` | `2808 × 1143` | [preview_m_batch2.png](./preview_m_batch2.png) | `[x]` Verified |
| **Batch 3 (`M12–M17` · Slots, Privacy Map & UPI Recovery)** | `#batch3_board` | `(0, 2560)` | `2808 × 1143` | [preview_m_batch3.png](./preview_m_batch3.png) | `[x]` Verified |
| **Batch 4 (`M18–M23` · Custom Quotes & Live Aura Pass)** | `#batch4_board` | `(0, 3840)` | `2808 × 1143` | [preview_m_batch4.png](./preview_m_batch4.png) | `[x]` Verified |
| **Batch 5 (`M24–M29` · Gate Pin, Box Proof, Bills & Dual Cancel)** | `#batch5_board` | `(0, 5120)` | `2808 × 1143` | [preview_m_batch5.png](./preview_m_batch5.png) | `[x]` Verified |
| **Batch 6 (`M30–M36` · Review Hook, Chat, Wallet & Settings)** | `#batch6_board` | `(0, 6400)` | `3266 × 1143` | [preview_m_batch6.png](./preview_m_batch6.png) | `[x]` Verified |

### Bespoke Photography Assets Generated & Imported into Brilliant (`test-1/Assets/`)
- `assets/food-biscoff-cheesecake.jpg` — Used in `M06`, `M07`, `M33`
- `assets/food-pistachio-cookie-box.jpg` — Used in `M06`, `M07`, `M08`, `M11`
- `assets/3d-gift-celebration-pink.jpg` — Used in `M09`, `M31`
- `assets/baker-ananya-avatar.jpg` — Used in `M21`, `M34`
- Plus all 12 existing canonical studio/food/map assets (`crumb-studio-logo.jpg`, `thezeroapp-oven-3d.jpg`, `food-truffle-cake.jpg`, `truffle-cake-slice.jpg`, `food-bento-cake.jpg`, `food-brownie-box.jpg`, `food-sourdough-box.jpg`, `food-home-thali.jpg`, `custom-unicorn-2tier.jpg`, `cake-box-finish-proof.jpg`, `pickup-zone-map.jpg`, `unlocked-gate-pin-map.jpg`).

---

## 4. Multi-Track Expansion — Tracks 2, 3 & 4 (`BT01–BT18`, `SL01–SL18`, `SV01–SV18` + 3 Three-Stage Flow Maps) — COMPLETE (`v2.0` Full Parity Audit)

Placed cleanly as parallel vertical track columns right beside Track 1 inside **[01 - Customer Mobile PWA.bl](file:///C:/Users/priyansu/Brilliant/test-1/01%20-%20Customer%20Mobile%20PWA.bl)** (`8,388` total elements · **`90` mobile screens + `4` Flow State UI Maps** across all 4 V1 launch tracks), using the **exact 31 native Phosphor vector icons, Liquid Glass Dock, 2-column selectable UPI gateway grid (`G Pay / PhonePe / Paytm / BHIM + Razorpay Route`), and typography tokens extracted directly from Track 1** (zero OS emojis, zero empty card voids, zero overflows):

- **Column 1 (`x = 0`):** Track 1 (`/bakery` · `@crumbstudio`) — `M01–M36` + 6-Stage Flow Map (`y = -1370`)
- **Column 2 (`x = 3650`):** Track 2 (`/boutique` · `@zariandloom` · Kavya Reddy · Banjara Hills) — `BT01–BT18` (3 Batches) + 3-Stage Flow Map (`y = -980`)
- **Column 3 (`x = 6950`):** Track 3 (`/salon` · `@glazeatelier` · Nisha Kapoor · Indiranagar) — `SL01–SL18` (3 Batches) + 3-Stage Flow Map (`y = -980`)
- **Column 4 (`x = 10250`):** Track 4 (`/services` · `@craftbymeera` · Meera Nair · Mumbai / Remote) — `SV01–SV18` (3 Batches) + 3-Stage Flow Map (`y = -980`)

| Track & Board | Element ID | Position (`x, y`) | Size (`px`) | Status |
| :--- | :--- | :---: | :---: | :---: |
| **Track 2 · 3-Stage Flow State UI Map (`BT01–BT18`)** | `1a8e019437e9d039` | `(3650, -980)` | `2904 × 817` | `[x]` Verified (`0` issues) |
| **Track 2 · Batch 1 (`BT01–BT06` · Lookbook, Measures, Fabric & AI Quote)** | `d42add76301959a2` | `(3650, 0)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 2 · Batch 2 (`BT07–BT12` · Cutting Shield, Trial, Proof & Drops)** | `2069470882052299` | `(3650, 1280)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 2 · Batch 3 (`BT13–BT18` · Ready Detail, Express Bag, UPI Retry, >72h Refund, 14d Chat & Fit Hub)** | `a31b2101f7dc7097` | `(3650, 2560)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 3 · 3-Stage Flow State UI Map (`SL01–SL18`)** | `7bb6ed1167fec82f` | `(6950, -980)` | `2904 × 825` | `[x]` Verified (`0` issues) |
| **Track 3 · Batch 1 (`SL01–SL06` · Women-Safe Studio, Add-On Math, Atomic Buffer & Deposit)** | `abbd90cd98350dbb` | `(6950, 0)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 3 · Batch 2 (`SL07–SL12` · Flat Unlock, 15m Grace, 7d Reschedule, Studio QR & T+21d Refill)** | `ee22ee6a16d978fb` | `(6950, 1280)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 3 · Batch 3 (`SL13–SL18` · Slot Race Hold, >15km Travel Quote, UPI Retry, >24h Refund, 14d Chat & Vault)** | `5db11293329bb9fc` | `(6950, 2560)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 4 · 3-Stage Flow State UI Map (`SV01–SV18`)** | `0cee27c1ad543d33` | `(10250, -980)` | `2904 × 825` | `[x]` Verified (`0` issues) |
| **Track 4 · Batch 1 (`SV01–SV06` · 16:10 Portfolio, Cap Full, Brief, Immutable Scope & 2/2 Revs)** | `2ef9b267106f5055` | `(10250, 0)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 4 · Batch 2 (`SV07–SV12` · Watermarked Vault, HD + SAC GST, 1:1 Meet, Shoot & T+45d Retainer)** | `6973d81281c8242d` | `(10250, 1280)` | `2808 × 1143` | `[x]` Verified (`0` issues) |
| **Track 4 · Batch 3 (`SV13–SV18` · Package Rush Speed, >24h Quote Expiry, B2B Retry, >48h Refund, 14d Chat & GSTIN)** | `c8524c8b298ed1c1` | `(10250, 2560)` | `2808 × 1143` | `[x]` Verified (`0` issues) |

### Track 2–4 Bespoke Photography Added to `assets/` & `test-1/Assets/`
- **Track 2 (`/boutique`):** `boutique-zari-logo.jpg`, `boutique-maggam-blouse.jpg`, `boutique-organza-saree.jpg`, `boutique-garment-proof.jpg`
- **Track 3 (`/salon`):** `salon-glaze-logo.jpg`, `salon-russian-nails.jpg`, `salon-bridal-mua.jpg`, `salon-home-studio.jpg`
- **Track 4 (`/services`):** `services-meera-avatar.jpg`, `services-brand-kit.jpg`, `services-ugc-reel.jpg`
