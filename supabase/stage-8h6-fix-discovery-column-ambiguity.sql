-- Stage 8H.6 — Harden Easter Egg collection against PL/pgSQL output-column ambiguity.
-- All table columns are explicitly qualified; this also prevents future RETURNS TABLE names
-- such as discovered_at from shadowing identically named database columns.

create or replace function public.discover_easter_egg(p_egg_id uuid)
returns table(
  id uuid, egg_code text, title text, description text, icon_url text,
  reveal_image_url text, audio_url text, animation_style text,
  animation_duration_ms integer, discovered_at timestamptz, already_discovered boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_egg public.orlong_easter_eggs%rowtype;
  v_discovered_at timestamptz;
  v_already_discovered boolean := false;
begin
  if v_user_id is null then
    raise exception 'Sign in to collect Easter Egg cards';
  end if;

  select e.*
    into v_egg
    from public.orlong_easter_eggs as e
   where e.id = p_egg_id
     and e.is_active = true;

  if not found then
    raise exception 'This Easter egg is no longer available';
  end if;

  if v_egg.collectible_card_id is null then
    raise exception 'This Easter Egg has not yet been linked to a collectible card. Please contact a moderator.';
  end if;

  -- Alias the INSERT target and qualify RETURNING. The output parameter
  -- discovered_at must never be allowed to collide with the table column.
  insert into public.orlong_easter_egg_discoveries as egg_discovery
    (egg_id, reader_id)
  values
    (v_egg.id, v_user_id)
  on conflict (egg_id, reader_id) do nothing
  returning egg_discovery.discovered_at into v_discovered_at;

  if v_discovered_at is null then
    v_already_discovered := true;
    select existing_discovery.discovered_at
      into v_discovered_at
      from public.orlong_easter_egg_discoveries as existing_discovery
     where existing_discovery.egg_id = v_egg.id
       and existing_discovery.reader_id = v_user_id;
  else
    -- Award one ordinary physical catalogue card only for a first discovery.
    insert into public.reader_card_copies as awarded_copy
      (card_id, owner_user_id)
    values
      (v_egg.collectible_card_id, v_user_id);
  end if;

  return query
  select
    v_egg.id,
    v_egg.egg_code,
    'Easter Egg'::text,
    v_egg.description,
    v_egg.icon_url,
    v_egg.reveal_image_url,
    v_egg.audio_url,
    v_egg.animation_style,
    v_egg.animation_duration_ms,
    v_discovered_at,
    v_already_discovered;
end;
$$;

revoke all on function public.discover_easter_egg(uuid) from public;
grant execute on function public.discover_easter_egg(uuid) to authenticated;
