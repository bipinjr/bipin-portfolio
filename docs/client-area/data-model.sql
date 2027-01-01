-- Client area: data model (draft for approval, not applied to any hosted project).
-- Checked on a local Postgres with data-model.test.sql. The reasons are in plan.md.
--
-- Two database roles, and neither is the owner:
--   portal_client  used for everything a client does. Row level security limits it to one client.
--   portal_admin   used only after Bipin has signed in to /client/admin.
-- Passwords are set when the project is created and never written here.

create schema portal;
create role portal_client login nosuperuser nocreatedb nocreaterole nobypassrls;
create role portal_admin  login nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema portal to portal_client, portal_admin;

-- ---------------------------------------------------------------- people

create table portal.clients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 120),
  status     text not null default 'active' check (status in ('active', 'paused', 'archived')),
  notes      text not null default '',            -- Bipin only: portal_client has no access to this column
  created_at timestamptz not null default now()
);

-- One row per person who can sign in, so a business can have more than one.
create table portal.client_logins (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references portal.clients on delete cascade,
  person_name text not null,
  phone       text not null unique check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  code_hash   text not null check (code_hash like 'scrypt$%'),  -- a plain code cannot be stored by mistake
  code_set_at timestamptz not null default now(),
  disabled_at timestamptz,
  unique (id, client_id)
);

create table portal.sessions (
  token_hash text primary key,                    -- sha-256 of the cookie, never the cookie itself
  login_id   uuid not null,
  client_id  uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  foreign key (login_id, client_id) references portal.client_logins (id, client_id) on delete cascade
);

-- Counts wrong tries. The key is a keyed hash of a phone number or an IP address, so neither is kept here.
create table portal.login_tries (
  key          text primary key,
  tries        int not null,
  window_start timestamptz not null,
  locked_until timestamptz
);

-- Bipin signs in with a password he sets and a code from an authenticator app.
create table portal.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique check (email = lower(email)),
  password_hash text not null check (password_hash like 'scrypt$%'),
  totp_secret   text not null,                    -- encrypted by the server with a key kept outside the database
  totp_last     bigint not null default 0         -- last code used, so the same code cannot be used twice
);
create table portal.admin_sessions (
  token_hash text primary key,
  admin_id   uuid not null references portal.admins on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- ---------------------------------------------------------------- sites and progress

create table portal.sites (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid not null references portal.clients on delete cascade,
  name          text not null,
  live_url      text check (live_url like 'https://%'),
  preview_url   text check (preview_url like 'https://%'),
  -- how an approved change reaches the site (Bipin only)
  delivery      text not null default 'manual' check (delivery in ('github', 'manual')),
  repo          text check (repo ~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$'),
  branch        text not null default 'main',
  content_path  text not null default 'src/content/site.json',
  photos_path   text not null default 'public/client-photos',
  created_at    timestamptz not null default now(),
  check (delivery <> 'github' or repo is not null),
  unique (id, client_id)
);

-- Every table below carries client_id, and the paired foreign key makes it impossible
-- for a row to say "client A" while pointing at client B's site.

create table portal.site_stages (
  id        uuid primary key default gen_random_uuid(),
  site_id   uuid not null,
  client_id uuid not null,
  position  int  not null,
  title     text not null,
  state     text not null default 'todo' check (state in ('todo', 'doing', 'done')),
  done_on   date,
  unique (site_id, position),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

create table portal.photos (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  path       text not null unique,                -- place in the private storage bucket
  mime       text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  bytes      int  not null check (bytes between 1 and 10485760),
  width      int  not null check (width > 0),
  height     int  not null check (height > 0),
  created_at timestamptz not null default now(),
  check (path like client_id || '/' || site_id || '/%'),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

create table portal.site_updates (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  body       text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

-- ---------------------------------------------------------------- what a client can change

-- The list of things this client may edit. Anything not listed cannot be changed from the dashboard.
create table portal.site_fields (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  key        text not null check (key ~ '^[a-z][a-z0-9_]{0,59}$'),  -- name in the site's content file
  label      text not null,                                         -- what the client reads: "Opening hours"
  help       text not null default '',
  section    text not null default '',
  position   int  not null default 0,
  kind       text not null check (kind in ('text', 'long_text', 'phone', 'email', 'link', 'rows', 'photo', 'photo_list')),
  rules      jsonb not null default '{}',                           -- {"max": 80}, {"columns": ["Item", "Price"]}
  value      jsonb not null default 'null',                         -- latest approved value
  unique (site_id, key),
  unique (id, site_id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

-- One snapshot of the whole content each time something is approved. This is also what makes undo possible later.
create table portal.site_versions (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  number     int  not null,
  content    jsonb not null,
  status     text not null default 'queued'
             check (status in ('queued', 'sending', 'sent', 'live', 'failed', 'superseded')),
  commit_sha text,
  error      text,                                -- Bipin only
  tries      int not null default 0,
  created_at timestamptz not null default now(),
  live_at    timestamptz,
  unique (site_id, number),
  unique (id, site_id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

create table portal.changes (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  field_id   uuid not null,
  old_value  jsonb,                               -- filled in by the database when the change is sent
  new_value  jsonb not null,
  status     text not null default 'draft'
             check (status in ('draft', 'waiting', 'approved', 'declined', 'withdrawn', 'replaced')),
  reply      text not null default '',            -- Bipin's note to the client, mostly when declining
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  decided_at timestamptz,
  version_id uuid,
  foreign key (field_id, site_id, client_id) references portal.site_fields (id, site_id, client_id) on delete cascade,
  foreign key (version_id, site_id, client_id) references portal.site_versions (id, site_id, client_id)
);
create unique index one_draft_per_field   on portal.changes (field_id) where status = 'draft';
create unique index one_waiting_per_field on portal.changes (field_id) where status = 'waiting';
create index changes_by_site on portal.changes (site_id, status);

-- Who did what, for Bipin.
create table portal.activity (
  id        bigint generated always as identity primary key,
  client_id uuid references portal.clients on delete cascade,
  actor     text not null,
  action    text not null,
  detail    jsonb not null default '{}',
  at        timestamptz not null default now()
);

create index on portal.client_logins (client_id);
create index on portal.sessions (login_id, client_id);
create index on portal.sites (client_id);
create index on portal.photos (site_id, client_id);
create index on portal.site_updates (site_id, created_at desc);
create index on portal.activity (client_id, at desc);

-- ---------------------------------------------------------------- rules for a change

-- Keeps every change on the same path, and freezes it once sent:
-- what Bipin reads in admin is exactly what gets published.
create function portal.guard_change() returns trigger
language plpgsql set search_path = '' as $$
declare
  f      portal.site_fields;
  ids    jsonb;
  wanted int;
  found_ int;
begin
  if tg_op = 'INSERT' and new.status <> 'draft' then
    raise exception 'a change starts as a draft';
  end if;

  if tg_op = 'UPDATE' then
    if (new.id, new.site_id, new.client_id, new.field_id) is distinct from (old.id, old.site_id, old.client_id, old.field_id) then
      raise exception 'a change cannot be moved';
    end if;
    if not (
      (old.status = 'draft'   and new.status in ('draft', 'waiting', 'withdrawn')) or
      (old.status = 'waiting' and new.status in ('approved', 'declined', 'withdrawn', 'replaced'))
    ) then
      raise exception 'a % change cannot become %', old.status, new.status;
    end if;
    if old.status <> 'draft' and new.new_value is distinct from old.new_value then
      raise exception 'a sent change cannot be edited';
    end if;
  end if;

  select * into f from portal.site_fields where id = new.field_id and client_id = new.client_id;
  if f.id is null then raise exception 'unknown field'; end if;

  -- Photos must belong to the same client and the same site.
  if f.kind in ('photo', 'photo_list') then
    ids := case when jsonb_typeof(new.new_value) = 'array' then new.new_value else jsonb_build_array(new.new_value) end;
    select count(*), count(p.id) into wanted, found_
      from jsonb_array_elements(ids) v
      left join portal.photos p
        on p.id::text = v ->> 'photo' and p.client_id = new.client_id and p.site_id = new.site_id;
    if wanted <> found_ then raise exception 'unknown photo'; end if;
  end if;

  if tg_op = 'UPDATE' and old.status = 'draft' and new.status = 'waiting' then
    new.old_value := f.value;
    new.sent_at   := now();
  end if;
  return new;
end $$;

create trigger guard_change before insert or update on portal.changes
  for each row execute function portal.guard_change();

-- A client sends all their drafts for a site at once. An earlier change to the same field that is still waiting is replaced.
create function portal.send_drafts(p_site uuid) returns int
language plpgsql set search_path = '' as $$
declare n int;
begin
  update portal.changes w set status = 'replaced'
   where w.site_id = p_site and w.status = 'waiting'
     and exists (select 1 from portal.changes d where d.field_id = w.field_id and d.status = 'draft');
  update portal.changes set status = 'waiting' where site_id = p_site and status = 'draft';
  get diagnostics n = row_count;
  return n;
end $$;

-- Bipin approves one or more changes. All of it happens, or none of it does.
create function portal.approve_changes(p_site uuid, p_changes uuid[]) returns uuid
language plpgsql set search_path = '' as $$
declare
  s   portal.sites;
  n   int;
  num int;
  ver uuid := gen_random_uuid();
begin
  select * into s from portal.sites where id = p_site for update;   -- one approval at a time per site
  if s.id is null then raise exception 'unknown site'; end if;

  perform 1 from portal.changes where id = any (p_changes) and site_id = p_site and status = 'waiting' for update;
  get diagnostics n = row_count;
  if n = 0 or n <> (select count(distinct x) from unnest(p_changes) x) then
    raise exception 'some of these changes are no longer waiting';
  end if;

  update portal.site_fields f set value = c.new_value
    from portal.changes c where c.id = any (p_changes) and c.field_id = f.id;

  -- The new snapshot contains everything before it, so an older one that has not gone out is not needed.
  update portal.site_versions set status = 'superseded' where site_id = p_site and status in ('queued', 'failed');
  select coalesce(max(number), 0) + 1 into num from portal.site_versions where site_id = p_site;
  insert into portal.site_versions (id, site_id, client_id, number, content)
    select ver, s.id, s.client_id, num, jsonb_object_agg(key, value) from portal.site_fields where site_id = p_site;

  update portal.changes set status = 'approved', decided_at = now(), version_id = ver where id = any (p_changes);
  return ver;
end $$;

-- ---------------------------------------------------------------- signing in

-- Call before checking a code. Counts the try first, so many tries at the same moment cannot slip through.
create function portal.allow_try(p_key text, p_limit int, p_window interval, p_lock interval) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r portal.login_tries;
begin
  insert into portal.login_tries as t (key, tries, window_start) values (p_key, 1, now())
  on conflict (key) do update set
    tries        = case when t.locked_until > now() then t.tries
                        when t.locked_until is not null or t.window_start < now() - p_window then 1
                        else t.tries + 1 end,
    window_start = case when t.locked_until > now() then t.window_start
                        when t.locked_until is not null or t.window_start < now() - p_window then now()
                        else t.window_start end,
    locked_until = case when t.locked_until > now() then t.locked_until
                        when t.locked_until is not null or t.window_start < now() - p_window then null
                        when t.tries + 1 > p_limit then now() + p_lock end
  returning * into r;
  return r.locked_until is null;
end $$;

create function portal.clear_tries(p_key text) returns void
language sql security definer set search_path = '' as $$
  delete from portal.login_tries where key = p_key;
$$;

create function portal.find_login(p_phone text) returns table (login_id uuid, code_hash text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.code_hash
    from portal.client_logins l join portal.clients c on c.id = l.client_id
   where l.phone = p_phone and l.disabled_at is null and c.status = 'active';
$$;

create function portal.open_session(p_login uuid, p_token_hash text) returns void
language sql security definer set search_path = '' as $$
  insert into portal.sessions (token_hash, login_id, client_id, expires_at)
  select p_token_hash, l.id, l.client_id, now() + interval '30 days'
    from portal.client_logins l where l.id = p_login and l.disabled_at is null;
$$;

create function portal.close_session(p_token_hash text) returns void
language sql security definer set search_path = '' as $$
  delete from portal.sessions where token_hash = p_token_hash;
$$;

-- A new code signs that person out everywhere.
create function portal.end_sessions_on_new_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from portal.sessions where login_id = new.id;
  return new;
end $$;
create trigger end_sessions_on_new_code after update of code_hash, disabled_at on portal.client_logins
  for each row execute function portal.end_sessions_on_new_code();

-- ---------------------------------------------------------------- one client only

-- Who is asking. Worked out from the sign-in cookie, never from an id in the request.
-- The server runs: select set_config('portal.session', <sha-256 of cookie>, true) inside each transaction.
create function portal.me() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.client_id
    from portal.sessions s
    join portal.client_logins l on l.id = s.login_id and l.disabled_at is null
    join portal.clients c on c.id = s.client_id and c.status = 'active'
   where s.token_hash = nullif(current_setting('portal.session', true), '') and s.expires_at > now();
$$;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'portal' loop
    execute format('alter table portal.%I enable row level security', t);
    execute format('create policy admin_all on portal.%I for all to portal_admin using (true) with check (true)', t);
  end loop;
  foreach t in array array['sites', 'site_stages', 'site_updates', 'site_fields', 'site_versions', 'photos', 'changes'] loop
    execute format('create policy own_read on portal.%I for select to portal_client using (client_id = (select portal.me()))', t);
  end loop;
end $$;

create policy own_read on portal.clients for select to portal_client using (id = (select portal.me()));
create policy own_add  on portal.photos  for insert to portal_client with check (client_id = (select portal.me()));
create policy own_add  on portal.changes for insert to portal_client
  with check (client_id = (select portal.me()) and status = 'draft');
create policy own_edit on portal.changes for update to portal_client
  using (client_id = (select portal.me()) and status in ('draft', 'waiting'))
  with check (client_id = (select portal.me()) and status in ('draft', 'waiting', 'withdrawn', 'replaced'));
create policy own_drop on portal.changes for delete to portal_client
  using (client_id = (select portal.me()) and status = 'draft');

grant select, insert, update, delete on all tables in schema portal to portal_admin;

-- Named columns only: no notes, repository names, error text, phone numbers or hashes.
grant select (id, name) on portal.clients to portal_client;
grant select (id, client_id, name, live_url, preview_url) on portal.sites to portal_client;
grant select (id, site_id, client_id, number, status, created_at, live_at) on portal.site_versions to portal_client;
grant select on portal.site_stages, portal.site_updates, portal.site_fields, portal.photos, portal.changes to portal_client;
grant insert (site_id, client_id, path, mime, bytes, width, height) on portal.photos to portal_client;
grant insert (site_id, client_id, field_id, new_value) on portal.changes to portal_client;
-- old_value and sent_at are set by the trigger, which does not need a grant.
grant update (new_value, status) on portal.changes to portal_client;
grant delete on portal.changes to portal_client;

revoke execute on all functions in schema portal from public;
grant execute on function portal.me(), portal.send_drafts(uuid) to portal_client;
grant execute on function portal.allow_try(text, int, interval, interval), portal.clear_tries(text),
  portal.find_login(text), portal.open_session(uuid, text), portal.close_session(text) to portal_client;
grant execute on function portal.approve_changes(uuid, uuid[]) to portal_admin;
