# Changelog

All notable milestones for **TheZeroApp** are recorded here in plain language.  
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning (`v0.x.y` during pre-launch pilot).

## [Unreleased]

### Added
- A switch for where replies go (automatic, always Instagram, only in the app), every channel state on screen, an AI off switch per shop or for all, and moving an order's date.
- Repository management & SOP framework: `AGENTS.md`, `CLAUDE.md`, `MODEL_CARD.md`, `SECURITY.md`, `sops/01..07`, `adrs/0001..0005`, `docs/design-ledger.md`, and GitHub CI/Dependabot templates.
- Quarantined superseded early plans and 130 PNG renders into `docs/archive/` (`DO_NOT_BUILD_FROM_HERE.md`) and organized UX psychology notes under `docs/research/psychology/`.

- Sellers can connect their own Instagram, Facebook and WhatsApp by signing in at Meta. Each shop has its own locked key, tried once a day and deleted when turned off. A `/delete-data` page, and broken connections on your desk (`blueprint/27`). Tested against a stand-in for Meta, not yet with a real account.
- Your own WhatsApp, Facebook and Instagram can connect with keys in `.env` (`sops/08`). Tested against a stand-in for Meta, not yet with a real account. Through a public address the demo shows only the buyers' pages.

### Fixed
- The 24 hours to reply start when the buyer wrote, not when we read it.
- STOP to a seller's own WhatsApp number no longer ends order news from every shop.
- Old WhatsApp photos no longer appear as new messages, and one slow photo no longer holds up every shop.
- A buyer who asks the price of something the shop does not sell: the seller now reads "Your items have no price for this" instead of an internal word.
- The tests work on a brand-new database and across a half-hour mark, so they pass on GitHub.
- The AI answers about a custom order from the agreed quote, never from the page item with the nearest name.

## [0.1.0-demo] - 2026-12-24

### Added
- Full local modular monolith (`server.ts`, `worker/`, 13 modules in `src/modules/`, `db/schema.sql` with strict PostgreSQL 18 RLS).
- Rule-driven support for 6 shop types (`boutique`, `bakery`, `salon`, `services`, `electronics`, `general`) in `src/shop-types.ts`.
- Complete buyer, seller, unified inbox (mock IG/FB/WA), and admin screens in `web/` with self-hosted `Manrope` (`web/manrope.ttf`), WCAG AA `#C81E56` controls, calm bank polling (`POST /api/orders/:link/check`), and zero-PII UX metrics (`ux_events` + `/admin/numbers` + `npm run ux:report`).
- Local CPU AI models (`topics-v4` and seller assistant `commands`) + ML review brief (`blueprint/26-ml-review.md`).
- Automated test suite: 9 suites, 107 tests passing (including RLS isolation, UI design checks, and 5,000-message load test).

### Fixed
- Tightened `unsaved` click guard in `web/ui.js`, persisted `keyFor(...)` idempotency keys on `quoteScreen` actions in `web/buyer.js`, and added `data-save` guard on payout settings in `web/studio.js`.
