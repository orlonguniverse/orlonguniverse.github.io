-- Orlong Writing Studio · 8I.11 Final Integration, Security & Polish
-- Security hardening: invitation expiry is enforced consistently by every access/discovery RPC.
-- Also tightens execution grants for user-scoped invitation management RPCs.
-- This migration is additive and does not modify manuscript content.

create or replace function public.writing_studio_project_role(
  p_project_id uuid,
  p_document_id uuid default null
)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare result_role text;
begin
  if auth.uid() is null then return null; end if;
  if coalesce(public.is_reader_moderator(),false) then return 'owner'; end if;
  if exists (
    select 1 from public.writing_studio_projects p
    where p.project_id=p_project_id and p.owner_user_id=auth.uid()
  ) then return 'owner'; end if;

  select case
    when bool_or(m.access_role='editor') then 'editor'
    when bool_or(m.access_role='reviewer') then 'reviewer'
    else null
  end
  into result_role
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  where m.user_id=auth.uid()
    and m.project_id=p_project_id
    and m.is_active=true
    and (m.document_id is null or (p_document_id is not null and m.document_id=p_document_id))
    and i.is_active=true
    and (i.expires_at is null or i.expires_at>now());
  return result_role;
end;
$$;

create or replace function public.has_writing_studio_access()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null and (
    coalesce(public.is_reader_moderator(),false)
    or exists (
      select 1 from public.writing_studio_projects p
      where p.owner_user_id=auth.uid()
    )
    or exists (
      select 1
      from public.writing_studio_memberships m
      join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
      where m.user_id=auth.uid()
        and m.is_active=true
        and i.is_active=true
        and (i.expires_at is null or i.expires_at>now())
    )
  );
$$;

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
      p.owner_user_id=auth.uid()
      or coalesce(public.is_reader_moderator(),false)
      or exists (
        select 1
        from public.writing_studio_memberships m
        join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
        where m.project_id=p.project_id
          and m.user_id=auth.uid()
          and m.is_active=true
          and i.is_active=true
          and (i.expires_at is null or i.expires_at>now())
      )
    )
  order by p.updated_at desc;
$$;

create or replace function public.list_writing_studio_collaborators(p_project_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare v_owner uuid; v_result jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in to view collaborators'; end if;
  select owner_user_id into v_owner
  from public.writing_studio_projects
  where project_id=p_project_id;
  if not found then raise exception 'Project not found'; end if;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can manage collaborators';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'membership_id',m.membership_id,
    'user_id',m.user_id,
    'email',u.email,
    'access_role',m.access_role,
    'document_id',m.document_id,
    'document_title',d.title,
    'joined_at',m.joined_at,
    'is_active',(m.is_active and i.is_active and (i.expires_at is null or i.expires_at>now())),
    'expires_at',i.expires_at,
    'revoked_at',m.revoked_at
  ) order by (m.is_active and i.is_active and (i.expires_at is null or i.expires_at>now())) desc,m.joined_at desc),'[]'::jsonb)
  into v_result
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  join auth.users u on u.id=m.user_id
  left join public.writing_studio_documents d on d.document_id=m.document_id
  where m.project_id=p_project_id;
  return v_result;
end;
$$;

create or replace function public.list_my_writing_studio_invitations()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'membership_id',m.membership_id,
    'invitation_id',i.invitation_id,
    'project_id',m.project_id,
    'project_title',p.title,
    'document_id',m.document_id,
    'document_title',d.title,
    'access_role',m.access_role,
    'is_active',(m.is_active and i.is_active and (i.expires_at is null or i.expires_at>now())),
    'expires_at',i.expires_at,
    'joined_at',m.joined_at
  ) order by m.joined_at desc),'[]'::jsonb)
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  join public.writing_studio_projects p on p.project_id=m.project_id
  left join public.writing_studio_documents d on d.document_id=m.document_id
  where auth.uid() is not null
    and m.user_id=auth.uid()
    and m.dismissed_at is null;
$$;

-- Security-definer functions are not callable by anonymous/public roles.
revoke all on function public.writing_studio_project_role(uuid,uuid) from public,anon;
revoke all on function public.has_writing_studio_access() from public,anon;
revoke all on function public.list_my_writing_studio_projects() from public,anon;
revoke all on function public.list_writing_studio_collaborators(uuid) from public,anon;
revoke all on function public.list_my_writing_studio_invitations() from public,anon;
revoke all on function public.dismiss_revoked_writing_studio_invitation(uuid) from public,anon;

grant execute on function public.writing_studio_project_role(uuid,uuid) to authenticated;
grant execute on function public.has_writing_studio_access() to authenticated;
grant execute on function public.list_my_writing_studio_projects() to authenticated;
grant execute on function public.list_writing_studio_collaborators(uuid) to authenticated;
grant execute on function public.list_my_writing_studio_invitations() to authenticated;
grant execute on function public.dismiss_revoked_writing_studio_invitation(uuid) to authenticated;

select '8I.11 access hardening installed' as status;
