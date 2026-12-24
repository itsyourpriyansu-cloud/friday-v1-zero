# 03. High-level design

## The approach

You asked for AWS, many microservices and a low budget. Those pull against each other, so this is how they fit:

- **13 services by design.** Each has one job, its own tables and a clear door the others must use.
- **4 programs at first.** The website, a background worker and two small AWS functions.
- **Any service can move out later** without a rewrite, when there is a measured reason.

The reason is not only cost. Locking a date, creating an order and recording a payment must succeed or fail together. In one database that is one step. Across separate services it becomes a hard problem that causes double bookings.

| Setup | AWS cost a month, with 18% GST |
|---|---:|
| 10 always-on services on Kubernetes, each with its own database, one copy each | about ₹40,500 |
| **This design at launch** | **about ₹3,625** |

## The system at launch

```mermaid
flowchart TB
  B[Buyer's phone] --> CF
  S[Seller's phone or laptop] --> CF
  A[Your admin screen] --> CF
  CF[CloudFront: fast delivery and protection] --> WEB
  CF --> S3[(S3: photos)]

  subgraph EC2[One small server, EC2 t4g.small]
    WEB[Web program: buyer, studio, admin, API]
    WK[Worker program: messages, refunds, clean-up]
  end

  WEB --> DB[(RDS PostgreSQL: all records)]
  WK --> DB

  CFP[Cashfree] -->|paid or refunded| HOOK[Function: webhook-ingest]
  META[WhatsApp] -->|delivery status| HOOK
  HOOK --> Q[[SQS queue]]
  Q --> WK

  S3 -->|new photo| IMG[Function: image-resize]
  IMG --> S3

  WEB --> CFP
  WK --> CFP
  WK --> META
  WK --> SES[SES: email]
```

**Why these four programs are separate from day one:**

| Program | Reason |
|---|---|
| Web | Must answer people quickly |
| Worker | Slow jobs must not slow the website |
| `webhook-ingest` function | Payment messages are caught even while the server restarts |
| `image-resize` function | Large photos would eat the small server's memory |

## The 13 services

| Service | Owns | Runs in at launch | Split out when |
|---|---|---|---|
| **identity** | People, login, applications | Web | Rarely needed |
| **studio** | Store profile, address, team | Web | Rarely needed |
| **catalog** | Items, sizes, prices, drops | Web | Rarely needed |
| **capacity** | Daily limits, time slots, holds | Web | Keep with orders |
| **quotes** | Custom requests and offers | Web | Rarely needed |
| **chat** | Messages after a quote request, 14-day deletion | Web | Rarely needed |
| **orders** | Orders, handover, history | Web | Keep with capacity |
| **payments** | Connections, payments, refunds | Web and worker | A second gateway, or an audit needs it isolated |
| **notify** | WhatsApp, email, retries | Worker | First to move: over 50,000 messages a day, or delays above a minute |
| **media** | Uploads, resizing, proof photos | Function | Already separate |
| **engage** | Reviews, rewards, customer list | Web | Campaign sending slows the worker |
| **billing** | Plans, limits, your income | Web | Rarely needed |
| **admin** | Approvals, support, audit log | Web | Your own support team grows |

**Rules that keep them separable:**

1. A service changes only its own tables.
2. Services call each other through one public file each. An automatic check blocks other imports.
3. News travels through the `outbox` table, such as "order paid". The sender does not know who listens.

**ai-draft** joins after the first live orders, as a fifth program: your own model on a Lambda function in Mumbai. It drafts chat replies for the seller to send. It never sets a price, promises a date or changes an order. See [08](08-own-ai-model.md).

## One order, start to finish

```mermaid
sequenceDiagram
  participant B as Buyer
  participant W as Web
  participant D as Database
  participant R as Cashfree, seller's account
  participant H as webhook-ingest
  participant K as Worker
  B->>W: Choose outfit, date, phone number
  W->>D: Hold the date for 5 minutes and create the order
  W->>R: Create payment in the seller's account
  B->>R: Pay by UPI
  R->>H: "Paid"
  H->>K: Through the queue
  K->>D: Mark paid, confirm date (counts once)
  B->>W: "Did it work?" every 3 seconds
  W-->>B: Confirmed, with address and pickup code
  K->>B: WhatsApp or email
  K->>B: Seller gets "New order" the same way
```

## Promises the system must keep

| Promise | How it is kept |
|---|---|
| You never hold buyer money | The payment is created inside the seller's own account |
| A date is never sold twice | One database step takes the last place. Tested with 40 buyers at once |
| A payment counts once | Repeated messages about the same payment are ignored |
| A home address stays private | It has its own table that normal code cannot read. Two narrow doors exist: the paid buyer and the store's own team |
| One store never sees another's data | The database filters every store table by store |
| No handover with money owed | The database refuses it |
| Free sellers cannot run up a bill | Monthly limits are checked before anything paid is sent |

## Choices and why

| Need | Choice | Why not the others |
|---|---|---|
| Website and API | TypeScript on one server, and plain web files with no build step | Fewer parts to break. Next.js was the first plan ([why it changed](21-one-inbox-and-order-engine.md#the-screens)) |
| Server | EC2 `t4g.small`, Docker | Kubernetes costs $73 a month before running anything |
| Database | RDS PostgreSQL `t4g.micro`, automatic backups | Aurora Serverless costs more once stores are busy. A database on the server itself saves about ₹2,000 but makes backups your job |
| Queue | SQS | Free for the first million requests |
| Cache | None. CloudFront and PostgreSQL are enough | Redis adds a monthly bill and another thing to break |
| Internet access | Public subnet with a strict firewall | A NAT gateway adds about ₹4,500 a month |
| Load balancer | None at first | One server does not need it. About $23 a month |
| Login | Better Auth library in our own database | No fee per user, and no lock-in |
| Chat delivery | PostgreSQL announces a new message and the web server pushes it to the open page. Phone or email alert otherwise | A separate live-connection service or Redis is one more thing to run and pay for |
| Private test copy | A second copy on the same server with its own database and made-up data | A separate setup would nearly double the bill |
| New versions | Switched on store by store, with rollback. Rules are in [07](07-your-decisions.md) | Releasing to everyone at once risks every seller's orders |
| Email | SES | $0.10 per 1,000 emails |
| Infrastructure setup | AWS CDK in TypeScript | The setup is code, so it can be rebuilt |
| Errors and uptime | CloudWatch alarms, plus Sentry's free plan | Enough for launch |

Traffic reaches the server only through CloudFront. The firewall allows CloudFront's address list only, over HTTPS, with a secret header. There is no open login port. You connect through AWS Session Manager.

## Monthly cost

Prices are Mumbai on-demand rates from AWS's public price list on 23 December 2026, at ₹92.82 to the dollar and 730 hours a month. AWS India adds 18% GST.

### Stage 0: demo

Files on S3 and CloudFront only. Under ₹100 a month, plus the domain.

### Stage 1: launch, up to about 100 stores

| Item | $ |
|---|---:|
| Server, `t4g.small` at $0.0112 an hour | 8.18 |
| Server disk, 20 GB | 1.82 |
| Public address | 3.65 |
| Database, `t4g.micro` at $0.021 an hour | 15.33 |
| Database disk, 20 GB | 2.62 |
| Photos in S3, 10 GB | 0.50 |
| Email, 5,000 | 0.50 |
| Domain hosting* | 0.50 |
| Functions and queue, within the free allowance | 0.00 |
| CloudFront, [$0 plan](https://aws.amazon.com/cloudfront/pricing/) | 0.00 |
| **Total** | **33.10** |
| **In rupees, with GST** | **₹3,625** |

*Standard price I did not recheck.

New accounts get [$100 in credits, and up to $100 more](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.md) for finishing set tasks. The full $200 covers about six months, and $100 covers three. Check the expiry date shown in your account, because AWS pages disagree on it.

### Everything together in the beginning

This adds WhatsApp and the other small costs to the AWS bill. It assumes 15 founding boutiques with 20 orders each.

| A month | Demo | Live, AWS credits active | Live, after credits |
|---|---:|---:|---:|
| AWS | under ₹100 | ₹0 | ₹3,625 |
| Domain and small tools | set aside ₹400 | ₹400 | ₹400 |
| WhatsApp messages and automatic replies | ₹0 | ₹475 | ₹475 |
| Keeping the WhatsApp number active (my allowance) | ₹0 | ₹200 | ₹200 |
| Your own AI model, up to about 2,200 drafts | ₹0 | ₹0 | ₹0 |
| **Total** | **under ₹500** | **about ₹1,075** | **about ₹4,700** |
| Income from 15 boutiques at ₹399, after payment fees | ₹0 | ₹5,847 | ₹5,847 |
| **Left for you** | | **about ₹4,770** | **about ₹1,150** |

Left out: the accountant, your own pay, marketing and tax.

### Staying under ₹1,000 a month

Your limit is ₹1,000, so the order matters:

1. **Demo first**, at under ₹100 a month.
2. **Open the live setup only when sellers have committed.** Credits then pay the bill, and the months are not wasted.
3. **Before credits run out, choose:**
   - 12 or more founding sellers: keep the setup. Their payments cover it.
   - Fewer: move everything, including the database, to one Lightsail server with 2 GB of memory. That costs about **₹1,450 a month**. Backups become your job, and a crash means a longer outage.

No version of the live product I priced on AWS costs under ₹1,000 a month without credits or paying sellers.

### Stage 2: about 100 to 500 stores

Two servers, a load balancer and a standby database: about **$169, or ₹18,500 with GST**.

| Item | $ |
|---|---:|
| Two `t4g.medium` servers with disks | 36.35 |
| Load balancer | 23.29 |
| Four public addresses | 14.60 |
| Database `t4g.small` with live standby, 50 GB | 74.42 |
| Photos, email, monitoring, domain | 20.00 |
| **Total** | **168.66** |

The store counts are estimates. Move when the signals below say so.

### When to grow

| Signal, for a week | Action |
|---|---|
| Server processor above 60% at busy hours | Bigger server first. It takes minutes |
| Database memory or connections above 70% | `t4g.small` database |
| An hour offline would cost sellers real orders | Second server, load balancer and standby database |
| Messages arrive more than a minute late | Move **notify** out |

**Set these on day one:** a billing alarm at $5, $20 and $40, and AWS Budgets emails. A surprise bill is a bigger risk to you than slow pages.

## What happens when things break

| Failure | What users see | What the system does |
|---|---|---|
| Server stops | New orders pause. CloudFront may still show saved store pages | EC2 recovery restarts it. Paid messages wait in the queue |
| Database fails | Orders pause | AWS restores it. Backups allow going back to about any 5-minute point |
| Cashfree is down | "Payments are paused. Your date is held" | Buyer can retry with the same order |
| Payment message is lost | "Checking your payment" | The worker asks Cashfree directly every minute |
| WhatsApp is down | Order page still correct | Retries, then sends email |
| Cashfree pauses a seller's account | Checkout closes with a clear note | Seller is alerted. Paid orders are kept |

At Stage 1 there is one server, so expect short outages. Target: back within 30 minutes. Practise a restore before launch, and again every three months.

## Security in brief

Details are in [04](04-low-level-design.md).

- We hold one Cashfree partner key and no seller keys. It stays encrypted in AWS Parameter Store and never reaches a browser or a log.
- The server has a fixed address, because Cashfree plans to accept calls [only from listed addresses](https://www.cashfree.com/docs/partners/embedded/ip-whitelisting.md).
- Admin login needs two steps. Opening private data records who and why.
- Buyers' photos are private and use links that expire.
- All data stays in AWS Mumbai. WhatsApp, Cashfree and email recipients receive only what they need.
