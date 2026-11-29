-- Orlong Writing Studio 8I.8A: collaboration management, activity and unread indicators.
-- Additive migration. Existing projects, documents, invitations and memberships are preserved.

alter table public.writing_studio_memberships
  add column if not exists is_active boolean not null default true,
  add column if not exists revoked_at timestamptz;

create index if not exists writing_studio_memberships_active_project
  on public.writing_studio_memberships(project_id,is_active,joined_at desc);

-- Respect per-person revocation and role changes everywhere access is evaluated.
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
  if exists (select 1 from public.writing_studio_projects p where p.project_id=p_project_id and p.owner_user_id=auth.uid()) then return 'owner'; end if;
  select case
    when bool_or(m.access_role='editor') then 'editor'
    when bool_or(m.access_role='reviewer') then 'reviewer'
    else null
  end into result_role
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  where m.user_id=auth.uid()
    and m.project_id=p_project_id
    and m.is_active=true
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
      select 1 from public.writing_studio_memberships m
      join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
      where m.user_id=auth.uid() and m.is_active=true and i.is_active=true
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
        select 1 from public.writing_studio_memberships m
        join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
        where m.project_id=p.project_id and m.user_id=auth.uid()
          and m.is_active=true and i.is_active=true
      )
    )
  order by p.updated_at desc;
$$;

-- Private activity stream. Event details intentionally contain no manuscript text or invitation secrets.
create table if not exists public.writing_studio_activity (
  activity_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  document_id uuid references public.writing_studio_documents(document_id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in (
    'comment_added','suggestion_submitted','suggestion_accepted','suggestion_rejected',
    'invitation_created','invitation_revoked','member_role_changed','member_access_revoked'
  )),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists writing_studio_activity_project_created
  on public.writing_studio_activity(project_id,created_at desc);

create table if not exists public.writing_studio_activity_reads (
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  primary key(project_id,user_id)
);

alter table public.writing_studio_activity enable row level security;
alter table public.writing_studio_activity_reads enable row level security;
revoke all on public.writing_studio_activity from anon,authenticated;
revoke all on public.writing_studio_activity_reads from anon,authenticated;

create or replace function public.record_writing_studio_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_project uuid;
  v_document uuid;
  v_actor uuid;
  v_type text;
  v_details jsonb:='{}'::jsonb;
begin
  if tg_table_name='writing_studio_document_comments' then
    v_project:=new.project_id; v_document:=new.document_id; v_actor:=new.user_id;
    v_type:='comment_added';
  elsif tg_table_name='writing_studio_document_suggestions' then
    v_project:=new.project_id; v_document:=new.document_id; v_actor:=coalesce(new.resolved_by,new.author_id);
    if tg_op='INSERT' then v_type:='suggestion_submitted';
    elsif new.status is distinct from old.status and new.status in ('accepted','rejected') then
      v_type:='suggestion_'||new.status;
    else return new;
    end if;
  elsif tg_table_name='writing_studio_invitations' then
    v_project:=new.project_id; v_actor:=coalesce(auth.uid(),new.created_by);
    if tg_op='INSERT' then v_type:='invitation_created';
    elsif new.is_active is distinct from old.is_active and new.is_active=false then v_type:='invitation_revoked';
    else return new;
    end if;
    v_details:=jsonb_build_object('label',new.label,'scope',case when new.document_id is null then 'project' else 'document' end);
    v_document:=new.document_id;
  else
    return new;
  end if;
  insert into public.writing_studio_activity(project_id,document_id,actor_id,event_type,details)
  values(v_project,v_document,v_actor,v_type,v_details);
  return new;
end;
$$;

drop trigger if exists writing_studio_comment_activity on public.writing_studio_document_comments;
create trigger writing_studio_comment_activity after insert on public.writing_studio_document_comments
for each row execute function public.record_writing_studio_activity();

drop trigger if exists writing_studio_suggestion_activity on public.writing_studio_document_suggestions;
create trigger writing_studio_suggestion_activity after insert or update of status on public.writing_studio_document_suggestions
for each row execute function public.record_writing_studio_activity();

drop trigger if exists writing_studio_invitation_activity on public.writing_studio_invitations;
create trigger writing_studio_invitation_activity after insert or update of is_active on public.writing_studio_invitations
for each row execute function public.record_writing_studio_activity();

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
  select owner_user_id into v_owner from public.writing_studio_projects where project_id=p_project_id;
  if not found then raise exception 'Project not found'; end if;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can manage collaborators';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'membership_id',m.membership_id,'user_id',m.user_id,'email',u.email,
    'access_role',m.access_role,'document_id',m.document_id,'document_title',d.title,
    'joined_at',m.joined_at,'is_active',m.is_active,'revoked_at',m.revoked_at
  ) order by m.is_active desc,m.joined_at desc),'[]'::jsonb)
  into v_result
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  join auth.users u on u.id=m.user_id
  left join public.writing_studio_documents d on d.document_id=m.document_id
  where m.project_id=p_project_id;
  return v_result;
end;
$$;

create or replace function public.set_writing_studio_member_role(p_membership_id uuid,p_access_role text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_project uuid; v_user uuid;
begin
  if p_access_role not in ('editor','reviewer') then raise exception 'Choose Editor or Reviewer'; end if;
  select project_id,user_id into v_project,v_user from public.writing_studio_memberships where membership_id=p_membership_id and is_active=true;
  if not found then raise exception 'Active collaborator not found'; end if;
  if not exists(select 1 from public.writing_studio_projects p where p.project_id=v_project and p.owner_user_id=auth.uid())
     and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can change collaborator permissions';
  end if;
  update public.writing_studio_memberships set access_role=p_access_role where membership_id=p_membership_id;
  insert into public.writing_studio_activity(project_id,actor_id,event_type,details)
  values(v_project,auth.uid(),'member_role_changed',jsonb_build_object('member_user_id',v_user,'access_role',p_access_role));
  return jsonb_build_object('success',true);
end;
$$;

create or replace function public.revoke_writing_studio_member(p_membership_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_project uuid; v_user uuid;
begin
  select project_id,user_id into v_project,v_user from public.writing_studio_memberships where membership_id=p_membership_id and is_active=true;
  if not found then raise exception 'Active collaborator not found'; end if;
  if not exists(select 1 from public.writing_studio_projects p where p.project_id=v_project and p.owner_user_id=auth.uid())
     and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can revoke collaborator access';
  end if;
  update public.writing_studio_memberships set is_active=false,revoked_at=now() where membership_id=p_membership_id;
  insert into public.writing_studio_activity(project_id,actor_id,event_type,details)
  values(v_project,auth.uid(),'member_access_revoked',jsonb_build_object('member_user_id',v_user));
  return jsonb_build_object('success',true);
end;
$$;

create or replace function public.list_writing_studio_activity(p_project_id uuid,p_limit integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare v_last_seen timestamptz; v_items jsonb; v_unread integer;
begin
  if auth.uid() is null or public.writing_studio_project_role(p_project_id,null) is null then
    raise exception 'You do not have access to this project activity';
  end if;
  select last_seen_at into v_last_seen from public.writing_studio_activity_reads
  where project_id=p_project_id and user_id=auth.uid();
  select count(*) into v_unread from public.writing_studio_activity
  where project_id=p_project_id and created_at>coalesce(v_last_seen,'epoch'::timestamptz)
    and actor_id is distinct from auth.uid();
  select coalesce(jsonb_agg(x.item order by x.created_at desc),'[]'::jsonb)
  into v_items
  from (
    select a.created_at,jsonb_build_object(
      'activity_id',a.activity_id,'event_type',a.event_type,'created_at',a.created_at,
      'actor_label',case when a.actor_id=auth.uid() then 'You' else 'A collaborator' end,'document_title',d.title,'details',a.details
    ) as item
    from public.writing_studio_activity a
        left join public.writing_studio_documents d on d.document_id=a.document_id
    where a.project_id=p_project_id
    order by a.created_at desc limit greatest(1,least(coalesce(p_limit,30),100))
  ) x;
  return jsonb_build_object('items',v_items,'unread_count',v_unread,'last_seen_at',v_last_seen);
end;
$$;

create or replace function public.mark_writing_studio_activity_read(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or public.writing_studio_project_role(p_project_id,null) is null then
    raise exception 'You do not have access to this project activity';
  end if;
  insert into public.writing_studio_activity_reads(project_id,user_id,last_seen_at)
  values(p_project_id,auth.uid(),now())
  on conflict(project_id,user_id) do update set last_seen_at=excluded.last_seen_at;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.list_writing_studio_collaborators(uuid) from public,anon;
revoke all on function public.set_writing_studio_member_role(uuid,text) from public,anon;
revoke all on function public.revoke_writing_studio_member(uuid) from public,anon;
revoke all on function public.list_writing_studio_activity(uuid,integer) from public,anon;
revoke all on function public.mark_writing_studio_activity_read(uuid) from public,anon;
grant execute on function public.list_writing_studio_collaborators(uuid) to authenticated;
grant execute on function public.set_writing_studio_member_role(uuid,text) to authenticated;
grant execute on function public.revoke_writing_studio_member(uuid) to authenticated;
grant execute on function public.list_writing_studio_activity(uuid,integer) to authenticated;
grant execute on function public.mark_writing_studio_activity_read(uuid) to authenticated;

select '8I.8A collaboration management installed' as status;

-- Keep the project table's direct-read policy consistent with individual revocation.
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
      and m.user_id=auth.uid() and m.is_active=true and i.is_active=true
  )
);

-- Show a membership as revoked if either its individual grant or its source code was revoked.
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
  select owner_user_id into v_owner from public.writing_studio_projects where project_id=p_project_id;
  if not found then raise exception 'Project not found'; end if;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can manage collaborators';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'membership_id',m.membership_id,'user_id',m.user_id,'email',u.email,
    'access_role',m.access_role,'document_id',m.document_id,'document_title',d.title,
    'joined_at',m.joined_at,'is_active',(m.is_active and i.is_active),'revoked_at',m.revoked_at
  ) order by (m.is_active and i.is_active) desc,m.joined_at desc),'[]'::jsonb)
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
    'is_active',(m.is_active and i.is_active),
    'expires_at',i.expires_at,
    'joined_at',m.joined_at
  ) order by m.joined_at desc),'[]'::jsonb)
  from public.writing_studio_memberships m
  join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
  join public.writing_studio_projects p on p.project_id=m.project_id
  left join public.writing_studio_documents d on d.document_id=m.document_id
  where m.user_id=auth.uid() and m.dismissed_at is null;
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
    and (m.is_active=false or i.is_active=false or (i.expires_at is not null and i.expires_at<=now()));
  if not found then
    return jsonb_build_object('success',false,'message','Only revoked or expired invitations can be dismissed.');
  end if;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.record_writing_studio_activity() from public,anon,authenticated;
