-- ============================================================
-- ORLONG STAGE 8I.8 — PRIVATE COLLABORATION & INVITATION CODES
-- Project/document-scoped access. No public manuscript access.
-- Run after stages 8I.1 and 8I.2.
-- ============================================================

create table if not exists public.writing_studio_invitations (
  invitation_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  document_id uuid references public.writing_studio_documents(document_id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Private invitation',
  code_hash text not null unique,
  code_prefix text not null,
  access_role text not null check (access_role in ('editor','reviewer')),
  max_uses integer not null default 1 check (max_uses between 1 and 500),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint writing_studio_invitation_expiry_future check (expires_at is null or expires_at > created_at)
);

create table if not exists public.writing_studio_memberships (
  membership_id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.writing_studio_invitations(invitation_id) on delete cascade,
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  document_id uuid references public.writing_studio_documents(document_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  access_role text not null check (access_role in ('editor','reviewer')),
  joined_at timestamptz not null default now(),
  unique(invitation_id,user_id)
);

create index if not exists writing_studio_invites_project_created
  on public.writing_studio_invitations(project_id,created_at desc);
create index if not exists writing_studio_memberships_user_project
  on public.writing_studio_memberships(user_id,project_id);
create index if not exists writing_studio_memberships_document
  on public.writing_studio_memberships(document_id,user_id);

alter table public.writing_studio_invitations enable row level security;
alter table public.writing_studio_memberships enable row level security;

-- Resolve the strongest active role across project-wide and document-specific
-- invitations. Project owners and moderators always retain full control.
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
  select coalesce(public.is_reader_moderator(),false)
    or exists (select 1 from public.writing_studio_projects p where p.owner_user_id=auth.uid())
    or exists (
      select 1
      from public.writing_studio_memberships m
      join public.writing_studio_invitations i on i.invitation_id=m.invitation_id
      where m.user_id=auth.uid()
        and i.is_active=true
        and (i.expires_at is null or i.expires_at>now())
    );
$$;

-- Project metadata remains owner/moderator-controlled; collaborators can
-- only see projects for which they hold an active invitation.
drop policy if exists writing_studio_projects_private_owner on public.writing_studio_projects;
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
      and (i.expires_at is null or i.expires_at>now())
  )
);

drop policy if exists writing_studio_projects_owner_manage on public.writing_studio_projects;
drop policy if exists writing_studio_projects_moderator_insert on public.writing_studio_projects;
create policy writing_studio_projects_moderator_insert
on public.writing_studio_projects for insert to authenticated
with check (owner_user_id=auth.uid() and coalesce(public.is_reader_moderator(),false));

drop policy if exists writing_studio_projects_owner_update on public.writing_studio_projects;
create policy writing_studio_projects_owner_update
on public.writing_studio_projects for update to authenticated
using (owner_user_id=auth.uid() and public.writing_studio_project_role(project_id)='owner')
with check (owner_user_id=auth.uid() and public.writing_studio_project_role(project_id)='owner');

drop policy if exists writing_studio_projects_owner_delete on public.writing_studio_projects;
create policy writing_studio_projects_owner_delete
on public.writing_studio_projects for delete to authenticated
using (owner_user_id=auth.uid() and public.writing_studio_project_role(project_id)='owner');

-- Documents: editors can create/update; reviewers can only read. Only the
-- project owner/moderator can delete documents.
drop policy if exists writing_studio_documents_private_owner on public.writing_studio_documents;
drop policy if exists writing_studio_documents_collaborator_read on public.writing_studio_documents;
create policy writing_studio_documents_collaborator_read
on public.writing_studio_documents for select to authenticated
using (public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_documents_collaborator_insert on public.writing_studio_documents;
create policy writing_studio_documents_collaborator_insert
on public.writing_studio_documents for insert to authenticated
with check (
  owner_user_id=(select p.owner_user_id from public.writing_studio_projects p where p.project_id=writing_studio_documents.project_id)
  and public.writing_studio_project_role(project_id) in ('owner','editor')
);

drop policy if exists writing_studio_documents_collaborator_update on public.writing_studio_documents;
create policy writing_studio_documents_collaborator_update
on public.writing_studio_documents for update to authenticated
using (public.writing_studio_project_role(project_id,document_id) in ('owner','editor'))
with check (
  owner_user_id=(select p.owner_user_id from public.writing_studio_projects p where p.project_id=writing_studio_documents.project_id)
  and public.writing_studio_project_role(project_id,document_id) in ('owner','editor')
);

drop policy if exists writing_studio_documents_owner_delete on public.writing_studio_documents;
create policy writing_studio_documents_owner_delete
on public.writing_studio_documents for delete to authenticated
using (
  public.writing_studio_project_role(project_id,document_id)='owner'
  and exists (select 1 from public.writing_studio_projects p
              where p.project_id=writing_studio_documents.project_id
                and (p.owner_user_id=auth.uid() or coalesce(public.is_reader_moderator(),false)))
);

-- Version history is visible to project collaborators. Editors can add
-- snapshots; only owners/moderators can alter or delete existing snapshots.
drop policy if exists writing_studio_versions_private_owner on public.writing_studio_document_versions;
drop policy if exists writing_studio_versions_collaborator_read on public.writing_studio_document_versions;
create policy writing_studio_versions_collaborator_read
on public.writing_studio_document_versions for select to authenticated
using (
  exists (select 1 from public.writing_studio_documents d
          where d.document_id=writing_studio_document_versions.document_id
            and public.writing_studio_project_role(d.project_id,d.document_id) is not null)
);

drop policy if exists writing_studio_versions_collaborator_insert on public.writing_studio_document_versions;
create policy writing_studio_versions_collaborator_insert
on public.writing_studio_document_versions for insert to authenticated
with check (
  exists (select 1 from public.writing_studio_documents d
          where d.document_id=writing_studio_document_versions.document_id
            and d.owner_user_id=writing_studio_document_versions.owner_user_id
            and public.writing_studio_project_role(d.project_id,d.document_id) in ('owner','editor'))
);

drop policy if exists writing_studio_versions_owner_manage on public.writing_studio_document_versions;
create policy writing_studio_versions_owner_manage
on public.writing_studio_document_versions for update to authenticated
using (
  exists (select 1 from public.writing_studio_documents d
          where d.document_id=writing_studio_document_versions.document_id
            and public.writing_studio_project_role(d.project_id,d.document_id)='owner')
)
with check (
  exists (select 1 from public.writing_studio_documents d
          where d.document_id=writing_studio_document_versions.document_id
            and public.writing_studio_project_role(d.project_id,d.document_id)='owner')
);

drop policy if exists writing_studio_versions_owner_delete on public.writing_studio_document_versions;
create policy writing_studio_versions_owner_delete
on public.writing_studio_document_versions for delete to authenticated
using (
  exists (select 1 from public.writing_studio_documents d
          where d.document_id=writing_studio_document_versions.document_id
            and public.writing_studio_project_role(d.project_id,d.document_id)='owner')
);

-- Invitation codes are never readable as plaintext after creation. Only
-- SECURITY DEFINER RPCs can create, list metadata for, redeem or revoke them.
drop policy if exists writing_studio_invitations_no_direct_access on public.writing_studio_invitations;
create policy writing_studio_invitations_no_direct_access
on public.writing_studio_invitations for all to authenticated
using (false) with check (false);
drop policy if exists writing_studio_memberships_no_direct_access on public.writing_studio_memberships;
create policy writing_studio_memberships_no_direct_access
on public.writing_studio_memberships for all to authenticated
using (false) with check (false);

create or replace function public.create_writing_studio_invite(
  p_project_id uuid,
  p_document_id uuid default null,
  p_access_role text default 'reviewer',
  p_label text default 'Private invitation',
  p_expires_at timestamptz default null,
  p_max_uses integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_owner uuid;
  v_code text;
  v_hash text;
  v_invitation_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in before creating an invitation'; end if;
  if p_access_role not in ('editor','reviewer') then raise exception 'Choose Editor or Reviewer access'; end if;
  if nullif(trim(p_label),'') is null or char_length(trim(p_label))>100 then raise exception 'Invitation label must be 1–100 characters'; end if;
  if p_max_uses is null or p_max_uses not between 1 and 500 then raise exception 'Use limit must be between 1 and 500'; end if;
  if p_expires_at is not null and p_expires_at<=now() then raise exception 'Expiry must be in the future'; end if;

  select owner_user_id into v_owner from public.writing_studio_projects where project_id=p_project_id;
  if not found then raise exception 'Project not found'; end if;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can invite collaborators';
  end if;
  if p_document_id is not null and not exists (
    select 1 from public.writing_studio_documents
    where document_id=p_document_id and project_id=p_project_id
  ) then raise exception 'The selected document does not belong to this project'; end if;

  v_code:='ORL-'||upper(substr(encode(gen_random_bytes(16),'hex'),1,24));
  v_hash:=encode(digest(convert_to(regexp_replace(upper(v_code),'[^A-Z0-9]','','g'),'UTF8'),'sha256'),'hex');

  insert into public.writing_studio_invitations(
    project_id,document_id,created_by,label,code_hash,code_prefix,access_role,max_uses,expires_at
  ) values (
    p_project_id,p_document_id,auth.uid(),trim(p_label),v_hash,left(v_code,7),p_access_role,p_max_uses,p_expires_at
  ) returning invitation_id into v_invitation_id;

  return jsonb_build_object('success',true,'invitation_id',v_invitation_id,'code',v_code);
end;
$$;

create or replace function public.redeem_writing_studio_invite(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_user uuid:=auth.uid();
  v_hash text;
  v_invite public.writing_studio_invitations%rowtype;
  v_already boolean:=false;
begin
  if v_user is null then raise exception 'Sign in before redeeming an invitation code'; end if;
  if p_code is null or char_length(trim(p_code))<8 or char_length(trim(p_code))>80 then
    return jsonb_build_object('success',false,'message','Enter a valid invitation code.');
  end if;
  v_hash:=encode(digest(convert_to(regexp_replace(upper(trim(p_code)),'[^A-Z0-9]','','g'),'UTF8'),'sha256'),'hex');
  select * into v_invite from public.writing_studio_invitations where code_hash=v_hash for update;
  if not found then return jsonb_build_object('success',false,'message','That invitation code was not recognised.'); end if;
  if not v_invite.is_active then return jsonb_build_object('success',false,'message','That invitation has been revoked.'); end if;
  if v_invite.expires_at is not null and v_invite.expires_at<=now() then return jsonb_build_object('success',false,'message','That invitation has expired.'); end if;

  select exists(select 1 from public.writing_studio_memberships
    where invitation_id=v_invite.invitation_id and user_id=v_user) into v_already;
  if v_already then
    return jsonb_build_object('success',true,'already_redeemed',true,'message','This account already has access through that invitation.');
  end if;
  if v_invite.redemption_count>=v_invite.max_uses then
    return jsonb_build_object('success',false,'message','That invitation has reached its use limit.');
  end if;

  insert into public.writing_studio_memberships(
    invitation_id,project_id,document_id,user_id,access_role
  ) values (
    v_invite.invitation_id,v_invite.project_id,v_invite.document_id,v_user,v_invite.access_role
  );
  update public.writing_studio_invitations
  set redemption_count=redemption_count+1
  where invitation_id=v_invite.invitation_id;

  return jsonb_build_object(
    'success',true,'already_redeemed',false,'message','Invitation accepted. The shared workspace is now available to your account.',
    'project_id',v_invite.project_id,'access_role',v_invite.access_role
  );
end;
$$;

create or replace function public.list_writing_studio_invites(p_project_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare v_owner uuid; v_result jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in to view invitations'; end if;
  select owner_user_id into v_owner from public.writing_studio_projects where project_id=p_project_id;
  if not found then raise exception 'Project not found'; end if;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can manage invitations';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'invitation_id',i.invitation_id,
    'label',i.label,
    'scope',case when i.document_id is null then 'project' else 'document' end,
    'document_id',i.document_id,
    'access_role',i.access_role,
    'code_prefix',i.code_prefix,
    'max_uses',i.max_uses,
    'redemption_count',i.redemption_count,
    'expires_at',i.expires_at,
    'is_active',i.is_active,
    'created_at',i.created_at
  ) order by i.created_at desc),'[]'::jsonb)
  into v_result
  from public.writing_studio_invitations i
  where i.project_id=p_project_id;
  return v_result;
end;
$$;

create or replace function public.revoke_writing_studio_invite(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_owner uuid; v_project uuid;
begin
  select project_id into v_project from public.writing_studio_invitations where invitation_id=p_invitation_id;
  if not found then raise exception 'Invitation not found'; end if;
  select owner_user_id into v_owner from public.writing_studio_projects where project_id=v_project;
  if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Only the project owner can revoke this invitation';
  end if;
  update public.writing_studio_invitations set is_active=false where invitation_id=p_invitation_id;
  return jsonb_build_object('success',true);
end;
$$;


-- Shared document comments and tracked replacement suggestions.
create table if not exists public.writing_studio_document_comments (
  comment_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  document_id uuid not null references public.writing_studio_documents(document_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.writing_studio_document_suggestions (
  suggestion_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  document_id uuid not null references public.writing_studio_documents(document_id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  original_text text not null check (char_length(trim(original_text)) between 1 and 5000),
  original_start integer check (original_start is null or original_start>=0),
  suggested_text text not null check (char_length(suggested_text) between 1 and 5000),
  rationale text not null default '' check (char_length(rationale)<=3000),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.writing_studio_document_suggestions add column if not exists original_start integer;

create index if not exists writing_studio_comments_document_created
  on public.writing_studio_document_comments(document_id,created_at);
create index if not exists writing_studio_suggestions_document_created
  on public.writing_studio_document_suggestions(document_id,created_at desc);

alter table public.writing_studio_document_comments enable row level security;
alter table public.writing_studio_document_suggestions enable row level security;

drop policy if exists writing_studio_comments_collaborator_read on public.writing_studio_document_comments;
create policy writing_studio_comments_collaborator_read
on public.writing_studio_document_comments for select to authenticated
using (public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_comments_collaborator_insert on public.writing_studio_document_comments;
create policy writing_studio_comments_collaborator_insert
on public.writing_studio_document_comments for insert to authenticated
with check (user_id=auth.uid() and public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_comments_author_update on public.writing_studio_document_comments;
create policy writing_studio_comments_author_update
on public.writing_studio_document_comments for update to authenticated
using (user_id=auth.uid() and public.writing_studio_project_role(project_id,document_id) is not null)
with check (user_id=auth.uid() and public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_comments_author_delete on public.writing_studio_document_comments;
create policy writing_studio_comments_author_delete
on public.writing_studio_document_comments for delete to authenticated
using (
  user_id=auth.uid()
  or public.writing_studio_project_role(project_id,document_id)='owner'
);

drop policy if exists writing_studio_suggestions_collaborator_read on public.writing_studio_document_suggestions;
create policy writing_studio_suggestions_collaborator_read
on public.writing_studio_document_suggestions for select to authenticated
using (public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_suggestions_collaborator_insert on public.writing_studio_document_suggestions;
create policy writing_studio_suggestions_collaborator_insert
on public.writing_studio_document_suggestions for insert to authenticated
with check (author_id=auth.uid() and public.writing_studio_project_role(project_id,document_id) is not null);

drop policy if exists writing_studio_suggestions_author_delete on public.writing_studio_document_suggestions;
create policy writing_studio_suggestions_author_delete
on public.writing_studio_document_suggestions for delete to authenticated
using (
  (author_id=auth.uid() and status='pending')
  or public.writing_studio_project_role(project_id,document_id)='owner'
);

create or replace function public.resolve_writing_studio_suggestion(
  p_suggestion_id uuid,
  p_action text,
  p_new_content text default null,
  p_word_count integer default null,
  p_expected_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_suggestion public.writing_studio_document_suggestions%rowtype;
  v_document public.writing_studio_documents%rowtype;
  v_now timestamptz:=now();
begin
  if auth.uid() is null then raise exception 'Sign in to resolve suggestions'; end if;
  if p_action not in ('accepted','rejected') then raise exception 'Choose accept or reject'; end if;
  select * into v_suggestion
  from public.writing_studio_document_suggestions
  where suggestion_id=p_suggestion_id for update;
  if not found then raise exception 'Suggestion not found'; end if;
  if v_suggestion.status<>'pending' then raise exception 'This suggestion has already been resolved'; end if;
  if coalesce(public.writing_studio_project_role(v_suggestion.project_id,v_suggestion.document_id),'') not in ('owner','editor') then
    raise exception 'Editor permission is required to resolve suggestions';
  end if;

  if p_action='rejected' then
    update public.writing_studio_document_suggestions
    set status='rejected',resolved_by=auth.uid(),resolved_at=v_now
    where suggestion_id=p_suggestion_id;
    return jsonb_build_object('success',true,'status','rejected');
  end if;

  if p_new_content is null or char_length(p_new_content)>2000000 then
    raise exception 'The updated document content is missing or too large';
  end if;
  if p_word_count is null or p_word_count<0 then raise exception 'A valid word count is required'; end if;

  select * into v_document
  from public.writing_studio_documents
  where document_id=v_suggestion.document_id for update;
  if not found then raise exception 'The document no longer exists'; end if;
  if p_expected_updated_at is null or v_document.updated_at<>p_expected_updated_at then
    raise exception 'This document changed after the suggestion was opened. Reload the latest version before accepting it.';
  end if;

  if v_document.content is distinct from p_new_content and nullif(trim(v_document.content),'') is not null then
    insert into public.writing_studio_document_versions(
      document_id,owner_user_id,title,content,word_count
    ) values (
      v_document.document_id,v_document.owner_user_id,v_document.title,
      v_document.content,v_document.word_count
    );
  end if;

  update public.writing_studio_documents
  set content=p_new_content,word_count=p_word_count,updated_at=v_now
  where document_id=v_document.document_id;

  update public.writing_studio_document_suggestions
  set status='accepted',resolved_by=auth.uid(),resolved_at=v_now
  where suggestion_id=p_suggestion_id;

  return jsonb_build_object('success',true,'status','accepted','updated_at',v_now);
end;
$$;

grant select,insert,update,delete on public.writing_studio_document_comments to authenticated;
grant select,insert,delete on public.writing_studio_document_suggestions to authenticated;
revoke all on function public.resolve_writing_studio_suggestion(uuid,text,text,integer,timestamptz) from public,anon;
grant execute on function public.resolve_writing_studio_suggestion(uuid,text,text,integer,timestamptz) to authenticated;


revoke all on function public.writing_studio_project_role(uuid,uuid) from public,anon;
revoke all on function public.has_writing_studio_access() from public,anon;
revoke all on function public.create_writing_studio_invite(uuid,uuid,text,text,timestamptz,integer) from public,anon;
revoke all on function public.redeem_writing_studio_invite(text) from public,anon;
revoke all on function public.list_writing_studio_invites(uuid) from public,anon;
revoke all on function public.revoke_writing_studio_invite(uuid) from public,anon;
grant execute on function public.writing_studio_project_role(uuid,uuid) to authenticated;
grant execute on function public.has_writing_studio_access() to authenticated;
grant execute on function public.create_writing_studio_invite(uuid,uuid,text,text,timestamptz,integer) to authenticated;
grant execute on function public.redeem_writing_studio_invite(text) to authenticated;
grant execute on function public.list_writing_studio_invites(uuid) to authenticated;
grant execute on function public.revoke_writing_studio_invite(uuid) to authenticated;

-- The Studio remains moderator-only until an account has redeemed a valid,
-- active invitation. Every project/document query remains RLS protected.
select '8I.8 invitation-code foundation installed' as status;
