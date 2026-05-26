create table if not exists ministries (
  id text primary key,
  name text not null unique,
  username text not null unique,
  shared_password text not null,
  leader_pin text not null,
  leader_detailed_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  ministry_id text not null references ministries(id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('admin', 'leader', 'member')),
  created_at timestamptz not null default now()
);

create table if not exists survey_submissions (
  id uuid primary key default gen_random_uuid(),
  ministry_id text not null references ministries(id) on delete cascade,
  ministry_name text not null,
  role text not null check (role in ('admin', 'leader', 'member')),
  participant text not null,
  demographics jsonb not null,
  answers jsonb not null,
  dimension_scores jsonb not null,
  total_score int not null,
  total_max int not null default 96,
  created_at timestamptz not null default now()
);

alter table survey_submissions enable row level security;

drop policy if exists survey_submissions_select_policy on survey_submissions;
create policy survey_submissions_select_policy
on survey_submissions
for select
to anon, authenticated
using (true);

drop policy if exists survey_submissions_insert_policy on survey_submissions;
create policy survey_submissions_insert_policy
on survey_submissions
for insert
to anon, authenticated
with check (true);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  actor_role text not null,
  ministry_id text,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public_submissions (
  id uuid primary key default gen_random_uuid(),
  form_type text not null,
  data jsonb not null,
  files jsonb,
  created_at timestamptz not null default now()
);

alter table public_submissions enable row level security;

drop policy if exists public_submissions_insert_policy on public_submissions;
create policy public_submissions_insert_policy
on public_submissions
for insert
to anon, authenticated
with check (true);

drop policy if exists public_submissions_select_policy on public_submissions;
create policy public_submissions_select_policy
on public_submissions
for select
to anon, authenticated
using (true);

