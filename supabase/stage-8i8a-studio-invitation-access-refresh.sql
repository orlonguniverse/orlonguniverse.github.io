-- Writing Studio: reliable invited navigation, revocation and dismissed invitations.
alter table public.writing_studio_memberships
  add column if not exists dismissed_at timestamptz;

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
    and (m.document_id is null or (p_document_id is not null and m.document_id=p_document_id))
    and i.is_active=true;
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
  select coalesce(public.is_reader_moderator(),false)
    or exists (select 1 from public.writing_studio_projects p where p.owner_user_id=auth.uid())
    or exists (
      select 1
      from public.writing_studio_memberships m
      join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
      where m.user_id=auth.uid()
        and i.is_active=true
    );
$$;

drop policy if exists writing_studio_projects_collaborator_read on public.writing_studio_projects;
create policy writing_studio_projects_collaborator_read
on public.writing_studio_projects for select to authenticated
using (
  owner_user_id=auth.uid()
  or coalesce(public.is_reader_moderator(),false)
  or exists (
    select 1 from public.writing_studio_memberships m
    join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
    where m.project_id=writing_studio_projects.project_id
      and m.user_id=auth.uid()
      and i.is_active=true
  )
);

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
    'is_active',i.is_active,
    'expires_at',i.expires_at,
    'joined_at',m.joined_at
  ) order by m.joined_at desc),'[]'::jsonb)
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  join public.writing_studio_projects p on p.project_id=m.project_id
  left join public.writing_studio_documents d on d.document_id=m.document_id
  where m.user_id=auth.uid()
    and m.dismissed_at is null;
$$;

create or replace function public.dismiss_revoked_writing_studio_invitation(p_membership_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Sign in to manage invitations'; end if;
  update public.writing_studio_memberships m
  set dismissed_at=now()
  from public.writing_studio_invitations i
  where m.membership_id=p_membership_id
    and m.invitation_id=i.invitation_id
    and m.user_id=auth.uid()
    and (i.is_active=false or (i.expires_at is not null and i.expires_at<=now()));
  if not found then
    return jsonb_build_object('success',false,'message','Only revoked or expired invitations can be dismissed.');
  end if;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.list_my_writing_studio_invitations() from public,anon;
revoke all on function public.dismiss_revoked_writing_studio_invitation(uuid) from public,anon;
grant execute on function public.list_my_writing_studio_invitations() to authenticated;
grant execute on function public.dismiss_revoked_writing_studio_invitation(uuid) to authenticated;
