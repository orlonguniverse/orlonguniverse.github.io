-- Stage 8I.1 — private Writing & Editing Studio foundation
-- Safe, additive migration. Manuscripts remain private behind Row Level Security.

create table if not exists public.writing_studio_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  access_role text not null default 'writer' check (access_role in ('owner','writer','reviewer')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.writing_studio_projects (
  project_id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  project_type text not null default 'fiction' check (project_type in ('fiction','academic','general')),
  description text not null default '',
  editorial_brief text not null default '',
  continuity_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.writing_studio_documents (
  document_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  document_type text not null default 'chapter' check (document_type in ('chapter','essay','research','notes','other')),
  chapter_number integer,
  sequence_order integer not null default 0,
  content text not null default '',
  word_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint writing_studio_chapter_number_positive check (chapter_number is null or chapter_number > 0)
);

create table if not exists public.writing_studio_document_versions (
  version_id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.writing_studio_documents(document_id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  word_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists writing_studio_projects_owner_updated
  on public.writing_studio_projects(owner_user_id, updated_at desc);
create index if not exists writing_studio_documents_project_order
  on public.writing_studio_documents(project_id, sequence_order, chapter_number);
create index if not exists writing_studio_documents_owner
  on public.writing_studio_documents(owner_user_id, updated_at desc);
create index if not exists writing_studio_versions_document_created
  on public.writing_studio_document_versions(document_id, created_at desc);

create or replace function public.has_writing_studio_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.is_reader_moderator(), false)
    or exists (
      select 1 from public.writing_studio_access a
      where a.user_id = auth.uid()
    );
$$;

alter table public.writing_studio_access enable row level security;
alter table public.writing_studio_projects enable row level security;
alter table public.writing_studio_documents enable row level security;
alter table public.writing_studio_document_versions enable row level security;

drop policy if exists writing_studio_access_read_self_or_moderator on public.writing_studio_access;
create policy writing_studio_access_read_self_or_moderator
on public.writing_studio_access for select to authenticated
using (user_id = auth.uid() or coalesce(public.is_reader_moderator(), false));

drop policy if exists writing_studio_access_moderator_manage on public.writing_studio_access;
create policy writing_studio_access_moderator_manage
on public.writing_studio_access for all to authenticated
using (coalesce(public.is_reader_moderator(), false))
with check (coalesce(public.is_reader_moderator(), false));

drop policy if exists writing_studio_projects_private_owner on public.writing_studio_projects;
create policy writing_studio_projects_private_owner
on public.writing_studio_projects for all to authenticated
using (owner_user_id = auth.uid() and public.has_writing_studio_access())
with check (owner_user_id = auth.uid() and public.has_writing_studio_access());

drop policy if exists writing_studio_documents_private_owner on public.writing_studio_documents;
create policy writing_studio_documents_private_owner
on public.writing_studio_documents for all to authenticated
using (
  owner_user_id = auth.uid()
  and public.has_writing_studio_access()
  and exists (select 1 from public.writing_studio_projects p
              where p.project_id = writing_studio_documents.project_id
                and p.owner_user_id = auth.uid())
)
with check (
  owner_user_id = auth.uid()
  and public.has_writing_studio_access()
  and exists (select 1 from public.writing_studio_projects p
              where p.project_id = writing_studio_documents.project_id
                and p.owner_user_id = auth.uid())
);

drop policy if exists writing_studio_versions_private_owner on public.writing_studio_document_versions;
create policy writing_studio_versions_private_owner
on public.writing_studio_document_versions for all to authenticated
using (
  owner_user_id = auth.uid()
  and public.has_writing_studio_access()
  and exists (select 1 from public.writing_studio_documents d
              where d.document_id = writing_studio_document_versions.document_id
                and d.owner_user_id = auth.uid())
)
with check (
  owner_user_id = auth.uid()
  and public.has_writing_studio_access()
  and exists (select 1 from public.writing_studio_documents d
              where d.document_id = writing_studio_document_versions.document_id
                and d.owner_user_id = auth.uid())
);

grant select, insert, update, delete on public.writing_studio_projects to authenticated;
grant select, insert, update, delete on public.writing_studio_documents to authenticated;
grant select, insert, update, delete on public.writing_studio_document_versions to authenticated;
grant select, insert, update, delete on public.writing_studio_access to authenticated;
revoke all on function public.has_writing_studio_access() from public;
grant execute on function public.has_writing_studio_access() to authenticated;
