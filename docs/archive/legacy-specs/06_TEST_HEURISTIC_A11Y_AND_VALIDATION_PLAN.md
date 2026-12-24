# Stage 3 (Test) — Walkthroughs, Heuristic & WCAG 2.2 AA Audit, Benchmarks & Functional Risk Fixes

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `3 — TEST` (Methods 24–28 + Ongoing Activities 29–33)

---

## Stage 3 Conclusive Statement (Honest Good & Bad News Readout)

> Auditing `TheZeroApp`'s 6 core User Flows and State Machines across 6 Creator/Buyer personas, Nielsen's 10 Heuristics, and WCAG 2.2 AA yielded **zero Severity-4 (Catastrophe) flaws**. All home-address safety gates, batch caps, quote locks, and RBI split-settlement boundaries hold structurally.
>
> **Our pre-design functional audit caught 6 concrete UX & accessibility risks (`3 Sev-3`, `3 Sev-2`)—all mitigated structurally before visual design begins:**
> 1. **`RISK-01` (Sev 3 · WCAG 1.4.3 Contrast):** Bright warm brand accents fail `4.5:1` AA contrast if paired with white text. **Rule:** Enforce automated `>=4.5:1` contrast verification across every accent/button/badge pairing and block low-contrast combinations in the vendor brand customizer.
> 2. **`RISK-02` (Sev 3 · Safety & Expectation):** Buyers need to know *how far* pickup is before customizing a 3-step cake, without exposing the home creator's flat number. **Rule:** Storefront displays **Area + Approximate Distance Band** (e.g., *"Jubilee Hills · ~3 km"*) upfront, with explicit lock copy: *"Exact pickup pin unlocks after payment."*
> 3. **`RISK-03` (Sev 3 · Payment Calmness):** Indian UPI handshakes inside Instagram's in-app WebView can pause 15–40s when switching apps (GPay/PhonePe → IG browser). **Rule:** `/payment/checking` displays 15s calm reassurance, locks duplicate Pay, holds the slot briefly on timeout, and provides a 45s **Order Ref # + WhatsApp receipt recovery** if the WebView reloads.
> 4. **`RISK-04` (Sev 2 · Quote Expiry Clarity):** Buyers clicking an expired custom cake quote link after 24h hit a dead end. **Rule:** Expired quote view retains the full brief and offers a 1-tap **"Ask Creator to Re-open Quote"** or alternate-date acceptance flow.
> 5. **`RISK-05` (Sev 2 · Readability & Motion Accessibility):** Any translucent overlays or animated progress states must never degrade text legibility or cause discomfort. **Rule:** Solid opaque surface fallbacks for `prefers-reduced-transparency` and static state fallbacks for `prefers-reduced-motion`.
> 6. **`RISK-06` (Sev 2 · WCAG 3.3.8 & 2.4.11):** OTP verification and sticky bottom checkout bars must work seamlessly in mobile WebViews. **Rule:** `autocomplete="one-time-code"` + paste support on OTP, and adequate scroll clearance above sticky action bars.

---

## 1. Cognitive Walkthrough — 6 Personas (Method 24)

| Persona | Walkthrough Task | Verdict | Structural Requirement |
| --- | --- | --- | --- |
| **C1 · Ananya (Cake Artist)** | Receive custom cake brief → Quote ₹3,200 (50% advance) → Lock Sat/Sun slot → Verify pickup code | **PASS** | 1-tap quote re-open & alternate-date suggestion (`RISK-04`). |
| **C2 · Meera (Drop Baker)** | Launch 20-box Sat Drop → Auto Sold Out → Bake from Prep Sheet | **PASS** | Atomic 5-min payment hold prevents overselling during story rush. |
| **C3 · Zoya (Home Chef)** | Launch link in `<10 mins` → Toggle Buyer-Paid Fee → Manage Desktop & Mobile orders | **PASS** | Draft-first preview prevents KYC abandonment during onboarding. |
| **B1 · Rohan (Cake Buyer)** | Tap IG bio link → Check distance & eggless → Customize → Pay UPI inside IG WebView | **PASS (mitigated)** | Upfront area/distance band (`RISK-02`) & IG WebView UPI recovery (`RISK-03`). |
| **B2 · Priya (Regular)** | Reorder weekend meal → Track live prep progress → Unlock gate pin | **PASS (mitigated)** | High-contrast labels (`RISK-01`) & reduced-transparency fallback (`RISK-05`). |
| **B3 · Kabir (Bulk Host)** | Request custom office order → Pay 50% + balance → Receive cab handover photo | **PASS** | Immutable quote snapshot & timestamped box photo prevent disputes. |

---

## 2. Nielsen's 10 Heuristics Audit (Method 25)

| Heuristic | Finding | Sev | Status |
| --- | --- | --- | --- |
| **H1 · Visibility of Status** | Live prep tracker & due-date calendar clear; added IG WebView UPI recovery (`RISK-03`). | 3 | Mitigated |
| **H2 · Match Real World** | Plain human copy (*"Baking"*, *"Ready for Pickup"*, *"100% Eggless"*)—zero raw internal enums or screen IDs in buyer views. | 0 | PASS |
| **H3 · User Control & Freedom** | Preserved cart on slot changes; expired quotes allow instant re-open (`RISK-04`). | 2 | Mitigated |
| **H4 · Consistency & Standards** | Unified dietary badges, tabular INR formatting, and consistent Vendor ↔ Customer status labels. | 0 | PASS |
| **H5 · Error Prevention** | Hard batch caps, verified inscription preview, non-refundable cutoff disclosure, masked address gate, unpaid balance lock. | 0 | PASS |
| **H6 · Recognition vs Recall** | Creator Prep Sheet surfaces reference photos + inscription directly beside each bake item. | 0 | PASS |
| **H7 · Flexibility & Efficiency** | 1-tap Reorder, 1-tap Quote Presets, OTP autofill/paste (`RISK-06`). | 2 | Mitigated |
| **H8 · Minimalist Aesthetic** | Zero dark patterns, concise copy, progressive disclosure. | 0 | PASS |
| **H9 · Error Recovery** | Calm slot-full recovery, UPI timeout retry with held slot, expired quote refresh, zero-match search fallback. | 1 | PASS |
| **H10 · Help & Safety** | Upfront distance band (`RISK-02`), FSSAI badge guide, explicit 2-tier cab liability notice. | 3 | Mitigated |

---

## 3. WCAG 2.2 AA Functional Accessibility Checklist (Method 26)

| Criterion | Level | `TheZeroApp` Binding Standard |
| --- | --- | --- |
| **1.4.3 Contrast (Minimum)** | AA | `>=4.5:1` for normal text (`<18px`), `>=3:1` for large text (`18px+` bold) and UI components. |
| **1.4.1 Use of Color** | A | `100% Eggless` / `Contains Egg` / `Baking` / `Ready` / `Sold Out` always pair icon + text label. |
| **1.4.10 Reflow** | AA | Zero horizontal overflow across small mobile (`360px`–`430px`), tablet, and desktop viewports. |
| **2.4.11 Focus Not Obscured** | AA | Scroll padding keeps focused inputs/controls clear of sticky headers and bottom action bars. |
| **2.5.8 Target Size Minimum** | AA | `>=44×44pt` on all Buyer & Creator mobile controls (`>=48pt` on kitchen prep/handover actions). |
| **3.3.8 Accessible Auth** | AA | OTP supports SMS autofill (`one-time-code`) & clipboard paste (`RISK-06`). |
| **OS Preferences** | AA+ | Respect `prefers-reduced-transparency` and `prefers-reduced-motion` system settings. |

---

## 4. Benchmarks (SUS / SEQ) & Post-Launch A/B Backlog (Methods 27 & 28)

- **B1 Creator First Link Launch:** `>= 90%` complete in `<= 10 mins` · `SEQ >= 6.0` · `SUS >= 82`
- **B2 Buyer Preset Cake Checkout:** `>= 92%` complete in `<= 90s` · `SEQ >= 6.2` · `SUS >= 84`
- **B3 Custom Cake Request Submit:** `>= 90%` complete in `<= 2 mins` · `SEQ >= 6.0` · `SUS >= 80`
- **B4 Creator Quote → Send Link:** `>= 98%` complete in `<= 30s` · `SEQ >= 6.4` · `SUS >= 85`
- **B5 Pickup Code Handover:** `100%` (0% duplicate) in `<= 15s` · `SEQ >= 6.6` · `SUS >= 86`

**5 Safe Post-Launch A/B Tests (Never A/B test privacy, cutoff, or payment safety gates):**
1. **`AB-01`:** Buyer Convenience Fee Framing (*"₹19 Platform & UPI Fee"* vs *"2% Instant Booking Fee"*) → Checkout Conversion.
2. **`AB-02`:** Custom Cake Entry Placement (Top pinned prompt vs Dedicated navigation tab) → Custom Quote Volume.
3. **`AB-03`:** 50% Advance Default vs 100% Full Pay on Custom Quotes > ₹2,000 → Quote-to-Pay Conversion.
4. **`AB-04`:** Creator Onboarding Entry (Add 1 Signature Item First vs Import from Menu Photo) → Time-to-Live-Link.
5. **`AB-05`:** Repeat Buyer Reorder Trigger (WhatsApp Receipt Quick-Link vs In-App Order History) → 60-Day Repeat Rate.

---

## 5. Ongoing Governance & Honest Readout (Activities 29–33)
- **Research Safety (29):** Anonymized test IDs, zero real creator home addresses or live PAN/bank credentials in prototypes.
- **Diverse Testing Panel (30):** Solo women home bakers, high-volume cloud kitchens, budget Android Instagram WebViews, iOS Safari PWAs, and screen-reader/large-text users.
- **Honest Readout (33):** *Good News:* Strong product-market fit wedge (post-Swiggy Minis gap) and zero Sev-4 flow defects. *Bad News:* Zero live creator pilots run yet; RBI PA split-settlement onboarding timelines (Razorpay Route / Cashfree Easy Split eligibility) must be verified with the chosen PG partner prior to public launch.
