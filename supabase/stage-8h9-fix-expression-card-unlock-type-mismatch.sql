-- Stage 8H.9: Fix text Card Studio IDs against UUID expression unlock arrays.
-- reader_card_copies.card_id is TEXT, while expression_assets.unlock_card_ids is UUID[].
-- Compare text to text so arbitrary Card Studio IDs (for example, "whistle") remain valid.

create or replace function public.grant_expression_unlocks_for_progress()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if tg_table_name = 'chapter_completions' then
    insert into public.reader_expression_unlocks(user_id, asset_id, unlock_reason)
    select new.user_id, a.id, 'chapter:' || new.chapter_id
    from public.expression_assets a
    where a.is_active
      and new.chapter_id = any(a.unlock_chapter_ids)
    on conflict (user_id, asset_id) do nothing;

  elsif tg_table_name = 'reader_card_copies' then
    insert into public.reader_expression_unlocks(user_id, asset_id, unlock_reason)
    select new.owner_user_id, a.id, 'card:' || new.card_id::text
    from public.expression_assets a
    where a.is_active
      and new.card_id = any(a.unlock_card_ids::text[])
    on conflict (user_id, asset_id) do nothing;
  end if;

  return new;
end;
$function$;

comment on function public.grant_expression_unlocks_for_progress() is
  'Grants expression unlocks from chapter progress and card ownership; compares text card IDs safely against UUID-backed legacy unlock lists.';
