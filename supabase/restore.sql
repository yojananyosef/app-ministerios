-- ============================================================
-- Restauracion completa de app_ministerios (Supabase)
-- Ejecuta este archivo COMPLETO en el SQL Editor de Supabase.
-- Es idempotente: se puede volver a ejecutar sin duplicar datos.
-- ============================================================

-- ---------- 1. Esquema ----------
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


-- ---------- 2. Politicas RLS ----------
create table if not exists public.public_submissions (
	id uuid primary key default gen_random_uuid(),
	form_type text not null,
	data jsonb not null,
	files jsonb,
	created_at timestamptz not null default now()
);

alter table public.public_submissions enable row level security;

drop policy if exists public_submissions_insert_policy on public.public_submissions;
create policy public_submissions_insert_policy
on public.public_submissions
for insert
to anon, authenticated
with check (true);

drop policy if exists public_submissions_select_policy on public.public_submissions;
create policy public_submissions_select_policy
on public.public_submissions
for select
to anon, authenticated
using (true);

alter table public.survey_submissions enable row level security;

drop policy if exists survey_submissions_select_policy on public.survey_submissions;
create policy survey_submissions_select_policy
on public.survey_submissions
for select
to anon, authenticated
using (true);

drop policy if exists survey_submissions_insert_policy on public.survey_submissions;
create policy survey_submissions_insert_policy
on public.survey_submissions
for insert
to anon, authenticated
with check (true);

-- ---------- 3. Ministerios ----------
insert into ministries (id, name, username, shared_password, leader_pin, leader_detailed_enabled)
values
  ('aproas', 'Aproas', 'aproas', 'aproas123', '9090', false),
  ('manos-obra', 'Manos a la Obra', 'manosalaobra', 'manos123', '8080', false),
  ('mapu', 'Mapu', 'mapu', 'mapu123', '7070', false),
  ('aromos', 'Aromos', 'aromos', 'aromos123', '6060', false),
  ('consultorio-biblico', 'Consultorio Biblico', 'consultoriobiblico', 'cb123', '5050', false),
  ('puma', 'Puma', 'puma', 'puma123', '4040', false)
on conflict (id) do update
set name = excluded.name,
    username = excluded.username,
    shared_password = excluded.shared_password,
    leader_pin = excluded.leader_pin,
    leader_detailed_enabled = excluded.leader_detailed_enabled;

-- ---------- 4. Verificacion ----------
select 'ministries' as tabla, count(*) as filas from public.ministries
union all select 'survey_submissions', count(*) from public.survey_submissions
union all select 'public_submissions', count(*) from public.public_submissions
union all select 'audit_logs', count(*) from public.audit_logs;
