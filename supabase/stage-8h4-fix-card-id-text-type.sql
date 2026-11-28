-- Stage 8H.4 — Keep Easter Egg reward references compatible with Card Studio IDs.
-- card_catalogue.card_id is TEXT (for example, "whistle"), not UUID.
-- The previous 8H.3 migration incorrectly converted this foreign-key value to UUID.

alter table public.orlong_easter_eggs
  alter column collectible_card_id type text
  using collectible_card_id::text;

drop function if exists public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean,uuid);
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
    where c.card_id=p_collectible_card_id and c.is_active=true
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

grant execute on function public.moderator_list_easter_eggs() to authenticated;
grant execute on function public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean,text) to authenticated;
