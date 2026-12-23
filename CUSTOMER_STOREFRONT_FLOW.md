# TheZeroApp — Complete Functional Customer Journey & Live Sync Specification

This document maps the **entire end-to-end Customer functional journey** across both **Mobile & Desktop PWA**, covering every entry state, login/OTP state, catalog & offers state, checkout & payment recovery, custom quotes & baker messages, live tracking & refunds, post-handover review reward hook, and full account settings.

---

## 1. End-to-End Customer Flow Map

```text
[1. Start / Entry] ─────► Bio-Link Storefront Welcome · Browse as Guest OR +91 OTP Sign-In · Paused Kitchen Recovery
        │
        ▼
[2. Catalog & Offers] ──► Storefront Home & Active Batch Drops · Full Filterable Catalog, Dietary Filters & Sort
        │                 Dish Personalizer (Weight, Eggless, Inscription, Allergens, Verified Reviews) · Zero-Match & Sold-Out Waitlist
        │                 Store Offers & Promo Vault (CRUMB50, PARTY100/FIRST100, BENTOFREE) + Min-Order Guard
        ▼
[3. Bag & Checkout] ────► Date & Oven Window Picker · Self-Pickup vs Buyer-Booked Cab · ~3 km Masked Zone · Slot-Full Recovery · JIT +91 OTP
        │                 Bag & Perishable Cutoff Check · UPI QR / Collect / App Intent · Calm Bank Check · Timeout Safe Retry (Slot Held)
        ▼
[4. Custom Quotes &] ───► Custom Cake Photo Inspiration Brief (1–5 photos) · Price Quote + 50% Advance · Alternate Date / Expired Re-open
[   Baker Messages ]      Unified Baker Updates & Chat (Custom Quote, Packed Box Finish Photo, 3★ Recovery Thread, WhatsApp Sync)
        ▼
[5. Tracking & Receipt]─► Live 4-Stage Prep Tracker · Post-Pay Unlocked Gate Map & Landmark · 4-Digit PIN / QR · 50% Balance Gate · GST/FSSAI Bill
        │                 Orders & Quotes Hub · Dual Cancellation (>24h 100% Instant UPI Refund vs <24h Baked Policy Shield + Reschedule)
        ▼
[6. Retention Loop] ────► +20m Post-PIN Review Prompt · Celebratory Reward Unlock (CRUMB50 ₹50 OFF) · Auto-Discounted Repeat Bag · Live Dish Rating Sync
        ▼
[7. Account & Settings]─► Buyer Reward Wallet & Favorites · Empty Bag Fallback w/ 1-Tap Reorder
                          Full Customer Settings (English/Hindi/Telugu, Saved Drop Landmarks, Refund UPI Handle, Notification Channels, FSSAI/Privacy, Session Reset)
```

---

## 2. Complete Functional States & Edge Recovery Inventory

| Stage | Core Customer Capabilities | Edge, Validation & Recovery States Required |
| :--- | :--- | :--- |
| **1. Entry & Auth** | Zero-login bio-link landing (`1. Pick Bake -> 2. Pick Day -> 3. UPI & Gate PIN`), `+91` 4-digit OTP sign-in (90-day session, optional first name for cake box label), guest browsing | Wrong/expired/delayed OTP recovery + Resend countdown; Storefront Paused / Oven Full state with reopen timing, WhatsApp notify opt-in, and track existing order shortcut |
| **2. Storefront Home** | Verified store profile (`@crumbstudio`, FSSAI, rating, 0% markup, `~3 km` pickup area), active Timed Batch Drop counter (`14/20 left`), menu preview, quick `100% Eggless` filter, direct Custom Cake entry | Language toggle (`EN / HI / TE`), zero forced login before seeing prices & earliest available pickup date |
| **3. Full Filterable Listing** | Category filters (`All`, `Signature Cakes`, `Bento`, `Brownies`, `Batch Drops`, `Home Meals`), multi-diet filters (`100% Eggless`, `Walnut-Free`, `No Fondant`, `Jain`), sort (`Bestseller`, `Top Rated`, `Price Low-High`), live weight & rating metadata | Active filter reset chip, `Sold Out -> Notify Me` state, strict dietary icon + text consistency |
| **4. Dish Detail & Personalizer** | Multi-photo gallery, weight selector (`500g / 1 kg / 2 kg`), mandatory `100% Eggless` / `Contains Egg`, verified cake inscription input + preview, optional candle/card add-ons, allergens & shelf-life info, verified buyer reviews | Zero-match search recovery (suggests closest menu item + 1-tap Custom Cake request), Sold-Out batch drop waitlist opt-in |
| **5. Store Offers & Promo Vault** | Active store promos (`CRUMB50` Review Reward `₹50 OFF ₹600+`, `PARTY100` / `FIRST100`, `BENTOFREE` add-on), manual promo input, 1-tap apply to bag | Bag `<₹600` min-order progress prompt (*"Add ₹150 more to unlock"*), expired/used promo history, grandfathered reward lock |
| **6. Baker Messages & Live Feed** | Unified store conversation thread: packed box finish photo (`#ZX-408`), Alternate Date quote proposal (`#QT-402`), `3★` recovery reply + goodwill credit (`#ZX-399`), quick replies + WhatsApp sync indicator | Unread counts, photo zoom inspection, 1-tap contextual actions inside thread (`Pay ₹1,600 Balance`, `Accept Mon 5 PM`) |
| **7. Slot & Fulfillment** | Visual calendar (`Full`, `2 Left`, `Open`), time-window slots, `Self-Pickup` vs `Send a Cab`, masked `~3 km` neighborhood privacy notice, JIT `+91` OTP | Slot fills mid-checkout → full cart preserved + alternate open slots held (`02:45` timer) |
| **8. Payment & Calm Verification** | Transparent INR bill (incl. optional buyer convenience fee & perishable cutoff disclosure), instant UPI app launch (GPay, PhonePe, Paytm, BHIM, UPI QR, Razorpay/Card), calm `/payment/checking` polling | UPI timeout/failure → reassures `₹0` debited, holds slot (`02:18`), locked duplicate-pay guard, instant switch to another UPI app or WhatsApp recovery |
| **9. Custom Cake Quotes** | Upload 1–5 inspiration photos, tiers/weight/eggless/inscription brief, submitted confirmation (`~2h` reply expectation), locked quote breakdown (`₹3,200`) with `50% Advance (₹1,600)` vs `100% Full` choice & 2-tier cab safety notice | Sunday oven full → Alternate Date proposal (`Mon 28 · 5:00 PM`); Expired quote (`>24h`) → preserved brief + 1-tap `Ask Baker to Re-open` |
| **10. Live Tracking, Gate Pin & Bill** | 4-stage live progress (`Confirmed → Baking → Ready → Handed Over`), post-pay unlocked exact address & gate instructions (`Road 12, Flat 402 Lotus Villa, Ring Bell #402`), 4-digit Pickup PIN (`4829` / `7194`) + QR Pass, packed box proof photo, downloadable GST/FSSAI bill | Unpaid `50%` balance (`₹1,600`) locks pickup PIN/release until paid; `Share Pass with Cab Driver` flow |
| **11. Orders Hub & Dual Cancellation** | `All / Active / Quotes / Past` filter tabs, live order status, pending quotes, past orders with 1-tap `Reorder` | `>24h` before pickup → 100% instant UPI 3-step refund tracker (`#ZX-419`); `<24h` → Baked Policy Shield explaining perishable cutoff + `+24h` reschedule request & safe `Keep Order` default |
| **12. Review-to-Reward Retention Loop** | `+20m` post-PIN rating prompt (`1–5★` + tags + optional photo), celebratory reward unlock (`CRUMB50`), auto-discounted repeat bag, live dish score update (`4.8 → 4.9 ★ (185 Verified)`) | Offline 3G draft queue (idempotent, no double-reward), `<₹600` min-bag hint, honest 1–5★ eligibility |
| **13. Account, Empty Bag & Settings** | Direct buyer reward wallet (`CRUMB50`), saved favorites & empty-bag 1-tap reorder fallback, phone change OTP, language (`English / Hindi / Telugu`), saved drop/cab landmarks, notification toggles (WhatsApp PIN, Box Photo, Drop Waitlist, Offers), saved refund UPI bank (`HDFC **** 9102`), FSSAI/legal details, onboarding tour reset, session sign-out & order CSV export | Empty bag never renders a dead-end; confirms sign-out / 90-day session clear cleanly |

---

## 3. Vendor ↔ Customer Live Data Sync Contract

| Vendor Studio Action | Synced Customer Storefront Effect | Sync Guarantee |
| :--- | :--- | :--- |
| **Store Branding, Logo & Accent Config** | Storefront header, identity, and contrast-safe primary actions | Automated WCAG `>=4.5:1` contrast validation |
| **Catalog, Stock Cap, Batch Drop & Dietary Tags** | Storefront Home, Full Listing, Dish Detail, Search Recovery | Real-time `Sold Out`, `N Boxes Left`, `100% Eggless` accuracy |
| **Custom Quote Composer & Box Proof Camera** | Custom Quote link, Order Tracker, Baker Messages & WhatsApp | Immutable snapshot lock + timestamped photo pushed to buyer |
| **Review Hook Settings & Pinned Reviews** | Offers Vault, Repeat Bag auto-discount, Dish ratings & modal quotes | Offer rules, grandfathered coupons & pinned verified reviews sync in `<1s` |
