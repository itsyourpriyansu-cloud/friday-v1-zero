# TheZeroApp — Design System & Apple HIG Material Specification

> **File:** `docs/design-system.md`  
> **Product:** **TheZeroApp** (`thezeroapp.store/@store_id`)  
> **Platforms:** Cross-Platform Progressive Web App (**iOS / Android Mobile PWA** + **macOS / Desktop Web App**)  
> **Design System Foundation:** Reference Visual Language (*Calm Surface + Living Core Pink Pulse + Manrope SemiBold*) merged with **Apple Human Interface Guidelines (HIG)** Liquid Glass Materials, Vibrancy, Dynamic Type, Continuous Squircle Geometry, and WCAG 2.2 AA Contrast Discipline.  
> **Brilliant Design Canvas:** `00 - Design System` + `Styles/default.ds`

---

## 1. Reference Aesthetic Extraction

Extracted directly from the two canonical visual reference plates (Palette/Type Specimen & Frosted Squircle App Icon):

- **Color Temperature & Atmosphere:**
  - **Light Appearance (Primary Gallery Mode):** Serene, ultra-clean neutral cool-light canvas (`#F2F2F2` surface over subtle `#F7F7F8` hairline-dot atmosphere) anchored by crisp graphite ink (`#1C1E1F`), soft pastel lilac (`#D6AAFF`), and whisper-blush orchid (`#FEEAFF`).
  - **Dark Appearance (App Icon, Hero Passes & Night Prep Mode):** Deep cinema-obsidian backdrop (`#0A0A0C` / `#141517`) illuminated by a diffused living **Core Pink (`#FF3C75`) → Orchid (`#D54BD2`) → Lilac (`#D6AAFF`)** ambient glow—never harsh flat black slabs.
- **The Living Pulse:** One signature living color — **Core Pink (`#FF3C75`)** — drives focus, primary highlights, active toggles, and the iconic **ZeroApp Aura Gradient**. Surfaces stay calm so food photography, cake textures, and live order statuses take visual priority.
- **Glass Translucency & Refraction:** Multi-layered Apple Liquid Glass (`frosted backdrop blur + subtle chromatic dispersion + inner tint`), inspired directly by the diffused pink-lilac frosted squircle icon. Translucent glass is reserved for floating navigation bars, search capsules, segmented thumbs, pills, modals, and atmospheric HUD cards—while dense food/order content stays crisp and legible.
- **Specular Borders & Elevation:** Every glass surface carries a crisp `1px` specular rim (`rgba(255,255,255,0.18–0.32)` in dark / `rgba(255,255,255,0.75)` over subtle `rgba(28,30,31,0.08)` hairline in light) paired with ultra-soft, wide-radius ambient shadows (`0 8px 28px rgba(28,30,31,0.06)` on light; `0 20px 44px rgba(0,0,0,0.32)` on dark).
- **Voice & Type Discipline:** One single open-licensed typeface — **`Manrope`** (SIL Open Font License 1.1 — 100% unrestricted commercial use across iOS, Android, macOS, Windows, and Web PWAs, avoiding Apple SF Pro licensing restrictions) spanning `Light (300)` to `Bold (700)`, with **`SemiBold (600)`** as its unmistakable signature voice and tabular numerals (`tnum`) enforced on all `₹` prices, timers, and oven counters.
- **App Icon & Optical Logo System (`Interlocking 0 / Z Frosted Ribbon Mark`):**
  - **Geometry:** Two rotationally symmetric, precision-cut frosted glass facets bridged by a 45° diagonal ribbon inside a continuous Apple superellipse squircle (`smooth: 0.60`, `1.4px` white specular edge rim).
  - **Optical Meaning:** Outer rounded loop = **`0`** (*Zero Commission · Zero DM Chaos*); central diagonal ribbon = **`Z`** (*TheZeroApp*) + **`Ø`** (*Zero-percent slash*).
  - **Three Official App Icon Variants:**
    1. *Primary · Pink Aura:* Core Pink `#FF3C75` → Orchid `#E048B8` → Lilac `#B876FF` luminous squircle + Frosted White `0/Z` mark.
    2. *Dark · Obsidian Glow:* Deep Obsidian `#141517` squircle + Core Pink/Lilac glowing `0/Z` mark (for Dark Mode & Night Prep).
    3. *Studio · Lilac Ink:* Pastel Lilac `#D6AAFF` squircle + Deep Graphite `#1C1E1F` glossy `0/Z` mark (for Creator Studio).
  - Scales cleanly down to `16×16` browser favicon and up to `1024×1024` PWA install icon.

---

## 2. Apple HIG Color & Vibrancy Tokens

### 2.1 Core Brand Palette (Exact Reference Lock)

| Token Name | Hex | RGBA | Role & Strict Contrast Guard |
| --- | --- | --- | --- |
| `brand.surface` | `#F2F2F2` | `rgba(242, 242, 242, 1.0)` | Primary calm gallery surface & subtle neutral containers |
| `brand.ink` | `#1C1E1F` | `rgba(28, 30, 31, 1.0)` | Primary charcoal-obsidian ink & high-contrast solid pill CTAs (`16.7:1` AAA on white) |
| `brand.corePink` | `#FF3C75` | `rgba(255, 60, 117, 1.0)` | Signature living pulse — primary brand accent, active icons, switches, Aura start stop. *(WCAG Note: `#1C1E1F` ink on `#FF3C75` = `5.44:1` AA; `#FFFFFF` bold `>=17pt` = `3.67:1` AA Large; for small `<16px` pink text on light surfaces, use `brand.corePinkAccessible` `#C81E56` = `5.61:1` AA)* |
| `brand.corePinkAccessible` | `#C81E56` | `rgba(200, 30, 86, 1.0)` | Accessible deep pink for small text labels, links & borders on `#FFFFFF` (`5.61:1` AA) and `#FEEAFF` (`4.92:1` AA) |
| `brand.lilac` | `#D6AAFF` | `rgba(214, 170, 255, 1.0)` | Secondary iris-lilac aura — custom cake quotes, batch drops, Aura end stop (`#1C1E1F` text = `9.6:1` AAA; deep lilac ink on light = `#6B35B8` `6.9:1` AA) |
| `brand.lightBlush` | `#FEEAFF` | `rgba(254, 234, 255, 1.0)` | Soft frosted orchid-blush tint wash for tinted pills, selected cards & ambient backdrop |
| `brand.auraGradient` | `135deg: #FF3C75 0% → #DC52C9 52% → #B478FF 100%` | Living gradient | Signature **ZeroApp Aura** — app icon, active hero passes, celebration rewards, ambient glass backdrop |

### 2.2 Apple HIG System Backgrounds & Label Vibrancy (Light & Dark)

| Semantic Token | Light Appearance (Primary) | Dark Appearance (Night Prep / Dark Glass) | Usage |
| --- | --- | --- | --- |
| `systemBackground` | `#FFFFFF` (`rgba(255,255,255,1)`) | `#0D0E10` (`rgba(13,14,16,1)`) | Primary elevated card / sheet base |
| `secondarySystemBackground` | `#F2F2F2` (`rgba(242,242,242,1)`) | `#16171A` (`rgba(22,23,26,1)`) | Main canvas / grouped backdrop (exact reference Surface) |
| `tertiarySystemBackground` | `#E9EAEB` (`rgba(233,234,235,1)`) | `#1C1E1F` (`rgba(28,30,31,1)`) | Nested fills, segmented track, secondary inputs |
| `labelPrimary` (100%) | `#1C1E1F` (`rgba(28,30,31,1.00)`) | `#F5F5F7` (`rgba(245,245,247,1.00)`) | Headlines, titles, prices, primary copy |
| `labelSecondary` (60%) | `#6E7278` (`rgba(28,30,31,0.60)`) | `#A1A6AE` (`rgba(245,245,247,0.62)`) | Subtitles, metadata, muted editorial phrases |
| `labelTertiary` (30%) | `#A9ACB1` (`rgba(28,30,31,0.34)`) | `#6B6F76` (`rgba(245,245,247,0.34)`) | Placeholders, disabled captions, inactive chevrons |
| `labelQuaternary` (18%) | `#D0D2D5` (`rgba(28,30,31,0.18)`) | `#3E4147` (`rgba(245,245,247,0.18)`) | Watermarks, subtle grid dots, skeleton shimmer |
| `separator` | `rgba(28, 30, 31, 0.09)` | `rgba(255, 255, 255, 0.12)` | Translucent hairline dividers |
| `opaqueSeparator` | `#E2E3E6` | `#2B2D31` | Solid divider fallback (`prefers-reduced-transparency`) |

### 2.3 Apple HIG Semantic Accents (Light & Dark)

| Semantic Token | Light Fill / Accessible Ink | Dark Fill / Tint | TheZeroApp Domain Mapping |
| --- | --- | --- | --- |
| `systemBlue` | `#007AFF` · Ink `#005ECB` on `#EAF4FF` | `#0A84FF` on `rgba(10,132,255,0.18)` | Info banners, map directions, cab sharing, KYC links |
| `systemGreen` | `#28A745` / `#1D8348` on `#EBF9F0` | `#30D158` on `rgba(48,209,88,0.18)` | `100% Eggless`, FSSAI Verified, Paid, Handed Over |
| `systemOrange` | `#FF9500` · Ink `#A85800` on `#FFF4E5` | `#FF9F0A` on `rgba(255,159,10,0.18)` | Limited slots (`2 Left`), `50% Balance Due`, Expiring Quote |
| `systemRed` | `#FF3B30` · Ink `#C81E1E` on `#FEECEC` | `#FF453A` on `rgba(255,69,58,0.18)` | `Contains Egg`, `Sold Out`, `<24h` Cutoff, Destructive actions |

---

## 3. Frosted Glass / Liquid Material Tokens (Apple HIG Tiered System)

Modeled on Apple `UIBlurEffect` / `NSVisualEffectView` / Liquid Glass. **Accessibility Fallback:** When `prefers-reduced-transparency: reduce` is enabled, each material automatically resolves to solid `#FFFFFF` (Light) or `#1C1E1F` (Dark) with `1px solid opaqueSeparator`.

| Material Token | Use Case | Fill Opacity | Backdrop Blur | Specular Top-Edge Border | Elevation Shadow | Brilliant `glass()` Recipe |
| --- | --- | --- | --- | --- | --- | --- |
| **`material.ultraThin`** | HUD pills, floating badges, filter capsules over imagery | `8–12%` (`rgba(255,255,255,0.12)` dark / `rgba(255,255,255,0.42)` light) | `16px` | `1px solid rgba(255,255,255,0.22)` | `0 4px 16px rgba(28,30,31,0.06)` | `glass(frost(16),thickness(24),bevel(32),ior(1.4),chroma(0.18),glow(0.06),edge(0.08),tint(#FFFFFF,o(0.12)))` |
| **`material.thin`** | Glass content cards, KPI stat tiles, list containers | `14–18%` (`rgba(255,255,255,0.18)` dark / `rgba(255,255,255,0.58)` light) | `24px` | `1px solid rgba(255,255,255,0.18)` | `0 8px 24px rgba(28,30,31,0.08)` | `glass(frost(24),thickness(36),bevel(48),ior(1.6),chroma(0.24),glow(0.07),edge(0.09),tint(#FFFFFF,o(0.18)))` |
| **`material.regular`** | Floating Tab Bars, Top Nav Bars, Segmented Controls, Sheets | `22–28%` (`rgba(255,255,255,0.26)` dark / `rgba(255,255,255,0.74)` light) | `36px` | `1px solid rgba(255,255,255,0.25)` | `0 12px 32px rgba(28,30,31,0.10)` | `glass(frost(36),thickness(48),bevel(64),ior(1.8),chroma(0.28),glow(0.08),edge(0.10),tint(#FFFFFF,o(0.26)))` |
| **`material.thick`** | Modals, Bottom Sheets, Popovers, Context Menus, Toasts | `35–45%` (`rgba(255,255,255,0.40)` dark / `rgba(255,255,255,0.88)` light) | `48px` | `1px solid rgba(255,255,255,0.34)` + inner top highlight | `0 20px 40px rgba(0,0,0,0.25)` | `glass(frost(48),thickness(60),bevel(80),ior(2.0),chroma(0.32),glow(0.10),edge(0.12),tint(#FFFFFF,o(0.40)))` |

---

## 4. Apple HIG Typography Scale (`Manrope` · SIL OFL 1.1 Open License)

Single-family architecture: **`Manrope`** (SIL Open Font License 1.1 — zero proprietary OS restrictions; `SemiBold 600` primary brand voice, spanning `Light 300`, `Regular 400`, `Medium 500`, `SemiBold 600`, `Bold 700`). Enable `font-variant-numeric: tabular-nums` (`tnum`) on all `₹` currency values, order counters, timers, and pickup codes.

| Apple HIG Style | Font Family | Size | Weight | Line Height | Letter Spacing | Primary Usage |
| --- | --- | --- | --- | --- | --- | --- |
| **`Large Title`** | Manrope | `34pt` | Bold (`700`) | `41pt` (`1.21`) | `-0.025em` | Top-level screen headers, Storefront hero, Studio Overview |
| **`Title 1`** | Manrope | `28pt` | Bold (`700`) | `34pt` (`1.21`) | `-0.022em` | Sheet headers, Celebration unlock, KPI hero numbers |
| **`Title 2`** | Manrope | `22pt` | Bold (`700`) | `28pt` (`1.27`) | `-0.018em` | Section headers, Prep-date groups, Modal titles |
| **`Title 3`** | Manrope | `20pt` | SemiBold (`600`) | `25pt` (`1.25`) | `-0.015em` | Card group titles, Quote total callouts |
| **`Headline`** | Manrope | `17pt` | SemiBold (`600`) | `22pt` (`1.29`) | `-0.012em` | Primary button labels, Dish names, List row titles |
| **`Body`** | Manrope | `17pt` | Regular (`400`) | `22pt` (`1.29`) | `-0.010em` | Main descriptions, Baker messages, Policy copy |
| **`Callout`** | Manrope | `16pt` | Regular (`400`) | `21pt` (`1.31`) | `-0.008em` | Secondary descriptions, Allergen notes, Order details |
| **`Subheadline`** | Manrope | `15pt` | Regular (`400`) | `20pt` (`1.33`) | `-0.005em` | Filter chips, Segmented items, Secondary metadata |
| **`Footnote`** | Manrope | `13pt` | Regular (`400`) | `18pt` (`1.38`) | `0em` | Helper captions, Distance band, Timestamps, Fee breakdown |
| **`Caption 1`** | Manrope | `12pt` | Regular / Medium (`400/500`) | `16pt` (`1.33`) | `+0.005em` | Status badges, Dietary tags, Tab bar labels (standard floor) |
| **`Caption 2`** | Manrope | `11pt` | Regular / Medium (`400/500`) | `13pt` (`1.18`) | `+0.010em` | Micro-annotations, Token hex specs, Tabular sub-labels |

---

## 5. Spatial Grid, Continuous Radii & HIG Ergonomics

### 5.1 Spatial Grid & Breakpoints
- **Base Rhythm:** `8pt` spatial grid with `4pt` half-step precision: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- **Edge Margins:** `16pt` (compact mobile `360–390pt`), `20pt` (standard mobile `430pt`), `32pt` (tablet `1024pt`), `40–80pt` (desktop `1440pt` 12-column grid with `24pt` gutters).
- **Safe Areas:** Reserve `44pt+` top status clearance (Dynamic Island / notch) and `96pt` bottom scroll padding above floating frosted tab bars and sticky checkout bars (`WCAG 2.4.11 Focus Not Obscured`).

### 5.2 Continuous Corner Radii (Apple Superellipse Squircle `smooth: 0.60`)
- `radius.xs` = **`8pt`** (Micro tags, checkboxes, small badges)
- `radius.sm` = **`12pt`** (Inputs, inner thumbnails, small cards, list rows)
- `radius.md` = **`16pt`** (Standard nested cards, dropdowns, search bars)
- `radius.lg` = **`22pt`** (Primary glass cards, KPI tiles, app icon squircle)
- `radius.xl` = **`28pt`** (Bottom sheets, modals, floating navigation docks, outer bento containers)
- `radius.pill` = **`999pt`** (Primary capsule buttons, filter pills, status badges, segmented thumbs)

### 5.3 Concentric Padding Law
> **`Outer Radius = Inner Radius + Padding`**
- Example 1: `12pt` inner button + `12pt` container padding = **`24pt`** outer card radius.
- Example 2: `16pt` inner food photo + `12pt` card padding = **`28pt`** outer sheet radius.
- Example 3: `10pt` segmented thumb + `4pt` track padding = **`14pt`** (or `999pt` pill inside `999pt` pill).

### 5.4 Touch Targets & Iconography
- **Minimum Hit Target:** `44pt × 44pt` on every interactive control (buttons, back arrows, toggles, icon tabs); `48pt–54pt` height on primary checkout CTAs and flour-hand Creator Studio prep actions.
- **Iconography System:** **Phosphor Icons** (MIT License — Regular `1.5px` stroke for resting navigation + Fill weight for active tab states, optically matched to Apple SF Symbols) bundled natively in Brilliant (`svg(icon:name)`), paired with authentic **vector payment marks** (Google Pay, PhonePe, Paytm, BHIM, UPI, Razorpay, HDFC Bank).

---

## 6. Component Library Architecture (`00 - Design System` Canvas)

1. **Section 1 — Brand Identity, Color Palette & Liquid Glass Materials:**
   - Hero identity banner, Frosted Squircle `zero` App Icon (Light, Dark & Browser Tab preview), exact 6-swatch reference palette (`#F2F2F2`, `#1C1E1F`, `#D6AAFF`, `#FEEAFF`, `#FF3C75`, `ZeroApp Aura`), Light & Dark HIG System/Vibrancy/Semantic tokens, and all 4 Liquid Glass materials (`ultraThin`, `thin`, `regular`, `thick`) over a living pink-lilac ambient mesh.
2. **Section 2 — Apple HIG Typography Scale, Spatial Grid & Icon Kit:**
   - Complete `Large Title` → `Caption 2` specimens in `Manrope`, `300–700` weight scale, `8pt` spacing bars, Concentric Radius diagram, curated 28-icon Phosphor SF-style grid, and crisp vector Payment Gateway marks.
3. **Section 3 — Core Atomic Components (Reusable Masters):**
   - Buttons (`Primary Filled Capsule`, `Glass Secondary`, `Tinted`, `Icon-Only 44×44`, `Destructive` × `Default / Pressed / Disabled`), Inputs (`Frosted Search Bar`, `Text Field` `Default / Focused / Error`, `Apple Toggle Switch`, `Segmented Control` with glass thumb), Badges & Chips (`Filter Pills`, `Status Badges`).
4. **Section 4 — Composite Navigation, Cards & Sheets (Reusable Masters):**
   - `Frosted Top Navigation Bar` (Standard + `Large Title` variant), `Floating Glass Bottom Tab Bar` (5 items), `Standard Glass Content Card`, `Metric / Stat Glass Card`, `Bottom Sheet Modal` with grabber handle, and `Glass Toast / Alert Banner`.
