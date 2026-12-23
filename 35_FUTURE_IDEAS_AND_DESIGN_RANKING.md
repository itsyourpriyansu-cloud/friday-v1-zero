# TheZeroApp — Future Feature Analysis & Product Prioritization Rubric

**Purpose:** Objective business & UX prioritization rubric for evaluating candidate features against buyer/baker value, zero-friction fit, retention moats, effort, and founder burn risk.

---

## Part 1 · Idea Ranking Formula

Score every candidate `1–10` on six criteria:
- **Buyer/Baker Value (`V`, 1–10):** Directly saves time, increases direct orders, or prevents lost money (`₹` saved / fewer disputes).
- **Zero-Friction Fit (`F`, 1–10):** Keeps guest checkout `<90s` and kitchen prep `<45s` without adding cognitive clutter.
- **Moats & Virality (`M`, 1–10):** Drives organic Instagram bio shares or repeat direct reorders.
- **UX + Product Complexity (`D`, 1–10, lower is easier):** Number of new flows, edge cases, and failure states needed.
- **Engineering Effort (`E`, 1–10, lower is easier):** Backend webhooks, AI, third-party APIs, or concurrency risk.
- **Founder Burn Risk (`B`, 1–10, lower is safer):** Ongoing per-order API/infra spend (`₹`) without guaranteed ROI.

$$\text{Priority Score} = \frac{(2 \cdot V) + (2 \cdot F) + M}{D + E + B}$$

- **Tier `P0` (>= 2.2):** High-leverage launch / immediate release candidates.
- **Tier `P1` (1.5 – 2.19):** V1.1 post-first-50-bakers release.
- **Tier `P2` (< 1.5):** Backlog / avoid unless enterprise demand funds it.

---

## Part 2 · Future Ideas Analysis & Priority Ranking Table

| Rank | Idea / Feature Name | Target Role | Business & Workflow Impact | `V` | `F` | `M` | `D` | `E` | `B` | Score | Tier |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **1-Tap Repeat Reorder Deep Link + Box Sticker Tracking** | Buyer + Baker | Scanning a `4×4 in` box QR remembers buyer's phone & last eggless item for 15-sec repeat UPI checkout (`0%` acquisition spend). | 9 | 10 | 10 | 2 | 3 | 1 | **8.00** | **P0** |
| **2** | **Porter / Borzo / Uber Courier Deep-Link Handoff** | Buyer + Baker | Pre-fills masked pickup address + buyer drop pin into Porter/Uber Courier in 1 tap (ZeroApp never carries fleet liability). | 8 | 8 | 6 | 3 | 5 | 1 | **4.22** | **P1** |
| **3** | **Instagram Menu Photo / Screenshot -> Instant Storefront AI** | Baker Onboarding | Baker uploads a menu photo or IG highlight -> auto-extracts dish names, weights & `₹` prices into draft catalog rows. Cuts setup from 10 mins to 90 secs. | 10 | 10 | 8 | 3 | 6 | 3 | **4.00** | **P0** |
| **4** | **Reusable Packaging / Glass Jar Deposit Tracking** | Artisan Bakers | Track `₹100` refundable glass jar/cake stand returns via 4-digit handover PIN so bakers don't lose equipment. | 7 | 8 | 6 | 4 | 4 | 1 | **4.00** | **P1** |
| **5** | **WhatsApp Interactive Status Replies (`READY 411`)** | Baker (Mobile) | Busy baker replies directly in WhatsApp bot instead of opening app; syncs prep queue state automatically. | 9 | 9 | 6 | 2 | 6 | 3 | **3.82** | **P0** |
| **6** | **Late-Night Baker Dark Prep Mode** | Baker (Night) | Low-glare OLED dark prep mode for bakers working after 10 PM. | 5 | 7 | 4 | 4 | 3 | 1 | **3.50** | **P1** |
| **7** | **Kitchen Ingredient Batch Cost & Recipe Margin Calculator** | Pro Bakers | Auto-multiplies daily prep totals into grams of chocolate/cream/butter and alerts low cocoa margin. | 7 | 6 | 5 | 5 | 5 | 1 | **2.82** | **P1** |
| **8** | **UPI Autopay / Weekly Home-Meal Tiffin Subscriptions** | Home-Food Chefs | Weekly/Monthly `₹2,400` tiffin pass (`Skip Meal Day` toggle + prepaid credit ledger) for repeat home-food regulars. | 9 | 8 | 7 | 6 | 7 | 2 | **2.73** | **P1** |
| **9** | **Hyperlocal Neighborhood Baker Map Marketplace** | Buyer Discovery | Browse verified home bakers within `3 km` (`zeroapp.store/discover`). High SEO potential later, but risks looking like an aggregator early on. | 7 | 6 | 9 | 7 | 8 | 4 | **1.84** | **P1 / P2** |
| **10** | **ZeroApp In-App Rider Fleet** | Ops / Logistics | Owning last-mile cake riders in metro cities. Extreme operational burn, food damage liability, breaks 0% fee model. | 6 | 5 | 5 | 9 | 10 | 10 | **0.93** | **P2 (Avoid)** |

---

## Part 3 · Evaluation Template for Future Feature Ideas

```markdown
### Idea Candidate: <Title>
- **Problem Statement:** <Who is blocked and when?>
- **Proposed Functional Flow:** <Which Buyer/Vendor workflow triggers it?>
- **Cost & Burn Check:** <Any paid API / WhatsApp / Storage cost per use?>
- **Score (`V, F, M / D, E, B`):** `Priority Score = X.XX` -> **P0 / P1 / P2**
- **Decision:** <Include in V1 / Queue for V1.1 / Reject>
```
