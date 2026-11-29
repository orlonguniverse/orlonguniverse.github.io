-- Orlong Writing Studio: reliably list projects shared with the signed-in collaborator.
-- Only owned projects, actively shared projects, or all projects for moderators are returned.
-- This does not grant project ownership or change document-level permissions.

create or replace function public.list_my_writing_studio_projects()
returns setof public.writing_studio_projects
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.*
  from public.writing_studio_projects p
  where auth.uid() is not null
    and (
      p.owner_user_id = auth.uid()
      or coalesce(public.is_reader_moderator(), false)
      or exists (
        select 1
        from public.writing_studio_memberships m
        join public.writing_studio_invitations i
          on i.invitation_id = m.invitation_id
        where m.project_id = p.project_id
          and m.user_id = auth.uid()
          and i.is_active = true
      )
    )
  order by p.updated_at desc;
$$;

revoke all on function public.list_my_writing_studio_projects() from public, anon;
grant execute on function public.list_my_writing_studio_projects() to authenticated;
