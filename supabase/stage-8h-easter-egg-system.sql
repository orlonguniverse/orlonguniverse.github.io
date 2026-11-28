-- Stage 8H.1 — Orlong Easter Egg System
-- Configurable moderator-managed discoveries and personal EGG-### reward cards.

create sequence if not exists public.orlong_easter_egg_number_seq start 1;

create table if not exists public.orlong_easter_eggs (
  id uuid primary key default gen_random_uuid(),
  egg_number bigint not null unique default nextval('public.orlong_easter_egg_number_seq'),
  egg_code text generated always as ('EGG-' || lpad(egg_number::text, 3, '0')) stored,
  title text not null default 'Easter Egg',
  description text not null default '',
  trigger_type text not null default 'secret_phrase'
    check (trigger_type in ('secret_phrase','click_target','page_visit','floating_icon')),
  trigger_value text not null,
  icon_url text,
  reveal_image_url text,
  audio_url text,
  animation_style text not null default 'crack'
    check (animation_style in ('crack','fade','burst','glitch','none')),
  animation_duration_ms integer not null default 1800
    check (animation_duration_ms between 300 and 10000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orlong_easter_egg_discoveries (
  id uuid primary key default gen_random_uuid(),
  egg_id uuid not null references public.orlong_easter_eggs(id) on delete cascade,
  reader_id uuid not null references auth.users(id) on delete cascade,
  discovered_at timestamptz not null default now(),
  unique (egg_id, reader_id)
);

create index if not exists orlong_easter_eggs_active_idx
  on public.orlong_easter_eggs(is_active, trigger_type);
create index if not exists orlong_easter_egg_discoveries_reader_idx
  on public.orlong_easter_egg_discoveries(reader_id, discovered_at desc);

alter table public.orlong_easter_eggs enable row level security;
alter table public.orlong_easter_egg_discoveries enable row level security;
revoke all on public.orlong_easter_eggs from anon, authenticated;
revoke all on public.orlong_easter_egg_discoveries from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('orlong-easter-eggs','orlong-easter-eggs',true,15728640,
  array['image/png','image/jpeg','image/webp','image/gif','audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm'])
on conflict (id) do update set public=true, file_size_limit=15728640,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Orlong egg assets public read" on storage.objects;
create policy "Orlong egg assets public read" on storage.objects
for select to public using (bucket_id='orlong-easter-eggs');

drop policy if exists "Orlong egg assets moderator upload" on storage.objects;
create policy "Orlong egg assets moderator upload" on storage.objects
for insert to authenticated with check (
  bucket_id='orlong-easter-eggs'
  and exists (select 1 from public.reader_moderators rm where rm.user_id=auth.uid())
);

drop policy if exists "Orlong egg assets moderator update" on storage.objects;
create policy "Orlong egg assets moderator update" on storage.objects
for update to authenticated using (
  bucket_id='orlong-easter-eggs'
  and exists (select 1 from public.reader_moderators rm where rm.user_id=auth.uid())
) with check (
  bucket_id='orlong-easter-eggs'
  and exists (select 1 from public.reader_moderators rm where rm.user_id=auth.uid())
);

drop policy if exists "Orlong egg assets moderator delete" on storage.objects;
create policy "Orlong egg assets moderator delete" on storage.objects
for delete to authenticated using (
  bucket_id='orlong-easter-eggs'
  and exists (select 1 from public.reader_moderators rm where rm.user_id=auth.uid())
);

create or replace function public.moderator_list_easter_eggs()
returns table (
  id uuid, egg_number bigint, egg_code text, title text, description text,
  trigger_type text, trigger_value text, icon_url text, reveal_image_url text,
  audio_url text, animation_style text, animation_duration_ms integer,
  is_active boolean, created_at timestamptz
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
    e.animation_duration_ms,e.is_active,e.created_at
  from public.orlong_easter_eggs e
  order by e.egg_number;
end;
$$;

create or replace function public.moderator_save_easter_egg(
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
  p_is_active boolean
)
returns table(id uuid, egg_code text)
language plpgsql security definer set search_path=public
as $$
declare v_id uuid; v_code text;
begin
  if not public.is_reader_moderator() then
    raise exception 'Moderator access required';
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
    insert into public.orlong_easter_eggs(title,description,trigger_type,trigger_value,icon_url,
      reveal_image_url,audio_url,animation_style,animation_duration_ms,is_active)
    values (coalesce(nullif(trim(p_title),''),'Easter Egg'),coalesce(p_description,''),
      p_trigger_type,trim(p_trigger_value),nullif(p_icon_url,''),nullif(p_reveal_image_url,''),
      nullif(p_audio_url,''),p_animation_style,p_animation_duration_ms,coalesce(p_is_active,true))
    returning orlong_easter_eggs.id,orlong_easter_eggs.egg_code into v_id,v_code;
  else
    update public.orlong_easter_eggs e set
      title=coalesce(nullif(trim(p_title),''),'Easter Egg'),
      description=coalesce(p_description,''),trigger_type=p_trigger_type,
      trigger_value=trim(p_trigger_value),icon_url=nullif(p_icon_url,''),
      reveal_image_url=nullif(p_reveal_image_url,''),audio_url=nullif(p_audio_url,''),
      animation_style=p_animation_style,animation_duration_ms=p_animation_duration_ms,
      is_active=coalesce(p_is_active,true),updated_at=now()
    where e.id=p_id returning e.id,e.egg_code into v_id,v_code;
    if v_id is null then raise exception 'Easter egg not found'; end if;
  end if;
  return query select v_id,v_code;
end;
$$;

create or replace function public.moderator_delete_easter_egg(p_id uuid)
returns boolean
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_reader_moderator() then raise exception 'Moderator access required'; end if;
  delete from public.orlong_easter_eggs where id=p_id;
  return found;
end;
$$;

create or replace function public.get_active_easter_egg_triggers()
returns table(id uuid, trigger_type text, trigger_value text, icon_url text)
language sql security definer set search_path=public
as $$
  select e.id,e.trigger_type,e.trigger_value,e.icon_url
  from public.orlong_easter_eggs e
  where e.is_active=true
    and not exists (
      select 1 from public.orlong_easter_egg_discoveries d
      where d.egg_id=e.id and d.reader_id=auth.uid()
    );
$$;

create or replace function public.discover_easter_egg(p_egg_id uuid)
returns table(
  id uuid, egg_code text, title text, description text, icon_url text,
  reveal_image_url text, audio_url text, animation_style text,
  animation_duration_ms integer, discovered_at timestamptz, already_discovered boolean
)
language plpgsql security definer set search_path=public
as $$
declare v_user uuid:=auth.uid(); v_egg public.orlong_easter_eggs%rowtype;
  v_date timestamptz; v_existing boolean:=false;
begin
  if v_user is null then raise exception 'Sign in to collect Easter Egg cards'; end if;
  select * into v_egg from public.orlong_easter_eggs where id=p_egg_id and is_active=true;
  if not found then raise exception 'This Easter egg is no longer available'; end if;
  insert into public.orlong_easter_egg_discoveries(egg_id,reader_id)
  values(v_egg.id,v_user)
  on conflict(egg_id,reader_id) do nothing
  returning discovered_at into v_date;
  if v_date is null then
    v_existing:=true;
    select d.discovered_at into v_date from public.orlong_easter_egg_discoveries d
    where d.egg_id=v_egg.id and d.reader_id=v_user;
  end if;
  return query select v_egg.id,v_egg.egg_code,'Easter Egg'::text,
    v_egg.description,v_egg.icon_url,v_egg.reveal_image_url,v_egg.audio_url,
    v_egg.animation_style,v_egg.animation_duration_ms,v_date,v_existing;
end;
$$;

create or replace function public.get_my_easter_egg_cards()
returns table(
  id uuid, egg_code text, title text, description text, icon_url text,
  reveal_image_url text, discovered_at timestamptz
)
language sql security definer set search_path=public
as $$
  select e.id,e.egg_code,'Easter Egg'::text,e.description,e.icon_url,
    e.reveal_image_url,d.discovered_at
  from public.orlong_easter_egg_discoveries d
  join public.orlong_easter_eggs e on e.id=d.egg_id
  where d.reader_id=auth.uid()
  order by d.discovered_at desc;
$$;

grant execute on function public.moderator_list_easter_eggs() to authenticated;
grant execute on function public.moderator_save_easter_egg(uuid,text,text,text,text,text,text,text,text,integer,boolean) to authenticated;
grant execute on function public.moderator_delete_easter_egg(uuid) to authenticated;
grant execute on function public.get_active_easter_egg_triggers() to authenticated;
grant execute on function public.discover_easter_egg(uuid) to authenticated;
grant execute on function public.get_my_easter_egg_cards() to authenticated;
