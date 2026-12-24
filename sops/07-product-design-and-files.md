# SOP-07 · Product Design Management & Brilliant Design File Maintenance

**Goal:** Run international-standard product design (Discovery → Flows → Psychology Check → Design → Live Measurement) and keep your 16 Brilliant `.bl` design files and local image assets clean, backed up, and 100% aligned with the live app.

**Companion Docs:** [docs/design-system.md](../docs/design-system.md) · [docs/design-ledger.md](../docs/design-ledger.md) · [docs/research/psychology/](../docs/research/psychology/)

---

## 1. End-to-End Product Design Loop (Solo-Founder Edition)
Never jump straight into drawing screens or writing UI code for a new idea. Follow this lightweight 6-step loop:

```mermaid
flowchart LR
  D["1. Real Seller/Buyer<br/>Evidence"] --> F["2. Flow & Edge-State<br/>Map"]
  F --> P["3. Ethical Psychology<br/>& UX Law Check"]
  P --> U["4. Design in Brilliant<br/>or Direct in web/"]
  U --> T["5. Automated UI Gate<br/>test/screens.test.ts"]
  T --> M["6. Measure Real Friction<br/>/admin/numbers + ux:report"]
  M --> D
```

### Step-by-Step Quality Gates
1. **Evidence First (Avoid Imaginary Features):** Write 1 sentence answering *"Which real seller call or `/admin/numbers` drop-off proved this is needed?"* If none, park it in `Found on the way, to build later` in [blueprint/00-progress.md](../blueprint/00-progress.md).
2. **Map All States Before Designing:** Every flow must explicitly define **Happy Path + Empty + Loading + Offline/Bank Delay + Error/Cancel + Privacy Boundary** (e.g., address hidden pre-payment, PIN hidden from seller).
3. **Ethical Psychology Check (Our `psy-1..20` Filter):**
   - **DO use:** Calm progress clarity, honest slot/stock counts, zero-friction guest checkout, saved measurements/preferences, reassuring bank polling, clear next-step copy.
   - **NEVER use:** Fake countdown timers (`>60s` ticking), guilt-tripping copy, XP/leaderboard clutter, hidden buyer fees, or raw technical error codes.
4. **Right Tool for the Change (Minimal Effort Rule):**
   - **Small UI copy, spacing, or single-state tweak:** Edit `web/*.js` + `web/app.css` directly → verify with `npm run demo` + `npm test` → note in `docs/design-ledger.md`.
   - **New multi-screen flow or major layout shift:** Sketch/design in Brilliant first (`C:\Users\priyansu\Brilliant\test-1\`) using Canvas `00` components → visually QA → then implement in `web/`.
5. **Automated Product Design QA Gate:** Run `npm test` (`test/screens.test.ts` checks Manrope, 17px body, `#C81E56` AA buttons, touch targets, calm copy, and privacy rules).
6. **Close the Loop With Real Metrics:** After real sellers/buyers use a screen, run `npm run ux:report` and open `/admin/numbers` to inspect where people drop off, hesitate, or retry — let real behavior guide the next design iteration.

---

## 2. Brilliant Design File Maintenance (`C:\Users\priyansu\Brilliant\test-1\`)

### A. Active vs. Frozen Canvases (Never Mix Them)
- **Active Canvases (Keep Clean & Current):** `00 - Design System.bl` and `12`–`15` (see full table in [docs/design-ledger.md](../docs/design-ledger.md)).
- **Frozen Exploration Archive (`01`–`11`):** Keep intact as historical reference, **do not spend time updating them** unless you intentionally revive a canvas. Any new flow starts as **`16 - <Clear Feature Name>.bl`**.

### B. Strict Canvas Hygiene Rules
1. **Design System First (`00 - Design System.bl`):** Any new button, input, pill, badge, or glass card MUST be created in Canvas `00` first, then reused on feature canvases.
2. **Board Naming Convention:** Name every board `{Scope} · {Flow Name} ({Mobile 430 | Desktop 1440})` — never leak internal IDs (`S13`, `CD4`, `VD2`, `psy-9`, `OB03`) inside buyer- or seller-visible text layers.
3. **Visual QA Before Closing Brilliant:** After editing any canvas, export/inspect the updated boards at high resolution and verify:
   - Zero text clipping or overlapping layers
   - Zero empty dead-space voids inside desktop cards
   - Zero missing font glyphs or raw OS emojis where icons belong
   - Visible `1px` specular highlights on glass cards and WCAG AA contrast on all buttons
4. **Clean Up Dead Boards Immediately:** When you reject a design direction (like the removed landing page in Canvas `11`), delete the rejected board and update the flow map + `docs/design-ledger.md` right away so future sessions never revive it.

---

## 3. Image & Asset Management SOP
- **Where demo assets live:** `assets/` in this repo (source images) and `C:\Users\priyansu\Brilliant\test-1\Assets\` (Brilliant canvas embeds).
- **Naming rule:** `lowercase-kebab-case` prefixed by vertical/purpose (e.g., `bakery-truffle-cake.webp`, `boutique-bridal-blouse.webp`, `salon-chrome-nails.webp`).
- **Size & compression rule:** Keep UI photos compressed (`WebP`/`JPEG`, `<200 KB` for product cards, `<400 KB` for heroes) so Indian mobile networks load storefronts fast. Never commit multi-megabyte raw camera PNGs into `assets/` or `web/`.
- **Do not duplicate PNG renders into `docs/` root:** Any new visual QA screenshots exported from Brilliant go strictly into `docs/archive/previews/` (or stay temporary in scratch).

---

## 4. Backing Up Brilliant Design Files (2-Minute Weekly Habit)
Because `C:\Users\priyansu\Brilliant\test-1\` lives **outside** your Git code repo (`c:\Users\priyansu\Downloads\pv2`), a laptop crash could lose all 16 canvases unless backed up!

**Recommended Minimal-Effort Backup (Every Sunday After Design Edits):**
1. Option A (Best — Private Git Repo or OneDrive/Google Drive): Sync or zip `C:\Users\priyansu\Brilliant\test-1\` into cloud backup (`Google Drive / OneDrive`) with a date stamp (`test-1-backup-YYYY-MM-DD.zip`) — keep the last 4 weekly zips.
2. Quick PowerShell 1-line snapshot command:
   ```powershell
   Compress-Archive -Path "C:\Users\priyansu\Brilliant\test-1\*" -DestinationPath "$env:USERPROFILE\Downloads\thezeroapp-brilliant-$(Get-Date -Format yyyy-MM-dd).zip" -Force
   ```
3. Upload that zip to Google Drive / OneDrive (or initialize a separate **private** Git repo inside `C:\Users\priyansu\Brilliant\test-1\` if you want per-change history on `.bl` files).
