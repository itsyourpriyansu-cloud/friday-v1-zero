-- TheZeroApp: database for v1 (PostgreSQL 16+). Explained in blueprint/04 and blueprint/11.
-- Rules: money is integer paise. Times are timestamptz. The app logs in as app_user, never as the owner.

create extension if not exists btree_gist;

do $$ begin
  if not exists (select from pg_roles where rolname = 'app_user') then create role app_user nologin; end if;
end $$;

-- ───────── identity ─────────
create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique check (email = lower(email)),
  phone text unique check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  name text,
  is_admin boolean not null default false,
  alerts_off boolean not null default false,                 -- they sent STOP
  created_at timestamptz not null default now()
);

-- A six-digit code sent to a phone. Works once, for ten minutes, with five tries.
create table phone_codes (
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  purpose text not null check (purpose in ('login','updates')),   -- a seller signs in, or a buyer allows WhatsApp updates
  code_hash text not null,
  tries int not null default 0,
  expires_at timestamptz not null default now() + interval '10 minutes',
  primary key (phone, purpose)
);

create table sessions (
  token_hash text primary key,
  user_id uuid not null references users(id),
  expires_at timestamptz not null
);

-- ───────── studio ─────────
create table stores (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,30}$'),
  name text not null,
  vertical text not null check (vertical ~ '^[a-z]{3,20}$'),  -- the types and their rules are in src/shop-types.ts
  status text not null default 'draft' check (status in ('draft','live','paused','suspended')),
  plan text not null default 'free' check (plan in ('free','pro','ultra')),
  city text not null,
  area_label text not null,                                  -- "Jubilee Hills". Never a street.
  lead_time_hours int not null default 24 check (lead_time_hours >= 0),
  cancel_cutoff_hours int not null default 24 check (cancel_cutoff_hours >= 0),
  advance_percent int not null default 100 check (advance_percent between 20 and 100),
  whatsapp_number text check (whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  needs_fssai boolean not null default false,                -- a food shop
  fssai_number text check (fssai_number ~ '^[0-9]{14}$'),
  theme jsonb not null default '{}',
  links jsonb not null default '[]' check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 10),   -- the seller's other links, shown to everyone
  facts_rev int not null default 0,                          -- goes up when a fact the AI uses changes
  auto_drafts boolean not null default true,                 -- replies are prepared before the seller asks
  ai_off boolean not null default false,                     -- you stopped written replies for this shop. The seller cannot turn it back on
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  -- When they work. A day or month with no row of its own in capacity_buckets uses default_cap.
  opens_at time not null default '10:00',
  closes_at time not null default '19:00',
  closed_weekdays int[] not null default '{}' check (closed_weekdays <@ '{0,1,2,3,4,5,6}'),   -- 0 is Sunday
  default_cap int not null default 5 check (default_cap between 0 and 1000),
  approved_at timestamptz,                                   -- you checked their Instagram and phone
  approved_by uuid references users(id),
  release_group text not null default 'all' check (release_group in ('test','first','five','all')),
  created_at timestamptz not null default now(),
  check (closes_at > opens_at),
  constraint live_food_needs_fssai check (not needs_fssai or status <> 'live' or fssai_number is not null),
  check (needs_fssai or fssai_number is null),
  constraint live_needs_contact check (status <> 'live' or whatsapp_number is not null),
  constraint live_needs_approval check (status <> 'live' or approved_at is not null)
);

-- A seller asks to go live. You check them and decide.
create table creator_applications (
  id uuid primary key default gen_random_uuid(),
  asked_store_id uuid not null references stores(id),
  user_id uuid not null references users(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reason text,
  decided_by uuid references users(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_open_application on creator_applications (asked_store_id) where status = 'pending';

-- Who or what a time is booked with: a chair, an artist, your own calendar for calls.
create table resources (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  name text not null,
  is_active boolean not null default true
);

create table store_members (
  store_id uuid not null references stores(id),
  user_id uuid not null references users(id),
  role text not null check (role in ('owner','helper')),
  primary key (store_id, user_id)
);

create table store_private_locations (
  store_id uuid primary key references stores(id),
  address text not null,
  map_url text,
  gate_note text
);

create table payment_connections (
  store_id uuid primary key references stores(id),
  mode text not null check (mode in ('cashfree','upi_direct','demo')),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  merchant_id text unique,                                   -- the seller's own Cashfree merchant ID
  upi_vpa text,
  check (mode <> 'cashfree' or merchant_id is not null),
  check (mode <> 'upi_direct' or upi_vpa is not null)
);

-- ───────── media ─────────
create table media (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  purpose text not null check (purpose in ('offering','brief','proof','deliverable','logo','chat')),
  s3_key text not null unique,
  is_private boolean not null default true,
  content_type text not null check (content_type in ('image/jpeg','image/png')),
  delete_after timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── catalog ─────────
create table offerings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  title text not null,
  description text not null default '',
  kind text not null check (kind in ('product','service','project','call')),
  is_live boolean not null default false,
  starts_from_paise bigint check (starts_from_paise > 0),    -- "Starts from", for items that need a quote
  fabric text check (fabric in ('included','buyer_brings')),
  needs_trial boolean not null default false,
  courier_fee_paise bigint check (courier_fee_paise >= 0),   -- empty means pickup only
  advance_percent int check (advance_percent between 20 and 100),   -- empty means the shop's own
  photos uuid[] not null default '{}',
  attributes jsonb not null default '{}',                    -- eggless, fabric, skin type, revisions...
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (store_id, id)
);

create table offering_variants (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  offering_id uuid not null,
  label text not null,
  price_paise bigint not null check (price_paise > 0),
  capacity_units int not null default 1 check (capacity_units > 0),
  duration_minutes int check (duration_minutes > 0),
  buffer_minutes int not null default 0 check (buffer_minutes >= 0),
  stock int check (stock >= 0),                              -- how many are left. Empty means made to order
  foreign key (store_id, offering_id) references offerings(store_id, id)
);

create table drops (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  offering_id uuid not null,
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  max_per_buyer int not null default 2 check (max_per_buyer > 0),
  foreign key (store_id, offering_id) references offerings(store_id, id),
  check (closes_at > opens_at)
);

-- ───────── capacity ─────────
-- One row per thing that can run out: a day, a month (project work), or a drop.
create table capacity_buckets (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  kind text not null check (kind in ('day','month','drop')),
  starts_on date not null,
  drop_id uuid references drops(id),
  cap int not null check (cap >= 0),
  reserved int not null default 0 check (reserved >= 0),
  blocked boolean not null default false,
  is_custom boolean not null default false,                  -- the seller set this day by hand
  check ((kind = 'drop') = (drop_id is not null))
);
create unique index capacity_period_uq on capacity_buckets (store_id, kind, starts_on) where drop_id is null;
create unique index capacity_drop_uq on capacity_buckets (drop_id) where drop_id is not null;

-- ───────── customers ─────────
create table customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  name text,
  email text,
  marketing_consent_at timestamptz,
  marketing_withdrawn_at timestamptz,
  phone_proven_at timestamptz,                               -- they messaged us from this number
  whatsapp_allowed_at timestamptz,
  whatsapp_stopped_at timestamptz,                           -- they sent STOP
  created_at timestamptz not null default now(),
  unique (store_id, phone),
  unique (store_id, id),
  -- Order links go to this number, so a wrongly typed number must never get one.
  constraint whatsapp_needs_proven_phone check (whatsapp_allowed_at is null or phone_proven_at is not null)
);



-- ───────── channels: Instagram, Facebook and the seller's own WhatsApp ─────────
create table channel_accounts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  channel text not null check (channel in ('instagram','facebook','whatsapp')),
  external_id text not null,                                 -- Meta's ID for this account, Page or number
  name text not null default '',
  status text not null default 'on' check (status in ('on','reconnect','off')),   -- reconnect: Meta refused our key
  key_locked text,                                           -- this shop's own Meta key. Locked in src/secret.ts, so the database alone cannot open it
  business_id text unique,                                   -- WhatsApp only: Meta's ID of the business that owns the number
  checked_at timestamptz not null default now(),             -- when Meta last said yes or no to the key
  created_at timestamptz not null default now(),
  unique (channel, external_id),                             -- one account can never feed two shops
  unique (store_id, channel),
  unique (store_id, id)
);

-- A person as one channel knows them. Instagram gives no phone number, so this is not yet a customer.
create table channel_people (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  account_id uuid not null,
  external_id text not null,
  name text,
  handle text,                                               -- Instagram name, or the WhatsApp number
  hidden_id text,                                            -- WhatsApp only: the ID that stays when a buyer hides the number
  customer_id uuid,
  linked_by text check (linked_by in ('phone','seller','typed')),   -- typed: they typed the number themselves, so it is not proven
  created_at timestamptz not null default now(),
  foreign key (store_id, account_id) references channel_accounts(store_id, id),
  foreign key (store_id, customer_id) references customers(store_id, id),
  unique (account_id, external_id),
  unique (store_id, id),
  check ((customer_id is null) = (linked_by is null))
);
create unique index channel_people_hidden_idx on channel_people (account_id, hidden_id);
create index channel_people_customer_idx on channel_people (customer_id) where customer_id is not null;

create table comments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  account_id uuid not null,
  external_id text not null,
  person_id uuid not null,
  post_id text not null,
  post_title text not null default '',
  body text not null check (length(btrim(body)) between 1 and 2000),
  topic text,                                                -- what it asks, for the seller's numbers
  status text not null default 'waiting' check (status in ('waiting','answered','skipped')),
  public_reply text,
  public_status text check (public_status in ('held','sent','failed','unknown')),   -- held: waits until the private message has arrived
  created_at timestamptz not null default now(),
  foreign key (store_id, account_id) references channel_accounts(store_id, id),
  foreign key (store_id, person_id) references channel_people(store_id, id),
  unique (account_id, external_id),
  unique (store_id, id)
);
create index comments_store_idx on comments (store_id, status, created_at);
create index comments_person_idx on comments (person_id);

-- ───────── quotes ─────────
create table quotes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid,                                          -- empty until an Instagram buyer says yes and gives a number
  person_id uuid,                                            -- the Instagram, Facebook or WhatsApp talk it belongs to
  status text not null default 'requested'
    check (status in ('requested','sent','accepted','declined','expired')),
  brief jsonb not null,
  wanted_on date not null,
  terms jsonb,                                               -- frozen when sent
  total_paise bigint check (total_paise > 0),
  advance_paise bigint check (advance_paise > 0),
  simple_terms jsonb,                                        -- optional simpler, cheaper version
  simple_total_paise bigint check (simple_total_paise > 0),
  simple_advance_paise bigint check (simple_advance_paise > 0),
  chosen text check (chosen in ('main','simple')),
  token_hash text unique,
  expires_at timestamptz,                                    -- 48 hours after sending
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id),
  foreign key (store_id, person_id) references channel_people(store_id, id),
  constraint quote_needs_someone check (num_nonnulls(customer_id, person_id) > 0),
  constraint yes_needs_customer check (status <> 'accepted' or customer_id is not null),
  check (advance_paise <= total_paise),
  constraint simple_version_complete check (
    num_nonnulls(simple_terms, simple_total_paise, simple_advance_paise) in (0, 3)
    and (simple_total_paise is null or (simple_total_paise < total_paise and simple_advance_paise <= simple_total_paise))),
  constraint accepted_needs_choice check (
    (status = 'accepted') = (chosen is not null) and (chosen is distinct from 'simple' or simple_terms is not null)),
  check (status in ('requested','declined') or
         (terms is not null and total_paise is not null and advance_paise is not null
          and token_hash is not null and expires_at is not null))
);
create index quotes_person_idx on quotes (person_id) where person_id is not null;

-- ───────── orders ─────────
create table orders (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,                           -- "TZ-8K4M2Q", shown to people
  store_id uuid not null,
  customer_id uuid not null,
  person_id uuid,                                            -- the talk this order came from
  quote_id uuid unique references quotes(id),
  checkout_key text not null unique,                         -- one per checkout screen: stops double orders
  access_token_hash text not null unique,                    -- opens the buyer's private order page
  state text not null default 'pending_payment' check (state in
    ('pending_payment','confirmed','in_progress','ready','handed_over','completed','expired','cancelled')),
  fulfilment text not null check (fulfilment in ('pickup','buyer_cab','courier','at_studio','online')),
  due_at timestamptz not null,
  total_paise bigint not null check (total_paise > 0),
  advance_paise bigint not null check (advance_paise > 0),
  paid_paise bigint not null default 0 check (paid_paise >= 0),
  cash_paise bigint not null default 0 check (cash_paise >= 0),
  ship_to jsonb,                                             -- courier only. Emptied after delivery
  courier_paise bigint not null default 0 check (courier_paise >= 0),   -- part of the total
  revisions_included int check (revisions_included >= 0),    -- services: rounds of changes in the price
  state_at timestamptz not null default now(),               -- when it reached this state
  cancel_reason text,
  cancel_cutoff_at timestamptz not null,                     -- frozen at purchase. Moves only later, when the seller moves the date
  refund_rule text not null default 'until_cutoff'           -- frozen at purchase. Tailored: until_cutting
    check (refund_rule in ('until_cutoff','until_cutting')),
  needs_measurements boolean not null default false,
  needs_fabric boolean not null default false,               -- the buyer brings the fabric
  fabric_received_at timestamptz,
  needs_trial boolean not null default false,
  trial_done_at timestamptz,
  tracking_number text,
  pin_attempts int not null default 0 check (pin_attempts <= 5),
  notes text,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id),
  foreign key (store_id, person_id) references channel_people(store_id, id),
  unique (store_id, id),
  constraint courier_needs_address check (fulfilment <> 'courier' or ship_to is not null),
  check (advance_paise <= total_paise),
  check (paid_paise + cash_paise <= total_paise),
  constraint no_handover_before_full_payment
    check (state not in ('handed_over','completed') or paid_paise + cash_paise = total_paise)
);
create index orders_person_idx on orders (person_id) where person_id is not null;
create index orders_studio_idx on orders (store_id, due_at) where state in ('confirmed','in_progress','ready');

create table order_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  variant_id uuid references offering_variants(id) on delete set null,
  title text not null,                                       -- copied, so later menu edits change nothing
  unit_price_paise bigint not null check (unit_price_paise > 0),
  quantity int not null check (quantity > 0),
  personalisation jsonb not null default '{}',
  foreign key (store_id, order_id) references orders(store_id, id),
  took_stock boolean not null default false                 -- this line lowered a stock count, so ending the order gives it back
);
create index order_items_order_idx on order_items (order_id);

-- Cutting cannot start until the seller has confirmed these.
create table measurements (
  order_id uuid primary key,
  store_id uuid not null,
  source text not null check (source in ('typed','at_boutique')),
  sizes jsonb not null default '{}',
  confirmed_at timestamptz,
  foreign key (store_id, order_id) references orders(store_id, id),
  constraint confirmed_needs_sizes check (confirmed_at is null or sizes <> '{}')
);

-- The only way a price changes after ordering: the seller proposes, the buyer decides.
create table price_changes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  new_total_paise bigint not null check (new_total_paise > 0),
  reason text not null,
  status text not null default 'proposed' check (status in ('proposed','accepted','refused')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  foreign key (store_id, order_id) references orders(store_id, id)
);
create unique index one_open_price_change on price_changes (order_id) where status = 'proposed';

create table reservations (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  bucket_id uuid references capacity_buckets(id),
  quantity int not null default 1 check (quantity > 0),
  resource_id uuid references resources(id),                 -- chair or person, salon and calls
  slot tstzrange,                                            -- includes the clean-up buffer
  state text not null default 'held' check (state in ('held','confirmed','released')),
  expires_at timestamptz,
  foreign key (store_id, order_id) references orders(store_id, id),
  check ((bucket_id is not null) <> (slot is not null)),
  check ((slot is null) = (resource_id is null)),
  constraint no_double_booking exclude using gist (resource_id with =, slot with &&)
    where (state in ('held','confirmed'))
);
create index reservations_order_idx on reservations (order_id);
create index reservations_expiry_idx on reservations (expires_at) where state = 'held';

create table order_events (
  id bigint generated always as identity primary key,
  store_id uuid not null,
  order_id uuid not null,
  kind text not null,
  actor text not null check (actor in ('buyer','creator','system','admin')),
  media_id uuid references media(id),
  data jsonb not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (store_id, order_id) references orders(store_id, id)
);
create index order_events_order_idx on order_events (order_id, id);

-- ───────── payments ─────────
create table payments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  purpose text not null check (purpose in ('advance','balance')),
  amount_paise bigint not null check (amount_paise > 0),
  status text not null default 'created' check (status in ('created','claimed','captured','failed')),
  mode text check (mode in ('cashfree','upi_direct','demo')),   -- who took it, even if the shop changes bank later
  provider_order_id text,                                    -- not unique: a buyer can pay the same bill twice
  provider_payment_id text unique,
  buyer_utr text,                                            -- direct UPI only
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (store_id, order_id) references orders(store_id, id)
);
create index payments_order_idx on payments (order_id);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  payment_id uuid not null unique references payments(id),   -- one payment can never be refunded twice
  amount_paise bigint not null check (amount_paise > 0),
  reason text not null,
  status text not null default 'queued'
    check (status in ('queued','sent','on_hold','processed','failed','manual')),
  provider_refund_id text unique,
  created_at timestamptz not null default now()
);

-- The pretend bank, for demo shops only. The real one is Cashfree.
create table demo_bank (
  order_id text primary key,
  amount_paise bigint not null,
  payments jsonb not null default '[]',                      -- [{"id": "...", "status": "SUCCESS"}]
  refunds jsonb not null default '[]'
);

-- The pretend Instagram, Facebook and WhatsApp keep their talks here. Never used on the real site.
create table demo_meta (
  id bigint generated always as identity primary key,
  external_id text not null unique,
  channel text not null,
  account text not null,
  person text not null,
  kind text not null check (kind in ('dm','comment','public_reply')),
  from_shop boolean not null,
  on_comment text,
  body text not null default '',
  photo text,
  created_at timestamptz not null default clock_timestamp()
);

create table webhook_events (
  provider text not null,
  event_id text not null,
  store_id uuid references stores(id),
  payload jsonb not null,
  attempts int not null default 0,
  processed_at timestamptz,
  outcome text,
  received_at timestamptz not null default clock_timestamp(),
  not_before timestamptz not null default '-infinity',       -- try again after this
  primary key (provider, event_id)
);
-- Whose news it is. News of one person is read in order, news of different people side by side.
create function news_of(p jsonb) returns text language sql immutable as $$ select concat_ws(':', p->>'channel', p->>'account', coalesce(p->>'hiddenId', p->>'person')) $$;
create index on webhook_events (news_of(payload), received_at) where processed_at is null;

-- ───────── services vertical ─────────
create table revisions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  round int not null check (round > 0),
  request text not null,
  is_paid_extra boolean not null default false,
  status text not null default 'open' check (status in ('open','done')),
  foreign key (store_id, order_id) references orders(store_id, id),
  unique (order_id, round)
);

create table deliverables (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  media_id uuid references media(id),
  link text check (link ~ '^https://'),                      -- big files stay in the seller's own drive
  is_preview boolean not null,                               -- previews before payment, originals after
  created_at timestamptz not null default now(),
  check (num_nonnulls(media_id, link) = 1),
  foreign key (store_id, order_id) references orders(store_id, id)
);

-- ───────── engage ─────────
create table reviews (
  order_id uuid primary key,
  store_id uuid not null,
  rating int not null check (rating between 1 and 5),
  body text not null default '',
  creator_reply text,
  hidden_reason text,
  created_at timestamptz not null default now(),
  foreign key (store_id, order_id) references orders(store_id, id)
);

create table coupons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  code text not null,
  discount_paise bigint not null check (discount_paise > 0),
  min_order_paise bigint not null check (min_order_paise > 0),
  expires_at timestamptz not null,
  used_order_id uuid unique references orders(id),
  foreign key (store_id, customer_id) references customers(store_id, id),
  unique (store_id, code),
  check (discount_paise < min_order_paise)
);

-- ───────── billing and usage ─────────
create table subscriptions (
  store_id uuid primary key references stores(id),
  plan text not null check (plan in ('pro','ultra')),
  price_paise bigint not null check (price_paise >= 0),
  paid_until timestamptz not null,
  provider_ref text unique
);

create table usage_counters (
  store_id uuid not null references stores(id),
  period date not null,                                      -- first day of the month
  metric text not null check (metric in ('orders','quotes','whatsapp','ai_drafts')),
  used int not null default 0 check (used >= 0),
  primary key (store_id, period, metric)
);

-- ───────── chat ─────────
-- Opens with a quote request or an order. Deleted 14 days after it ends.
-- A talk on Instagram, Facebook or WhatsApp belongs to a person instead, and holds everything they ask or buy.
-- It is deleted 30 days after the last message.
create table chats (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid,
  person_id uuid unique,
  reply_until timestamptz,                                   -- Meta lets us answer for 24 hours after the buyer's last message there
  send_to text not null default 'auto' check (send_to in ('auto','channel','page')),   -- the seller's switch: by itself, always Instagram, or only the buyer's page here
  quote_id uuid unique references quotes(id),
  order_id uuid unique references orders(id),
  last_seq int not null default 0,
  facts_rev int not null default 0,                          -- goes up when this order or quote changes
  waiting_since timestamptz,                                 -- the buyer's oldest unanswered message
  buyer_seen_seq int not null default 0,                     -- the newest message the buyer's screen has shown
  delete_after timestamptz,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id),
  foreign key (store_id, person_id) references channel_people(store_id, id),
  unique (store_id, id),
  constraint chat_has_one_owner check (case when person_id is null then customer_id is not null and num_nonnulls(quote_id, order_id) > 0 else num_nonnulls(customer_id, quote_id, order_id) = 0 end)
);
create index chats_waiting_idx on chats (store_id, waiting_since) where waiting_since is not null;
create index chats_delete_idx on chats (delete_after) where delete_after is not null;

create table messages (
  chat_id uuid not null,
  seq int not null,                                          -- 1, 2, 3... in each chat, with no gaps
  store_id uuid not null,
  sender text not null check (sender in ('buyer','seller')), -- there is no 'ai' on purpose
  client_id uuid not null,                                   -- made by the sender's phone: stops double sends
  body text not null check (length(btrim(body)) between 1 and 2000),
  via text not null default 'app' check (via in ('app','channel')),   -- typed on our page, or on Instagram, Facebook or WhatsApp
  photo_ids uuid[] not null default '{}',
  is_deleted boolean not null default false,                 -- the buyer took it back on Instagram, so the words are gone here too
  created_at timestamptz not null default now(),
  primary key (chat_id, seq),
  unique (chat_id, sender, client_id),
  foreign key (store_id, chat_id) references chats(store_id, id) on delete cascade
);

-- Did our reply reach Instagram, Facebook or WhatsApp?
create table channel_sends (
  chat_id uuid not null,
  seq int not null,
  store_id uuid not null,
  comment_id uuid references comments(id) on delete set null,   -- the private reply to this comment
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','unknown')),
  external_id text,
  error_code text,
  primary key (chat_id, seq),
  foreign key (chat_id, seq) references messages(chat_id, seq) on delete cascade,
  foreign key (store_id, chat_id) references chats(store_id, id) on delete cascade
);
-- Meta allows one private message for each comment. One that surely failed may be tried again.
create unique index one_private_reply on channel_sends (comment_id) where status <> 'failed';
create index channel_sends_external_idx on channel_sends (external_id) where external_id is not null;

-- Links sent on WhatsApp. Each opens one chat, like the link from the order, and dies with the chat.
create table chat_links (
  token_hash text primary key,
  store_id uuid not null,
  chat_id uuid not null,
  quote_id uuid references quotes(id),                       -- for a talk on Instagram, Facebook or WhatsApp: what the link is about
  order_id uuid references orders(id),
  seller_saw boolean not null default false,                 -- it was posted in the talk, where the seller can read it too. So it never shows the pickup code
  expires_at timestamptz not null default now() + interval '30 days',
  foreign key (store_id, chat_id) references chats(store_id, id) on delete cascade
);
create index chat_links_chat_idx on chat_links (chat_id);

-- The seller's own to-do list. Work that comes from orders, chats and quotes is worked out from them and never copied here.
create table tasks (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  title text not null check (length(btrim(title)) between 1 and 200),
  due_on date,
  order_id uuid,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (store_id, order_id) references orders(store_id, id)
);
create index tasks_open_idx on tasks (store_id, due_on) where done_at is null;

-- ───────── ai ─────────
-- The boutique's own words. The AI may use these as facts.
create table store_answers (
  store_id uuid not null references stores(id),
  topic text not null check (topic ~ '^[a-z][a-z_]{1,28}[a-z]$'),
  body text not null check (length(btrim(body)) between 1 and 500),
  updated_at timestamptz not null default now(),
  primary key (store_id, topic)
);

create table ai_models (
  id text primary key,                                       -- 'templates-v1', 'topics-v4'
  kind text not null check (kind in ('templates','llama','topics')),
  file_sha256 text,
  test_score jsonb,
  in_use boolean not null default false,
  created_at timestamptz not null default now(),
  check (kind <> 'llama' or file_sha256 is not null)
);
create unique index one_model_in_use on ai_models (in_use) where in_use;
insert into ai_models (id, kind, in_use) values ('templates-v1', 'templates', false), ('topics-v4', 'topics', true);   -- our own trained model
-- The big untrained model. To go back to any row: set in_use false on the old one, then true on the other.
insert into ai_models (id, kind, file_sha256) values ('qwen3.5-2b-prompt-3', 'llama', 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223');

-- One row for every shop together: stops all written replies at once.
create table controls (one boolean primary key default true check (one), ai_off boolean not null default false);
insert into controls default values;
create function ai_on(p_store uuid) returns boolean language sql stable as $$
  select not s.ai_off and not c.ai_off from stores s, controls c where s.id = p_store
$$;

create table ai_drafts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  chat_id uuid,                                              -- emptied when the chat is deleted
  status text not null default 'waiting' check (status in
    ('waiting','working','ready','needs_seller','no_reply','blocked','failed','stale')),
  model_id text references ai_models(id),
  for_seq int,                                               -- the newest message the AI had read
  facts_rev int,                                             -- the chat's and store's facts_rev added together
  template text,                                             -- what the AI wrote, with {{blanks}}
  body text,                                                 -- the same, filled by our code
  note text,                                                 -- for the seller only
  item text,                                                 -- the listing it is about, to see what buyers ask for
  reason text,                                               -- why it was blocked or failed
  outcome text check (outcome in ('sent','edited','ignored')),
  report text check (report in ('wrong_fact','wrong_tone','misunderstood','other')),
  in_bulk boolean not null default false,                    -- approved together with others
  attempts int not null default 0,
  lease_until timestamptz,
  took_ms int,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  foreign key (store_id, chat_id) references chats(store_id, id) on delete set null (chat_id),
  check (status <> 'ready' or body is not null)
);
create unique index one_open_draft on ai_drafts (chat_id) where status in ('waiting','working');
create index ai_drafts_queue_idx on ai_drafts (created_at) where status in ('waiting','working');
create index ai_drafts_chat_idx on ai_drafts (chat_id, created_at desc);
create index ai_drafts_unsent_idx on ai_drafts (store_id) where status = 'ready' and outcome is null;

-- ───────── the seller's assistant ─────────
create table assistant_messages (
  id bigint generated always as identity primary key,
  store_id uuid not null references stores(id),
  user_id uuid not null references users(id),
  sender text not null check (sender in ('seller','assistant')),
  body text not null,
  reply jsonb,                                               -- what the screen shows
  about jsonb,                                               -- what "it" means next time
  created_at timestamptz not null default now()
);
create index assistant_messages_idx on assistant_messages (store_id, user_id, id desc);

-- Every change the assistant proposes. Nothing happens until the seller confirms. This is also the history.
create table assistant_actions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  user_id uuid not null references users(id),
  tool text not null,
  summary text not null,
  input jsonb not null,                                      -- which row
  before jsonb not null,                                     -- the value the seller was shown
  after jsonb not null,
  status text not null default 'waiting' check (status in ('waiting','done','cancelled','undone')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index assistant_actions_idx on assistant_actions (store_id, created_at desc);

create function guard_action() returns trigger language plpgsql as $$
begin
  if (old.status, new.status) not in (('waiting','done'), ('waiting','cancelled'), ('done','undone'))
     or (new.store_id, new.user_id, new.tool, new.summary, new.input, new.before, new.after, new.created_at)
        is distinct from (old.store_id, old.user_id, old.tool, old.summary, old.input, old.before, old.after, old.created_at) then
    raise exception 'HISTORY_IS_FIXED';
  end if;
  return new;
end $$;
create trigger assistant_actions_guard before update on assistant_actions for each row execute function guard_action();

-- ───────── notify, jobs, audit ─────────
create table whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid,                                          -- empty when it went to the seller
  order_id uuid references orders(id),
  chat_id uuid references chats(id) on delete set null,
  outbox_id bigint,
  template text not null,
  status text not null default 'queued' check (status in ('queued','sent','delivered','read','failed')),
  provider_id text unique,
  error_code text,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id)
);

create table outbox (
  id bigint generated always as identity primary key,
  store_id uuid references stores(id),
  topic text not null,
  payload jsonb not null,
  dedupe_key text unique,
  run_at timestamptz not null default now(),
  attempts int not null default 0,
  done_at timestamptz,
  outcome text,                                              -- SENT, SEEN, NO_PERMISSION, FAILED ...
  last_error text
);
create index outbox_due_idx on outbox (run_at) where done_at is null;

create table audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references users(id),
  store_id uuid references stores(id),
  action text not null,
  reason text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ═════════ Rules that must hold even if the app code has a bug ═════════

create function guard_order_state() returns trigger language plpgsql as $$
begin
  if new.state = old.state then return new; end if;
  if (old.state, new.state) not in (
    ('pending_payment','confirmed'), ('pending_payment','expired'), ('pending_payment','cancelled'),
    ('expired','confirmed'), ('expired','cancelled'),
    ('confirmed','in_progress'), ('confirmed','ready'), ('confirmed','cancelled'),
    ('in_progress','ready'), ('in_progress','cancelled'),
    ('ready','handed_over'), ('ready','cancelled'),
    ('handed_over','completed')
  ) then
    raise exception 'BAD_ORDER_STEP % -> %', old.state, new.state;
  end if;
  if old.state = 'confirmed' and new.state in ('in_progress','ready') then
    if new.needs_measurements and not exists
       (select from measurements where order_id = new.id and confirmed_at is not null) then
      raise exception 'MEASUREMENTS_NOT_CONFIRMED';
    end if;
    if new.needs_fabric and new.fabric_received_at is null then raise exception 'FABRIC_NOT_RECEIVED'; end if;
  end if;
  new.state_at := now();
  insert into order_events (store_id, order_id, kind, actor, data) values (new.store_id, new.id, 'state.changed',
    coalesce(nullif(current_setting('app.actor', true), ''), 'system'), jsonb_build_object('from', old.state, 'to', new.state));
  return new;
end $$;
create trigger orders_state_guard before update of state on orders
  for each row execute function guard_order_state();

create function freeze_sent_quote() returns trigger language plpgsql as $$
begin
  if old.status <> 'requested' and
     (new.terms, new.total_paise, new.advance_paise,
      new.simple_terms, new.simple_total_paise, new.simple_advance_paise) is distinct from
     (old.terms, old.total_paise, old.advance_paise,
      old.simple_terms, old.simple_total_paise, old.simple_advance_paise) then
    raise exception 'QUOTE_FROZEN';
  end if;
  return new;
end $$;
create trigger quotes_freeze before update on quotes for each row execute function freeze_sent_quote();

create function guard_order_total() returns trigger language plpgsql as $$
begin
  if new.total_paise <> old.total_paise and not exists
     (select from price_changes where order_id = new.id and status = 'accepted' and new_total_paise = new.total_paise) then
    raise exception 'PRICE_NEEDS_BUYER_YES';
  end if;
  return new;
end $$;
create trigger orders_total_guard before update of total_paise on orders
  for each row execute function guard_order_total();

create function decide_price_change(p_change uuid, p_accept boolean) returns void language plpgsql as $$
declare c price_changes;
begin
  update price_changes set status = case when p_accept then 'accepted' else 'refused' end, decided_at = now()
   where id = p_change and status = 'proposed' returning * into c;
  if not found then raise exception 'PRICE_CHANGE_CLOSED'; end if;
  if p_accept then update orders set total_paise = c.new_total_paise where id = c.order_id; end if;
end $$;

-- One chat follows the buyer from quote to order, then gets its deletion date.
create function quote_opens_chat() returns trigger language plpgsql as $$
begin
  -- Someone who came from Instagram keeps the one talk they already have.
  if new.person_id is null then insert into chats (store_id, customer_id, quote_id) values (new.store_id, new.customer_id, new.id); end if;
  return new;
end $$;
create trigger quotes_open_chat after insert on quotes for each row execute function quote_opens_chat();

create function order_opens_chat() returns trigger language plpgsql as $$
begin
  update chats set order_id = new.id, delete_after = null where quote_id = new.quote_id;
  if not found and new.person_id is null then
    insert into chats (store_id, customer_id, order_id) values (new.store_id, new.customer_id, new.id);
  end if;
  return new;
end $$;
create trigger orders_open_chat after insert on orders for each row execute function order_opens_chat();

create function quote_ends_chat() returns trigger language plpgsql as $$
begin
  if new.status in ('declined','expired') then
    update chats set delete_after = now() + interval '14 days' where quote_id = new.id and order_id is null;
  end if;
  return new;
end $$;
create trigger quotes_end_chat after update of status on quotes for each row execute function quote_ends_chat();

create function order_ends_chat() returns trigger language plpgsql as $$
begin
  update chats set delete_after = case when new.state in ('completed','cancelled','expired')
                                       then now() + interval '14 days' end where order_id = new.id;
  return new;
end $$;
create trigger orders_end_chat after update of state on orders for each row execute function order_ends_chat();

create function refuse_change() returns trigger language plpgsql as $$
begin raise exception 'APPEND_ONLY'; end $$;
create trigger audit_append_only before update or delete on audit_log
  for each row execute function refuse_change();
create trigger order_events_append_only before update or delete on order_events
  for each row execute function refuse_change();

-- Gives unpaid places back. Called before every new hold and once a minute by the worker.
create function release_expired_holds(p_store uuid) returns int language plpgsql as $$
declare n int;
begin
  with due as (
    select id from reservations
    where store_id = p_store and state = 'held' and expires_at < now()
    order by id for update
  ), freed as (
    update reservations r set state = 'released' from due where r.id = due.id
    returning r.bucket_id, r.quantity
  ), per_bucket as (
    select bucket_id, sum(quantity)::int as q from freed where bucket_id is not null group by bucket_id
  ), given_back as (
    update capacity_buckets b set reserved = b.reserved - p.q from per_bucket p where b.id = p.bucket_id
  )
  select count(*) into n from freed;
  return n;
end $$;

-- Takes places from a day, month or drop. The single UPDATE is what makes overselling impossible.
create function hold_bucket(p_store uuid, p_order uuid, p_bucket uuid, p_quantity int, p_ttl interval)
returns uuid language plpgsql as $$
declare rid uuid;
begin
  perform release_expired_holds(p_store);
  update capacity_buckets set reserved = reserved + p_quantity
   where id = p_bucket and store_id = p_store and not blocked and reserved + p_quantity <= cap;
  if not found then raise exception 'CAPACITY_FULL'; end if;
  insert into reservations (store_id, order_id, bucket_id, quantity, expires_at)
  values (p_store, p_order, p_bucket, p_quantity, now() + p_ttl) returning id into rid;
  return rid;
end $$;

-- Takes a time slot. The no_double_booking constraint refuses any overlap.
create function hold_slot(p_store uuid, p_order uuid, p_resource uuid, p_slot tstzrange, p_ttl interval)
returns uuid language plpgsql as $$
declare rid uuid;
begin
  perform release_expired_holds(p_store);
  insert into reservations (store_id, order_id, resource_id, slot, expires_at)
  values (p_store, p_order, p_resource, p_slot, now() + p_ttl) returning id into rid;
  return rid;
exception when exclusion_violation then raise exception 'CAPACITY_FULL';
end $$;

-- Asks the worker to send one message. Buyer messages carry the chat, seller messages start with "seller.".
create function tell(p_store uuid, p_topic text, p_key text, p_order uuid default null, p_quote uuid default null, p_after interval default '0')
returns void language plpgsql as $$
begin
  insert into outbox (store_id, topic, payload, dedupe_key, run_at)
  select p_store, p_topic, jsonb_strip_nulls(jsonb_build_object('chat_id', (select id from chats where order_id = p_order or quote_id = p_quote limit 1), 'order_id', p_order, 'quote_id', p_quote)), p_key, now() + p_after
  on conflict (dedupe_key) do nothing;
end $$;

-- Counted items go down when ordered and come back if the order ends unpaid or cancelled. Never below zero.
create function item_takes_stock() returns trigger language plpgsql as $$
begin
  update offering_variants set stock = stock - new.quantity where id = new.variant_id and stock >= new.quantity;
  new.took_stock := found;
  if not found and exists (select from offering_variants where id = new.variant_id and stock is not null) then raise exception 'OUT_OF_STOCK'; end if;
  return new;
end $$;
create trigger order_items_stock before insert on order_items for each row execute function item_takes_stock();
create function move_stock(p_order uuid, p_way int) returns void language plpgsql as $$
declare i record;
begin
  for i in select variant_id, sum(quantity)::int q from order_items where order_id = p_order and took_stock group by 1 order by 1 loop
    update offering_variants set stock = stock + p_way * i.q where id = i.variant_id and stock + p_way * i.q >= 0;
    if not found and exists (select from offering_variants where id = i.variant_id and stock is not null) then raise exception 'OUT_OF_STOCK'; end if;
  end loop;
end $$;
create function ended_order_returns_stock() returns trigger language plpgsql as $$
begin
  perform move_stock(new.id, 1);
  return new;
end $$;
create trigger orders_stock after update of state on orders for each row
  when (new.state in ('expired','cancelled') and old.state not in ('expired','cancelled')) execute function ended_order_returns_stock();

-- Makes an order's holds permanent. If they had already lapsed, tries to take the places again.
create function confirm_reservations(p_order uuid) returns boolean language plpgsql as $$
declare r reservations;
begin
  if exists (select from orders where id = p_order and state = 'expired') then perform move_stock(p_order, -1); end if;
  for r in select * from reservations where order_id = p_order and state <> 'confirmed'
           order by bucket_id for update loop
    if r.state = 'released' and r.bucket_id is not null then
      update capacity_buckets set reserved = reserved + r.quantity
       where id = r.bucket_id and not blocked and reserved + r.quantity <= cap;
      if not found then raise exception 'CAPACITY_FULL'; end if;
    end if;
    update reservations set state = 'confirmed', expires_at = null where id = r.id;
  end loop;
  return true;
exception when raise_exception or exclusion_violation then return false;   -- undoes this function's work
end $$;

-- The only way money is marked as received. Safe to call twice for the same payment.
-- Returns applied, duplicate or refund_queued.
create function record_capture(p_payment uuid, p_provider_payment_id text) returns text
language plpgsql as $$
declare p payments; o orders;
begin
  select * into p from payments where id = p_payment;
  if not found then raise exception 'PAYMENT_NOT_FOUND'; end if;
  select * into o from orders where id = p.order_id for update;       -- order first, always
  select * into p from payments where id = p_payment for update;
  if p.status = 'captured' then return 'duplicate'; end if;
  update payments set status = 'captured', provider_payment_id = p_provider_payment_id, captured_at = now()
   where id = p.id;

  if o.state in ('handed_over','completed','cancelled')
     or o.paid_paise + o.cash_paise + p.amount_paise > o.total_paise
     or (p.purpose = 'advance' and o.paid_paise > 0)              -- the advance paid twice is a mistake, not a balance payment
     or (o.state in ('pending_payment','expired') and not confirm_reservations(o.id)) then
    insert into refunds (store_id, payment_id, amount_paise, reason)
    values (o.store_id, p.id, p.amount_paise,
            case when o.state in ('pending_payment','expired') then 'paid_after_full' else 'not_needed' end);
    if o.state in ('pending_payment','expired') then
      update orders set state = 'cancelled', cancel_reason = 'paid_after_full' where id = o.id;
    end if;
    perform tell(o.store_id, 'payment.returned', 'returned:' || p.id, p_order => o.id);
    insert into outbox (store_id, topic, payload, dedupe_key)
    values (o.store_id, 'refund.requested', jsonb_build_object('payment_id', p.id), 'refund:' || p.id);
    return 'refund_queued';
  end if;

  update orders set paid_paise = paid_paise + p.amount_paise,
         state = case when state in ('pending_payment','expired') then 'confirmed' else state end
   where id = o.id;
  insert into order_events (store_id, order_id, kind, actor, data)
  values (o.store_id, o.id, 'payment.captured', 'system',
          jsonb_build_object('purpose', p.purpose, 'amount_paise', p.amount_paise));
  perform tell(o.store_id, case p.purpose when 'advance' then 'order.confirmed' else 'balance.paid' end, 'paid:' || p.id, p_order => o.id);
  perform tell(o.store_id, case p.purpose when 'advance' then 'seller.order' else 'seller.balance' end, 'seller.paid:' || p.id, p_order => o.id);
  return 'applied';
end $$;

-- Cancels an order and gives its places back. The caller decides the refund from cancel_cutoff_at.
create function cancel_order(p_order uuid, p_reason text) returns void language plpgsql as $$
begin
  update orders set state = 'cancelled', cancel_reason = p_reason where id = p_order;
  with freed as (
    update reservations set state = 'released' where order_id = p_order and state <> 'released'
    returning bucket_id, quantity
  )
  update capacity_buckets b set reserved = b.reserved - f.q
  from (select bucket_id, sum(quantity)::int q from freed where bucket_id is not null group by 1) f
  where b.id = f.bucket_id;
end $$;

-- The one chat where this order or quote is talked about.
create function chat_of(p_order uuid, p_quote uuid) returns uuid language sql stable as $$
  select coalesce((select id from chats where order_id = p_order), (select id from chats where quote_id = p_quote),
    (select c.id from chats c where c.person_id = coalesce((select person_id from orders where id = p_order), (select person_id from quotes where id = p_quote))))
$$;
-- The quote or order a talk is about. Orders made elsewhere count only for a proven number, or when the seller has said who this is.
-- With two open at once nobody can know which one "when ready?" means, so it gives nothing and the seller answers.
create function deal_of(p_person uuid) returns table (quote_id uuid, order_id uuid) language sql stable as $$
  with p as (select id, case when linked_by in ('phone','seller') then customer_id end customer from channel_people where id = p_person),
  deals as (
    select o.quote_id, o.id order_id, o.created_at made, o.state not in ('completed','cancelled','expired') is_open from p join orders o on o.person_id = p.id or o.customer_id = p.customer
    union all
    select q.id, null, q.created_at, q.status in ('requested','sent') from p join quotes q on q.person_id = p.id or q.customer_id = p.customer where not exists (select from orders where orders.quote_id = q.id))
  select x.quote_id, x.order_id from (select d.*, count(*) filter (where is_open) over () n, row_number() over (order by is_open desc, made desc) r from deals d) x where r = 1 and n < 2
$$;
-- The pretend phone needs to know which pretend accounts exist. Only names a buyer could see anyway.
create function demo_accounts() returns table (channel text, account text, shop text, handle text, posts text[]) language sql stable security definer set search_path = public, pg_temp as $$
  select a.channel, a.external_id, s.name, s.handle, array(select title from offerings where store_id = s.id and is_live order by sort_order limit 4) from channel_accounts a join stores s on s.id = a.store_id where a.external_id in ('instagram_' || s.handle, 'facebook_' || s.handle, 'whatsapp_' || s.handle) order by s.created_at, s.name, a.channel
$$;
-- Where a reply goes: to the channel the buyer last wrote on, or to our page. late: Meta's 24 hours are over and they have no page yet. off: not connected.
create function chat_places(p_chat uuid) returns table (page boolean, channel boolean, typed_here boolean, account text, send_to text) language sql stable as $$
  select exists (select from orders where person_id = c.person_id and state <> 'expired') or exists (select from quotes where person_id = c.person_id and customer_id is not null and status in ('requested','sent','accepted')),
    coalesce(a.status = 'on' and c.reply_until > now(), false),
    coalesce((select via from messages where chat_id = c.id and sender = 'buyer' order by seq desc limit 1), 'channel') = 'app', a.status, c.send_to
  from chats c join channel_people p on p.id = c.person_id join channel_accounts a on a.id = p.account_id where c.id = p_chat
$$;
-- The seller's own choice counts while that place can be used. Otherwise the answer goes where the buyer last wrote.
create function reply_goes(p_chat uuid) returns text language sql stable as $$
  select coalesce((select case when x.send_to = 'page' and x.page then 'page' when x.send_to = 'channel' and x.channel then 'channel'
    when x.channel and not (x.page and x.typed_here) then 'channel' when x.page then 'page' when x.account = 'on' then 'late' else 'off' end from chat_places(p_chat) x), 'page')
$$;
-- Every chat that shows this order or quote.
create function bump_facts(p_order uuid, p_quote uuid) returns void language sql as $$
  with who as (select person_id, customer_id from orders where id = p_order union all select person_id, customer_id from quotes where id = p_quote)
  update chats c set facts_rev = facts_rev + 1 where c.order_id = p_order or c.quote_id = p_quote
    or c.person_id in (select person_id from who union all select p.id from who join channel_people p on p.customer_id = who.customer_id)
$$;

-- The only way a message is saved. Locking the chat row makes numbers follow the order of saving,
-- so a screen that has seen message 7 can never miss message 6. Safe to call twice with one client_id.
-- p_comment: this is the one private reply to a comment. p_from_channel: it was typed in Instagram, Facebook or WhatsApp itself.
create function post_message(p_chat uuid, p_sender text, p_client_id uuid, p_body text, p_draft uuid default null, p_photos uuid[] default '{}', p_comment uuid default null, p_from_channel boolean default false, p_at timestamptz default null)
returns messages language plpgsql as $$
declare c chats; m messages; a channel_accounts; v_goes text; v_send boolean := false;
begin
  select * into c from chats where id = p_chat for update;
  if not found then raise exception 'CHAT_NOT_FOUND'; end if;
  select * into m from messages where chat_id = p_chat and sender = p_sender and client_id = p_client_id;
  if found then return m; end if;

  if c.person_id is not null and p_sender = 'seller' and not p_from_channel then
    select x.* into a from channel_accounts x join channel_people p on p.account_id = x.id where p.id = c.person_id;
    v_goes := case when p_comment is null then reply_goes(p_chat) when a.status = 'on' then 'channel' else 'off' end;
    if v_goes = 'late' then raise exception 'REPLY_TIME_OVER'; elsif v_goes = 'off' then raise exception 'CHANNEL_OFF'; end if;
    v_send := v_goes = 'channel';
    if v_send and a.channel = 'instagram' and octet_length(p_body) > 1000 then raise exception 'TOO_LONG_FOR_INSTAGRAM'; end if;
  end if;

  if p_draft is not null then
    update ai_drafts set outcome = case when body = p_body then 'sent' else 'edited' end
     where id = p_draft and chat_id = p_chat and status = 'ready' and outcome is null
       and for_seq = c.last_seq and p_sender = 'seller'
       and facts_rev = c.facts_rev + (select s.facts_rev from stores s where s.id = c.store_id)
       and finished_at > now() - interval '30 minutes';       -- some facts go out of date by themselves
    if not found then raise exception 'DRAFT_OUT_OF_DATE'; end if;
  end if;
  update ai_drafts set status = 'stale', outcome = case when p_sender = 'seller' then 'ignored' end
   where chat_id = p_chat and status = 'ready' and outcome is null;

  update chats set last_seq = last_seq + 1, waiting_since = case when p_sender = 'buyer' then coalesce(waiting_since, now()) end,
      -- Meta counts from the moment they wrote, not from the moment we read it.
      reply_until = case when p_sender = 'buyer' and p_from_channel then greatest(reply_until, least(coalesce(p_at, now()), now()) + interval '24 hours') else reply_until end,
      delete_after = case when person_id is not null then now() + interval '30 days' else delete_after end where id = p_chat;
  insert into messages (chat_id, seq, store_id, sender, client_id, body, photo_ids, via)
  values (p_chat, c.last_seq + 1, c.store_id, p_sender, p_client_id, p_body, p_photos, case when p_from_channel or v_send then 'channel' else 'app' end) returning * into m;
  update media set delete_after = null where id = any(p_photos);
  perform pg_notify('chat', p_chat::text);                   -- the ID only, never the words
  -- One WhatsApp alert for each turn and day, however many messages the seller types. The worker first checks that the buyer has not seen it.
  if p_sender = 'buyer' then
    -- One alert for all waiting buyers, at most every half hour. It is not sent if the seller has answered by then.
    perform tell(c.store_id, 'seller.waiting', format('waiting:%s:%s', c.store_id, floor(extract(epoch from now()) / 1800)), p_after => interval '2 minutes');
  elsif v_send then
    insert into channel_sends (chat_id, seq, store_id, comment_id) values (p_chat, m.seq, c.store_id, p_comment);
    insert into outbox (store_id, topic, payload, dedupe_key) values (c.store_id, 'channel.message', jsonb_build_object('chat_id', p_chat, 'seq', m.seq), format('channel:%s:%s', p_chat, m.seq));
  elsif not p_from_channel then
    insert into outbox (store_id, topic, payload, dedupe_key, run_at)
    values (c.store_id, 'chat.message', jsonb_build_object('chat_id', p_chat, 'seq', m.seq),
            format('chat:%s:%s:%s', p_chat, (select coalesce(max(seq), 0) from messages where chat_id = p_chat and sender = 'buyer'), (now() at time zone 'Asia/Kolkata')::date), now() + interval '20 seconds')
    -- They had seen the first message and left before this one.
    on conflict (dedupe_key) do update set done_at = null, outcome = null, attempts = 0, run_at = excluded.run_at where outbox.outcome = 'SEEN';
  end if;
  return m;
end $$;

-- The buyer took a message back. Meta requires that its words and photos disappear here as well.
create function unsend_message(p_chat uuid, p_client_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform from chats where id = p_chat and store_id = nullif(current_setting('app.store_id', true), '')::uuid for update;
  if not found then return; end if;
  update media set delete_after = now() where id in (select unnest(photo_ids) from messages where chat_id = p_chat and sender = 'buyer' and client_id = p_client_id);
  update messages set body = 'Message deleted', photo_ids = '{}', is_deleted = true where chat_id = p_chat and sender = 'buyer' and client_id = p_client_id and not is_deleted;
  if not found then return; end if;
  -- When nothing else is waiting for an answer, neither is the chat.
  update chats set facts_rev = facts_rev + 1, waiting_since = case when exists (select from messages x where x.chat_id = p_chat and x.sender = 'buyer' and not x.is_deleted
      and x.seq > (select coalesce(max(seq), 0) from messages where chat_id = p_chat and sender = 'seller')) then waiting_since end where id = p_chat;
  perform pg_notify('chat', p_chat::text);
end $$;

-- When the seller, a payment or a timer changes a fact, every unsent draft built on the old fact dies.
create function order_facts_changed() returns trigger language plpgsql as $$
begin
  perform bump_facts(new.id, null);
  return new;
end $$;
create trigger orders_facts after update on orders for each row
  when ((old.state, old.total_paise, old.paid_paise, old.cash_paise, old.due_at, old.fulfilment, old.tracking_number, old.fabric_received_at)
        is distinct from (new.state, new.total_paise, new.paid_paise, new.cash_paise, new.due_at, new.fulfilment, new.tracking_number, new.fabric_received_at))
  execute function order_facts_changed();

create function order_ready_tells_buyer() returns trigger language plpgsql as $$
begin
  perform tell(new.store_id, 'order.ready', 'ready:' || new.id, p_order => new.id);
  return new;
end $$;
create trigger orders_ready_alert after update of state on orders for each row
  when (new.state = 'ready' and old.state <> 'ready') execute function order_ready_tells_buyer();

create function item_facts_changed() returns trigger language plpgsql as $$
begin
  perform bump_facts(coalesce(new.order_id, old.order_id), null);
  return null;
end $$;
create trigger order_items_facts after insert or update or delete on order_items
  for each row execute function item_facts_changed();
create trigger measurements_facts after insert or update on measurements
  for each row execute function item_facts_changed();

create function quote_facts_changed() returns trigger language plpgsql as $$
begin
  perform bump_facts(null, new.id);
  return new;
end $$;
create trigger quotes_new_facts after insert on quotes for each row when (new.person_id is not null) execute function quote_facts_changed();
create trigger quotes_facts after update on quotes for each row
  when ((old.status, old.total_paise, old.advance_paise, old.expires_at)
        is distinct from (new.status, new.total_paise, new.advance_paise, new.expires_at))
  execute function quote_facts_changed();

create function answer_facts_changed() returns trigger language plpgsql as $$
begin
  update stores set facts_rev = facts_rev + 1 where id = coalesce(new.store_id, old.store_id);
  return null;
end $$;
create trigger store_answers_facts after insert or update or delete on store_answers
  for each row execute function answer_facts_changed();
create trigger offerings_facts after insert or update or delete on offerings
  for each row execute function answer_facts_changed();
create trigger offering_variants_facts after insert or update or delete on offering_variants
  for each row execute function answer_facts_changed();

create function store_facts_changed() returns trigger language plpgsql as $$
begin
  new.facts_rev := old.facts_rev + 1;
  return new;
end $$;
create trigger stores_facts before update on stores for each row
  when ((old.name, old.area_label, old.city) is distinct from (new.name, new.area_label, new.city))
  execute function store_facts_changed();

create function kill_old_drafts() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'chats' then
    update ai_drafts set status = 'stale', reason = 'FACTS_CHANGED' where chat_id = new.id and status = 'ready' and outcome is null;
  else
    update ai_drafts set status = 'stale', reason = 'FACTS_CHANGED' where store_id = new.id and status = 'ready' and outcome is null;
  end if;
  return new;
end $$;
create trigger chats_kill_drafts after update on chats for each row
  when (old.facts_rev <> new.facts_rev) execute function kill_old_drafts();
create trigger stores_kill_drafts after update on stores for each row
  when (old.facts_rev <> new.facts_rev) execute function kill_old_drafts();

create function announce_draft() returns trigger language plpgsql as $$
begin
  if new.status = 'waiting' then perform pg_notify('draft', ''); end if;
  if new.chat_id is not null then perform pg_notify('chat', new.chat_id::text); end if;
  return new;
end $$;
create trigger ai_drafts_announce after insert or update of status, outcome on ai_drafts
  for each row execute function announce_draft();

-- Gives one draft to one worker. If that worker dies, its time runs out and another may take it, three times at most.
create function claim_draft(p_lease interval) returns table (id uuid, store_id uuid, chat_id uuid, attempts int)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update ai_drafts d set status = 'failed', reason = 'TOO_MANY_TRIES', finished_at = now()
   where d.status = 'working' and d.lease_until < now() and d.attempts >= 3;
  return query
    update ai_drafts d set status = 'working', attempts = d.attempts + 1, lease_until = now() + p_lease
     where d.id = (select n.id from ai_drafts n
                   where n.status = 'waiting' or (n.status = 'working' and n.lease_until < now())
                   order by n.created_at for update skip locked limit 1)
    returning d.id, d.store_id, d.chat_id, d.attempts;
end $$;

-- Asks for a draft in every chat where a buyer has waited 3 seconds and no draft fits the newest message.
-- One draft answers a burst of messages, and a draft killed by a changed fact is made again.
create function queue_auto_drafts() returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  insert into ai_drafts (store_id, chat_id)
  select c.store_id, c.id from chats c join stores s on s.id = c.store_id join messages m on m.chat_id = c.id and m.seq = c.last_seq
   where c.waiting_since is not null and s.auto_drafts and ai_on(s.id) and s.status = 'live' and m.created_at < now() - interval '3 seconds'
     and not exists (select from ai_drafts d where d.chat_id = c.id and (d.status in ('waiting','working')
           or (d.status = 'failed' and d.created_at > m.created_at) or (d.for_seq = c.last_seq and d.status <> 'stale')))
   order by c.waiting_since limit 200
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Deletes ended chats. Draft results are kept for the monthly score, with every word removed.
create function delete_old_chats() returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  -- Someone whose order is still open keeps their talk.
  update chats c set delete_after = now() + interval '14 days' where delete_after < now() and exists (select from orders o where o.person_id = c.person_id and o.state in ('pending_payment','confirmed','in_progress','ready'));
  update ai_drafts d set template = null, body = null, note = null, status = case when d.status = 'ready' then 'stale' else d.status end
    from chats c where c.id = d.chat_id and c.delete_after < now();
  delete from assistant_messages where created_at < now() - interval '30 days';
  delete from outbox where done_at < now() - interval '60 days';
  delete from chats where delete_after < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- Buyer links and webhooks arrive without a store. This finds it, and reveals nothing else.
-- The server then sets app.store_id and the normal store filter applies.
create function find_store(p_by text, p_key text) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select case p_by
    when 'order_token'   then (select store_id from orders where access_token_hash = p_key)
    when 'order_ref'     then (select store_id from orders where public_ref = p_key)
    when 'quote_token'   then (select store_id from quotes where token_hash = p_key)
    when 'chat_link'     then (select store_id from chat_links where token_hash = p_key and expires_at > now())
    when 'quote_ref'     then (select store_id from quotes where id::text = p_key)
    when 'payment'       then (select store_id from payments where id::text = p_key)
    when 'public_photo'  then (select store_id from media where id::text = p_key and purpose in ('offering','logo'))
    when 'channel'       then (select store_id from channel_accounts where channel || ':' || external_id = p_key)
    when 'whatsapp_business' then (select store_id from channel_accounts where business_id = p_key)
    when 'merchant'      then (select store_id from payment_connections where merchant_id = p_key)
  end
$$;

-- The only two ways to read a home address.
create function pickup_address_for_buyer(p_token_hash text)
returns table (address text, map_url text, gate_note text)
language sql security definer set search_path = public, pg_temp as $$
  select l.address, l.map_url, l.gate_note
  from orders o join store_private_locations l on l.store_id = o.store_id
  where (o.access_token_hash = p_token_hash
      or o.quote_id = (select id from quotes where token_hash = p_token_hash)
      or exists (select from chat_links k join chats c on c.id = k.chat_id where k.token_hash = p_token_hash and k.expires_at > now() and (o.id in (c.order_id, k.order_id) or o.quote_id = k.quote_id)))
    and o.paid_paise > 0
    and o.fulfilment in ('pickup','buyer_cab','at_studio')
    and o.state in ('confirmed','in_progress','ready')
$$;

create function address_for_member(p_store uuid, p_user uuid)
returns table (address text, map_url text, gate_note text)
language sql security definer set search_path = public, pg_temp as $$
  select l.address, l.map_url, l.gate_note
  from store_private_locations l join store_members m on m.store_id = l.store_id
  where l.store_id = p_store and m.user_id = p_user
$$;
-- ───────── timers: the worker calls these. Each is safe to run twice ─────────
create function release_all_holds() returns int
language sql security definer set search_path = public, pg_temp as $$
  select coalesce(sum(release_expired_holds(s.store_id)), 0)::int from (select distinct store_id from reservations where state = 'held' and expires_at < now()) s
$$;

-- An order whose date was given back is over, unless the buyer says they paid by direct UPI.
create function expire_unpaid_orders() returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  update orders o set state = 'expired' where state = 'pending_payment' and created_at < now() - interval '1 minute'
     and not exists (select from reservations r where r.order_id = o.id and r.state <> 'released')
     and not exists (select from payments p where p.order_id = o.id and p.status = 'claimed');
  get diagnostics n = row_count;
  return n;
end $$;

create function run_timers() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare ended int; reminded int; collect int; done int;
begin
  update quotes set status = 'expired' where status = 'sent' and expires_at < now();
  get diagnostics ended = row_count;
  with due as (update quotes set reminded_at = now() where status = 'sent' and reminded_at is null and expires_at < now() + interval '24 hours' returning id, store_id)
  select count(*) into reminded from (select tell(store_id, 'quote.ending', 'ending:' || id, p_quote => id) from due) x;
  -- Ready but not collected: a reminder on days 1, 3 and 7.
  select count(*) into collect from (select tell(o.store_id, 'order.waiting', format('collect:%s:%s', o.id, d), p_order => o.id)
    from orders o, unnest(array[1, 3, 7]) d where o.state = 'ready' and now() - o.state_at between make_interval(days => d) and make_interval(days => d + 1)
      and not exists (select from outbox where dedupe_key = format('collect:%s:%s', o.id, d))) x;
  -- Direct UPI: the buyer says paid, and the seller has not checked their bank.
  perform tell(p.store_id, 'seller.claim', format('claim:%s:%s', p.id, h), p_order => p.order_id)
    from payments p, unnest(array[1, 4, 24]) h where p.status = 'claimed' and p.created_at < now() - make_interval(mins => h * 30);
  update orders set state = 'completed' where state = 'handed_over' and state_at < now() - interval '24 hours';
  get diagnostics done = row_count;
  return jsonb_strip_nulls(jsonb_build_object('quotes_ended', nullif(ended, 0), 'quotes_reminded', nullif(reminded, 0), 'collect_reminders', nullif(collect, 0), 'orders_completed', nullif(done, 0)));
end $$;

-- Payments the bank should be asked about, in case its message never arrived: every minute at first, then hourly for a day.
-- Paid ones too, because someone may pay the same bill twice.
create function payments_to_ask() returns table (store_id uuid, payment_id uuid)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.store_id, p.id from payments p where p.status in ('created','failed','captured') and p.provider_order_id = p.id::text
    and (p.created_at between now() - interval '30 minutes' and now() - interval '1 minute'
      or (p.created_at > now() - interval '25 hours' and extract(minute from now()) = 0))
$$;

-- Returns the files the worker must delete from storage.
create function delete_old_data() returns setof text
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from sessions where expires_at < now();
  delete from phone_codes where expires_at < now();
  delete from webhook_events where received_at < now() - interval '60 days';
  delete from tasks where done_at < now() - interval '90 days';
  delete from ux_events where at < now() - interval '90 days';
  delete from comments where created_at < now() - interval '30 days';
  delete from channel_people p where customer_id is null and created_at < now() - interval '1 day' and not exists (select from chats where person_id = p.id)
     and not exists (select from comments where person_id = p.id) and not exists (select from quotes where person_id = p.id) and not exists (select from orders where person_id = p.id);
  -- Photos from chats go with the chat, unless a price request uses them.
  update media m set delete_after = now() - interval '1 second' where purpose = 'chat' and delete_after is null and created_at < now() - interval '1 day'
     and not exists (select from messages where m.id = any(photo_ids)) and not exists (select from quotes where brief->'photos' ? m.id::text);
  update orders set ship_to = '{}' where ship_to <> '{}' and state in ('handed_over','completed','cancelled') and state_at < now() - interval '90 days';
  update customers c set name = null, email = null where (c.name is not null or c.email is not null) and c.created_at < now() - interval '30 days'
     and not exists (select from orders o where o.customer_id = c.id and (o.state not in ('expired','cancelled') or o.paid_paise > 0))
     and not exists (select from quotes q where q.customer_id = c.id and q.created_at > now() - interval '30 days');
  return query delete from media m where m.delete_after < now()
     and not exists (select from order_events e where e.media_id = m.id) and not exists (select from deliverables d where d.media_id = m.id) returning m.s3_key;
end $$;

-- How the screens feel to people. It has no store_id on purpose: nothing here can be tied to a shop or a person.
create table ux_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  event text not null check (event ~ '^[a-z_]{1,20}$'),
  screen text not null check (screen ~ '^[a-z_]{1,20}$'),
  place text not null check (place in ('instagram','facebook','whatsapp','installed','browser')),
  wide boolean not null,                                     -- a laptop or a tablet
  value int not null,
  detail text check (detail ~ '^[A-Z_]{2,40}(\.[A-Za-z.]{1,40})?$')
);
create index on ux_events (at);

-- How the written replies do in each kind of shop. Counts only, never a message or a shop's name.
create function ai_health(p_days int) returns table (type text, questions int, prepared int, "sentAsWritten" int, edited int, "leftForSeller" int, reported int)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.vertical, count(*)::int, count(*) filter (where d.status = 'ready' or d.outcome is not null)::int, count(*) filter (where d.outcome = 'sent')::int, count(*) filter (where d.outcome = 'edited')::int,
    count(*) filter (where d.status in ('needs_seller','blocked','failed'))::int, count(*) filter (where d.report is not null)::int
  from ai_drafts d join stores s on s.id = d.store_id where d.created_at > now() - make_interval(days => p_days) and d.status not in ('waiting','working','no_reply','stale') group by 1 order by 1
$$;

-- Stops or starts written replies for one shop, or for all when p_store is empty. Replies already written die, because the facts count as changed.
create function switch_replies(p_admin uuid, p_store uuid, p_off boolean, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_store is null then update controls set ai_off = p_off where ai_off <> p_off;
  else update stores set ai_off = p_off where id = p_store and ai_off <> p_off; end if;
  if not found then raise exception 'NOTHING_TO_DECIDE'; end if;
  update ai_drafts set status = 'stale', reason = 'AI_OFF' where status = 'waiting' and (p_store is null or store_id = p_store);
  update stores set facts_rev = facts_rev + 1 where p_store is null or id = p_store;
  insert into audit_log (actor_user_id, store_id, action, reason) values (p_admin, p_store, case when p_off then 'replies.stopped' else 'replies.started' end, p_reason);
end $$;

-- Replies a seller marked as wrong, with the question they answered. No names, phones or filled-in facts.
create function reported_replies() returns table ("at" timestamptz, shop text, type text, report text, reply text, question text, about text, model text)
language sql stable security definer set search_path = public, pg_temp as $$
  select d.created_at, s.handle, s.vertical, d.report, d.template,
    (select string_agg(m.body, E'\n' order by m.seq) from messages m where m.chat_id = d.chat_id and m.sender = 'buyer' and not m.is_deleted and m.seq <= d.for_seq
       and m.seq > coalesce((select max(seq) from messages where chat_id = d.chat_id and sender = 'seller' and seq < d.for_seq), 0)), d.note, d.model_id
  from ai_drafts d join stores s on s.id = d.store_id
  where d.report is not null and d.template is not null and d.created_at > now() - interval '30 days' order by d.created_at desc limit 100
$$;

-- Accounts whose key was not tried for a day.
create function keys_to_check() returns table (store_id uuid, account_id uuid)
language sql stable security definer set search_path = public, pg_temp as $$
  select a.store_id, a.id from channel_accounts a where a.status = 'on' and a.key_locked is not null and a.checked_at < now() - interval '1 day' order by a.checked_at limit 500
$$;

-- What you, the founder, must look at. References only, no names or phones.
create function needs_admin() returns table (kind text, store text, ref text, since timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select 'wants to go live', s.handle, s.id::text, a.created_at from creator_applications a join stores s on s.id = a.asked_store_id where a.status = 'pending'
  union all select 'refund ' || r.status, s.handle, o.public_ref, r.created_at from refunds r join payments p on p.id = r.payment_id join orders o on o.id = p.order_id join stores s on s.id = r.store_id
    where r.status in ('failed','on_hold','manual') and r.created_at < now() - case r.status when 'failed' then interval '0' else interval '5 days' end
  union all select 'pickup code locked', s.handle, o.public_ref, o.state_at from orders o join stores s on s.id = o.store_id where o.pin_attempts >= 5 and o.state = 'ready'
  union all select 'buyer says paid, seller silent', s.handle, o.public_ref, p.created_at from payments p join orders o on o.id = p.order_id join stores s on s.id = p.store_id where p.status = 'claimed' and p.created_at < now() - interval '24 hours'
  union all select 'message failed', s.handle, b.topic, b.done_at from outbox b left join stores s on s.id = b.store_id where b.outcome in ('FAILED','UNKNOWN') and b.done_at > now() - interval '7 days'
  union all select 'message not read by us', s.handle, e.outcome, e.received_at from webhook_events e left join stores s on s.id = e.store_id where e.outcome like 'FAILED%' and e.received_at > now() - interval '7 days'
  union all select 'connection ended', s.handle, a.channel, a.checked_at from channel_accounts a join stores s on s.id = a.store_id where a.status = 'reconnect'
  union all select 'payment does not match', s.handle, l.data->>'ref', l.created_at from audit_log l left join stores s on s.id = l.store_id where l.action = 'payment.mismatch' and l.created_at > now() - interval '30 days'
  order by 4 limit 200
$$;

-- One WhatsApp number serves every shop, so STOP counts for all of them.
create function whatsapp_stop(p_phone text) returns void language sql security definer set search_path = public, pg_temp as $$
  update customers set whatsapp_stopped_at = now() where phone = p_phone and whatsapp_stopped_at is null;
  update users set alerts_off = true where phone = p_phone;
$$;
create function whatsapp_status(p_id text, p_status text) returns void language sql security definer set search_path = public, pg_temp as $$
  update whatsapp_messages set status = p_status where provider_id = p_id and p_status in ('delivered','read','failed')
    and array_position(array['queued','sent','failed','delivered','read'], status) < array_position(array['queued','sent','failed','delivered','read'], p_status);
$$;
revoke execute on function whatsapp_stop(text), whatsapp_status(text, text), find_store(text, text), pickup_address_for_buyer(text), address_for_member(uuid, uuid),
  claim_draft(interval), queue_auto_drafts(), delete_old_chats(), release_all_holds(), expire_unpaid_orders(), run_timers(), payments_to_ask(), delete_old_data(), keys_to_check(), needs_admin(), ai_health(int), switch_replies(uuid, uuid, boolean, text), reported_replies(), unsend_message(uuid, uuid) from public;

-- ═════════ Store isolation: a request can touch only the store set in app.store_id ═════════
grant usage on schema public to app_user;
grant select, insert, update on all tables in schema public to app_user;
grant delete on tasks, offerings, offering_variants, drops, store_members, store_answers, sessions, phone_codes to app_user;
grant usage on all sequences in schema public to app_user;
grant execute on all functions in schema public to app_user;
revoke select on store_private_locations from app_user;
grant select (store_id) on store_private_locations to app_user;
revoke update, delete on audit_log, order_events, messages from app_user;
revoke insert, update on ai_models from app_user;            -- only you change which model is in use

do $$
declare t text;
begin
  for t in select c.table_name from information_schema.columns c
           join information_schema.tables x using (table_schema, table_name)
           where c.table_schema = 'public' and c.column_name = 'store_id' and x.table_type = 'BASE TABLE'
             and c.table_name not in ('webhook_events','outbox','audit_log','store_members')
  loop
    execute format('alter table %I enable row level security', t);
    execute format($p$create policy one_store on %I to app_user
      using (store_id = nullif(current_setting('app.store_id', true), '')::uuid)
      with check (store_id = nullif(current_setting('app.store_id', true), '')::uuid)$p$, t);
  end loop;
end $$;
