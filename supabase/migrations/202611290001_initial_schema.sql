-- Formalizate: initial Supabase schema
-- Apply with: supabase db push (after linking a project) or the SQL editor.
begin;

create extension if not exists pgcrypto;

create type public.account_role as enum ('worker', 'contractor', 'hirer');
create type public.opportunity_type as enum ('employment', 'service');
create type public.opportunity_status as enum ('draft', 'published', 'paused', 'closed');
create type public.application_status as enum ('received', 'reviewing', 'contacted', 'accepted', 'rejected', 'withdrawn');
create type public.reference_status as enum ('pending', 'accepted', 'declined');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  headline text not null default '',
  location text not null default '',
  bio text not null default '',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profile_private (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  phone text,
  updated_at timestamptz not null default now()
);

create table public.profile_roles (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role public.account_role not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, role)
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  trade text,
  created_at timestamptz not null default now()
);

create table public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid references public.skills(id) on delete set null,
  skill_name text not null,
  level text not null check (level in ('Inicial', 'Intermedio', 'Avanzado')),
  evidence text not null default 'declared' check (evidence in ('declared', 'supported', 'certified')),
  created_at timestamptz not null default now(),
  unique (profile_id, skill_name)
);

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_title text not null,
  organization_name text not null default '',
  description text not null default '',
  period text not null default '',
  created_at timestamptz not null default now()
);

create table public.activity_posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  description text,
  created_at timestamptz not null default now(),
  check (coalesce(length(description), 0) > 0)
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organization_type text not null default 'company' check (organization_type in ('company', 'independent_team', 'institution')),
  description text not null default '',
  location text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (organization_id, profile_id)
);

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_org and profile_id = auth.uid()
  );
$$;

create or replace function public.can_manage_org(target_org uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = target_org and profile_id = auth.uid()
      and member_role in ('owner', 'admin')
  );
$$;

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null references public.profiles(id) on delete restrict,
  organization_id uuid references public.organizations(id) on delete set null,
  type public.opportunity_type not null,
  status public.opportunity_status not null default 'draft',
  title text not null,
  description text not null,
  location text not null,
  skills text[] not null default '{}',
  people_needed integer not null default 1 check (people_needed > 0),
  price_mode text check (price_mode in ('public', 'quote')),
  public_price text,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (type = 'employment' and price_mode is null and public_price is null)
    or (type = 'service' and price_mode is not null)
  ),
  check (price_mode <> 'public' or public_price is not null)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '',
  status public.application_status not null default 'received',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (opportunity_id, applicant_id)
);

create table public.work_references (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  relationship text not null,
  message text not null,
  status public.reference_status not null default 'pending',
  public_profile_accepted boolean not null default false,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (worker_id <> author_id),
  check (not public_profile_accepted or status = 'accepted')
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index opportunities_search_idx on public.opportunities using gin (skills);
create index opportunities_status_created_idx on public.opportunities (status, created_at desc);
create index applications_opportunity_idx on public.applications (opportunity_id, created_at desc);
create index references_worker_idx on public.work_references (worker_id, created_at desc);
create index profile_skills_profile_idx on public.profile_skills (profile_id);
create index experiences_profile_idx on public.experiences (profile_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger opportunities_updated_at before update on public.opportunities
for each row execute function public.set_updated_at();
create trigger applications_updated_at before update on public.applications
for each row execute function public.set_updated_at();

-- Create the matching profile after Supabase Auth creates an account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.profile_private (profile_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- The creator becomes the initial organization owner automatically.
create or replace function public.add_organization_owner()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.organization_members (organization_id, profile_id, member_role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger on_organization_created
  after insert on public.organizations
  for each row execute procedure public.add_organization_owner();

-- Applicants may only withdraw their own application. Opportunity owners manage
-- the review status. Identity and opportunity linkage are immutable.
create or replace function public.guard_application_update()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.id <> old.id or new.applicant_id <> old.applicant_id
     or new.opportunity_id <> old.opportunity_id or new.created_at <> old.created_at
     or new.message <> old.message then
    raise exception 'Application identity and message are immutable';
  end if;

  if auth.uid() = old.applicant_id then
    if new.status <> 'withdrawn' then
      raise exception 'Applicants may only withdraw their own application';
    end if;
  elsif not exists (
    select 1 from public.opportunities o
    where o.id = old.opportunity_id
      and (o.publisher_id = auth.uid()
        or (o.organization_id is not null and public.can_manage_org(o.organization_id)))
  ) then
    raise exception 'Not authorized to update this application';
  elsif new.status = 'withdrawn' then
    raise exception 'Only applicants may withdraw their application';
  end if;

  return new;
end;
$$;

create trigger guard_application_update
  before update on public.applications
  for each row execute function public.guard_application_update();

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
grant select, insert, update on public.profile_private to authenticated;
alter table public.profile_roles enable row level security;
alter table public.skills enable row level security;
alter table public.profile_skills enable row level security;
alter table public.experiences enable row level security;
alter table public.activity_posts enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.work_references enable row level security;
alter table public.audit_events enable row level security;

create policy "Public profiles are viewable; owners can view private profiles"
on public.profiles for select to anon, authenticated
using (is_public or id = auth.uid());
-- Public profile columns intentionally exclude contact details.
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, headline, location, bio, is_public, created_at, updated_at)
  on public.profiles to anon, authenticated;
grant insert (id, full_name, headline, location, bio, is_public)
  on public.profiles to authenticated;
grant update (full_name, headline, location, bio, is_public)
  on public.profiles to authenticated;

create policy "Owners read private contact details"
on public.profile_private for select to authenticated
using (profile_id = auth.uid());
create policy "Owners create private contact details"
on public.profile_private for insert to authenticated
with check (profile_id = auth.uid());
create policy "Owners update private contact details"
on public.profile_private for update to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "Users create their own profile"
on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update their own profile"
on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Roles are visible with their profile"
on public.profile_roles for select to anon, authenticated
using (exists (select 1 from public.profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "Users manage their own roles"
on public.profile_roles for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "Skills catalog is readable"
on public.skills for select to anon, authenticated using (true);
create policy "Profile skills follow profile visibility"
on public.profile_skills for select to anon, authenticated
using (exists (select 1 from public.profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "Owners manage profile skills"
on public.profile_skills for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "Experiences follow profile visibility"
on public.experiences for select to anon, authenticated
using (exists (select 1 from public.profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "Owners manage experiences"
on public.experiences for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "Activity follows profile visibility"
on public.activity_posts for select to anon, authenticated
using (exists (select 1 from public.profiles p where p.id = profile_id and (p.is_public or p.id = auth.uid())));
create policy "Owners manage activity"
on public.activity_posts for all to authenticated
using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "Organization members can view organizations"
on public.organizations for select to authenticated
using (public.is_org_member(id));
create policy "Authenticated users create organizations"
on public.organizations for insert to authenticated
with check (created_by = auth.uid());
create policy "Organization admins update organizations"
on public.organizations for update to authenticated
using (public.can_manage_org(id)) with check (public.can_manage_org(id));
create policy "Organization admins manage memberships"
on public.organization_members for all to authenticated
using (public.can_manage_org(organization_id))
with check (public.can_manage_org(organization_id));

create policy "Published opportunities are publicly readable"
on public.opportunities for select to anon, authenticated
using (status = 'published' or publisher_id = auth.uid()
  or (organization_id is not null and public.is_org_member(organization_id)));
create policy "Users create opportunities for themselves or their organization"
on public.opportunities for insert to authenticated
with check (
  publisher_id = auth.uid()
  and (organization_id is null or public.can_manage_org(organization_id))
);
create policy "Publishers and organization admins update opportunities"
on public.opportunities for update to authenticated
using (publisher_id = auth.uid() or (organization_id is not null and public.can_manage_org(organization_id)))
with check (publisher_id = auth.uid() or (organization_id is not null and public.can_manage_org(organization_id)));
create policy "Publishers and organization admins delete opportunities"
on public.opportunities for delete to authenticated
using (publisher_id = auth.uid() or (organization_id is not null and public.can_manage_org(organization_id)));

create policy "Applicants and opportunity owners can view applications"
on public.applications for select to authenticated
using (
  applicant_id = auth.uid()
  or exists (
    select 1 from public.opportunities o
    where o.id = opportunity_id
      and (o.publisher_id = auth.uid() or (o.organization_id is not null and public.can_manage_org(o.organization_id)))
  )
);
create policy "Workers apply as themselves"
on public.applications for insert to authenticated
with check (
  applicant_id = auth.uid()
  and exists (select 1 from public.opportunities o where o.id = opportunity_id and o.status = 'published')
);
create policy "Applicants and publishers update application status"
on public.applications for update to authenticated
using (
  applicant_id = auth.uid()
  or exists (
    select 1 from public.opportunities o
    where o.id = opportunity_id
      and (o.publisher_id = auth.uid() or (o.organization_id is not null and public.can_manage_org(o.organization_id)))
  )
)
with check (
  applicant_id = auth.uid()
  or exists (
    select 1 from public.opportunities o
    where o.id = opportunity_id
      and (o.publisher_id = auth.uid() or (o.organization_id is not null and public.can_manage_org(o.organization_id)))
  )
);
revoke update on public.applications from anon, authenticated;
grant update (status) on public.applications to authenticated;

create policy "References visible to author, worker, or public after acceptance"
on public.work_references for select to anon, authenticated
using (
  author_id = auth.uid()
  or worker_id = auth.uid()
  or (status = 'accepted' and public_profile_accepted
      and exists (select 1 from public.profiles p where p.id = worker_id and p.is_public))
);
create policy "A referee can issue a reference without prior approval"
on public.work_references for insert to authenticated
with check (author_id = auth.uid() and worker_id <> auth.uid());
create policy "Only the referenced worker can accept or decline publication"
on public.work_references for update to authenticated
using (worker_id = auth.uid())
with check (worker_id = auth.uid() and (not public_profile_accepted or status = 'accepted'));
revoke update on public.work_references from anon, authenticated;
grant update (status, public_profile_accepted, responded_at) on public.work_references to authenticated;

-- Audit events are server-managed only; no direct client policies are created.

-- Private bucket: media is not exposed through permanent public URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', false, 10485760, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;

create policy "Users upload into their own media folder"
on storage.objects for insert to authenticated
with check (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users view their own media"
on storage.objects for select to authenticated
using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own media"
on storage.objects for delete to authenticated
using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);

commit;
