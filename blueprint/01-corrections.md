# 01. Corrections to the old plan

I compared the project files with each other and with current rules. This lists what must change. "Confirmed" means I read it at the official source. "Reported" means other publications say so.

## A. Problems that could stop the launch

### A1. Splitting payments is closed to a new company (confirmed)

- **Old plan:** the buyer pays TheZeroApp, and the payment company splits the money to the seller.
- **Problem:** RBI lets a payment company pay a third party on your instruction only if your yearly turnover is above ₹40 lakh (or exports above ₹5 lakh). [RBI directions, 15 September 2025](https://ippcgroup.com/wp-content/uploads/Reserve-Bank-of-India-Master-Direction-on-Regulation-of-Payment-Aggregators-RBIDPSS2025-26141-CO.DPSS_.POLC_.No_.S-63302-14-0082025-26-dated-September-15-2025-IPPC-GROUP-IPPASRICHA-AND-CO.pdf)
- **This covers every payment company.** Razorpay [says so openly](https://razorpay.com/docs/payments/route/faqs.md). PhonePe's and Cashfree's split pages do not mention it, but they follow the same rule.
- **Fix:** use **Cashfree Embedded Payments**. Each seller becomes their own Cashfree merchant, and buyers' money settles to them.

| | How it works |
|---|---|
| **Your account** | You join as an [Embedded Payments partner](https://www.cashfree.com/docs/partners/embedded/get-started.md). Cashfree asks for business proof, PAN, address proof, bank proof and a website |
| **Seller's account** | The seller finishes identity checks [inside your app](https://www.cashfree.com/docs/partners/embedded/embedded-merchant-onboarding.md), on Cashfree's own form |
| **Buyer's payment** | Opens Cashfree's own checkout screen, with UPI, cards and net banking |
| **Backup** | Direct UPI: the buyer pays the seller's UPI ID and the seller taps "Money received". No fee, and no automatic proof |

Cashfree's sample sign-up lists "Individual" as a business type and has a "turnover below the GST limit" declaration. Sellers without GST should therefore be able to join. Ask Cashfree to confirm this in writing.

**Each store needs its own policy pages.** Cashfree's sign-up has fields for contact, terms, privacy, refund and delivery pages. TheZeroApp will create them for each store automatically.

### A2. The buyer fee must go (reported)

- **Old plan:** buyers pay an extra 2% to 2.5% "UPI convenience fee".
- **Problem:** Razorpay's guide says the 2026 UPI fee framework bars merchants from passing the fee to customers. The fee's start was postponed in October 2026. [Razorpay on UPI charges](https://razorpay.com/learn/upi-transaction-charges/)
- **Fix:** the price shown is the price paid. Remove the fee toggle and every "includes ₹13 PG fee" line, such as on SL05.
- **What it means for sellers:** Cashfree's standard rate is [1.95%](https://www.cashfree.com/payment-gateway-charges/) plus GST, about ₹23 on a ₹1,000 order. Sellers can build it into their prices.
- **Offer to ask about:** new merchants pay 0% [until 31 March 2027, up to ₹20 lakh of sales](https://www.cashfree.com/docs/help/account/pricing.md). Ask whether sellers who join through a partner get it.

Always say "0% commission to us. Cashfree charges about 2% plus GST." The bare "0%" claim would feel like a trick on the first payout.

### A3. The platform itself may need a food licence (confirmed rule, unclear fit)

- **Rule:** an online business that lists food sellers or food products and handles orders needs a **central** FSSAI licence. [FSSAI order text](https://taxguru.in/corporate-law/fssai-clarifies-ondc-compliance-rules-due-multi-entity-e-commerce-model.html)
- **Cost:** reported as ₹7,500 a year, possibly plus GST. [Fee list](https://echai.ventures/d2c/r/fssai-kind-of-business-licence-category-and-fee-revised-1-april-2026--t5-zz-sweep-d002)
- **Unclear:** you sell software to separate shops and have no public list of bakers. That may put you outside the rule. I cannot settle this.
- **Fix:** ask FSSAI or a food-law adviser before the first live bakery. Do not build a "find bakers near you" page, because it would weaken your position. **You chose to start live with boutiques, so this does not hold up the launch.** It must be settled before the first live bakery.

Each baker also needs their own registration. Basic registration now covers turnover [up to ₹1.5 crore](https://www.fssai.gov.in/upload/advisories/2026/03/69c6a23234827order_27032026.pdf). The database refuses to put a bakery live without a number.

### A4. You may owe tax paperwork on money you never touch (reported rule, unclear fit)

I saw this rule through search results only. The government page would not open for me.

- **Rule:** under Section 194-O, a buyer's direct payment to a seller counts as if the platform had paid it. [Income Tax Department text](https://www.incometaxindia.gov.in/w/section-194-o-7)
- **Effect:** if you count as an "e-commerce operator", you may have to deduct 0.1% for some sellers. Individuals selling up to ₹5 lakh a year who give PAN or Aadhaar are reported as exempt.
- **Changed law:** the rule now sits in Section 393 of the Income-tax Act 2025, in force from April 2026.
- **Separate rule:** GST tax collection applies when the platform collects the money ([Section 52](https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter10/section52_v1.00.html)). Direct payment probably avoids that one.

**Ask a chartered accountant these four questions:**

1. We sell subscription software, and buyers pay sellers directly. Are we an e-commerce operator for income tax?
2. Are we one for GST? Must our sellers register for GST because of us?
3. When must I register for GST on my own subscription income?
4. What must our invoice to sellers contain?

### A5. Personal data rules take effect on 13 May 2027 (reported)

Notice, security, breach reporting and deletion duties under the data protection rules [start then](https://www.barandbench.com/law-firms/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025). Officials have discussed an earlier date. The design in [04](04-low-level-design.md) already includes consent, deletion dates and limited access.

## B. Flow corrections

| # | Old flow | Problem | New flow |
|---|---|---|---|
| B1 | Buyer enters a login code, then pays | Extra step at the worst moment, inside Instagram's browser | Buyer enters a phone number and pays. The success page opens a private order link. A code is needed only if the link is lost |
| B2 | VM12 shows the buyer's code (4829) to the seller | The code proves nothing | Seller sees an empty box. The buyer reads the code out. Five wrong tries lock it |
| B3 | Hold expires after 5 minutes. Nothing says what happens if payment arrives at minute 6 | Buyer charged with no order, or a date sold twice | If the place is still free, the order goes through. If not, it is refunded |
| B4 | "Instant refund" always promised | Refunds come from the seller's Cashfree balance. If it is low, [the refund goes on hold](https://www.cashfree.com/docs/help/end-customer/refunds.md) | Say "refund started" and show its real status. Alert the seller to add money |
| B5 | A full refund looks free | Gateways usually keep their fee on refunds. I have not confirmed Cashfree's rule | Check it, then tell the seller the cost before they cancel |
| B6 | Order steps are named for baking | A salon does not "bake" | One set of steps for all: confirmed, in progress, ready, handed over, completed. Each type shows its own words |
| B7 | Unpaid balance blocks pickup only on screen | A code mistake could skip it | The database itself refuses the handover |
| B8 | Ticking countdown on SL03 ("Hold 04:48") | Your own rules ban pressure timers | Plain text: "We're keeping this time for you until 4:15 PM" |
| B9 | "Escrow" wording on salon and admin screens | You hold no money, so it is untrue | "Advance paid to the studio" |
| B10 | Sellers approved within 24 hours, link valid 72 hours, and a separate instant sign-up (OB01 to OB12) | Two conflicting entrances | Keep the reviewed waitlist for the first 15. Use the instant version once reviews become the bottleneck |
| B11 | In-app chat with 14-day deletion | Large to build and moderate | You chose to keep it. Chat opens after a quote request |
| B12 | Code sent by WhatsApp to every buyer, yet "no paid messages on Free" | The two rules clash | You chose: Free stores send five key messages an order, up to 15 orders a month, inside a total spending limit. See [09](09-whatsapp-and-alerts.md) |

## C. Conflicts between files, now settled

| Topic | Files disagreed on | Use this |
|---|---|---|
| Database | Supabase or Neon | Amazon RDS PostgreSQL |
| Hosting | Vercel, Cloudflare R2, Upstash | AWS only |
| Buyer fee | 2%, 2.36% or 2.5% | None |
| Payment company | Razorpay | Cashfree, using its own checkout screen |
| Break-even | 7 or 9 Pro sellers | About 8, worked out in [02](02-market-moat-money.md) |
| Table names | `dishes`, `oven_day_caps` or `offerings`, `capacity_caps` | `offerings` and `capacity_buckets` |
| SMS | Removed in text, still in one diagram | No SMS |
| Colours and font | #FF5A36 with Inter, or #FF3C75 with Manrope | #FF3C75 and Manrope |
| Ultra team seats | 3 or 5 | 3 |
| Gamification | Excluded in one file, a full blueprint in another | No points, streaks or leaderboards. Keep order progress and review rewards |
| Rating example | Says 4.9, but the numbers give 4.84 | Show one decimal: 4.8 |
| Prices | Pro ₹799, Ultra ₹1,999 | Unchanged, to be tested in the pilot |

## D. Numbers to stop quoting

- **Growth and conversion figures in the psychology files are forecasts.** Nobody has used the product yet. Do not put them on the website or in a pitch.
- **Market size figures disagree** ($19B and $16.4B). Neither tells you how many sellers will pay. Use the pilot numbers instead.
- **Demo reviews, ratings and studios are invented.** Label the demo pages "Demo studio".
