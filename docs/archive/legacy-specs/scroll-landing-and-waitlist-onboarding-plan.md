# TheZeroApp — 24-Hour Verified Waitlist & Guided Vendor Onboarding Spec (`v1.1`)

> **Status Update:** The previous Autopilot-inspired scroll landing page (Board 1) was removed per user feedback. All 4 onboarding, auth, 24h waitlist, mobile parity, and flow map boards remain untouched in place on Canvas **`11 - Scroll Landing Page & 24h Waitlist Onboarding`**.
> **Design System:** Apple HIG Liquid Glass + Core Pink `#FF3C75` / Lilac `#D6AAFF` / Obsidian `#141218` + `Manrope` + Phosphor SVGs + `0` OS emojis + `0` ticking seconds `> 60s`.

---

## 1. Landing Page Slot (Cleared — Ready for New Concept)
- Board 1 (`p(0,0)`) has been cleared so a fresh landing page concept can be placed directly above the existing onboarding boards when ready.

---

## 2. Complete Vendor Auth, 24-Hour Waitlist & Post-Approval Onboarding State Machine

### Board 2 — Auth, Google+Phone+Social Sign-Up, 24h Waitlist & Approval Comms (`LP-A1` to `LP-A4` Desktop `1440×960` + Mobile `430×932`)
1. **`LP-A1` · Existing Vendor Sign-In (`/login`):**
   - Clean split hero with **`Continue with Google`** (primary for registered creators), **`Sign in with +91 WhatsApp OTP`** (secondary), and clear switch link `"New creator? Apply for 24h Verified Access →"`.
   - Edge callout: `"Unrecognized account? Apply in 60s to join the 24h verified queue."`
2. **`LP-A2` · New Creator Application Sign-Up (`/apply`):**
   - **1. Google Account OAuth** (Verified email badge e.g. `ananya.rao@gmail.com` — receives waitlist & approval emails).
   - **2. Registered `+91` Phone Number** (WhatsApp active — receives official approval link & instant order pings).
   - **3. Creator Profile & Social ID:** Studio Name (`Crumb Studio`), Primary Vertical (`Bakery / Boutique / Salon / Services / Hybrid`), City (`Hyderabad`), Social Platform (`Instagram / Facebook / YouTube / Portfolio`), Social Handle (`@crumbstudio` — live availability check for `thezeroapp.store/@crumbstudio`).
   - Primary CTA: **`Submit for 24-Hour Verification →`** (sub-caption: `"Confirmation email sent immediately · Approval link arrives within 24 hours"`).
3. **`LP-A3` · Waitlist Confirmation & Live `<24h` Status Tracker (`/waitlist/status`):**
   - Confirms **"Application Received — Verification in Progress (Within 24 Hours)"**.
   - Shows **Email Sent Confirmation** (`ananya.rao@gmail.com`) + **WhatsApp Acknowledgment** (`+91 98490 44210`).
   - Live 3-stage verification stepper (`1. Application & Google Verified ✓` → `2. Backend Social Authenticity Review (Within 24h) ●` → `3. Private Activation Link via Email & WhatsApp`).
   - Built-in **Edge Recovery Cards**:
     - *Private / New IG Account?* → 1-tap inline `"Upload 3 Original Craft Photos"` card to fast-track backend review.
     - *While You Wait* → Explore live `/bakery`, `/boutique`, `/salon`, `/services` demos.
4. **`LP-A4` · Approval Notification (Gmail Email + WhatsApp Message) & Magic Link Recovery:**
   - Side-by-side realistic preview of:
     - **Official Approval Email (`Resend / Gmail`)**: `"You're Approved! Your @crumbstudio Studio Link is Ready (Verified in 6h 14m)"` with 1-tap **`Activate My Studio & Complete Setup →`** button (secure 72h magic link).
     - **Official Meta WhatsApp Approval Message**: Same instant 1-tap magic link delivered to `+91 98490 44210`.
     - **Expired Link Edge State (`>72h`)**: Calm 1-tap `"Link Expired? Send Fresh Activation Link to Email & WhatsApp"`.

### Board 3 — Post-Approval Guided Onboarding Flow (`LP-O1` to `LP-O4` Desktop `1440×960` + Mobile `430×932`)
1. **`LP-O1` · Onboarding Step 1/4: Brand Identity & Logo Studio:**
   - Upload Brand Logo (`Auto-WebP <=120KB`, live circular & squircle preview), confirm `thezeroapp.store/@crumbstudio`, select Brand Accent Color with **automatic WCAG AA contrast guard**, and enter Studio Tagline / Bio.
2. **`LP-O2` · Onboarding Step 2/4: Documents & Payout KYC (Conditionally Branched):**
   - **Universal Required:** PAN Card (NSDL instant match) + Bank Account & IFSC (`Razorpay Route T+1`, `3/3` penny-drop shield).
   - **Vertical-Smart Conditional Document Card** (zero cross-leakage):
     - Bakery: FSSAI Basic Registration (`FoSCoS ₹1.5 Cr` — upload PDF/number, optional while drafting).
     - Boutique / Salon / Services: Auto-switches cleanly to Craft Studio Policy / HEMA Hygiene Pledge / Optional B2B GSTIN (`SAC 998391`).
3. **`LP-O3` · Onboarding Step 3/4: Studio Operations Questions:**
   - Interactive answer cards tailored to the creator's vertical:
     - **Q1. Daily Capacity & Lead Time:** e.g., `6 cakes/day` · `24h advance notice`.
     - **Q2. Home-Studio Privacy & Handover:** `~3 km` public mask → Road 12 gate unlocks strictly post-UPI.
     - **Q3. Custom Orders & Payment Split:** `50% Advance / 50% After Box Proof` + `2.5% Buyer-Paid UPI`.
     - **Q4. AI Receptionist & First-Review Gift:** `<1p` AI checks open dates (creator owns price) + `CRUMB50` (`₹50` repeat gift) + `9 PM–9 AM` quiet hours.
4. **`LP-O4` · Onboarding Step 4/4: Staged Launch Complete & Bio-Link Kit:**
   - Live Storefront Preview card (`thezeroapp.store/@crumbstudio`), 100% completion celebration, 1-tap **`Copy Bio Link`**, **`Download 4×4 Packaging QR Sticker PDF`**, **`Share Launch Story (9:16)`**, and primary CTA **`Enter My Studio Dashboard →`**.

### Board 4 — Complete End-to-End Acquisition -> 24h Waitlist -> Onboarding Flow State Map
- Maps every node from Scroll Landing Page (`LP-HOME`) → Existing Sign-In (`LP-A1`) vs. New Sign-Up (`LP-A2`) → Waitlist Tracker (`LP-A3`) → Admin Backend Verification (`AD2 / AM03`) → `<24h` Email/WA Magic Link (`LP-A4`) → 4-Step Guided Onboarding (`LP-O1`–`LP-O4`) → Live Vendor Studio (`VD2 / VM04`), including all edge branches (private IG photos, impersonation claim, expired link resend).
