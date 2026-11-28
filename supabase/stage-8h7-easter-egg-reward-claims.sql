-- Stage 8H.7 — Award Easter Egg cards through the canonical reward-claim ledger.
-- Uses the existing card_reward_claims -> reader_card_copies.source_claim_id relationship.
-- One claim per reader/Easter Egg is enforced by the existing unique index on
-- (user_id, activity_type, chapter_id). The function is transactional: a failed
-- claim or copy insert rolls back the discovery record as well.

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

  -- Record the discovery. A conflict means this reader has already found it.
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

  -- Create the normal claim ledger row. The UUID of the egg is the stable
  -- chapter_id namespace key; it cannot collide with real chapter IDs.
  insert into public.card_reward_claims as egg_claim
    (user_id, activity_type, chapter_id, pool_id, card_id)
  values
    (v_user_id, 'easter_egg', 'easter-egg:' || v_egg.id::text,
     'orlong-easter-eggs', v_egg.collectible_card_id)
  on conflict (user_id, activity_type, chapter_id) do nothing
  returning egg_claim.claim_id into v_claim_id;

  -- If a claim already exists, preserve its original reward card. This makes
  -- retries safe even if a moderator later changes the egg's linked card.
  if v_claim_id is null then
    select existing_claim.claim_id, existing_claim.card_id
      into v_claim_id, v_claim_card_id
      from public.card_reward_claims as existing_claim
     where existing_claim.user_id = v_user_id
       and existing_claim.activity_type = 'easter_egg'
       and existing_claim.chapter_id = 'easter-egg:' || v_egg.id::text;
  else
    v_claim_card_id := v_egg.collectible_card_id;
  end if;

  if v_claim_id is null or v_claim_card_id is null then
    raise exception 'Could not create or retrieve the Easter Egg reward claim';
  end if;

  -- A claim is the source of truth for a physical copy. Avoid duplicate copies
  -- if a reader retries or an earlier attempt left a claim without its copy.
  if not exists (
    select 1
      from public.reader_card_copies as existing_copy
     where existing_copy.source_claim_id = v_claim_id
  ) then
    insert into public.reader_card_copies as awarded_copy
      (owner_user_id, card_id, source_claim_id)
    values
      (v_user_id, v_claim_card_id, v_claim_id);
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
