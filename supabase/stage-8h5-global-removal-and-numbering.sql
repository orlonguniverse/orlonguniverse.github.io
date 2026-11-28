-- Stage 8H.5 — Global Easter Egg retirement and moderator-controlled numbering.
-- Manual numbers may fill gaps left by deleted eggs; the unique constraint prevents collisions.

drop function if exists public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean,text);

create function public.moderator_save_easter_egg(
  p_id uuid, p_title text, p_description text, p_trigger_type text, p_trigger_value text,
  p_icon_url text, p_reveal_image_url text, p_audio_url text, p_animation_style text,
  p_animation_duration_ms integer, p_is_active boolean, p_collectible_card_id text,
  p_egg_number bigint default null
) returns table(id uuid, egg_code text, collectible_card_id text)
language plpgsql security definer set search_path=public
as $$
declare v_id uuid; v_code text; v_number bigint;
begin
  if not public.is_reader_moderator() then raise exception 'Moderator access required'; end if;
  if p_collectible_card_id is null or not exists (select 1 from public.card_catalogue c where c.card_id=p_collectible_card_id and c.is_active=true) then
    raise exception 'Choose an active collectible card from Card Studio before saving this Easter Egg';
  end if;
  if p_trigger_type not in ('secret_phrase','click_target','page_visit','floating_icon') then raise exception 'Choose a valid discovery trigger'; end if;
  if nullif(trim(p_trigger_value),'') is null then raise exception 'A trigger value is required'; end if;
  if p_animation_style not in ('crack','fade','burst','glitch','none') then raise exception 'Choose a valid reveal animation'; end if;
  if p_animation_duration_ms < 300 or p_animation_duration_ms > 10000 then raise exception 'Animation duration must be between 300 and 10000 milliseconds'; end if;
  if p_egg_number is not null and p_egg_number < 1 then raise exception 'Easter Egg number must be at least 1'; end if;
  if p_icon_url is not null and p_icon_url not like 'https://%' then raise exception 'Icon URL must use HTTPS'; end if;
  if p_reveal_image_url is not null and p_reveal_image_url not like 'https://%' then raise exception 'Reveal image URL must use HTTPS'; end if;
  if p_audio_url is not null and p_audio_url not like 'https://%' then raise exception 'Audio URL must use HTTPS'; end if;
  if p_id is null then
    v_number := coalesce(p_egg_number,nextval('public.orlong_easter_egg_number_seq'));
    insert into public.orlong_easter_eggs(egg_number,title,description,trigger_type,trigger_value,icon_url,reveal_image_url,audio_url,animation_style,animation_duration_ms,is_active,collectible_card_id)
    values(v_number,coalesce(nullif(trim(p_title),''),'Easter Egg'),coalesce(p_description,''),p_trigger_type,trim(p_trigger_value),nullif(p_icon_url,''),nullif(p_reveal_image_url,''),nullif(p_audio_url,''),p_animation_style,p_animation_duration_ms,coalesce(p_is_active,true),p_collectible_card_id)
    returning orlong_easter_eggs.id,orlong_easter_eggs.egg_code,orlong_easter_eggs.egg_number into v_id,v_code,v_number;
  else
    update public.orlong_easter_eggs e set egg_number=coalesce(p_egg_number,e.egg_number),title=coalesce(nullif(trim(p_title),''),'Easter Egg'),description=coalesce(p_description,''),trigger_type=p_trigger_type,trigger_value=trim(p_trigger_value),icon_url=nullif(p_icon_url,''),reveal_image_url=nullif(p_reveal_image_url,''),audio_url=nullif(p_audio_url,''),animation_style=p_animation_style,animation_duration_ms=p_animation_duration_ms,is_active=coalesce(p_is_active,true),collectible_card_id=p_collectible_card_id,updated_at=now()
    where e.id=p_id returning e.id,e.egg_code,e.egg_number into v_id,v_code,v_number;
    if v_id is null then raise exception 'Easter egg not found'; end if;
  end if;
  perform setval('public.orlong_easter_egg_number_seq',greatest(v_number,coalesce((select max(e.egg_number) from public.orlong_easter_eggs e),v_number)),true);
  return query select v_id,v_code,p_collectible_card_id;
exception when unique_violation then
  raise exception 'That Easter Egg number is already in use. Choose another number or edit the existing Easter Egg.';
end;
$$;

grant execute on function public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean,text,bigint) to authenticated;
