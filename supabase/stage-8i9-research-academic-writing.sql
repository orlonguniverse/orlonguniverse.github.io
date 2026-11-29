-- Orlong Writing Studio · Stage 8I.9 Research & Academic Writing
-- Additive migration. Existing projects, manuscripts, versions and collaboration records are untouched.

create table if not exists public.writing_studio_research_sources (
  source_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  source_type text not null default 'other' check (source_type in ('book','journal','website','report','thesis','chapter','other')),
  authors text not null check (char_length(trim(authors)) between 1 and 1000),
  publication_year integer check (publication_year is null or publication_year between 1000 and 2200),
  title text not null check (char_length(trim(title)) between 1 and 1000),
  container_title text not null default '',
  publisher text not null default '',
  volume text not null default '',
  issue text not null default '',
  pages text not null default '',
  doi text not null default '',
  source_url text not null default '',
  accessed_on date,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists writing_studio_research_sources_project
  on public.writing_studio_research_sources(project_id,created_at desc);

create table if not exists public.writing_studio_research_notes (
  note_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  source_id uuid references public.writing_studio_research_sources(source_id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  note_type text not null default 'observation' check (note_type in ('quotation','paraphrase','summary','observation')),
  locator text not null default '',
  body text not null check (char_length(trim(body)) between 1 and 12000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists writing_studio_research_notes_project
  on public.writing_studio_research_notes(project_id,created_at desc);

create table if not exists public.writing_studio_research_claims (
  claim_id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  claim_text text not null check (char_length(trim(claim_text)) between 1 and 4000),
  evidence_status text not null default 'unverified' check (evidence_status in ('unverified','partial','supported','counterevidence')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists writing_studio_research_claims_project
  on public.writing_studio_research_claims(project_id,created_at desc);

create table if not exists public.writing_studio_research_claim_sources (
  claim_id uuid not null references public.writing_studio_research_claims(claim_id) on delete cascade,
  source_id uuid not null references public.writing_studio_research_sources(source_id) on delete cascade,
  project_id uuid not null references public.writing_studio_projects(project_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(claim_id,source_id)
);
create index if not exists writing_studio_research_claim_sources_project
  on public.writing_studio_research_claim_sources(project_id,claim_id);

alter table public.writing_studio_research_sources enable row level security;
alter table public.writing_studio_research_notes enable row level security;
alter table public.writing_studio_research_claims enable row level security;
alter table public.writing_studio_research_claim_sources enable row level security;

-- Project-level members may read the research desk. Only owners/editors can change it.
drop policy if exists ws_research_sources_read on public.writing_studio_research_sources;
create policy ws_research_sources_read on public.writing_studio_research_sources
for select to authenticated using (public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_research_sources_insert on public.writing_studio_research_sources;
create policy ws_research_sources_insert on public.writing_studio_research_sources
for insert to authenticated with check (
  created_by=auth.uid() and public.writing_studio_project_role(project_id,null) in ('owner','editor')
);
drop policy if exists ws_research_sources_update on public.writing_studio_research_sources;
create policy ws_research_sources_update on public.writing_studio_research_sources
for update to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'))
with check (public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_research_sources_delete on public.writing_studio_research_sources;
create policy ws_research_sources_delete on public.writing_studio_research_sources
for delete to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'));

drop policy if exists ws_research_notes_read on public.writing_studio_research_notes;
create policy ws_research_notes_read on public.writing_studio_research_notes
for select to authenticated using (public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_research_notes_insert on public.writing_studio_research_notes;
create policy ws_research_notes_insert on public.writing_studio_research_notes
for insert to authenticated with check (
  created_by=auth.uid() and public.writing_studio_project_role(project_id,null) in ('owner','editor')
  and (source_id is null or exists (
    select 1 from public.writing_studio_research_sources s
    where s.source_id=writing_studio_research_notes.source_id and s.project_id=writing_studio_research_notes.project_id
  ))
);
drop policy if exists ws_research_notes_update on public.writing_studio_research_notes;
create policy ws_research_notes_update on public.writing_studio_research_notes
for update to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'))
with check (public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_research_notes_delete on public.writing_studio_research_notes;
create policy ws_research_notes_delete on public.writing_studio_research_notes
for delete to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'));

drop policy if exists ws_research_claims_read on public.writing_studio_research_claims;
create policy ws_research_claims_read on public.writing_studio_research_claims
for select to authenticated using (public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_research_claims_insert on public.writing_studio_research_claims;
create policy ws_research_claims_insert on public.writing_studio_research_claims
for insert to authenticated with check (created_by=auth.uid() and public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_research_claims_update on public.writing_studio_research_claims;
create policy ws_research_claims_update on public.writing_studio_research_claims
for update to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'))
with check (public.writing_studio_project_role(project_id,null) in ('owner','editor'));
drop policy if exists ws_research_claims_delete on public.writing_studio_research_claims;
create policy ws_research_claims_delete on public.writing_studio_research_claims
for delete to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'));

-- Link rows can only connect a claim and source belonging to the same project.
drop policy if exists ws_research_claim_sources_read on public.writing_studio_research_claim_sources;
create policy ws_research_claim_sources_read on public.writing_studio_research_claim_sources
for select to authenticated using (public.writing_studio_project_role(project_id,null) is not null);
drop policy if exists ws_research_claim_sources_insert on public.writing_studio_research_claim_sources;
create policy ws_research_claim_sources_insert on public.writing_studio_research_claim_sources
for insert to authenticated with check (
  public.writing_studio_project_role(project_id,null) in ('owner','editor')
  and exists(select 1 from public.writing_studio_research_claims c where c.claim_id=writing_studio_research_claim_sources.claim_id and c.project_id=writing_studio_research_claim_sources.project_id)
  and exists(select 1 from public.writing_studio_research_sources s where s.source_id=writing_studio_research_claim_sources.source_id and s.project_id=writing_studio_research_claim_sources.project_id)
);
drop policy if exists ws_research_claim_sources_delete on public.writing_studio_research_claim_sources;
create policy ws_research_claim_sources_delete on public.writing_studio_research_claim_sources
for delete to authenticated using (public.writing_studio_project_role(project_id,null) in ('owner','editor'));

grant select,insert,update,delete on public.writing_studio_research_sources to authenticated;
grant select,insert,update,delete on public.writing_studio_research_notes to authenticated;
grant select,insert,update,delete on public.writing_studio_research_claims to authenticated;
grant select,insert,delete on public.writing_studio_research_claim_sources to authenticated;

