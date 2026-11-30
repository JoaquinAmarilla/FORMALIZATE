create or replace function public.enforce_experience_media_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile_id uuid;
  v_media_count integer;
begin
  -- Serialize concurrent uploads for the same experience.
  select e.profile_id
    into v_profile_id
    from public.experiences e
   where e.id = new.experience_id
   for update;

  if not found then
    raise exception 'Experience not found'
      using errcode = '23503';
  end if;

  select count(*)
    into v_media_count
    from public.experience_media em
   where em.experience_id = new.experience_id;

  if v_media_count >= 10 then
    raise exception 'An experience can have at most 10 photos'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_experience_media_limit() from public, anon, authenticated;

drop trigger if exists enforce_experience_media_limit on public.experience_media;

create trigger enforce_experience_media_limit
before insert on public.experience_media
for each row
execute function public.enforce_experience_media_limit();
