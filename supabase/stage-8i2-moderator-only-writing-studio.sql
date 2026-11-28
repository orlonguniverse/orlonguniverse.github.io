-- Stage 8I.2 — keep the Writing & Editing Studio moderator-only for its initial private phase.
-- Access is enforced server-side through the same moderator check used by Moderator HQ.
-- Existing invited writer rows remain intact, but do not grant access until a later invitation phase.

create or replace function public.has_writing_studio_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.is_reader_moderator(), false);
$$;

revoke all on function public.has_writing_studio_access() from public;
grant execute on function public.has_writing_studio_access() to authenticated;
