-- TheZeroApp: database for v1 (PostgreSQL 16+). Explained in 04-low-level-design.md.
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
  created_at timestamptz not null default now()
);

create table creator_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  vertical text not null check (vertical in ('bakery','boutique','salon','services')),
  social_url text not null,
  city text not null,
  orders_per_month int,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references users(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── studio ─────────
create table stores (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,30}$'),
  name text not null,
  vertical text not null check (vertical in ('bakery','boutique','salon','services')),
  status text not null default 'draft' check (status in ('draft','live','paused','suspended')),
  plan text not null default 'free' check (plan in ('free','pro','ultra')),
  city text not null,
  area_label text not null,                                  -- "Jubilee Hills". Never a street.
  lead_time_hours int not null default 24 check (lead_time_hours >= 0),
  cancel_cutoff_hours int not null default 24 check (cancel_cutoff_hours >= 0),
  advance_percent int not null default 100 check (advance_percent between 20 and 100),
  whatsapp_number text check (whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  fssai_number text check (fssai_number ~ '^[0-9]{14}$'),
  theme jsonb not null default '{}',
  created_at timestamptz not null default now(),
  check (vertical <> 'bakery' or status <> 'live' or fssai_number is not null),
  check (vertical = 'bakery' or fssai_number is null),
  constraint live_needs_contact check (status <> 'live' or whatsapp_number is not null)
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
  purpose text not null check (purpose in ('offering','brief','proof','deliverable','logo')),
  s3_key text not null unique,
  is_private boolean not null default true,
  sha256 text,
  status text not null default 'uploading' check (status in ('uploading','ready','rejected')),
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
-- One row per thing that can run out: a day (bakery, boutique), a month (services), or a drop.
create table capacity_buckets (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id),
  kind text not null check (kind in ('day','month','drop')),
  starts_on date not null,
  drop_id uuid references drops(id),
  cap int not null check (cap >= 0),
  reserved int not null default 0 check (reserved >= 0),
  blocked boolean not null default false,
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
  created_at timestamptz not null default now(),
  unique (store_id, phone),
  unique (store_id, id)
);

-- ───────── quotes ─────────
create table quotes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  customer_id uuid not null,
  status text not null default 'requested'
    check (status in ('requested','sent','accepted','declined','expired')),
  brief jsonb not null,
  wanted_on date not null,
  terms jsonb,                                               -- frozen when sent
  total_paise bigint check (total_paise > 0),
  advance_paise bigint check (advance_paise > 0),
  token_hash text unique,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id),
  check (advance_paise <= total_paise),
  check (status in ('requested','declined') or
         (terms is not null and total_paise is not null and advance_paise is not null
          and token_hash is not null and expires_at is not null))
);

-- ───────── orders ─────────
create table orders (
  id uuid primary key default gen_random_uuid(),
  public_ref text not null unique,                           -- "TZ-8K4M2Q", shown to people
  store_id uuid not null,
  customer_id uuid not null,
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
  cancel_reason text,
  cancel_cutoff_at timestamptz not null,                     -- frozen at purchase
  pin_attempts int not null default 0 check (pin_attempts <= 5),
  notes text,
  created_at timestamptz not null default now(),
  foreign key (store_id, customer_id) references customers(store_id, id),
  unique (store_id, id),
  constraint courier_needs_address check (fulfilment <> 'courier' or ship_to is not null),
  check (advance_paise <= total_paise),
  check (paid_paise + cash_paise <= total_paise),
  constraint no_handover_before_full_payment
    check (state not in ('handed_over','completed') or paid_paise + cash_paise = total_paise)
);
create index orders_studio_idx on orders (store_id, due_at) where state in ('confirmed','in_progress','ready');

create table order_items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  variant_id uuid references offering_variants(id),
  title text not null,                                       -- copied, so later menu edits change nothing
  unit_price_paise bigint not null check (unit_price_paise > 0),
  quantity int not null check (quantity > 0),
  personalisation jsonb not null default '{}',
  foreign key (store_id, order_id) references orders(store_id, id)
);
create index order_items_order_idx on order_items (order_id);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  order_id uuid not null,
  bucket_id uuid references capacity_buckets(id),
  quantity int not null default 1 check (quantity > 0),
  resource_id uuid,                                          -- chair or person, salon and calls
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
  provider_order_id text unique,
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
  payment_id uuid not null references payments(id),
  amount_paise bigint not null check (amount_paise > 0),
  reason text not null,
  status text not null default 'queued'
    check (status in ('queued','sent','on_hold','processed','failed','manual')),
  provider_refund_id text unique,
  created_at timestamptz not null default now()
);

create table webhook_events (
  provider text not null,
  event_id text not null,
  store_id uuid references stores(id),
  payload jsonb not null,
  processed_at timestamptz,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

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
  media_id uuid not null references media(id),
  is_preview boolean not null,                               -- previews before payment, originals after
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
  metric text not null check (metric in ('orders','quotes','whatsapp')),
  used int not null default 0 check (used >= 0),
  primary key (store_id, period, metric)
);

-- ───────── notify, jobs, audit ─────────
create table outbox (
  id bigint generated always as identity primary key,
  store_id uuid references stores(id),
  topic text not null,
  payload jsonb not null,
  dedupe_key text unique,
  run_at timestamptz not null default now(),
  attempts int not null default 0,
  done_at timestamptz,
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
  return new;
end $$;
create trigger orders_state_guard before update of state on orders
  for each row execute function guard_order_state();

create function freeze_sent_quote() returns trigger language plpgsql as $$
begin
  if old.status <> 'requested' and
     (new.terms, new.total_paise, new.advance_paise) is distinct from
     (old.terms, old.total_paise, old.advance_paise) then
    raise exception 'QUOTE_FROZEN';
  end if;
  return new;
end $$;
create trigger quotes_freeze before update on quotes for each row execute function freeze_sent_quote();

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

-- Makes an order's holds permanent. If they had already lapsed, tries to take the places again.
create function confirm_reservations(p_order uuid) returns boolean language plpgsql as $$
declare r reservations;
begin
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
     or (o.state in ('pending_payment','expired') and not confirm_reservations(o.id)) then
    insert into refunds (store_id, payment_id, amount_paise, reason)
    values (o.store_id, p.id, p.amount_paise,
            case when o.state in ('pending_payment','expired') then 'paid_after_full' else 'not_needed' end);
    if o.state in ('pending_payment','expired') then
      update orders set state = 'cancelled', cancel_reason = 'paid_after_full' where id = o.id;
    end if;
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
  insert into outbox (store_id, topic, payload, dedupe_key)
  values (o.store_id, 'payment.captured', jsonb_build_object('order_id', o.id, 'purpose', p.purpose), 'paid:' || p.id);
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

-- Buyer links and webhooks arrive without a store. This finds it, and reveals nothing else.
-- The server then sets app.store_id and the normal store filter applies.
create function find_store(p_by text, p_key text) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select case p_by
    when 'order_token'   then (select store_id from orders where access_token_hash = p_key)
    when 'order_ref'     then (select store_id from orders where public_ref = p_key)
    when 'quote_token'   then (select store_id from quotes where token_hash = p_key)
    when 'merchant'      then (select store_id from payment_connections where merchant_id = p_key)
  end
$$;

-- The only two ways to read a home address.
create function pickup_address_for_buyer(p_token_hash text)
returns table (address text, map_url text, gate_note text)
language sql security definer set search_path = public, pg_temp as $$
  select l.address, l.map_url, l.gate_note
  from orders o join store_private_locations l on l.store_id = o.store_id
  where o.access_token_hash = p_token_hash and o.paid_paise > 0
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
revoke execute on function find_store(text, text), pickup_address_for_buyer(text), address_for_member(uuid, uuid) from public;

-- ═════════ Store isolation: a request can touch only the store set in app.store_id ═════════
grant usage on schema public to app_user;
grant select, insert, update on all tables in schema public to app_user;
grant delete on offerings, offering_variants, drops, store_members to app_user;
grant usage on all sequences in schema public to app_user;
grant execute on all functions in schema public to app_user;
revoke select on store_private_locations from app_user;
revoke update, delete on audit_log, order_events from app_user;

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
