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
insert into stores (id, handle, name, vertical, city, area_label, needs_fssai) values
  ('00000000-0000-0000-0000-000000000001','cakes','Cakes','bakery','Hyderabad','Jubilee Hills', true),
  ('00000000-0000-0000-0000-000000000002','glow','Glow','salon','Bengaluru','Indiranagar', false);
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
  insert into resources (id, store_id, name) values (chair, g, 'Chair 1');
  perform hold_slot(g, o1, chair, tstzrange(t, t + interval '75 min'), interval '5 min');
  perform pg_temp.must_fail(format('select hold_slot(%L,%L,%L,tstzrange(%L,%L),interval ''5 min'')',
          g, o4, chair, t + interval '60 min', t + interval '120 min'), 'CAPACITY_FULL');
  perform hold_slot(g, o4, chair, tstzrange(t + interval '75 min', t + interval '120 min'), interval '5 min');

  -- 8. A food shop cannot go live without an FSSAI number, and only a food shop may have one. Every live store needs a contact.
  perform pg_temp.must_fail(format('update stores set status = ''live'' where id = %L', g), 'live_needs_approval');
  update stores set approved_at = now();
  update stores set whatsapp_number = '+919000000009' where id = s;
  perform pg_temp.must_fail(format('update stores set status = ''live'' where id = %L', s), 'live_food_needs_fssai');
  perform pg_temp.must_fail(format('update stores set fssai_number = ''12345678901234'' where id = %L', g), 'stores_check');

  perform pg_temp.must_fail(format('update stores set status = ''live'' where id = %L', g), 'live_needs_contact');
  insert into payment_connections (store_id, mode, merchant_id) values (g, 'cashfree', 'm_glow');
  assert find_store('merchant','m_glow') = g, 'payment message must find its store';

  -- A wrongly typed number never gets an order link.
  perform pg_temp.must_fail('update customers set whatsapp_allowed_at = now()', 'whatsapp_needs_proven_phone');

  -- 9. A sent quote cannot change. History cannot be rewritten.
  insert into quotes (id, store_id, customer_id, status, brief, wanted_on, terms, total_paise, advance_paise, token_hash, expires_at)
  values ('20000000-0000-0000-0000-000000000001', s, '00000000-0000-0000-0000-0000000000c1', 'sent', '{}', current_date, '{}', 5, 5, 'q', now());
  perform pg_temp.must_fail('update quotes set total_paise = 9', 'QUOTE_FROZEN');
  perform pg_temp.must_fail('delete from order_events', 'APPEND_ONLY');
  perform pg_temp.must_fail(format('update orders set fulfilment = ''courier'' where id = %L', o4), 'courier_needs_address');
end $$;

-- 11 to 17: boutique rules, chat and AI drafts.
do $$
declare
  s uuid := '00000000-0000-0000-0000-000000000001'; cust uuid := '00000000-0000-0000-0000-0000000000c1';
  o uuid; q uuid; c uuid; pc uuid; d uuid; m messages; k uuid := gen_random_uuid();
begin
  -- 11. Cutting cannot start before measurements are confirmed and the buyer's fabric is here.
  o := pg_temp.new_order(20, 1, 1450000, 725000);
  update orders set needs_measurements = true, needs_fabric = true, refund_rule = 'until_cutting' where id = o;
  update orders set state = 'confirmed' where id = o;
  perform pg_temp.must_fail(format('update orders set state = ''in_progress'' where id = %L', o), 'MEASUREMENTS_NOT_CONFIRMED');
  perform pg_temp.must_fail(format('update orders set state = ''ready'' where id = %L', o), 'MEASUREMENTS_NOT_CONFIRMED');
  perform pg_temp.must_fail(format('insert into measurements (order_id, store_id, source, confirmed_at) values (%L, %L, ''typed'', now())', o, s), 'confirmed_needs_sizes');
  insert into measurements (order_id, store_id, source, sizes, confirmed_at) values (o, s, 'typed', '{"bust":36}', now());
  perform pg_temp.must_fail(format('update orders set state = ''in_progress'' where id = %L', o), 'FABRIC_NOT_RECEIVED');
  update orders set fabric_received_at = now() where id = o;
  update orders set state = 'in_progress' where id = o;

  -- 12. A price changes only after the buyer says yes.
  perform pg_temp.must_fail(format('update orders set total_paise = 1600000 where id = %L', o), 'PRICE_NEEDS_BUYER_YES');
  insert into price_changes (store_id, order_id, new_total_paise, reason) values (s, o, 1600000, 'extra zari') returning id into pc;
  perform decide_price_change(pc, true);
  assert (select total_paise from orders where id = o) = 1600000, 'accepted price must apply';
  perform pg_temp.must_fail(format('select decide_price_change(%L, false)', pc), 'PRICE_CHANGE_CLOSED');

  -- 13. The simpler version must be complete and cheaper, and accepting needs a choice.
  insert into quotes (store_id, customer_id, brief, wanted_on) values (s, cust, '{}', current_date + 20) returning id into q;
  perform pg_temp.must_fail(format('update quotes set simple_total_paise = 5 where id = %L', q), 'simple_version_complete');
  update quotes set status = 'sent', terms = '{}', total_paise = 900, advance_paise = 450, simple_terms = '{}',
         simple_total_paise = 600, simple_advance_paise = 300, token_hash = 'q20', expires_at = now() + interval '48 hours' where id = q;
  perform pg_temp.must_fail(format('update quotes set simple_total_paise = 500 where id = %L', q), 'QUOTE_FROZEN');
  perform pg_temp.must_fail(format('update quotes set status = ''accepted'' where id = %L', q), 'accepted_needs_choice');

  -- 14. One chat follows quote and order. A repeated message is saved once.
  select id into c from chats where quote_id = q;
  assert c is not null, 'a quote request must open a chat';
  perform post_message(c, 'buyer', k, 'blouse ready aa?');
  m := post_message(c, 'buyer', k, 'blouse ready aa?');
  assert m.seq = 1 and (select last_seq from chats where id = c) = 1, 'repeat must be saved once';
  perform pg_temp.must_fail(format('insert into messages values (%L, 2, %L, ''ai'', gen_random_uuid(), ''hi'')', c, s), 'messages_sender_check');

  -- 15. A new message kills an unsent draft, and an old draft cannot be sent.
  insert into ai_drafts (store_id, chat_id) values (s, c) returning id into d;
  perform pg_temp.must_fail(format('insert into ai_drafts (store_id, chat_id) values (%L, %L)', s, c), 'one_open_draft');
  assert (select a.id from claim_draft('1 minute') a) = d, 'worker must get the draft';
  assert not exists (select from claim_draft('1 minute')), 'one draft, one worker';
  update ai_drafts set lease_until = now() - interval '1 second' where id = d;
  assert (select a.attempts from claim_draft('1 minute') a) = 2, 'a dead worker''s draft must be taken again';
  update ai_drafts set status = 'ready', body = 'x', template = 'x', for_seq = 1 where id = d;
  perform post_message(c, 'buyer', gen_random_uuid(), 'hello?');
  assert (select status from ai_drafts where id = d) = 'stale', 'draft must be thrown away';
  perform pg_temp.must_fail(format('select post_message(%L, ''seller'', gen_random_uuid(), ''x'', %L)', c, d), 'DRAFT_OUT_OF_DATE');

  -- 16. An ended chat goes after 14 days. The score stays, the words do not.
  update quotes set status = 'expired' where id = q;
  assert (select delete_after from chats where id = c) > now() + interval '13 days', 'deletion date must be set';
  perform delete_old_chats();
  assert exists (select from chats where id = c), 'deleted too early';
  update chats set delete_after = now() - interval '1 second' where id = c;
  perform delete_old_chats();
  assert not exists (select from messages where chat_id = c), 'messages must be gone';
  assert (select body is null and chat_id is null from ai_drafts where id = d), 'draft words must be gone';

  -- 17. A changed fact kills every unsent draft built on it, wherever the change came from.
  o := pg_temp.new_order(21, 1, 1000000, 500000);
  select id into c from chats where order_id = o;
  perform post_message(c, 'buyer', gen_random_uuid(), 'balance?');
  for i in 1..5 loop
    insert into ai_drafts (store_id, chat_id, status, body, for_seq, finished_at, facts_rev)
    select s, c, 'ready', 'x', 1, now(), c1.facts_rev + s1.facts_rev from chats c1, stores s1 where c1.id = c and s1.id = s returning id into d;
    case i when 1 then perform pg_temp.pay(o, 500000, 'advance', 'pay_21');
           when 2 then update orders set due_at = due_at + interval '1 day' where id = o;
           when 3 then insert into store_answers values (s, 'timings', '11 to 8');
           when 4 then update store_answers set body = '10 to 6' where store_id = s;
           when 5 then delete from store_answers where store_id = s;
    end case;
    assert (select status = 'stale' and reason = 'FACTS_CHANGED' from ai_drafts where id = d), format('change %s left an old draft', i);
    perform pg_temp.must_fail(format('select post_message(%L, ''seller'', gen_random_uuid(), ''x'', %L)', c, d), 'DRAFT_OUT_OF_DATE');
  end loop;
  insert into ai_drafts (store_id, chat_id, status, body, for_seq, finished_at, facts_rev)
  select s, c, 'ready', 'x', 1, now() - interval '31 minutes', c1.facts_rev + s1.facts_rev from chats c1, stores s1 where c1.id = c and s1.id = s returning id into d;
  perform pg_temp.must_fail(format('select post_message(%L, ''seller'', gen_random_uuid(), ''x'', %L)', c, d), 'DRAFT_OUT_OF_DATE');
  update orders set notes = 'private note' where id = o;
  assert (select status from ai_drafts where id = d) = 'ready', 'an unrelated change must not kill a draft';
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
  assert not exists (select from chats where store_id <> '00000000-0000-0000-0000-000000000002'), 'chat leak';
  perform pg_temp.must_fail('update messages set body = ''x''', 'permission denied');
  perform pg_temp.must_fail('update ai_models set in_use = false', 'permission denied');
  assert (select count(*) from orders) = 2, 'own orders visible';
  assert not exists (select from orders where store_id = '00000000-0000-0000-0000-000000000001'), 'store leak';
  assert (select count(*) from address_for_member('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000a2')) = 0, 'stranger read address';
  perform pg_temp.must_fail('select * from store_private_locations', 'permission denied');
end $$;
reset role;

rollback;
\echo 'ALL RULES HOLD'
