-- Stage 8H.9: identify Easter Egg reward reveals so their own audio remains unobstructed.
-- Easter Egg cards still receive the normal collection copy and reveal animation;
-- only the generic card-reveal soundtrack is suppressed by the frontend.

create or replace function public.queue_reader_card_reveal()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  activity text;
  chapter_key text;
  achievement_title text;
  label text;
  detail text;
begin
  select rc.activity_type, rc.chapter_id
    into activity, chapter_key
    from public.card_reward_claims as rc
   where rc.claim_id = new.source_claim_id;

  if activity = 'achievement_unlock' then
    select ac.title into achievement_title
      from public.card_achievement_catalogue as ac
     where ac.achievement_id = chapter_key;
    label := 'Achievement unlocked';
    detail := coalesce(achievement_title, 'A reader achievement');
  elsif activity = 'mystery_pack' then
    label := 'Mystery pack opened';
    detail := 'A new discovery from the Xantheon Mystery Vault';
  elsif activity = 'shop_purchase' then
    label := 'Daily Exchange purchase';
    detail := 'A featured card purchased with Xantheon Xanth';
  elsif activity = 'chapter_completion'
        and chapter_key like 'easter-egg-%' then
    label := 'Easter Egg';
    detail := 'A hidden secret has joined your collection';
  else
    label := case activity
      when 'chapter_completion' then 'Chapter completed'
      when 'chapter_reaction' then 'Chapter reaction'
      when 'chapter_challenge' then 'Chapter challenge'
      when 'approved_comment' then 'Discussion comment approved'
      else 'Collectible reward'
    end;
    detail := case
      when chapter_key ~ '^chapter-0*[0-9]+$'
        then 'Chapter ' || substring(chapter_key from '[0-9]+')
      else 'Reading Room activity'
    end;
  end if;

  insert into public.reader_card_reveal_queue
    (owner_user_id, copy_id, source_label, source_detail)
  values
    (new.owner_user_id, new.copy_id, label, detail)
  on conflict (copy_id) do nothing;

  return new;
end;
$$;

