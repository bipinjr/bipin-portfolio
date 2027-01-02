-- Checks for schema.sql. Run on a throwaway local database, or on a hosted one inside a transaction that is rolled back
-- (the only lines that need psql start with a backslash):
--   createdb portal_test && psql -v ON_ERROR_STOP=1 -d portal_test -f schema.sql -f schema.test.sql
-- Both clients are made up, and their numbers cannot exist (Indian mobiles start with 6 to 9).
\set QUIET on
\pset format unaligned
\pset tuples_only on
set client_min_messages = notice;

create function pg_temp.ok(pass boolean, what text) returns void language plpgsql as $$
begin
  if pass is not true then raise exception 'FAILED: %', what; end if;
  raise notice 'ok  %', what;
end $$;
create function pg_temp.refused(q text, what text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    raise notice 'ok  % (%)', what, sqlerrm; return;
  end;
  raise exception 'FAILED, was allowed: %', what;
end $$;

insert into portal.clients (id, name, notes) values
  ('a0000000-0000-0000-0000-000000000001', 'Marigold Tailors', 'private note A'),
  ('b0000000-0000-0000-0000-000000000001', 'Blue Kite Tuition', 'private note B');
insert into portal.client_logins (id, client_id, person_name, phone, code_hash) values
  ('a0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Asha', '+910000000001', 'scrypt$test$a'),
  ('b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Ravi', '+910000000002', 'scrypt$test$b');
insert into portal.sites (id, client_id, name, delivery, repo) values
  ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Marigold site', 'github', 'example/marigold'),
  ('b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'Blue Kite site', 'manual', null);
insert into portal.site_fields (id, site_id, client_id, key, label, kind, value) values
  ('a0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'hours', 'Opening hours', 'text', '"10 to 6"'),
  ('a0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'cover', 'Main photo', 'photo', 'null'),
  ('b0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'hours', 'Class times', 'text', '"4 to 8"');
insert into portal.photos (id, site_id, client_id, mime, bytes, width, height, data) values
  ('a0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'image/webp', 1, 1, 1, '\x00'),
  ('b0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'image/webp', 1, 1, 1, '\x00');
insert into portal.site_stages (site_id, client_id, position, title) values
  ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 1, 'Design'),
  ('b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 1, 'Design');
insert into portal.site_updates (site_id, client_id, body) values
  ('a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'A'),
  ('b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'B');
insert into portal.changes (site_id, client_id, field_id, new_value) values
  ('b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000004', '"B draft"');
insert into portal.site_versions (site_id, client_id, number, content, status) values
  ('b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 1, '{}', 'live');

select pg_temp.refused($$insert into portal.client_logins (client_id, person_name, phone, code_hash) values ('a0000000-0000-0000-0000-000000000001','x','+910000000003','12345678')$$, 'a plain code cannot be stored');
select pg_temp.refused($$insert into portal.site_updates (site_id, client_id, body) values ('b0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','x')$$, 'a row cannot name one client and point at another client''s site');

set role portal_client;

select pg_temp.ok((select count(*) = 0 from portal.sites) and (select count(*) = 0 from portal.changes), 'not signed in: nothing is visible');
select set_config('portal.session', 'made-up', false);
select pg_temp.ok((select count(*) = 0 from portal.sites), 'made-up cookie: nothing is visible');

select portal.open_session((select login_id from portal.find_login('+910000000001')), 'hash-a');
select portal.open_session((select login_id from portal.find_login('+910000000002')), 'hash-b');
select set_config('portal.session', 'hash-a', false);

-- No filter in any of these on purpose: this is the server code forgetting to ask for one client.
select pg_temp.ok((select array_agg(name) = '{Marigold Tailors}' from portal.clients), 'A sees only its own client record');
select pg_temp.ok((select count(*) = 1 and bool_and(client_id = portal.me()) from portal.sites),        'A sees only its own site');
select pg_temp.ok((select count(*) = 1 and bool_and(client_id = portal.me()) from portal.site_stages),  'A sees only its own stages');
select pg_temp.ok((select count(*) = 1 and bool_and(client_id = portal.me()) from portal.site_updates), 'A sees only its own updates');
select pg_temp.ok((select count(*) = 2 and bool_and(client_id = portal.me()) from portal.site_fields),  'A sees only its own fields');
select pg_temp.ok((select count(*) = 1 and bool_and(client_id = portal.me()) from portal.photos),       'A sees only its own photos');
select pg_temp.ok((select count(*) = 0 from portal.changes),               'A cannot see B''s draft');
select pg_temp.ok((select count(id) = 0 from portal.site_versions),        'A cannot see B''s versions');

select pg_temp.refused('select notes from portal.clients',                 'a client cannot read private notes');
select pg_temp.refused('select repo from portal.sites',                    'a client cannot read repository names');
select pg_temp.refused('select * from portal.client_logins',               'a client cannot read phone numbers or hashes');
select pg_temp.refused('select * from portal.sessions',                    'a client cannot read sessions');
select pg_temp.refused('select * from portal.login_tries',                 'a client cannot read login tries');
select pg_temp.refused('select * from portal.admins',                      'a client cannot read the admin login');
select pg_temp.refused('select * from portal.activity',                    'a client cannot read the activity log');
select pg_temp.refused($$update portal.site_fields set value = '"x"'$$,    'a client cannot change an approved value directly');
select pg_temp.refused($$select portal.approve_changes('a0000000-0000-0000-0000-000000000003', '{}')$$, 'a client cannot approve');
select pg_temp.refused($$insert into portal.changes (site_id, client_id, field_id, new_value) values ('b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000004','"x"')$$, 'A cannot add a change for B');
select pg_temp.refused($$insert into portal.changes (site_id, client_id, field_id, new_value) values ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000004','"x"')$$, 'A cannot aim a change at B''s field');
select pg_temp.refused($$insert into portal.photos (site_id, client_id, mime, bytes, width, height, data) values ('b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','image/webp',1,1,1,'\x00')$$, 'A cannot put a photo on B''s site');
select pg_temp.refused($$insert into portal.changes (site_id, client_id, field_id, new_value) values ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000005','{"photo":"b0000000-0000-0000-0000-000000000006"}')$$, 'A cannot use B''s photo');

-- A change from start to finish
insert into portal.changes (site_id, client_id, field_id, new_value) values
  ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000004','"10 to 7"'),
  ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000005','{"photo":"a0000000-0000-0000-0000-000000000006"}');
select pg_temp.ok(portal.send_drafts('a0000000-0000-0000-0000-000000000003') = 2, 'A sends two drafts');
select pg_temp.ok((select old_value = '"10 to 6"' and sent_at is not null from portal.changes where field_id = 'a0000000-0000-0000-0000-000000000004'), 'the value before is recorded');
select pg_temp.refused($$update portal.changes set new_value = '"sneaky"' where status = 'waiting'$$, 'a sent change cannot be edited');
select pg_temp.refused($$update portal.changes set status = 'approved' where status = 'waiting'$$,     'a client cannot mark a change approved');
select pg_temp.refused($$update portal.changes set status = 'draft' where status = 'waiting'$$,        'a sent change cannot go back to draft');
select pg_temp.ok((select value = '"10 to 6"' from portal.site_fields where key = 'hours'), 'nothing changes before approval');

select set_config('t.old_hours', (select id from portal.changes where field_id = 'a0000000-0000-0000-0000-000000000004')::text, false);
insert into portal.changes (site_id, client_id, field_id, new_value) values
  ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000004','"10 to 8"');
select pg_temp.ok(portal.send_drafts('a0000000-0000-0000-0000-000000000003') = 1, 'A sends a second thought on the same field');

set role portal_admin;
select pg_temp.ok((select count(*) = 2 from portal.clients), 'Bipin sees every client');
select pg_temp.refused(format('select portal.approve_changes(%L, array[%L]::uuid[])', 'a0000000-0000-0000-0000-000000000003', current_setting('t.old_hours')), 'approving a replaced change is refused');
select pg_temp.refused(format('select portal.approve_changes(%L, array(select id from portal.changes where status = ''waiting''))', 'b0000000-0000-0000-0000-000000000003'), 'changes cannot be approved onto another site');
select set_config('t.v1', (select portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting' and field_id = 'a0000000-0000-0000-0000-000000000004')))::text, false);
select pg_temp.ok((select number = 1 and status = 'queued' and content ->> 'hours' = '10 to 8' and content -> 'cover' = 'null' from portal.site_versions where id = current_setting('t.v1')::uuid), 'approving one change makes version 1, without the one still waiting');
select set_config('t.v2', (select portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting')))::text, false);
select pg_temp.ok((select number = 2 and content ->> 'hours' = '10 to 8' and content #>> '{cover,photo}' like 'a0%' from portal.site_versions where id = current_setting('t.v2')::uuid), 'version 2 holds both changes');
select pg_temp.ok((select status = 'superseded' from portal.site_versions where id = current_setting('t.v1')::uuid), 'version 1 is not sent after version 2');
select pg_temp.ok((select value = '"4 to 8"' from portal.site_fields where id = 'b0000000-0000-0000-0000-000000000004'), 'B''s content is untouched');

-- Undo
select set_config('t.v3', (select portal.restore_version('a0000000-0000-0000-0000-000000000003', 1))::text, false);
select pg_temp.ok((select number = 3 and restored_from = 1 and content -> 'cover' = 'null' and content ->> 'hours' = '10 to 8' from portal.site_versions where id = current_setting('t.v3')::uuid), 'undo publishes version 1 again as version 3');
select pg_temp.refused($$select portal.restore_version('b0000000-0000-0000-0000-000000000003', 3)$$, 'a version cannot be restored onto another site');

-- One admin
select pg_temp.refused($$insert into portal.admins (name, email, password_hash, totp_secret) values ('x','x@example.com','scrypt$x','x')$$, 'the server cannot add an admin');
reset role;
insert into portal.admins (name, email, password_hash, totp_secret) values ('Owner', 'owner@example.com', 'scrypt$x', 'x');
select pg_temp.refused($$insert into portal.admins (name, email, password_hash, totp_secret) values ('x','x@example.com','scrypt$x','x')$$, 'even the database owner cannot add a second admin');
set role portal_admin;
select pg_temp.refused($$update portal.admins set email = 'x@example.com'$$, 'the server cannot hand the admin login to another email');
select pg_temp.refused('delete from portal.admins', 'the server cannot remove the admin');

-- The extra features: one row of each for B, then A looks
insert into portal.needs (id, site_id, client_id, title) values
  ('a0000000-0000-0000-0000-000000000007','a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','Your logo'),
  ('b0000000-0000-0000-0000-000000000007','b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','Your logo');
insert into portal.need_files (need_id, site_id, client_id, name, mime, bytes, data) values ('b0000000-0000-0000-0000-000000000007','b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','b.pdf','application/pdf',1,'\x00');
insert into portal.work_requests (site_id, client_id, body) values ('b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','A gallery');
insert into portal.renewals (site_id, client_id, kind, label, renews_on) values ('b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','domain','example.com','2027-06-01');
insert into portal.site_edits (id, site_id, client_id, status) values
  ('a0000000-0000-0000-0000-000000000008','a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','ready'),
  ('b0000000-0000-0000-0000-000000000008','b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','ready');
insert into portal.ai_turns (site_id, client_id, prompt, cost_cents) values ('b0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0000-000000000001','x',1);
insert into portal.charges (id, client_id, label, amount_paise) values
  ('a0000000-0000-0000-0000-000000000009','a0000000-0000-0000-0000-000000000001','New page',200000),
  ('b0000000-0000-0000-0000-000000000009','b0000000-0000-0000-0000-000000000001','New page',200000);
select pg_temp.refused($$insert into portal.charges (client_id, label, amount_paise, edit_id) values ('a0000000-0000-0000-0000-000000000001','x',1,'b0000000-0000-0000-0000-000000000008')$$, 'a charge for A cannot point at B''s work');
select pg_temp.refused($$update portal.charges set status = 'paid'$$, 'paid needs a payment date');

set role portal_client;
select portal.count_hit('b0000000-0000-0000-0000-000000000003', 'visit', 'v1');
select portal.count_hit('a0000000-0000-0000-0000-000000000003', k, v) from (values ('visit','v1'),('visit','v1'),('visit','v2'),('enquiry','v1')) t(k, v);
select pg_temp.ok((select count(*) = 1 and sum(visits) = 2 and sum(enquiries) = 1 from portal.site_stats), 'visits: one person counts once a day, and A sees only its own');
select pg_temp.ok((select count(*) = 1 from portal.needs) and (select count(*) = 0 from portal.need_files), 'A sees only its own "needed from you" list and files');
select pg_temp.ok((select count(*) = 0 from portal.work_requests) and (select count(*) = 0 from portal.renewals), 'A cannot see B''s requests or renewals');
select pg_temp.ok((select count(id) = 1 from portal.site_edits) and (select count(id) = 0 from portal.ai_turns), 'A cannot see B''s edits or prompts');
select pg_temp.ok((select count(*) = 1 from portal.charges), 'A cannot see B''s charges');
select pg_temp.refused('select branch from portal.site_edits', 'a client cannot read branch names');
select pg_temp.refused('select * from portal.alerts', 'a client cannot read alerts');

select pg_temp.ok(not portal.agree_charge('b0000000-0000-0000-0000-000000000009'), 'A cannot agree B''s price');
select pg_temp.ok(portal.agree_charge('a0000000-0000-0000-0000-000000000009'), 'A can agree its own price');
select pg_temp.refused($$update portal.charges set status = 'paid', paid_on = current_date$$, 'a client cannot mark a charge paid');
select pg_temp.ok(not portal.send_edit('b0000000-0000-0000-0000-000000000008'), 'A cannot send B''s edit');
select pg_temp.ok(portal.send_edit('a0000000-0000-0000-0000-000000000008'), 'A can send its own edit');
select pg_temp.refused($$update portal.site_edits set status = 'approved'$$, 'a client cannot approve an edit');
update portal.needs set answer = 'Here it is', status = 'answered';
select pg_temp.refused($$update portal.needs set status = 'done'$$, 'only Bipin closes a request');
select pg_temp.refused($$insert into portal.need_files (need_id, site_id, client_id, name, mime, bytes, data) values ('b0000000-0000-0000-0000-000000000007','a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','x','application/pdf',1,'\x00')$$, 'A cannot attach a file to B''s list');
insert into portal.work_requests (site_id, client_id, body) values ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','A booking page');
select pg_temp.ok(portal.free_changes_used() = 2, 'two approved changes used two free ones; the replaced one did not');

select portal.start_ai_turn('a0000000-0000-0000-0000-000000000003', null, 'Close on Sundays', 290);
select pg_temp.refused($$select portal.start_ai_turn('a0000000-0000-0000-0000-000000000003', null, 'More', 20)$$, 'a prompt past the monthly limit is refused');
select pg_temp.refused($$select portal.start_ai_turn('b0000000-0000-0000-0000-000000000003', null, 'x', 1)$$, 'A cannot run a prompt on B''s site');
select pg_temp.refused($$select portal.start_ai_turn('a0000000-0000-0000-0000-000000000003', null, 'x', -100)$$, 'a negative cost cannot win back allowance');

-- A price must be agreed before the change goes out
insert into portal.changes (site_id, client_id, field_id, new_value) values ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000004','"11 to 8"');
select portal.send_drafts('a0000000-0000-0000-0000-000000000003');
set role portal_admin;
select pg_temp.ok((select array_agg(kind order by kind) = '{agreed,answer,change,edit,new_work}' from portal.alerts where client_id = 'a0000000-0000-0000-0000-000000000001'), 'one email queued for each kind, however many changes');
insert into portal.charges (id, client_id, label, amount_paise, change_id) select 'a0000000-0000-0000-0000-00000000000a', client_id, 'Extra change', 30000, id from portal.changes where status = 'waiting';
select pg_temp.refused($$select portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting'))$$, 'a priced change cannot go out before the client agrees');
set role portal_client;
select portal.agree_charge('a0000000-0000-0000-0000-00000000000a');
set role portal_admin;
select pg_temp.ok(portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting')) is not null, 'it goes out once agreed');

insert into portal.charges (client_id, label, amount_paise, edit_id) values ('a0000000-0000-0000-0000-000000000001', 'Gallery', 150000, 'a0000000-0000-0000-0000-000000000008');
select pg_temp.refused($$update portal.site_edits set status = 'approved' where id = 'a0000000-0000-0000-0000-000000000008'$$, 'a priced layout edit cannot go out before the client agrees');

-- Quote first
set role portal_admin;
insert into portal.charges (id, client_id, label, amount_paise, work_request_id) select 'a0000000-0000-0000-0000-00000000000b', client_id, 'Booking page', 800000, id from portal.work_requests where body = 'A booking page';
update portal.work_requests set status = 'quoted' where body = 'A booking page';
set role portal_client;
select portal.agree_charge('a0000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select status = 'agreed' from portal.work_requests where body = 'A booking page'), 'agreeing a quote marks the new work as agreed');
select pg_temp.ok(not portal.refuse_charge('b0000000-0000-0000-0000-000000000009'), 'A cannot refuse B''s price');
select portal.set_language('kn');
select pg_temp.ok((select language = 'kn' from portal.my_login()), 'a person can change their own language');
select pg_temp.refused($$select portal.set_language('xx')$$, 'a language that is not offered is refused');
select pg_temp.refused($$select down_reason from portal.sites$$, 'a client can see that their site is down, but not the technical reason');
set role portal_admin;
select pg_temp.ok((select count(*) = 1 from portal.client_logins where language = 'kn'), 'and nobody else''s');
select pg_temp.refused($$update portal.charges set amount_paise = 1 where id = 'a0000000-0000-0000-0000-00000000000b'$$, 'an agreed price cannot be changed');

-- Wrong tries
set role portal_client;
select pg_temp.ok((select array_agg(portal.allow_try('p:x', 5, '15 min', '15 min') order by i) = '{t,t,t,t,t,f,f}' from generate_series(1, 7) i), 'five tries, then locked');
select pg_temp.ok(portal.allow_try('p:y', 5, '15 min', '15 min'), 'another number is not affected');
reset role;
update portal.login_tries set locked_until = now() - interval '1 second' where key = 'p:x';
set role portal_client;
select pg_temp.ok(portal.allow_try('p:x', 5, '15 min', '15 min'), 'open again once the lock ends');

-- Ending access
select portal.open_session((select login_id from portal.find_login('+910000000002')), 'hash-b2');
select portal.close_session('hash-b2');
set role portal_admin;
select pg_temp.ok((select last_in is not null from portal.client_logins where phone = '+910000000002'), 'signing in is remembered after signing out');
update portal.client_logins set code_hash = 'scrypt$test$new' where phone = '+910000000001';
set role portal_client;
select pg_temp.ok((select count(*) = 0 from portal.sites), 'a new code signs the client out everywhere');
select set_config('portal.session', 'hash-b', false);
select pg_temp.ok((select count(*) = 1 from portal.sites), 'B is still signed in');
set role portal_admin;
update portal.clients set status = 'paused' where name = 'Blue Kite Tuition';
set role portal_client;
select pg_temp.ok((select count(*) = 0 from portal.sites), 'pausing a client closes access at once');
select pg_temp.ok((select count(*) = 0 from portal.find_login('+910000000002')), 'a paused client cannot sign in');
-- The one admin, made with a ticket on a database that has none yet
reset role;
delete from portal.admins;
set role portal_client;
select pg_temp.refused($$select portal.claim_admin('t', 'x@example.com', 'scrypt$a$b', 's', 1)$$, 'a client cannot make an admin');
set role portal_admin;
select pg_temp.refused($$insert into portal.setup_tickets values ('t', now() + interval '1 day')$$, 'the website cannot write its own setup ticket');
select pg_temp.refused($$select * from portal.setup_tickets$$, 'nor read one');
select pg_temp.ok(not portal.claim_admin('t', 'x@example.com', 'scrypt$a$b', 's', 1), 'without a ticket there is no admin');
reset role;
insert into portal.setup_tickets values ('old', now() - interval '1 minute'), ('new', now() + interval '1 day');
set role portal_admin;
select pg_temp.ok(not portal.claim_admin('old', 'x@example.com', 'scrypt$a$b', 's', 1), 'an old ticket does nothing');
select pg_temp.ok(portal.ticket_ok('new') and portal.claim_admin('new', 'x@example.com', 'scrypt$a$b', 's', 1), 'a fresh ticket makes the one admin');
reset role;
insert into portal.setup_tickets values ('again', now() + interval '1 day');
set role portal_admin;
select pg_temp.ok(not portal.ticket_ok('again') and not portal.claim_admin('again', 'y@example.com', 'scrypt$a$b', 's', 1), 'there is never a second admin');

reset role;
select pg_temp.ok((select count(*) = 0 from pg_tables where schemaname = 'portal' and not rowsecurity), 'row level security is on for every table');
\echo ALL CHECKS PASSED
