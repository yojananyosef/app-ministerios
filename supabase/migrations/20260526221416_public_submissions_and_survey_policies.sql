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
