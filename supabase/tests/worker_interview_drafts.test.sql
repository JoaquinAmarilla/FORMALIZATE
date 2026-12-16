-- Run ONLY against a disposable local Supabase instance with the migration applied.
-- supabase test db (pgTAP). All fixtures are synthetic and rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(14);
insert into auth.users (id, email) values
 ('d1000000-0000-4000-8000-000000000001','draft-test-a@example.invalid'),
 ('d1000000-0000-4000-8000-000000000002','draft-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
select lives_ok($$insert into public.worker_interview_drafts(script_version,answers) values ('test-v1','{"intro":"Albañilería"}')$$,'owner can create draft');
select is((select count(*) from public.worker_interview_drafts where script_version='test-v1'),1::bigint,'owner can resume draft');
select lives_ok($$update public.worker_interview_drafts set stage='review' where script_version='test-v1'$$,'owner can edit draft');
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
select is((select count(*) from public.worker_interview_drafts where script_version='test-v1'),0::bigint,'other user cannot read draft');
select is((with changed as (update public.worker_interview_drafts set stage='interview' where script_version='test-v1' returning 1) select count(*) from changed),0::bigint,'other user cannot update draft');
select throws_ok($$insert into public.worker_interview_drafts(profile_id,script_version) values ('d1000000-0000-4000-8000-000000000001','forged')$$,'42501',null,'other user cannot forge ownership');
select is((with removed as (delete from public.worker_interview_drafts where script_version='test-v1' returning 1) select count(*) from removed),0::bigint,'other user cannot delete draft');
reset role;
set local role anon;
select throws_ok($$select * from public.worker_interview_drafts$$,'42501',null,'anonymous cannot read drafts');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
select throws_ok($update public.worker_interview_drafts set profile_id='d1000000-0000-4000-8000-000000000002' where script_version='test-v1'$,'42501',null,'owner cannot transfer draft');
select throws_ok($update public.worker_interview_drafts set script_version='test-v2' where script_version='test-v1'$,'42501',null,'owner cannot change script version');
select throws_ok($update public.worker_interview_drafts set answers='[]'::jsonb where script_version='test-v1'$,'23514',null,'answers must be an object');
select throws_ok($update public.worker_interview_drafts set stage='published' where script_version='test-v1'$,'23514',null,'draft cannot enter published stage');
select is((with removed as (delete from public.worker_interview_drafts where script_version='test-v1' returning 1) select count(*) from removed),1::bigint,'owner can delete draft');
select is((select count(*) from public.worker_interview_drafts where script_version='test-v1'),0::bigint,'deleted draft cannot be resumed');
reset role;
select * from finish();
rollback;
