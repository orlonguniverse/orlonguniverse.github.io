-- Stage 8H corrective migration: qualify columns that conflict with
-- output parameter names in discover_easter_egg().
create or replace function public.discover_easter_egg(p_egg_id uuid)
returns table(
  id uuid, egg_code text, title text, description text, icon_url text,
  reveal_image_url text, audio_url text, animation_style text,
  animation_duration_ms integer, discovered_at timestamptz, already_discovered boolean
)
language plpgsql security definer set search_path=public
as $$
declare
  v_user uuid := auth.uid();
  v_egg public.orlong_easter_eggs%rowtype;
  v_date timestamptz;
  v_existing boolean := false;
begin
  if v_user is null then
    raise exception 'Sign in to collect Easter Egg cards';
  end if;

  select e.* into v_egg
  from public.orlong_easter_eggs as e
  where e.id = p_egg_id and e.is_active = true;

  if not found then
    raise exception 'This Easter egg is no longer available';
  end if;

  insert into public.orlong_easter_egg_discoveries as d(egg_id, reader_id)
  values (v_egg.id, v_user)
  on conflict (egg_id, reader_id) do nothing
  returning d.discovered_at into v_date;

  if v_date is null then
    v_existing := true;
    select d.discovered_at into v_date
    from public.orlong_easter_egg_discoveries as d
    where d.egg_id = v_egg.id and d.reader_id = v_user;
  end if;

  return query
  select v_egg.id, v_egg.egg_code, 'Easter Egg'::text,
    v_egg.description, v_egg.icon_url, v_egg.reveal_image_url,
    v_egg.audio_url, v_egg.animation_style, v_egg.animation_duration_ms,
    v_date, v_existing;
end;
$$;

grant execute on function public.discover_easter_egg(uuid) to authenticated;
