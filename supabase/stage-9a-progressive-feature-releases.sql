-- Orlong progressive feature releases
-- Safe to run more than once. Feature state is independent of reader content.
create table if not exists public.orlong_site_features (
  feature_id text primary key check (feature_id ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  group_id text not null check (group_id ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  parent_id text references public.orlong_site_features(feature_id) on delete set null,
  label text not null check (char_length(trim(label)) between 2 and 100),
  description text not null default '',
  route_prefixes text[] not null default '{}',
  enabled boolean not null default false,
  sort_order integer not null default 100,
  is_core boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orlong_site_features_group_order
  on public.orlong_site_features(group_id, sort_order);
alter table public.orlong_site_features enable row level security;
drop policy if exists "Public can read Orlong feature switches" on public.orlong_site_features;
create policy "Public can read Orlong feature switches"
  on public.orlong_site_features for select to anon, authenticated using (true);
revoke insert, update, delete on public.orlong_site_features from anon, authenticated;
grant select on public.orlong_site_features to anon, authenticated;

insert into public.orlong_site_features
(feature_id,group_id,parent_id,label,description,route_prefixes,enabled,sort_order,is_core)
values
('reading-room','reading-room',null,'The Reading Room','The core reading experience and its essential supporting pages.',array['/books/trials-of-eden/','/reading-room/'],true,10,true),
('reading-room.contents','reading-room','reading-room','Chapter directory & contents','Book contents, chapter lists, parts and release information.',array['/books/trials-of-eden/contents.html'],true,11,false),
('reading-room.reader-account','reading-room','reading-room','Reader accounts & profiles','Sign-in, registration, reader profile and account settings.',array['/books/trials-of-eden/account.html'],true,12,false),
('reading-room.statistics','reading-room','reading-room','Reader statistics & progress','Personal reading progress, chapter completion and statistics.',array[],true,13,false),
('reading-room.discussions','reading-room','reading-room','Chapter comments & reactions','Reader discussion, reactions, reports and spoiler controls.',array[],true,14,false),
('reading-room.companion','reading-room','reading-room','Companion references','Inline character, place, terminology and lore references.',array[],true,15,false),
('reading-room.soundtrack','reading-room','reading-room','Reading soundtrack & audio','Shared soundtrack controls and reading audio features.',array[],true,16,false),
('reading-room.achievements','reading-room','reading-room','Reader achievements & rewards','Reading milestones, quizzes, badges and chapter rewards.',array[],true,17,false),
('reading-room.feedback','reading-room','reading-room','Reader feedback & interests','Reader content preferences and requests for future content.',array[],true,18,false),
('home','home',null,'Home & welcome page','Public landing page, welcome content and front-page sections.',array['/','/index.html'],false,20,false),
('book-collection','book-collection',null,'Book Collection','Public catalogue of released books and series.',array['/book-collection/'],false,30,false),
('explore-eden','explore-eden',null,'Explore Eden','The collectible card and reader game destination.',array['/explore-eden/'],false,40,false),
('cards.collection','explore-eden','explore-eden','Collectible Cards & My Collection','Card catalogue, owned cards, binders and collection browsing.',array[],true,41,false),
('cards.progress','explore-eden','explore-eden','Collection Progress','Completion totals, category progress and discovery tracking.',array[],true,42,false),
('cards.trading','explore-eden','explore-eden','Trading Post & Wanted Board','Reader-to-reader offers, wanted listings and trading tools.',array[],true,43,false),
('cards.marketplace','explore-eden','explore-eden','Marketplace & Daily Exchange','Daily shop, card purchases, Xanth wallet and transaction history.',array[],true,44,false),
('cards.mystery-packs','explore-eden','explore-eden','Mystery Packs & Vault','Mystery pack catalogue, pack opening and rarity odds.',array[],true,45,false),
('cards.notifications','explore-eden','explore-eden','Collector Notifications','Card, trade and reader inbox notifications.',array[],true,46,false),
('eden-archive','explore-eden','explore-eden','Eden Archive','Lore archive, character records, locations, creatures and history.',array['/eden-archive/'],true,47,false),
('events','events',null,'Events & announcements','Public event pages, announcements, activities and rewards.',array['/events.html','/event/'],false,60,false),
('community','community',null,'Community hub','Public community pages and reader participation spaces.',array['/community/'],false,70,false),
('easter-eggs','easter-eggs',null,'Easter eggs & discoveries','Hidden interactions, reveal animations and secret rewards.',array[],false,80,false),
('cards.reveals','explore-eden','explore-eden','Card reveal animations','Shared card reveal overlays and discovery effects.',array[],true,48,false),
('soundtrack','soundtrack',null,'Site-wide soundtrack','Global music player and ambient audio controls.',array[],false,82,false),
('site-extras','site-extras',null,'Website extras & interactive features','Optional public-facing extras not covered by another group.',array[],false,90,false),
('site-extras.announcements','site-extras','site-extras','Site announcements & banners','Public announcement strips and managed content blocks.',array[],true,91,false),
('home.hero','home','home','Welcome hero','Front-page title, introduction and main calls to action.',array[],true,21,false),
('home.book-promo','home','home','Featured book section','The featured book and Reading Room promotion.',array[],true,22,false),
('home.first-visit','home','home','First visit guide','The three-step getting started guide.',array[],true,23,false),
('home.discover','home','home','Discover more cards','Optional website feature preview cards.',array[],true,24,false),
('home.creator','home','home','Creator & universe section','Creator information and social links.',array[],true,25,false)
on conflict (feature_id) do update set
  group_id=excluded.group_id,
  parent_id=excluded.parent_id,
  label=excluded.label,
  description=excluded.description,
  route_prefixes=excluded.route_prefixes,
  sort_order=excluded.sort_order,
  is_core=excluded.is_core,
  updated_at=now();

create or replace function public.get_public_orlong_site_features()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'feature_id',f.feature_id,'group_id',f.group_id,'parent_id',f.parent_id,
    'label',f.label,'description',f.description,'route_prefixes',f.route_prefixes,
    'enabled',f.enabled,'sort_order',f.sort_order,'is_core',f.is_core
  ) order by f.sort_order, f.label),'[]'::jsonb)
  from public.orlong_site_features f;
$$;
revoke all on function public.get_public_orlong_site_features() from public;
grant execute on function public.get_public_orlong_site_features() to anon, authenticated;

create or replace function public.set_orlong_site_feature(target_feature_id text, target_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_reader_moderator() then raise exception 'Moderator access required'; end if;
  if exists(select 1 from public.orlong_site_features where feature_id=target_feature_id and is_core=true) and target_enabled=false then
    raise exception 'The Reading Room is the core launch experience and cannot be switched off.';
  end if;
  update public.orlong_site_features
  set enabled=target_enabled, updated_at=now()
  where feature_id=target_feature_id;
  if not found then raise exception 'Feature not found'; end if;
  return true;
end;
$$;
revoke all on function public.set_orlong_site_feature(text,boolean) from public;
grant execute on function public.set_orlong_site_feature(text,boolean) to authenticated;

create or replace function public.create_orlong_site_feature(
  target_feature_id text,target_group_id text,target_parent_id text,
  target_label text,target_description text,target_routes text[],target_enabled boolean default false
)
returns public.orlong_site_features
language plpgsql
security definer
set search_path = public
as $$
declare created public.orlong_site_features;
begin
  if not public.is_reader_moderator() then raise exception 'Moderator access required'; end if;
  if target_feature_id !~ '^[a-z0-9][a-z0-9._-]{1,79}$' then raise exception 'Use a lowercase feature ID with letters, numbers, dots or hyphens.'; end if;
  if target_parent_id is not null and not exists(select 1 from public.orlong_site_features where feature_id=target_parent_id) then
    raise exception 'Choose an existing parent feature.';
  end if;
  if exists(select 1 from unnest(coalesce(target_routes,'{}'::text[])) as r(route) where route='/' or route !~ '^/[A-Za-z0-9._/-]*
  insert into public.orlong_site_features(feature_id,group_id,parent_id,label,description,route_prefixes,enabled,sort_order)
  values(target_feature_id,target_group_id,target_parent_id,trim(target_label),coalesce(target_description,''),coalesce(target_routes,'{}'),coalesce(target_enabled,false),
    coalesce((select max(sort_order)+1 from public.orlong_site_features),100))
  returning * into created;
  return created;
end;
$$;
revoke all on function public.create_orlong_site_feature(text,text,text,text,text,text[],boolean) from public;
grant execute on function public.create_orlong_site_feature(text,text,text,text,text,text[],boolean) to authenticated;
) then
    raise exception 'Route paths must start with / and contain only letters, numbers, dots, underscores, hyphens or slashes. The root path / is reserved.';
  end if;
  insert into public.orlong_site_features(feature_id,group_id,parent_id,label,description,route_prefixes,enabled,sort_order)
  values(target_feature_id,target_group_id,target_parent_id,trim(target_label),coalesce(target_description,''),coalesce(target_routes,'{}'),coalesce(target_enabled,false),
    coalesce((select max(sort_order)+1 from public.orlong_site_features),100))
  returning * into created;
  return created;
end;
$$;
revoke all on function public.create_orlong_site_feature(text,text,text,text,text,text[],boolean) from public;
grant execute on function public.create_orlong_site_feature(text,text,text,text,text,text[],boolean) to authenticated;
