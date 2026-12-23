-- Proves the money, stock and privacy rules in schema.sql. Changes nothing: everything is rolled back.
-- Run on an empty test database:  psql -v ON_ERROR_STOP=1 -f schema.sql -f schema.check.sql
begin;

create function pg_temp.must_fail(p_sql text, p_expect text) returns void language plpgsql as $$
begin
  begin execute p_sql;
  exception when others then
    if sqlerrm not like '%' || p_expect || '%' then
      raise exception 'WRONG ERROR for [%]: %', p_sql, sqlerrm; end if;
    return;
  end;
  raise exception 'SHOULD HAVE FAILED: %', p_sql;
end $$;

insert into users (id, email) values ('00000000-0000-0000-0000-0000000000a1','a@example.test'),
                                     ('00000000-0000-0000-0000-0000000000a2','b@example.test');
insert into stores (id, handle, name, vertical, city, area_label) values
  ('00000000-0000-0000-0000-000000000001','cakes','Cakes','bakery','Hyderabad','Jubilee Hills'),
  ('00000000-0000-0000-0000-000000000002','glow','Glow','salon','Bengaluru','Indiranagar');
insert into store_members values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000a1','owner');
insert into store_private_locations values ('00000000-0000-0000-0000-000000000001','Flat 402, Test Towers');
insert into customers (id, store_id, phone) values
  ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-000000000001','+919000000001'),
  ('00000000-0000-0000-0000-0000000000c2','00000000-0000-0000-0000-000000000002','+919000000001');
insert into capacity_buckets (id, store_id, kind, starts_on, cap) values
  ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-000000000001','day',current_date + 3, 1);

create function pg_temp.new_order(p_n int, p_store int, p_total bigint, p_advance bigint) returns uuid
language sql as $$
  insert into orders (id, public_ref, store_id, customer_id, checkout_key, access_token_hash, fulfilment,
                      due_at, total_paise, advance_paise, cancel_cutoff_at)
  values (('10000000-0000-0000-0000-' || lpad(p_n::text, 12, '0'))::uuid, 'T' || p_n,
          ('00000000-0000-0000-0000-00000000000' || p_store)::uuid,
          ('00000000-0000-0000-0000-0000000000c' || p_store)::uuid,
          'k' || p_n, 'tok' || p_n, 'pickup', now() + interval '3 days', p_total, p_advance, now() + interval '2 days')
  returning id
$$;
create function pg_temp.pay(p_order uuid, p_amount bigint, p_purpose text, p_ref text) returns text
language plpgsql as $$
declare pid uuid;
begin
  insert into payments (store_id, order_id, purpose, amount_paise)
  select store_id, id, p_purpose, p_amount from orders where id = p_order returning id into pid;
  return record_capture(pid, p_ref);
end $$;

do $$
declare
  s uuid := '00000000-0000-0000-0000-000000000001'; g uuid := '00000000-0000-0000-0000-000000000002';
  b uuid := '00000000-0000-0000-0000-0000000000b1'; chair uuid := gen_random_uuid();
  o1 uuid; o2 uuid; o3 uuid; o4 uuid; pid uuid; t timestamptz := date_trunc('hour', now()) + interval '2 days';
begin
  -- 1. The last place goes to one buyer only.
  o1 := pg_temp.new_order(1, 1, 200000, 100000);
  o2 := pg_temp.new_order(2, 1, 200000, 100000);
  perform hold_bucket(s, o1, b, 1, interval '5 minutes');
  perform pg_temp.must_fail(format('select hold_bucket(%L,%L,%L,1,interval ''5 min'')', s, o2, b), 'CAPACITY_FULL');

  -- 2. An address is hidden until money arrives, then visible to that order only.
  assert not exists (select from pickup_address_for_buyer('tok1')), 'address leaked before payment';

  -- 3. The hold lapses, another buyer takes and pays for the place, then the first payment lands late.
  update reservations set expires_at = now() - interval '1 second' where order_id = o1;
  perform hold_bucket(s, o2, b, 1, interval '5 minutes');
  assert pg_temp.pay(o2, 100000, 'advance', 'pay_2') = 'applied', 'normal payment';
  assert pg_temp.pay(o1, 100000, 'advance', 'pay_1') = 'refund_queued', 'late payment must be refunded';
  assert (select state from orders where id = o1) = 'cancelled', 'late order must be cancelled';
  assert (select reserved from capacity_buckets where id = b) = 1, 'oversold';
  assert (select address from pickup_address_for_buyer('tok2')) = 'Flat 402, Test Towers', 'paid buyer sees address';
  assert not exists (select from pickup_address_for_buyer('tok1')), 'refunded buyer must not see address';

  -- 4. The same webhook twice counts once.
  select id into pid from payments where provider_payment_id = 'pay_2';
  assert record_capture(pid, 'pay_2') = 'duplicate', 'duplicate webhook';
  assert (select paid_paise from orders where id = o2) = 100000, 'double counted';

  -- 5. Nothing is handed over until the balance is paid. Extra money is refunded.
  update orders set state = 'ready' where id = o2;
  perform pg_temp.must_fail(format('update orders set state = ''handed_over'' where id = %L', o2), 'no_handover_before_full_payment');
  assert pg_temp.pay(o2, 100000, 'balance', 'pay_3') = 'applied', 'balance';
  assert pg_temp.pay(o2, 100000, 'balance', 'pay_4') = 'refund_queued', 'overpayment must be refunded';
  update orders set state = 'handed_over' where id = o2;
  assert not exists (select from pickup_address_for_buyer('tok2')), 'address must close after handover';
  perform pg_temp.must_fail(format('update orders set state = ''confirmed'' where id = %L', o2), 'BAD_ORDER_STEP');

  -- 6. Late payment while the place is still free: the order is saved, not refunded.
  update capacity_buckets set cap = 2 where id = b;
  o3 := pg_temp.new_order(3, 1, 50000, 50000);
  perform hold_bucket(s, o3, b, 1, interval '5 minutes');
  update reservations set expires_at = now() - interval '1 second' where order_id = o3;
  assert release_expired_holds(s) = 1, 'expired hold released';
  assert pg_temp.pay(o3, 50000, 'advance', 'pay_5') = 'applied', 'late but place free';
  assert (select reserved from capacity_buckets where id = b) = 2, 'place retaken';
  perform cancel_order(o3, 'buyer');
  assert (select reserved from capacity_buckets where id = b) = 1, 'cancel gives the place back';

  -- 7. Time slots cannot overlap, buffer included. Back to back is fine.
  o1 := pg_temp.new_order(4, 2, 50000, 50000); o4 := pg_temp.new_order(5, 2, 50000, 50000);
  perform hold_slot(g, o1, chair, tstzrange(t, t + interval '75 min'), interval '5 min');
  perform pg_temp.must_fail(format('select hold_slot(%L,%L,%L,tstzrange(%L,%L),interval ''5 min'')',
          g, o4, chair, t + interval '60 min', t + interval '120 min'), 'CAPACITY_FULL');
  perform hold_slot(g, o4, chair, tstzrange(t + interval '75 min', t + interval '120 min'), interval '5 min');

  -- 8. A bakery cannot go live without an FSSAI number, and only a bakery may have one. Every live store needs a contact.
  update stores set whatsapp_number = '+919000000009' where id = s;
  perform pg_temp.must_fail(format('update stores set status = ''live'' where id = %L', s), 'stores_check');
  perform pg_temp.must_fail(format('update stores set fssai_number = ''12345678901234'' where id = %L', g), 'stores_check');

  perform pg_temp.must_fail(format('update stores set status = ''live'' where id = %L', g), 'live_needs_contact');
  insert into payment_connections (store_id, mode, merchant_id) values (g, 'cashfree', 'm_glow');
  assert find_store('merchant','m_glow') = g, 'payment message must find its store';

  -- 9. A sent quote cannot change. History cannot be rewritten.
  insert into quotes (id, store_id, customer_id, status, brief, wanted_on, terms, total_paise, advance_paise, token_hash, expires_at)
  values ('20000000-0000-0000-0000-000000000001', s, '00000000-0000-0000-0000-0000000000c1', 'sent', '{}', current_date, '{}', 5, 5, 'q', now());
  perform pg_temp.must_fail('update quotes set total_paise = 9', 'QUOTE_FROZEN');
  perform pg_temp.must_fail('delete from order_events', 'APPEND_ONLY');
  perform pg_temp.must_fail(format('update orders set fulfilment = ''courier'' where id = %L', o4), 'courier_needs_address');
end $$;

-- 10. As the app's own login: one store cannot see another, and addresses cannot be read directly.
set local role app_user;
select set_config('app.store_id', '', true);
do $$ begin 
  assert (select count(*) from orders) = 0, 'no store set must mean no rows';
  assert find_store('order_token','tok4') = '00000000-0000-0000-0000-000000000002', 'buyer link must find its store';
  assert find_store('order_token','wrong') is null, 'wrong link must find nothing';
end $$;
select set_config('app.store_id', '00000000-0000-0000-0000-000000000002', true);
do $$ begin
  assert (select count(*) from orders) = 2, 'own orders visible';
  assert not exists (select from orders where store_id = '00000000-0000-0000-0000-000000000001'), 'store leak';
  assert (select count(*) from address_for_member('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000a2')) = 0, 'stranger read address';
  perform pg_temp.must_fail('select * from store_private_locations', 'permission denied');
end $$;
reset role;

rollback;
\echo 'ALL RULES HOLD'
