# TheZeroApp — Business Hooks Specification (`BUSINESS_HOOKS.md`)

**Core Hook Loop:** *Verified Handover (`PIN` Matched) -> 10-Second Experience Feedback -> **First-Review Reward Unlock** -> Live Per-Dish Rating Sync -> 1-Tap Direct Repeat Reorder (`0%` Acquisition Cost)*

---

## 1. Strategic Why (Unit Economics & Retention Loop)

Home bakers and artisanal food studios lose **20%–30%+** on Swiggy/Zomato every single time a repeat buyer uses an aggregator app instead of reordering direct. Because aggregator listings hide buyer contacts and keep ratings trapped on platform marketplaces, studios fail to build compounding direct trust.

This **Post-Handover Review & Reward Hook** solves two retention barriers at once without costing the founder extra infra burn:
1. **Collects High-Trust Proof at Peak Delight:** Prompts the buyer immediately after `HANDED_OVER` (when the cake box just opened and taste delight is highest).
2. **Closes the Loop Back to the Menu & Bag:**
   - **Customer-Side:** Unlocks an immediate celebratory single-use reward coupon (e.g., `CRUMB50` — `₹50 Off on ₹600+`, or free add-on) auto-applied to their next direct order inside `@crumbstudio`.
   - **Dish-Side:** Updates the ordered item's live rating (`4.8 → 4.9 ★ (185 Verified)`) and highlights verified buyer praise directly on catalog listings and dish details.
   - **Vendor-Side:** Baker controls exact margin rules, selects which verified reviews pin to dishes, responds to low ratings directly, and tracks `Reviews -> Repeat Orders` ROI without ever giving away flat discounts to unverified browsers.

---

## 2. End-to-End Business Hook Flow

```text
[1. Handover Complete]
       |  (4-digit PIN verified -> Order state = HANDED_OVER)
       v
[2. Feedback Trigger (+20m In-App + WhatsApp Handover Receipt Link)]
       |  Prompt: "How was your Belgian Truffle? Rate in 10s to unlock ₹50 Off!"
       |  Inputs: 1-5 Stars + Quick Tags (Super Tasty / Neat Box / 100% Eggless) + Optional Dish Photo
       v
[3. Submission & Per-Dish Attribution]
       |  Review attaches cleanly to `order_id` + specific `dish_id`(s) in the order
       |  Recomputes dish average (`4.9 ★`) & updates live dish social proof
       v
[4. Reward Celebration & Coupon Issuance]
       |  Celebratory reward unlock + Server-signed single-use coupon (`CRUMB50`, valid 14 days)
       |  Stored under Buyer's +91 phone profile so next visit auto-applies in Bag
       v
[5. Repeat Direct Reorder]
       |  Buyer returns via `@crumbstudio` bio link or 4x4 box QR sticker
       |  Bag automatically displays: "First-Review Offer Applied (-₹50)"
       v
[6. Baker Hook Control & Attribution]
          Baker configures offer type/min-spend/expiry, pins favorite quotes to dishes,
          and tracks direct revenue recovered (e.g., 42 Reviews -> 27 Repeat Orders = ₹34,200)
```

---

## 3. Offer Types & Vendor Guardrails

| Rule Control | Supported Options | Margin Protection / Anti-Abuse Guard |
| :--- | :--- | :--- |
| **Reward Type** | `Flat ₹ Off` (e.g. `₹50 Off`) · `Free Add-On` (Free Brownie / Cake Topper) · `% Off with Cap` (`10% up to ₹100`) | Baker chooses the exact incentive that protects ingredient margin. |
| **Minimum Order Value** | `₹500` / `₹600` / `₹1,000` (Configurable) | Stops low-margin `₹150` micro-cart abuse. |
| **Qualification Rule** | **Verified First Review Only** (`1 reward` per `+91` phone per studio after first `HANDED_OVER` PIN match; honest 1–5★ reviews all qualify) | Unpaid/cancelled carts & anonymous visitors cannot farm coupons; never coerces 5-star-only ratings. |
| **Expiry Window** | `7 Days` / **`14 Days` (Default)** / `30 Days` | Creates healthy urgency for birthdays/weekend drops. |
| **Auto-Apply in Bag** | `ON` (Recommended) — pre-applied automatically when logged in via 90-day `+91` session | Eliminates forgotten coupon friction at checkout. |

---

## 4. Reflection on Items / Dishes & Moderation Rules

Every verified review propagates across the storefront within 60 seconds:
- **Dish Catalog Listings:** Displays live verified score (`4.9 ★`) + verified review count (`(185)`) + highlighted micro-tag (`"Eggless Favorite"` / `"Neat Box"`).
- **Dish Detail View:** Shows the pinned verified review snippet, buyer's first name + verified purchase badge, and any uploaded customer dish photo.
- **Multi-Dish Orders:** Buyer rates overall experience in 1 tap, or selects dish chips if multiple items were ordered; rating updates apply to all dishes reviewed in that order.
- **Baker Pinning & Replies:** Bakers can **Pin to Dish Top** (featured review) or send a **1-Tap Recovery / Thank You** message; genuine low ratings (`e.g. 3★`) remain visible transparently while spam/off-topic abuse flags route to Trust Ops.

---

## 5. Technical & UX Edge / Recovery Rules

| Triggered Edge Case | Auto-Corrected System Behavior |
| :--- | :--- |
| **Buyer edits or abandons review mid-way** | Local draft saved; buyer isn't blocked from seeing their digital bill, and reminder stays tucked cleanly in Orders Hub. |
| **Offline 3G drop during review submit** | Review queued locally in browser storage; reward unlock + coupon generation triggers automatically upon reconnect (idempotent `order_id` key prevents double-rewarding). |
| **Baker changes or pauses Offer Rule** | Already-unlocked buyer coupons (`CRUMB50`) remain **grandfathered & honored** until their 14-day expiry, protecting buyer trust. |
| **Coupon applied below Minimum Order (`₹600`)** | Bag renders a friendly inline progress prompt: *"Add ₹110 more to unlock your ₹50 CRUMB50 review gift"* instead of a cryptic invalid-code error. |
| **Expired 14-day reward** | Buyer sees *"Offer expired — ask @crumbstudio for a weekend drop invite"* rather than failing silently at UPI pay. |
