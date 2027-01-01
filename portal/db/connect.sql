-- Connects the website to this database. Run it in Supabase: SQL Editor, paste all of it, Run.
-- It makes new passwords and a new secret inside your own database and shows them once, on your screen.
-- Copy the first three into Vercel (Settings, Environment Variables, Preview). Keep the fourth for /client/admin.
-- Running it again replaces them all, and the website then needs the new values.
--
-- Check the address first: Supabase, Connect, Transaction pooler. If it does not say aws-1-ap-south-1, change it below.
create temp table if not exists connect_values (name text, value text);
truncate connect_values;
do $$
declare
  host    text := 'aws-1-ap-south-1.pooler.supabase.com';
  project text := 'zenoaehjsknqszbxxgyw';
  c text := encode(extensions.gen_random_bytes(24), 'hex');
  a text := encode(extensions.gen_random_bytes(24), 'hex');
  s text := encode(extensions.gen_random_bytes(32), 'hex');
  t text := encode(extensions.gen_random_bytes(12), 'hex');
begin
  execute format('alter role portal_client login password %L', c);
  execute format('alter role portal_admin login password %L', a);
  delete from portal.setup_tickets;
  insert into portal.setup_tickets values (encode(sha256(convert_to(t, 'UTF8')), 'hex'), now() + interval '1 day');
  insert into connect_values values
    ('CLIENT_DB_URL', format('postgresql://portal_client.%s:%s@%s:6543/postgres', project, c, host)),
    ('ADMIN_DB_URL',  format('postgresql://portal_admin.%s:%s@%s:6543/postgres', project, a, host)),
    ('PORTAL_SECRET', s),
    ('Setup code for /client/admin (not for Vercel, works for one day)', t);
end $$;
select * from connect_values;
