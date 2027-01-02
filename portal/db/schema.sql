-- Client area: the database. The reasons are in docs/client-area/plan.md, and the checks in schema.test.sql.
--
-- Two database roles, and neither is the owner:
--   portal_client  used for everything a client does. Row level security limits it to one client.
--   portal_admin   used after Bipin has signed in to /client/admin, and for the server's own jobs such as publishing.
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
  address    text not null default '',            -- printed on invoices
  free_changes   int check (free_changes >= 0),   -- free approved changes a month; empty means no limit
  ai_limit_cents int not null default 300 check (ai_limit_cents >= 0),  -- most the prompt editor may spend a month, US cents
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
  language    text not null default 'en' check (language in ('en', 'kn', 'hi', 'te', 'ta')),
  last_in     timestamptz,                        -- kept here, because signing out deletes the session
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

-- Bipin signs in with a password and a code from an authenticator app.
create table portal.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique check (email = lower(email)),
  password_hash text not null check (password_hash like 'scrypt$%'),
  totp_secret   text not null,                    -- encrypted by the server with a key kept outside the database
  totp_last     bigint not null default 0         -- last code used, so the same code cannot be used twice
);
-- There is one admin. The database refuses a second row, and no server role may add or remove one (see the grants).
create unique index only_one_admin on portal.admins ((true));
-- Lets the owner create that one admin from a browser. Only the database owner can write a ticket (see connect.sql),
-- it is kept as a hash, and it stops working after a day or once the admin exists.
create table portal.setup_tickets (
  ticket_hash text primary key,
  expires_at  timestamptz not null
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
  -- site down alert. The client sees whether the site works, but not the technical reason.
  checked_at    timestamptz,
  down_since    timestamptz,
  down_reason   text,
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
  mime       text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  bytes      int  not null check (bytes between 1 and 4194304),
  width      int  not null check (width > 0),
  height     int  not null check (height > 0),
  data       bytea not null,                      -- kept here, so the same row rules protect the picture itself
  created_at timestamptz not null default now(),
  check (length(data) = bytes),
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
  kind       text not null check (kind in ('text', 'long_text', 'phone', 'email', 'link', 'rows', 'photo', 'photo_list', 'offer')),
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
  touched_at timestamptz not null default now(),  -- last move from one status to the next
  created_at timestamptz not null default now(),
  live_at    timestamptz,
  restored_from int,                              -- set when this version is an undo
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
  is_free_eligible boolean not null default true, -- Bipin can switch this off so a change does not use up a free one
  unique (id, client_id),
  foreign key (field_id, site_id, client_id) references portal.site_fields (id, site_id, client_id) on delete cascade,
  foreign key (version_id, site_id, client_id) references portal.site_versions (id, site_id, client_id)
);
create unique index one_draft_per_field   on portal.changes (field_id) where status = 'draft';
create unique index one_waiting_per_field on portal.changes (field_id) where status = 'waiting';
create index changes_by_site on portal.changes (site_id, status);

-- ---------------------------------------------------------------- prompt editor

-- A change to the site's code, made by the AI on its own branch. Words and photos do not need this: they become normal changes.
create table portal.site_edits (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null,
  client_id   uuid not null,
  title       text not null default '',
  status      text not null default 'working'
              check (status in ('working', 'ready', 'waiting', 'approved', 'declined', 'withdrawn', 'failed')),
  branch      text,                               -- Bipin only
  head_sha    text,                               -- Bipin only: approval merges exactly this commit
  preview_url text check (preview_url like 'https://%'),
  reply       text not null default '',
  created_at  timestamptz not null default now(),
  sent_at     timestamptz,
  decided_at  timestamptz,
  unique (id, client_id),
  unique (id, site_id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

-- Every prompt and what it cost. The cost is reserved before the AI starts, then corrected.
create table portal.ai_turns (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  edit_id    uuid,
  prompt     text not null check (length(prompt) between 1 and 2000),
  reply      text not null default '',
  status     text not null default 'running' check (status in ('running', 'done', 'failed')),
  cost_cents numeric(10, 2) not null check (cost_cents >= 0),
  created_at timestamptz not null default now(),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade,
  foreign key (edit_id, site_id, client_id) references portal.site_edits (id, site_id, client_id) on delete cascade
);
create index on portal.ai_turns (client_id, created_at);

-- ---------------------------------------------------------------- needed from the client, and new work

create table portal.needs (
  id          uuid primary key default gen_random_uuid(),
  site_id     uuid not null,
  client_id   uuid not null,
  title       text not null,                      -- "Your logo"
  detail      text not null default '',
  status      text not null default 'open' check (status in ('open', 'answered', 'done')),
  answer      text not null default '' check (length(answer) <= 4000),
  created_at  timestamptz not null default now(),
  unique (id, site_id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);
create table portal.need_files (
  id         uuid primary key default gen_random_uuid(),
  need_id    uuid not null,
  site_id    uuid not null,
  client_id  uuid not null,
  name       text not null check (length(name) between 1 and 200),
  mime       text not null check (mime in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  bytes      int  not null check (bytes between 1 and 4194304),
  data       bytea not null,
  created_at timestamptz not null default now(),
  check (length(data) = bytes),
  foreign key (need_id, site_id, client_id) references portal.needs (id, site_id, client_id) on delete cascade
);

-- "I want something new"
create table portal.work_requests (
  id         uuid primary key default gen_random_uuid(),
  site_id    uuid not null,
  client_id  uuid not null,
  body       text not null check (length(body) between 1 and 4000),
  status     text not null default 'new' check (status in ('new', 'quoted', 'agreed', 'declined', 'done')),
  reply      text not null default '',
  created_at timestamptz not null default now(),
  unique (id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

-- ---------------------------------------------------------------- money and renewals (records only, no payments are taken)

create table portal.charges (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references portal.clients on delete cascade,
  site_id         uuid,
  label           text not null check (length(label) between 1 and 200),
  detail          text not null default '',      -- what the price covers, read before agreeing
  amount_paise    bigint not null check (amount_paise > 0),
  status          text not null default 'quoted' check (status in ('quoted', 'agreed', 'due', 'paid', 'cancelled')),
  due_on          date,
  paid_on         date,
  change_id       uuid,
  edit_id         uuid,
  work_request_id uuid,
  created_at      timestamptz not null default now(),
  agreed_at       timestamptz,
  check ((status = 'paid') = (paid_on is not null)),
  check (num_nonnulls(change_id, edit_id, work_request_id) <= 1),
  unique (id, client_id),
  foreign key (site_id, client_id) references portal.sites (id, client_id),
  foreign key (change_id, client_id) references portal.changes (id, client_id) on delete set null (change_id),
  foreign key (edit_id, client_id) references portal.site_edits (id, client_id),
  foreign key (work_request_id, client_id) references portal.work_requests (id, client_id)
);
create index on portal.charges (client_id, status);

-- ---------------------------------------------------------------- invoices

-- Bipin's own details, typed by him in the admin. One row. Every field but the name may stay empty.
create table portal.business (
  one     boolean primary key default true check (one),
  name    text not null default 'Bipin A' check (length(name) between 1 and 120),
  address text not null default '',
  phone   text not null default '',
  email   text not null default '',
  pan     text not null default '',
  pay_to  text not null default '',                -- bank or UPI details, shown on unpaid invoices
  whatsapp text not null default '',               -- clients get a button that opens a chat with it
  gst_on  boolean not null default false check (not gst_on)  -- not registered: invoices carry no GST
);
insert into portal.business default values;

-- One unbroken series for each financial year, April to March.
create table portal.invoice_counters (
  fy   int primary key,
  last int not null
);

-- Everything printed is copied into `data` when the invoice is made, so later edits never change it.
create table portal.invoices (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid not null references portal.clients,
  charge_id     uuid not null,
  fy            int not null,
  seq           int not null,
  number        text not null unique,
  issued_on     date not null,
  data          jsonb not null,
  replaces      text,                              -- number of the cancelled invoice this one takes the place of
  cancelled_on  date,
  cancel_reason text,
  unique (fy, seq),
  foreign key (charge_id, client_id) references portal.charges (id, client_id)
);
create unique index on portal.invoices (charge_id) where cancelled_on is null;

-- A client's own words about the work. It reaches the portfolio only if they allow it and Bipin then approves it.
create table portal.reviews (
  id         uuid primary key default gen_random_uuid(),
  client_id  uuid not null unique references portal.clients on delete cascade,
  person     text not null,
  business   text not null,
  body       text not null check (length(body) between 1 and 600),
  may_show   boolean not null default false,
  status     text not null default 'waiting' check (status in ('waiting', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table portal.renewals (
  id           uuid primary key default gen_random_uuid(),
  site_id      uuid not null,
  client_id    uuid not null,
  kind         text not null check (kind in ('domain', 'hosting', 'care', 'other')),
  label        text not null,
  renews_on    date not null,
  amount_paise bigint check (amount_paise > 0),
  reminded_at  int,                                -- days before the date at the last reminder: 30, 7 or 1
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);

-- ---------------------------------------------------------------- visits and enquiries

create table portal.site_stats (
  site_id   uuid not null,
  client_id uuid not null,
  day       date not null,
  visits    int not null default 0,
  enquiries int not null default 0,               -- taps on WhatsApp, call, email or the form button
  primary key (site_id, day),
  foreign key (site_id, client_id) references portal.sites (id, client_id) on delete cascade
);
-- So one person counts once a day. The key is a hash that changes daily; rows are deleted the next day.
create table portal.hits_seen (
  key text primary key,
  day date not null
);

-- ---------------------------------------------------------------- emails to Bipin

create table portal.alerts (
  id         bigint generated always as identity primary key,
  client_id  uuid not null references portal.clients on delete cascade,
  kind       text not null check (kind in ('change', 'edit', 'answer', 'new_work', 'agreed', 'refused', 'site_down', 'site_up', 'renewal')),
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  tries      int not null default 0
);
-- Ten changes sent together make one email, not ten.
create unique index one_unsent_alert on portal.alerts (client_id, kind) where sent_at is null;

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
    if new.status <> old.status and not (
      (old.status = 'draft'   and new.status in ('waiting', 'withdrawn')) or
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

-- Saves a snapshot of the approved content, ready to publish. It contains everything before it,
-- so an older one that has not gone out is not needed.
create function portal.new_version(s portal.sites, p_restored_from int) returns uuid
language plpgsql set search_path = '' as $$
declare ver uuid := gen_random_uuid();
begin
  update portal.site_versions set status = 'superseded' where site_id = s.id and status in ('queued', 'failed');
  insert into portal.site_versions (id, site_id, client_id, number, content, restored_from)
    select ver, s.id, s.client_id,
           (select coalesce(max(number), 0) + 1 from portal.site_versions where site_id = s.id),
           jsonb_object_agg(key, value), p_restored_from
      from portal.site_fields where site_id = s.id;
  return ver;
end $$;

-- Undo: publish an older snapshot again, as a new version. Items added since then keep their value.
create function portal.restore_version(p_site uuid, p_number int) returns uuid
language plpgsql set search_path = '' as $$
declare
  s   portal.sites;
  old jsonb;
begin
  select * into s from portal.sites where id = p_site for update;
  select content into old from portal.site_versions where site_id = p_site and number = p_number;
  if old is null then raise exception 'unknown version'; end if;
  update portal.site_fields set value = old -> key where site_id = p_site and old ? key;
  return portal.new_version(s, p_number);
end $$;

-- Bipin approves one or more changes. All of it happens, or none of it does.
create function portal.approve_changes(p_site uuid, p_changes uuid[]) returns uuid
language plpgsql set search_path = '' as $$
declare
  s   portal.sites;
  n   int;
  ver uuid;
begin
  select * into s from portal.sites where id = p_site for update;   -- one approval at a time per site
  if s.id is null then raise exception 'unknown site'; end if;

  perform 1 from portal.changes where id = any (p_changes) and site_id = p_site and status = 'waiting' for update;
  get diagnostics n = row_count;
  if n = 0 or n <> (select count(distinct x) from unnest(p_changes) x) then
    raise exception 'some of these changes are no longer waiting';
  end if;

  if exists (select 1 from portal.charges where change_id = any (p_changes) and status = 'quoted') then
    raise exception 'the client has not agreed the price yet';
  end if;

  update portal.site_fields f set value = c.new_value
    from portal.changes c where c.id = any (p_changes) and c.field_id = f.id;

  ver := portal.new_version(s, null);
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
  update portal.client_logins set last_in = now() where id = p_login and disabled_at is null;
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

-- The one admin, made once with a ticket from connect.sql.
create function portal.ticket_ok(p_ticket_hash text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from portal.admins)
     and exists (select 1 from portal.setup_tickets where ticket_hash = p_ticket_hash and expires_at > now());
$$;

create function portal.claim_admin(p_ticket_hash text, p_email text, p_password_hash text, p_totp_secret text, p_totp_step bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from portal.setup_tickets where ticket_hash = p_ticket_hash and expires_at > now();
  if not found or exists (select 1 from portal.admins) then return false; end if;
  insert into portal.admins (name, email, password_hash, totp_secret, totp_last) values ('Bipin', p_email, p_password_hash, p_totp_secret, p_totp_step);
  return true;
end $$;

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

-- ---------------------------------------------------------------- what a client may do beyond editing

create function portal.agree_charge(p_charge uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update portal.charges set status = 'agreed', agreed_at = now()
   where id = p_charge and client_id = portal.me() and status = 'quoted';
  return found;
end $$;

create function portal.refuse_charge(p_charge uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update portal.charges set status = 'cancelled'
   where id = p_charge and client_id = portal.me() and status = 'quoted';
  return found;
end $$;

-- A quote for new work carries its answer back to the request.
create function portal.answer_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update portal.work_requests set status = case new.status when 'agreed' then 'agreed' else 'declined' end
   where id = new.work_request_id and status = 'quoted';
  return new;
end $$;
create trigger answer_request after update on portal.charges for each row
  when (old.status = 'quoted' and new.status in ('agreed', 'cancelled') and new.work_request_id is not null)
  execute function portal.answer_request();

-- A price that has been agreed cannot be quietly changed.
create function portal.guard_charge() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.amount_paise <> old.amount_paise then
    raise exception 'an agreed price cannot be changed';
  end if;
  if new.status = 'cancelled' and exists (select 1 from portal.invoices where charge_id = old.id and cancelled_on is null) then
    raise exception 'cancel the invoice first';
  end if;
  return new;
end $$;
create trigger guard before update on portal.charges for each row
  when (old.status <> 'quoted') execute function portal.guard_charge();

-- The number and the invoice are written together, so a failure leaves no gap.
create function portal.issue_invoice(p_charge uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h portal.charges; c portal.clients; b portal.business; d date := (now() at time zone 'Asia/Kolkata')::date; y int; n int; out_id uuid;
begin
  select * into h from portal.charges where id = p_charge for update;
  if h.id is null or h.status not in ('agreed', 'due', 'paid') then raise exception 'nothing to invoice'; end if;
  if exists (select 1 from portal.invoices where charge_id = h.id and cancelled_on is null) then raise exception 'already invoiced'; end if;
  select * into c from portal.clients where id = h.client_id;
  select * into b from portal.business;
  y := extract(year from d)::int - case when extract(month from d) < 4 then 1 else 0 end;
  insert into portal.invoice_counters values (y, 1) on conflict (fy) do update set last = portal.invoice_counters.last + 1 returning last into n;
  insert into portal.invoices (client_id, charge_id, fy, seq, number, issued_on, data, replaces) values
    (h.client_id, h.id, y, n, y || '-' || lpad(((y + 1) % 100)::text, 2, '0') || '/' || lpad(n::text, greatest(3, length(n::text)), '0'), d,
     jsonb_build_object('from', to_jsonb(b) - 'one' - 'gst_on', 'to', jsonb_build_object('name', c.name, 'address', c.address),
       'label', h.label, 'detail', h.detail, 'qty', 1, 'amount_paise', h.amount_paise, 'due_on', h.due_on),
     (select number from portal.invoices where charge_id = h.id order by fy desc, seq desc limit 1))
    returning id into out_id;
  return out_id;
end $$;

create function portal.cancel_invoice(p_invoice uuid, p_reason text) returns boolean
language sql security definer set search_path = '' as $$
  with done as (update portal.invoices set cancelled_on = (now() at time zone 'Asia/Kolkata')::date, cancel_reason = left(p_reason, 300)
    where id = p_invoice and cancelled_on is null returning 1)
  select exists (select 1 from done);
$$;

create function portal.add_review(p_body text, p_may_show boolean) returns void
language sql security definer set search_path = '' as $$
  insert into portal.reviews (client_id, person, business, body, may_show)
  select c.id, l.person_name, c.name, btrim(p_body), coalesce(p_may_show, false)
    from portal.clients c, portal.sessions s join portal.client_logins l on l.id = s.login_id
   where c.id = portal.me() and s.token_hash = nullif(current_setting('portal.session', true), '') and s.client_id = c.id
  on conflict (client_id) do nothing;
$$;

-- All the public may see of any client: words they allowed and Bipin approved.
create function portal.public_reviews() returns table (person text, business text, body text)
language sql stable security definer set search_path = '' as $$
  select r.person, r.business, r.body from portal.reviews r where r.status = 'approved' and r.may_show order by r.decided_at desc limit 6;
$$;

-- The one thing on Bipin's row that a client's screen needs.
create function portal.whatsapp() returns text
language sql stable security definer set search_path = '' as $$ select whatsapp from portal.business; $$;

create function portal.my_login() returns table (person_name text, language text)
language sql stable security definer set search_path = '' as $$
  select l.person_name, l.language from portal.sessions s join portal.client_logins l on l.id = s.login_id
   where s.token_hash = nullif(current_setting('portal.session', true), '') and s.client_id = portal.me();
$$;

create function portal.set_language(p_language text) returns void
language sql security definer set search_path = '' as $$
  update portal.client_logins l set language = p_language from portal.sessions s
   where s.login_id = l.id and s.token_hash = nullif(current_setting('portal.session', true), '') and s.client_id = portal.me();
$$;

create function portal.send_edit(p_edit uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update portal.site_edits set status = 'waiting', sent_at = now()
   where id = p_edit and client_id = portal.me() and status = 'ready';
  return found;
end $$;

-- The same price rule as approve_changes, for layout edits.
create function portal.guard_edit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from portal.charges where edit_id = new.id and status = 'quoted') then
    raise exception 'the client has not agreed the price yet';
  end if;
  return new;
end $$;
create trigger guard before update on portal.site_edits for each row
  when (old.status <> 'approved' and new.status = 'approved') execute function portal.guard_edit();

-- Free changes used this month, in India time. Declined and withdrawn changes never count.
create function portal.free_used(p_client uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from portal.changes
   where client_id = p_client and status = 'approved' and is_free_eligible
     and decided_at >= date_trunc('month', now(), 'Asia/Kolkata');
$$;
create function portal.free_changes_used() returns int
language sql stable security definer set search_path = '' as $$ select portal.free_used(portal.me()) $$;

-- Call before each prompt. Reserves the most it could cost, one at a time per client, or refuses.
create function portal.start_ai_turn(p_site uuid, p_edit uuid, p_prompt text, p_reserve_cents numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c     portal.clients;
  spent numeric;
  turn  uuid;
begin
  select * into c from portal.clients where id = portal.me() for update;
  if c.id is null then raise exception 'not signed in'; end if;
  if p_reserve_cents is null or p_reserve_cents <= 0 then raise exception 'a reserve is needed'; end if;
  select coalesce(sum(cost_cents), 0) into spent from portal.ai_turns
   where client_id = c.id and created_at >= date_trunc('month', now(), 'Asia/Kolkata');
  if spent + p_reserve_cents > c.ai_limit_cents then raise exception 'monthly limit reached'; end if;
  insert into portal.ai_turns (site_id, client_id, edit_id, prompt, cost_cents)
    values (p_site, c.id, p_edit, p_prompt, p_reserve_cents) returning id into turn;
  return turn;
end $$;

-- Public: called by the counter on a client's site. It can only add one.
create function portal.count_hit(p_site uuid, p_kind text, p_visitor text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  owner uuid;
begin
  if p_kind not in ('visit', 'enquiry') then raise exception 'unknown kind'; end if;
  select client_id into owner from portal.sites where id = p_site;
  if owner is null then return; end if;
  insert into portal.hits_seen (key, day) values (today || p_kind || p_site || p_visitor, today) on conflict do nothing;
  if not found then return; end if;
  insert into portal.site_stats as t (site_id, client_id, day, visits, enquiries)
    values (p_site, owner, today, (p_kind = 'visit')::int, (p_kind = 'enquiry')::int)
  on conflict (site_id, day) do update set
    visits = t.visits + excluded.visits, enquiries = t.enquiries + excluded.enquiries;
end $$;

-- Queues an email to Bipin when a client does something worth knowing.
create function portal.queue_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into portal.alerts (client_id, kind) values (new.client_id, tg_argv[0]) on conflict do nothing;
  return new;
end $$;
create trigger alert after update on portal.changes for each row
  when (old.status <> 'waiting' and new.status = 'waiting') execute function portal.queue_alert('change');
create trigger alert after update on portal.site_edits for each row
  when (old.status <> 'waiting' and new.status = 'waiting') execute function portal.queue_alert('edit');
create trigger alert after update on portal.needs for each row
  when (old.status = 'open' and new.status = 'answered') execute function portal.queue_alert('answer');
create trigger alert after insert on portal.work_requests for each row execute function portal.queue_alert('new_work');
create trigger alert after update on portal.charges for each row
  when (old.status = 'quoted' and new.status = 'agreed') execute function portal.queue_alert('agreed');
-- Only when the client refused. Bipin withdrawing his own price is not news to him.
create trigger alert_refused after update on portal.charges for each row
  when (old.status = 'quoted' and new.status = 'cancelled' and current_setting('portal.session', true) <> '')
  execute function portal.queue_alert('refused');

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'portal' loop
    execute format('alter table portal.%I enable row level security', t);
    execute format('create policy admin_all on portal.%I for all to portal_admin using (true) with check (true)', t);
  end loop;
  foreach t in array array['sites', 'site_stages', 'site_updates', 'site_fields', 'site_versions', 'photos', 'changes',
    'site_edits', 'ai_turns', 'needs', 'need_files', 'work_requests', 'charges', 'invoices', 'reviews', 'renewals', 'site_stats'] loop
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

create policy own_add on portal.need_files for insert to portal_client with check (client_id = (select portal.me()));
create policy own_add on portal.work_requests for insert to portal_client with check (client_id = (select portal.me()));
create policy own_answer on portal.needs for update to portal_client
  using (client_id = (select portal.me()) and status <> 'done')
  with check (client_id = (select portal.me()) and status = 'answered');

grant select, insert, update, delete on all tables in schema portal to portal_admin;
-- The one admin is created by a script Bipin runs once as the database owner. The server cannot add, remove or rename one.
revoke insert, update, delete on portal.admins from portal_admin;
revoke all on portal.setup_tickets from portal_admin;
grant update (password_hash, totp_secret, totp_last) on portal.admins to portal_admin;
-- Invoices are only ever made and cancelled by the two functions above: never edited, never removed, never renumbered.
revoke insert, update, delete on portal.invoices, portal.invoice_counters from portal_admin;
revoke insert, delete on portal.business from portal_admin;
-- A client's words are never edited for them.
revoke insert, update on portal.reviews from portal_admin;
grant update (status, decided_at) on portal.reviews to portal_admin;
grant select on portal.reviews to portal_client;

-- Named columns only: no notes, repository names, error text, phone numbers or hashes.
grant select (id, name, free_changes) on portal.clients to portal_client;
grant select (id, client_id, name, live_url, preview_url, checked_at, down_since) on portal.sites to portal_client;
grant select (id, site_id, client_id, number, status, created_at, live_at, restored_from) on portal.site_versions to portal_client;
grant select (id, site_id, client_id, title, status, preview_url, reply, created_at, sent_at, decided_at) on portal.site_edits to portal_client;
grant select (id, site_id, client_id, edit_id, prompt, reply, status, created_at) on portal.ai_turns to portal_client;
grant select on portal.needs, portal.need_files, portal.work_requests, portal.charges, portal.invoices, portal.renewals, portal.site_stats to portal_client;
grant update (answer, status) on portal.needs to portal_client;
grant insert (need_id, site_id, client_id, name, mime, bytes, data) on portal.need_files to portal_client;
grant insert (site_id, client_id, body) on portal.work_requests to portal_client;
grant select on portal.site_stages, portal.site_updates, portal.site_fields, portal.photos, portal.changes to portal_client;
grant insert (site_id, client_id, mime, bytes, width, height, data) on portal.photos to portal_client;
grant insert (site_id, client_id, field_id, new_value) on portal.changes to portal_client;
-- old_value and sent_at are set by the trigger, which does not need a grant.
grant update (new_value, status) on portal.changes to portal_client;
grant delete on portal.changes to portal_client;

revoke execute on all functions in schema portal from public;
grant execute on function portal.me(), portal.send_drafts(uuid), portal.add_review(text, boolean), portal.public_reviews(), portal.whatsapp() to portal_client;
grant execute on function portal.allow_try(text, int, interval, interval), portal.clear_tries(text),
  portal.find_login(text), portal.open_session(uuid, text), portal.close_session(text) to portal_client;
grant execute on function portal.agree_charge(uuid), portal.refuse_charge(uuid), portal.my_login(), portal.set_language(text),
  portal.send_edit(uuid), portal.free_changes_used(),
  portal.start_ai_turn(uuid, uuid, text, numeric), portal.count_hit(uuid, text, text) to portal_client;
grant execute on function portal.approve_changes(uuid, uuid[]), portal.restore_version(uuid, int),
  portal.new_version(portal.sites, int), portal.free_used(uuid), portal.allow_try(text, int, interval, interval), portal.clear_tries(text),
  portal.ticket_ok(text), portal.claim_admin(text, text, text, text, bigint),
  portal.issue_invoice(uuid), portal.cancel_invoice(uuid, text) to portal_admin;
