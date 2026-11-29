-- ORLONG MODERATOR — PERMANENT READER ACCOUNT DELETION AUDIT
-- The Edge Function uses the service role to write this private audit record.
-- No browser/client role may read or modify it.

create table if not exists public.reader_account_deletion_log (
  deletion_id uuid primary key default gen_random_uuid(),
  target_user_id uuid not null,
  target_email text not null,
  deleted_by uuid not null,
  deleted_by_email text,
  status text not null default 'started' check (status in ('started','completed','failed')),
  factory_reset_records jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.reader_account_deletion_log enable row level security;
revoke all on public.reader_account_deletion_log from public, anon, authenticated;
grant all on public.reader_account_deletion_log to service_role;

create index if not exists reader_account_deletion_log_created_at_idx
  on public.reader_account_deletion_log (created_at desc);

