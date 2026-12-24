# ADR-0005: Apple HIG Liquid Glass + Self-Hosted Manrope + Calm Ethical UX

- **Status:** Accepted
- **Date:** 2026-12-24
- **Source Reference:** [docs/design-system.md](../docs/design-system.md), [blueprint/25-screen-check-and-numbers.md](../blueprint/25-screen-check-and-numbers.md)

## Context
Early prototypes experimented with SF Pro (Apple licensing restrictions on web), bright pink buttons that failed WCAG AA contrast (`#FF3C75` with white text), external font CDNs, and heavy Duolingo-style XP/countdown gamification that felt manipulative for calm Indian boutique/bakery buyers.

## Decision
1. Use **Apple HIG Liquid Glass** surfaces (`#F2F2F2` / `#FFFFFF` frost, `#1C1E1F` ink, `>=44px` touch targets) paired with **self-hosted `Manrope`** (`web/manrope.ttf`, `font-src 'self'`, `17px` base body size).
2. Use **`#C81E56`** for primary filled buttons (WCAG AA compliant with white text) and reserve **`#FF3C75`** for decorative accent pulses/highlights.
3. Enforce **calm, ethical UX** automatically via `test/screens.test.ts`: plain human wording, zero raw error codes, zero fake countdowns or XP/leaderboard bloat, honest refund timelines, and calm bank-polling recovery (`POST /api/orders/:link/check`).

## Consequences
- **Positive:** Zero font license or CDN outage risk, crisp accessibility on budget Android phones and laptops alike, trustworthy premium feel.
- **Trade-off:** Every new screen or token change must pass `test/screens.test.ts` and stay logged in `docs/design-ledger.md`.

## Rejected Alternatives
- **SF Pro via system/CDN:** Licensing restrictions on web and inconsistent rendering on Android/Windows.
- **Duolingo XP streaks & urgency timers:** Erodes trust in high-consideration custom orders (bridal blouses, custom cakes, salon bookings).
