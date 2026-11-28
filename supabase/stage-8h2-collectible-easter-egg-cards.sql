-- Stage 8H.2 — Convert Easter Egg rewards into normal collectible cards.
-- Each Easter Egg is linked to a card_catalogue record. Discovering it grants
-- one physical copy through the same reader_card_copies table as other cards.

alter table public.orlong_easter_eggs
  add column if not exists collectible_card_id text;

create index if not exists orlong_easter_eggs_collectible_card_idx
  on public.orlong_easter_eggs(collectible_card_id);

drop function if exists public.moderator_list_easter_eggs();
create function public.moderator_list_easter_eggs()
returns table (
  id uuid, egg_number bigint, egg_code text, title text, description text,
  trigger_type text, trigger_value text, icon_url text, reveal_image_url text,
  audio_url text, animation_style text, animation_duration_ms integer,
  is_active boolean, created_at timestamptz, collectible_card_id text
)
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_reader_moderator() then
    raise exception 'Moderator access required';
  end if;
  return query
  select e.id,e.egg_number,e.egg_code,e.title,e.description,e.trigger_type,
    e.trigger_value,e.icon_url,e.reveal_image_url,e.audio_url,e.animation_style,
    e.animation_duration_ms,e.is_active,e.created_at,e.collectible_card_id
  from public.orlong_easter_eggs as e
  order by e.egg_number;
end;
$$;

drop function if exists public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean);
create function public.moderator_save_easter_egg(
  p_id uuid,
  p_title text,
  p_description text,
  p_trigger_type text,
  p_trigger_value text,
  p_icon_url text,
  p_reveal_image_url text,
  p_audio_url text,
  p_animation_style text,
  p_animation_duration_ms integer,
  p_is_active boolean,
  p_collectible_card_id text
)
returns table(id uuid, egg_code text, collectible_card_id text)
language plpgsql security definer set search_path=public
as $$
declare
  v_id uuid;
  v_code text;
begin
  if not public.is_reader_moderator() then
    raise exception 'Moderator access required';
  end if;
  if p_collectible_card_id is null or not exists (
    select 1 from public.card_catalogue as c
    where c.id=p_collectible_card_id and c.is_active=true
  ) then
    raise exception 'Choose an active collectible card from Card Studio before saving this Easter Egg';
  end if;
  if p_trigger_type not in ('secret_phrase','click_target','page_visit','floating_icon') then
    raise exception 'Choose a valid discovery trigger';
  end if;
  if nullif(trim(p_trigger_value),'') is null then
    raise exception 'A trigger value is required';
  end if;
  if p_animation_style not in ('crack','fade','burst','glitch','none') then
    raise exception 'Choose a valid reveal animation';
  end if;
  if p_animation_duration_ms < 300 or p_animation_duration_ms > 10000 then
    raise exception 'Animation duration must be between 300 and 10000 milliseconds';
  end if;
  if p_icon_url is not null and p_icon_url not like 'https://%' then raise exception 'Icon URL must use HTTPS'; end if;
  if p_reveal_image_url is not null and p_reveal_image_url not like 'https://%' then raise exception 'Reveal image URL must use HTTPS'; end if;
  if p_audio_url is not null and p_audio_url not like 'https://%' then raise exception 'Audio URL must use HTTPS'; end if;

  if p_id is null then
    insert into public.orlong_easter_eggs(
      title,description,trigger_type,trigger_value,icon_url,reveal_image_url,
      audio_url,animation_style,animation_duration_ms,is_active,collectible_card_id
    )
    values (
      coalesce(nullif(trim(p_title),''),'Easter Egg'),coalesce(p_description,''),
      p_trigger_type,trim(p_trigger_value),nullif(p_icon_url,''),
      nullif(p_reveal_image_url,''),nullif(p_audio_url,''),p_animation_style,
      p_animation_duration_ms,coalesce(p_is_active,true),p_collectible_card_id
    )
    returning orlong_easter_eggs.id,orlong_easter_eggs.egg_code into v_id,v_code;
  else
    update public.orlong_easter_eggs as e set
      title=coalesce(nullif(trim(p_title),''),'Easter Egg'),
      description=coalesce(p_description,''),trigger_type=p_trigger_type,
      trigger_value=trim(p_trigger_value),icon_url=nullif(p_icon_url,''),
      reveal_image_url=nullif(p_reveal_image_url,''),audio_url=nullif(p_audio_url,''),
      animation_style=p_animation_style,animation_duration_ms=p_animation_duration_ms,
      is_active=coalesce(p_is_active,true),collectible_card_id=p_collectible_card_id,
      updated_at=now()
    where e.id=p_id
    returning e.id,e.egg_code into v_id,v_code;
    if v_id is null then raise exception 'Easter egg not found'; end if;
  end if;
  return query select v_id,v_code,p_collectible_card_id;
end;
$$;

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
  where e.id=p_egg_id and e.is_active=true;

  if not found then
    raise exception 'This Easter egg is no longer available';
  end if;
  if v_egg.collectible_card_id is null then
    raise exception 'This Easter Egg has not yet been linked to a collectible card. Please contact a moderator.';
  end if;

  insert into public.orlong_easter_egg_discoveries(egg_id,reader_id)
  values(v_egg.id,v_user)
  on conflict(egg_id,reader_id) do nothing
  returning discovered_at into v_date;

  if v_date is null then
    v_existing := true;
    select d.discovered_at into v_date
    from public.orlong_easter_egg_discoveries as d
    where d.egg_id=v_egg.id and d.reader_id=v_user;
  else
    -- Award the real catalogue card through the ordinary binder inventory.
    insert into public.reader_card_copies(card_id,owner_user_id)
    values(v_egg.collectible_card_id,v_user);
  end if;

  return query
  select v_egg.id,v_egg.egg_code,'Easter Egg'::text,v_egg.description,
    v_egg.icon_url,v_egg.reveal_image_url,v_egg.audio_url,
    v_egg.animation_style,v_egg.animation_duration_ms,v_date,v_existing;
end;
$$;

grant execute on function public.moderator_list_easter_eggs() to authenticated;
grant execute on function public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean,text) to authenticated;
grant execute on function public.discover_easter_egg(uuid) to authenticated;
