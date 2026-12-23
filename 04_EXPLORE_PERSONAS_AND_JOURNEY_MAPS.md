# Stage 2 (Explore) — Proto-Personas & Cross-Surface Service Blueprints

**Product:** **`TheZeroApp`** (`thezeroapp.store/@store_id`)  
**Stage:** `2 — EXPLORE` (Methods 14 & 15)

---

## 1. Six Proto-Personas (3 Creators + 3 Buyers) (Method 14)

### 1A. Creator Personas (Supply Side)

| Persona | Profile & Scale | Core Goals | Top Anxieties | Functional Imperatives |
| --- | --- | --- | --- | --- |
| **C1 · Ananya (Custom Cake Artist)** | 29, home baker in Jubilee Hills / Indiranagar; 8K IG followers; 25–45 custom theme cakes/mo (`₹1,800–₹6,500` AOV). | Replace 2 hrs/day of *"Price?"* DMs with structured custom requests; lock 50% advance; keep apartment address private. | Ghosting after quoting; misspelled inscriptions; double-booking Saturdays; 2-wheeler cake damage. | **Custom Quote-to-Pay**, verified Inscription input, hard daily cake cap, masked address until paid, Buyer-Paid Fee toggle. |
| **C2 · Meera (Weekend Drop Baker)** | 33, sourdough, bento cakes & cookie boxes; sells out every Saturday via IG Stories (`40–80` orders/mo). | Open Friday 6 PM drop window with hard batch caps; auto-generate Saturday morning baking/packing checklist. | Overselling loaves manually; chasing UPI screenshots; repeat buyers missing drop timings. | **Timed Batch Drop Mode**, atomic inventory decrement, auto-summed **Daily Prep Sheet**, 1-tap `Notify Next Drop`. |
| **C3 · Zoya (Self-Made Home-Food & Cloud Kitchen)** | 36, gourmet regional weekend meals, homemade snacks & daily lunch bowls (`120–280` orders/mo); tired of 30% Swiggy/Zomato cuts. | Move repeat neighborhood diners to `thezeroapp.store/@zoyaskitchen`; manage daily cutoffs and bulk orders smoothly on desktop & mobile. | Paying 30% commission on loyal regulars; juggling pickup vs cab handoffs; messy paper notebooks. | **Desktop + Mobile Studio**, same-day cutoff clock, instant 1-tap Reorder for regulars, clean Payout & Order Trends. |

### 1B. Buyer Personas (Demand Side)

| Persona | Context | Core Goals | Top Anxieties | Functional Imperatives |
| --- | --- | --- | --- | --- |
| **B1 · Rohan (Birthday Cake Buyer)** | 27, saw Ananya's Reel on Instagram; needs a 1 kg eggless Belgian chocolate cake for Saturday evening. | See real photos, eggless proof, upfront INR price, and Saturday availability in `<30s` without installing an app. | Forced signup walls; surprise taxes/fees; wondering if UPI payment went through; awkward DM price haggling. | **Zero-login bio storefront**, clear `100% Eggless` tags, transparent INR total, calm `/payment/checking` + Pickup Code/QR Pass. |
| **B2 · Priya (Repeat Home-Food Regular)** | 34, working parent ordering weekend homemade meals & brownies twice a month from neighborhood chefs. | Reorder favorites in `<20s`, pick exact 1 PM pickup window, and know when food is packed and ready. | Waiting outside an apartment gate because food isn't ready; unclear pickup directions. | Live **Prep Status Tracker** (`Confirmed → Prepping → Ready`), unlocked gate pin after payment, 1-tap Reorder. |
| **B3 · Kabir (Celebration / Office Bulk Host)** | 31, organizing 25 brownie boxes + 2-tier milestone cake for an office celebration. | Send exact brief + reference images once, pay via card/UPI with clean GST/receipt summary, and arrange cab pickup smoothly. | Miscommunication on custom boxes; missing invoice/receipt; fragile cake arriving ruined. | Structured Custom Quote Snapshot, downloadable clean receipt, **Handover Photo Proof** when cab picks up. |

---

## 2. Cross-Surface Service Blueprints (Method 15)

### 2A. Preset Catalog Order Blueprint (Bento Cake / Brownies / Home Meals)

| Stage | 1. Bio-Link Entry | 2. Personalize & Slot | 3. Auth & Payment | 4. Prep & Baking | 5. Pickup & Handover |
| --- | --- | --- | --- | --- | --- |
| **Buyer Frontstage** | Taps `thezeroapp.store/@store` from IG/WhatsApp → Sees Store Profile, Neighborhood (~3 km), Earliest Date, Menu | Selects item → Weight, Eggless, Flavor, Inscription, Allergy Note → Picks Open Date & Slot | Reviews transparent INR (incl. fee if toggled) + Cutoff rule → Quick OTP → Pays UPI/Card | Views live **Order Tracker** (`Confirmed → Baking → Ready`) + Unlocked Pickup Pin & Pickup Pass | Arrives (or sends cab) → Shows 4-digit Pickup Code → Collects order → Post-handover review & reward |
| **Creator Backstage** | Sets Menu, Lead Time, Daily Batch Cap & Fee Toggle once | Zero DM interruptions | Zero unpaid orders enter queue | Sees order grouped in **Daily Prep Sheet** → Advances `Baking → Ready` | Verifies code (snaps timestamped *Packed Photo* for cab) → Marks `Handed Over` |
| **System / Server Gate** | `store_id` RLS; **exact flat # hidden**; real-time earliest slot query | Atomic 5-min slot hold during checkout; strict inscription & min/max check | Server quote (paise/INR); RBI PA split-settlement (`Route`/`Easy Split`); honest `/payment/checking` | Decrements daily batch cap strictly on verified webhook; unlocks exact pickup pin | One-time handover lock; triggers payout settlement & verified post-handover review prompt |

### 2B. Custom Cake Quote-to-Pay Blueprint (Bespoke Celebration Orders)

| Stage | 1. Inspiration Brief | 2. Creator Quoting | 3. Advance Payment | 4. Bake Day & Balance | 5. Handover |
| --- | --- | --- | --- | --- | --- |
| **Buyer Frontstage** | Starts Custom Cake request → Uploads 1–5 ref photos, picks Date, Weight, Eggless, Inscription & Notes | Receives WhatsApp/Web notification: *"Your quote is ready (₹3,200 · ₹1,600 advance)"* | Reviews locked snapshot & cutoff policy → Pays 50% Advance via 1-tap UPI link | Receives *"Ready for Pickup — Pay Remaining ₹1,600"* prompt + packed box photo | Shows 4-digit Code / QR Pass → Collects intact cake |
| **Creator Backstage** | Reviews structured brief + ref photos side-by-side in **Quote Inbox** (no messy chat) | Enters Price, 50% Advance (or 100%), Lead Cutoff & 24h Expiry timer → Sends Pay Link (or suggests Alt Date) | Order auto-moves into **Prep Calendar** only after advance clears | Bakes directly from locked Reference Photo + Inscription record → Marks `Ready` | Confirms full balance settled → Snaps *Intact Box Photo* → Marks `Handed Over` |
| **System / Server Gate** | Validates date against creator's blackout/full dates before submission | Generates time-bound single-use quote token (24h validity) | Freezes immutable Quote Snapshot (photos + price + terms); locks daily oven slot | Tracks `advance_paid` & `balance_due` in integer paise; blocks silent price drift | Prevents handover without balance clear (or audited cash override); logs photo proof |
