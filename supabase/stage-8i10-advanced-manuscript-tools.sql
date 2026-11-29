-- Orlong Writing Studio · 8I.10 Advanced Manuscript Tools
-- Additive migration. Existing manuscript, version and collaboration data is not changed.
create table if not exists public.writing_studio_global_references (
 reference_id uuid primary key default gen_random_uuid(), project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete restrict, reference_type text not null check(reference_type in ('character','location','term')),
 name text not null check(char_length(trim(name)) between 1 and 180), aliases text[] not null default '{}', description text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ws_global_references_project_type_name on public.writing_studio_global_references(project_id,reference_type,name);
alter table public.writing_studio_global_references enable row level security;
drop policy if exists ws_global_references_read on public.writing_studio_global_references;
create policy ws_global_references_read on public.writing_studio_global_references for select to authenticated using(public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_global_references_insert on public.writing_studio_global_references;
create policy ws_global_references_insert on public.writing_studio_global_references for insert to authenticated with check(created_by=auth.uid() and public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_global_references_update on public.writing_studio_global_references;
create policy ws_global_references_update on public.writing_studio_global_references for update to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor')) with check(public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_global_references_delete on public.writing_studio_global_references;
create policy ws_global_references_delete on public.writing_studio_global_references for delete to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor'));
grant select,insert,update,delete on public.writing_studio_global_references to authenticated;

create table if not exists public.writing_studio_document_groups (
 group_id uuid primary key default gen_random_uuid(), project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete restrict, title text not null check(char_length(trim(title)) between 1 and 120),
 group_type text not null default 'custom' check(group_type in ('part','act','section','appendix','custom')), sort_order integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ws_document_groups_project_order on public.writing_studio_document_groups(project_id,sort_order,created_at);
alter table public.writing_studio_document_groups enable row level security;
drop policy if exists ws_document_groups_read on public.writing_studio_document_groups;
create policy ws_document_groups_read on public.writing_studio_document_groups for select to authenticated using(public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_document_groups_insert on public.writing_studio_document_groups;
create policy ws_document_groups_insert on public.writing_studio_document_groups for insert to authenticated with check(created_by=auth.uid() and public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_document_groups_update on public.writing_studio_document_groups;
create policy ws_document_groups_update on public.writing_studio_document_groups for update to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor')) with check(public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_document_groups_delete on public.writing_studio_document_groups;
create policy ws_document_groups_delete on public.writing_studio_document_groups for delete to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor'));
grant select,insert,update,delete on public.writing_studio_document_groups to authenticated;

create table if not exists public.writing_studio_document_group_links (
 project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
 group_id uuid not null references public.writing_studio_document_groups(group_id) on delete cascade,
 document_id uuid not null references public.writing_studio_documents(document_id) on delete cascade,
 sort_order integer not null default 0, created_at timestamptz not null default now(), primary key(group_id,document_id)
);
create index if not exists ws_document_group_links_project on public.writing_studio_document_group_links(project_id,group_id,sort_order);
alter table public.writing_studio_document_group_links enable row level security;
drop policy if exists ws_document_group_links_read on public.writing_studio_document_group_links;
create policy ws_document_group_links_read on public.writing_studio_document_group_links for select to authenticated using(public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_document_group_links_insert on public.writing_studio_document_group_links;
create policy ws_document_group_links_insert on public.writing_studio_document_group_links for insert to authenticated with check(public.writing_studio_project_role(project_id,null) in ('owner','editor') and exists(select 1 from public.writing_studio_document_groups g where g.group_id=writing_studio_document_group_links.group_id and g.project_id=writing_studio_document_group_links.project_id) and exists(select 1 from public.writing_studio_documents d where d.document_id=writing_studio_document_group_links.document_id and d.project_id=writing_studio_document_group_links.project_id));
drop policy if exists ws_document_group_links_update on public.writing_studio_document_group_links;
create policy ws_document_group_links_update on public.writing_studio_document_group_links for update to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor')) with check(public.writing_studio_project_role(project_id,null) in ('owner','editor') and exists(select 1 from public.writing_studio_document_groups g where g.group_id=writing_studio_document_group_links.group_id and g.project_id=writing_studio_document_group_links.project_id) and exists(select 1 from public.writing_studio_documents d where d.document_id=writing_studio_document_group_links.document_id and d.project_id=writing_studio_document_group_links.project_id));
drop policy if exists ws_document_group_links_delete on public.writing_studio_document_group_links;
create policy ws_document_group_links_delete on public.writing_studio_document_group_links for delete to authenticated using(public.writing_studio_project_role(project_id,null) in ('owner','editor'));
grant select,insert,update,delete on public.writing_studio_document_group_links to authenticated;
