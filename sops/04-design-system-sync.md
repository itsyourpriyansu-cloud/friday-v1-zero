# SOP-04 · Design System & Design-to-Code Sync

**Goal:** Keep every mobile (`390–430px`) and desktop (`1280–1440px`) screen visually cohesive with our Apple HIG Liquid Glass + `Manrope` system — enforced automatically by tests instead of manual pixel policing.

**Companion Docs:** [docs/design-system.md](../docs/design-system.md) · [docs/design-ledger.md](../docs/design-ledger.md) · [SOP-07 · Product Design & Design Files](07-product-design-and-files.md)

---

## 1. Single Source of Truth (Tokens)
All live visual tokens live in **`web/app.css`** and are documented in **[docs/design-system.md](../docs/design-system.md)**:
- **Typography:** Self-hosted `Manrope` (`web/manrope.ttf`, `font-src 'self'`), `17px` base body size.
- **Color & Contrast:**
  - Primary filled action button: **`#C81E56`** with `#FFFFFF` text (WCAG AA compliant).
  - Accent pulse / highlight: **`#FF3C75`** (never used for low-contrast small text).
  - Surfaces & Ink: `#F2F2F2` / `#FFFFFF` frosted glass surfaces, `#1C1E1F` ink.
- **Ergonomics:** Minimum `44px × 44px` hit target on every button, tab, toggle, and link; concentric squircle corner radii.

---

## 2. 5-Step SOP: Adding or Editing Any UI Screen
1. **Reuse existing tokens first:** Use classes and CSS custom properties already in `web/app.css`. Never scatter random hex codes or font sizes in `web/*.js`.
2. **Build all 4 mandatory UI states** for every screen/action:
   - **Default** (clear primary action, concise copy)
   - **Loading** (calm in-place state — never leave a dead button or allow double submits)
   - **Empty** (helpful plain-English next step, not a blank void)
   - **Error / Recovery** (calm human wording, e.g., `POST /api/orders/:link/check` bank polling — **zero** raw HTTP/stack/screen codes)
3. **Check mobile AND desktop:** Run `npm run demo`, open `http://localhost:8787`, and inspect at both `390px` (mobile) and `1440px` (desktop) widths.
4. **Guard with automated tests:** Add or update assertions in `test/screens.test.ts` (contrast, copy hygiene, required states, zero private data leaks) and run:
   ```bash
   npm run check
   npm test
   ```
5. **Sync documentation:** If you added a new token, component, or screen, update `docs/design-system.md` and `docs/design-ledger.md` in the same commit.

---

## 3. Changing a Global Token (Color, Font, Radius, Spacing)
1. Change the CSS variable in `web/app.css` first.
2. Verify WCAG AA contrast (`>=4.5:1` normal text, `>=3:1` large text/UI controls).
3. Run `npm test` (`test/screens.test.ts` validates core token invariants).
4. Mirror the updated token in `docs/design-system.md` and Brilliant Canvas `00 - Design System.bl` during your weekly design cleanup (see [SOP-07](07-product-design-and-files.md)).
