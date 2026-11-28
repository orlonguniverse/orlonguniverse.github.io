-- Stage 8H.8 — Align Easter Egg reward claims with the existing reward-ledger constraints.
-- The canonical reward ledger only permits the four established activity types,
-- chapter_id values matching [a-z0-9-], and pool_id values backed by card_reward_pools.
-- Reuse the supported chapter_completion activity type with a dedicated namespaced
-- chapter_id and a dedicated ledger pool. This keeps Easter Egg rewards in the
-- normal card collection without weakening existing integrity constraints.

insert into public.card_reward_pools
  (pool_id, activity_type, chapter_id, title, is_active)
values
  ('orlong-easter-eggs', 'chapter_completion',
   'orlong-easter-eggs-ledger', 'Orlong Easter Egg Rewards', true)
on conflict (pool_id) do update
  set is_active = true,
      title = excluded.title;

create or replace function public.discover_easter_egg(p_egg_id uuid)
returns table(
  id uuid, egg_code text, title text, description text, icon_url text,
  reveal_image_url text, audio_url text, animation_style text,
  animation_duration_ms integer, discovered_at timestamptz, already_discovered boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_egg public.orlong_easter_eggs%rowtype;
  v_discovered_at timestamptz;
  v_claim_id uuid;
  v_claim_card_id text;
  v_claim_chapter_id text;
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

  -- Record discovery. A duplicate means this reader has already found this egg.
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
  end if;

  -- The existing reward-ledger CHECK constraints intentionally support only
  -- established activity types and lowercase/hyphen chapter IDs. Namespace
  -- this claim as a chapter_completion so it remains compatible without
  -- altering the site's established reward schema.
  v_claim_chapter_id := 'easter-egg-' || v_egg.id::text;

  insert into public.card_reward_claims as egg_claim
    (user_id, activity_type, chapter_id, pool_id, card_id)
  values
    (v_user_id, 'chapter_completion', v_claim_chapter_id,
     'orlong-easter-eggs', v_egg.collectible_card_id)
  on conflict (user_id, activity_type, chapter_id) do nothing
  returning egg_claim.claim_id into v_claim_id;

  -- Retries reuse the original claim and original reward card.
  if v_claim_id is null then
    select existing_claim.claim_id, existing_claim.card_id
      into v_claim_id, v_claim_card_id
      from public.card_reward_claims as existing_claim
     where existing_claim.user_id = v_user_id
       and existing_claim.activity_type = 'chapter_completion'
       and existing_claim.chapter_id = v_claim_chapter_id;
  else
    v_claim_card_id := v_egg.collectible_card_id;
  end if;

  if v_claim_id is null or v_claim_card_id is null then
    raise exception 'Could not create or retrieve the Easter Egg reward claim';
  end if;

  -- reader_card_copies requires a valid source_claim_id. Its unique constraint
  -- guarantees one physical copy per claim.
  insert into public.reader_card_copies as awarded_copy
    (owner_user_id, card_id, source_claim_id)
  values
    (v_user_id, v_claim_card_id, v_claim_id)
  on conflict (source_claim_id) do nothing;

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
