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


create or replace function public.moderator_get_reader_deletion_log()
returns table (
  deletion_id uuid,
  target_email text,
  deleted_by_email text,
  status text,
  error_message text,
  factory_reset_records jsonb,
  created_at timestamptz,
  completed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_reader_moderator() then
    raise exception 'Moderator access required';
  end if;
  return query
  select l.deletion_id,l.target_email,l.deleted_by_email,l.status,l.error_message,
         l.factory_reset_records,l.created_at,l.completed_at
  from public.reader_account_deletion_log l
  order by l.created_at desc
  limit 50;
end;
$$;
revoke all on function public.moderator_get_reader_deletion_log() from public, anon;
grant execute on function public.moderator_get_reader_deletion_log() to authenticated;
