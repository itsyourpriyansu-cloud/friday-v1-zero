# Design Ledger — Brilliant Canvases, Tokens & Live UI Parity

**Last Updated:** 2026-12-24  
**Design System Spec:** [docs/design-system.md](design-system.md) · **Sync SOP:** [sops/04-design-system-sync.md](../sops/04-design-system-sync.md) · **Product Design & File Maintenance SOP:** [sops/07-product-design-and-files.md](../sops/07-product-design-and-files.md)

---

## 1. Live Source of Truth Hierarchy

When a Brilliant canvas and live code disagree, follow this order:
1. **`web/app.css` + `web/*.js` + `test/screens.test.ts`** — what real users see and what CI enforces automatically.
2. **[docs/design-system.md](design-system.md)** — written Apple HIG Liquid Glass + `Manrope` token contract.
3. **Active Brilliant Canvases (`00`, `12`, `13`, `14`, `15`)** — visual blueprint for upcoming screens and layout polish.
4. **Frozen Exploration Canvases (`01`–`11`)** — visual inspiration only; never copy retired tech/copy (e.g., Razorpay, buyer fee, XP streaks) from them.

### Locked Design Tokens (Verified Automatically by `test/screens.test.ts`)

| Token Area | Locked Value | Live File |
|---|---|---|
| Font Family | Self-hosted `Manrope` (`font-src 'self'`) | `web/manrope.ttf`, `web/app.css` |
| Body Size | `17px` standard body text (Apple HIG legibility) | `web/app.css` |
| Primary Action Fill | `#C81E56` (WCAG AA compliant with white text) | `web/app.css` |
| Accent Pulse / Highlight | `#FF3C75` (decorative pulse / accents, never low-contrast text) | `web/app.css` |
| Surfaces & Ink | `#F2F2F2` / `#FFFFFF` Liquid Glass frost + `#1C1E1F` ink | `web/app.css` |
| Touch Targets | Minimum `44px × 44px` on all interactive controls | `web/app.css` |
| Copy Hygiene | Plain human sentences; zero raw HTTP/error codes; zero fake countdowns | `web/*.js`, `test/screens.test.ts` |

---

## 2. Complete Brilliant Design File Registry

- **Local Brilliant Project Path:** `C:\Users\priyansu\Brilliant\test-1\`
- **Local Image Asset Library:** `assets/` (project demo media) & `C:\Users\priyansu\Brilliant\test-1\Assets\` (synced Brilliant canvas embeds)

### Active Canvases (Maintain & Keep Synced)

| Canvas File (`.bl`) | Role | Synced Live Code | Maintenance Status |
|---|---|---|---|
| `00 - Design System.bl` | Master palette, Liquid Glass materials, `Manrope` type scale, `0/Z` logo, atomic buttons/inputs/cards | `web/app.css`, `docs/design-system.md` | **ACTIVE · Token Master** |
| `12 - AI Reply Assistant.bl` | Buyer & seller live chat, AI draft review, calm states (phone + laptop) | `web/buyer.js`, `web/studio.js` | **ACTIVE · Live Parity** |
| `13 - Seller AI Studio.bl` | Seller AI setup, teaching, consent & draft controls (40 screens) | `web/studio.js`, `blueprint/13-ai-screens.md` | **ACTIVE · Live Parity** |
| `14 - Inbox and Control.bl` | Unified inbox (IG/FB/WA/comments), bulk approval, founder AI kill-switch (46 screens) | `web/studio.js`, `web/admin.js` | **ACTIVE · Live Parity** |
| `15 - Seller Assistant.bl` | Seller natural-language assistant, confirm/undo/history flows (56 screens) | `web/studio.js`, `src/modules/assistant/` | **ACTIVE · Live Parity** |

### Frozen Exploration Archive (Reference Only — Do Not Edit Unless Explicitly Revived)

| Canvas File (`.bl`) | Historical Content | Why Frozen / Replaced By |
|---|---|---|
| `01 - Customer Mobile PWA.bl` | Early 4-vertical mobile exploration | Live screens unified in `web/buyer.js` across 6 rule-driven shop types |
| `02 - Customer Desktop Web.bl` | Early 4-vertical desktop exploration | Live responsive screens in `web/buyer.js` |
| `03 - Vendor Mobile PWA.bl` | Early vendor mobile + onboarding exploration | Live task-first vendor UI in `web/studio.js` + Canvases `12–15` |
| `04 - Vendor Desktop Web.bl` | Early vendor desktop exploration | Live responsive vendor UI in `web/studio.js` + Canvases `12–15` |
| `05 - Admin Console (Desktop & Mobile).bl` | Early admin mockups (old infra math) | Live admin console in `web/admin.js` + `/admin/numbers` |
| `06 - System Architecture, Tiers, Costing & Phase 1.bl` | Superseded Next.js/Supabase/Razorpay architecture boards | Replaced by `blueprint/03`, `blueprint/04`, `adrs/0001..0002` |
| `07 - Marketing Site & 4-Vertical Pitch Demos.bl` | Early marketing pitch explorations | Deferred until 5 of 20 Hyderabad sellers agree to pay (`blueprint/05`) |
| `08 - Feature Ranking & Psychology Map.bl` | Early psychology & Duolingo feature ranking | Ethical subset codified in `blueprint/25` & `docs/research/psychology/` |
| `09 - AI Microservices Workflow & System Design.bl` | Early 6-microservice LLM diagram | Replaced by single local classifier (`blueprint/26`, `MODEL_CARD.md`) |
| `10 - Gamification, Psychology & AI Live Screens.bl` | Early gamification screen experiments | Replaced by calm UX verified in `blueprint/25` |
| `11 - Scroll Landing Page & 24h Waitlist Onboarding.bl` | Waitlist/onboarding boards (landing page board removed) | Onboarding kept as reference for post-pilot launch |
| `main.bl` | Default Brilliant project entry stub (52 bytes) | Project metadata only |

---

## 3. Brilliant File Naming & Versioning Rules (Quick Reference)
- **New canvases:** Always follow `NN - Clear Feature Name.bl` (next available number is `16 - ...`).
- **New boards inside a canvas:** Name boards with `{Scope} · {Flow Name} ({Device})` — never leak internal screen IDs (`S13`, `CD4`, `psy-9`) into buyer/seller-facing text layers.
- **Backups:** Because Brilliant files live outside this Git repo (`C:\Users\priyansu\Brilliant\test-1\`), follow the backup cadence in [sops/07-product-design-and-files.md](../sops/07-product-design-and-files.md) before any major redesign.
