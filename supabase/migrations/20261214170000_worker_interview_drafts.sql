-- Private draft only; never a publication or verification authorization.
create table public.worker_interview_drafts (
  profile_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  script_version text not null check (char_length(script_version) between 1 and 80),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 65536),
  question_id text not null default 'intro' check (char_length(question_id) between 1 and 120),
  stage text not null default 'interview' check (stage in ('interview', 'review')),
  introduction text not null default '' check (char_length(introduction) <= 2000),
  revision bigint not null default 1 check (revision > 0),
  primary key (profile_id, script_version)
);
alter table public.worker_interview_drafts enable row level security;
alter table public.worker_interview_drafts force row level security;
revoke all on public.worker_interview_drafts from public, anon, authenticated;
grant select, delete on public.worker_interview_drafts to authenticated;
grant insert (profile_id, script_version, answers, question_id, stage, introduction) on public.worker_interview_drafts to authenticated;
grant update (answers, question_id, stage, introduction) on public.worker_interview_drafts to authenticated;
create policy draft_select on public.worker_interview_drafts for select to authenticated using ((select auth.uid()) = profile_id);
create policy draft_insert on public.worker_interview_drafts for insert to authenticated with check ((select auth.uid()) = profile_id);
create policy draft_update on public.worker_interview_drafts for update to authenticated using ((select auth.uid()) = profile_id) with check ((select auth.uid()) = profile_id);
create policy draft_delete on public.worker_interview_drafts for delete to authenticated using ((select auth.uid()) = profile_id);

-- Server-managed revision for atomic conditional updates from clients.
create function public.bump_worker_interview_draft_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
create trigger worker_interview_draft_revision before update on public.worker_interview_drafts
for each row execute function public.bump_worker_interview_draft_revision();

