-- Checks for data-model.sql. Run on a throwaway local database only:
--   createdb portal_test && psql -v ON_ERROR_STOP=1 -d portal_test -f data-model.sql -f data-model.test.sql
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
insert into portal.photos (id, site_id, client_id, path, mime, bytes, width, height) values
  ('a0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000003/1.webp', 'image/webp', 10, 1, 1),
  ('b0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000003/1.webp', 'image/webp', 10, 1, 1);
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
select set_config('portal.session', 'made-up', false) \g /dev/null
select pg_temp.ok((select count(*) = 0 from portal.sites), 'made-up cookie: nothing is visible');

select portal.open_session((select login_id from portal.find_login('+910000000001')), 'hash-a') \g /dev/null
select portal.open_session((select login_id from portal.find_login('+910000000002')), 'hash-b') \g /dev/null
select set_config('portal.session', 'hash-a', false) \g /dev/null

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
select pg_temp.refused($$insert into portal.photos (site_id, client_id, path, mime, bytes, width, height) values ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001/b0000000-0000-0000-0000-000000000003/2.webp','image/webp',1,1,1)$$, 'A cannot register a file in B''s folder');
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

select id as old_hours from portal.changes where field_id = 'a0000000-0000-0000-0000-000000000004' \gset
insert into portal.changes (site_id, client_id, field_id, new_value) values
  ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000004','"10 to 8"');
select pg_temp.ok(portal.send_drafts('a0000000-0000-0000-0000-000000000003') = 1, 'A sends a second thought on the same field');

set role portal_admin;
select pg_temp.ok((select count(*) = 2 from portal.clients), 'Bipin sees every client');
select pg_temp.refused(format('select portal.approve_changes(%L, array[%L]::uuid[])', 'a0000000-0000-0000-0000-000000000003', :'old_hours'), 'approving a replaced change is refused');
select pg_temp.refused(format('select portal.approve_changes(%L, array(select id from portal.changes where status = ''waiting''))', 'b0000000-0000-0000-0000-000000000003'), 'changes cannot be approved onto another site');
select portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting' and field_id = 'a0000000-0000-0000-0000-000000000004')) as v1 \gset
select pg_temp.ok((select number = 1 and status = 'queued' and content ->> 'hours' = '10 to 8' and content -> 'cover' = 'null' from portal.site_versions where id = :'v1'), 'approving one change makes version 1, without the one still waiting');
select portal.approve_changes('a0000000-0000-0000-0000-000000000003', array(select id from portal.changes where status = 'waiting')) as v2 \gset
select pg_temp.ok((select number = 2 and content ->> 'hours' = '10 to 8' and content #>> '{cover,photo}' like 'a0%' from portal.site_versions where id = :'v2'), 'version 2 holds both changes');
select pg_temp.ok((select status = 'superseded' from portal.site_versions where id = :'v1'), 'version 1 is not sent after version 2');
select pg_temp.ok((select value = '"4 to 8"' from portal.site_fields where id = 'b0000000-0000-0000-0000-000000000004'), 'B''s content is untouched');

-- Wrong tries
set role portal_client;
select pg_temp.ok((select array_agg(portal.allow_try('p:x', 5, '15 min', '15 min') order by i) = '{t,t,t,t,t,f,f}' from generate_series(1, 7) i), 'five tries, then locked');
select pg_temp.ok(portal.allow_try('p:y', 5, '15 min', '15 min'), 'another number is not affected');
reset role;
update portal.login_tries set locked_until = now() - interval '1 second' where key = 'p:x';
set role portal_client;
select pg_temp.ok(portal.allow_try('p:x', 5, '15 min', '15 min'), 'open again once the lock ends');

-- Ending access
set role portal_admin;
update portal.client_logins set code_hash = 'scrypt$test$new' where phone = '+910000000001';
set role portal_client;
select pg_temp.ok((select count(*) = 0 from portal.sites), 'a new code signs the client out everywhere');
select set_config('portal.session', 'hash-b', false) \g /dev/null
select pg_temp.ok((select count(*) = 1 from portal.sites), 'B is still signed in');
set role portal_admin;
update portal.clients set status = 'paused' where name = 'Blue Kite Tuition';
set role portal_client;
select pg_temp.ok((select count(*) = 0 from portal.sites), 'pausing a client closes access at once');
select pg_temp.ok((select count(*) = 0 from portal.find_login('+910000000002')), 'a paused client cannot sign in');
reset role;
select pg_temp.ok((select count(*) = 0 from pg_tables where schemaname = 'portal' and not rowsecurity), 'row level security is on for every table');
\echo ALL CHECKS PASSED
