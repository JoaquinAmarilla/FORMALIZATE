create table if not exists public.profile_education (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  institution text not null default '',
  program text not null,
  description text not null default '',
  period text not null default '',
  credential_url text,
  evidence_status text not null default 'declared' check (evidence_status in ('declared','verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profile_education_profile_id_idx on public.profile_education(profile_id);
alter table public.profile_education enable row level security;
grant select on public.profile_education to anon, authenticated;
grant insert, update, delete on public.profile_education to authenticated;
create policy "Education follows profile visibility" on public.profile_education for select to anon, authenticated
using (exists (select 1 from public.profiles p where p.id = profile_education.profile_id and (p.is_public or p.id = (select auth.uid()))));
create policy "Owners manage their education" on public.profile_education for all to authenticated
using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
