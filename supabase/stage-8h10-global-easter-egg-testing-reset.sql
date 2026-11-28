-- Stage 8H.10 — Global Easter Egg testing reset.
-- Removes every reader's discovery and the exact reward-card copies awarded by this egg,
-- clears pending reveal queue items, and reactivates the egg so it can be tested again.

create or replace function public.moderator_reset_easter_egg(p_egg_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_egg public.orlong_easter_eggs%rowtype;
  v_chapter_id text;
  v_discoveries_removed integer := 0;
  v_copies_removed integer := 0;
  v_claims_removed integer := 0;
begin
  if not coalesce(public.is_reader_moderator(), false) then
    raise exception 'Moderator access required';
  end if;

  select e.* into v_egg
    from public.orlong_easter_eggs as e
   where e.id = p_egg_id
   for update;

  if not found then
    raise exception 'Easter Egg not found';
  end if;

  v_chapter_id := 'easter-egg-' || v_egg.id::text;

  -- Remove queued reveals first, while their source copies still exist.
  delete from public.reader_card_reveal_queue as q
   using public.reader_card_copies as c,
         public.card_reward_claims as rc
   where q.copy_id = c.copy_id
     and c.source_claim_id = rc.claim_id
     and rc.activity_type = 'chapter_completion'
     and rc.chapter_id = v_chapter_id
     and rc.pool_id = 'orlong-easter-eggs';

  -- Remove only the physical copies issued by this egg's reward claims.
  delete from public.reader_card_copies as c
   using public.card_reward_claims as rc
   where c.source_claim_id = rc.claim_id
     and rc.activity_type = 'chapter_completion'
     and rc.chapter_id = v_chapter_id
     and rc.pool_id = 'orlong-easter-eggs';
  get diagnostics v_copies_removed = row_count;

  -- Delete the reward-ledger claims so a fresh discovery can issue a fresh copy.
  delete from public.card_reward_claims as rc
   where rc.activity_type = 'chapter_completion'
     and rc.chapter_id = v_chapter_id
     and rc.pool_id = 'orlong-easter-eggs';
  get diagnostics v_claims_removed = row_count;

  -- Clearing discovery rows restores the trigger/icon for every reader.
  delete from public.orlong_easter_egg_discoveries as d
   where d.egg_id = v_egg.id;
  get diagnostics v_discoveries_removed = row_count;

  update public.orlong_easter_eggs
     set is_active = true,
         updated_at = now()
   where id = v_egg.id;

  return jsonb_build_object(
    'egg_id', v_egg.id,
    'egg_code', v_egg.egg_code,
    'discoveries_removed', v_discoveries_removed,
    'copies_removed', v_copies_removed,
    'claims_removed', v_claims_removed,
    'is_active', true
  );
end;
$$;

revoke all on function public.moderator_reset_easter_egg(uuid) from public;
grant execute on function public.moderator_reset_easter_egg(uuid) to authenticated;
