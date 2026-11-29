-- ORLONG — Access-code cleanup and individual permission revocation
-- Safe, auditable controls for Moderator HQ. Does not delete reader accounts.

alter table public.access_code_campaigns
  add column if not exists archived_at timestamptz;

create table if not exists public.reader_access_revocations (
  campaign_id uuid not null references public.access_code_campaigns(campaign_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  access_key text not null check (access_key ~ '^[a-z0-9][a-z0-9:_-]{0,79}$'),
  revoked_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz not null default now(),
  primary key (campaign_id,user_id,access_key)
);
alter table public.reader_access_revocations enable row level security;
revoke all on public.reader_access_revocations from anon,authenticated;

-- Prevent a reader from re-redeeming the same campaign to restore a permission
-- that a moderator explicitly revoked. A different campaign can still grant it.
create or replace function public.prevent_revoked_campaign_access_grant()
returns trigger
language plpgsql
security definer
set search_path=public,pg_temp
as $$
begin
  if exists (
    select 1 from public.reader_access_revocations r
    where r.campaign_id=new.campaign_id
      and r.user_id=new.user_id
      and r.access_key=new.access_key
  ) then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_revoked_campaign_access_grant on public.reader_access_grants;
create trigger prevent_revoked_campaign_access_grant
before insert on public.reader_access_grants
for each row execute function public.prevent_revoked_campaign_access_grant();

create or replace function public.get_moderator_access_code_campaigns()
returns jsonb
language plpgsql
stable
security definer
set search_path=public,pg_temp
as $$
begin
  if not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Moderator access required';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',c.campaign_id,
      'label',c.label,
      'prefix',c.code_prefix,
      'accessKeys',c.access_keys,
      'expiresAt',c.expires_at,
      'maxRedemptions',c.max_redemptions,
      'redemptionCount',c.redemption_count,
      'active',c.is_active,
      'archivedAt',c.archived_at,
      'createdAt',c.created_at,
      'eligibility',c.eligibility_rules,
      'redemptions',(
        select coalesce(jsonb_agg(jsonb_build_object(
          'userId',r.user_id,
          'email',u.email,
          'redeemedAt',r.redeemed_at,
          'permissions',(
            select coalesce(jsonb_agg(jsonb_build_object(
              'key',k.value,
              'active',exists(
                select 1 from public.reader_access_grants g
                where g.campaign_id=c.campaign_id
                  and g.user_id=r.user_id
                  and g.access_key=k.value
              )
            ) order by k.value),'[]'::jsonb)
            from unnest(c.access_keys) as k(value)
          )
        ) order by r.redeemed_at desc),'[]'::jsonb)
        from public.access_code_redemptions r
        join auth.users u on u.id=r.user_id
        where r.campaign_id=c.campaign_id
      )
    ) order by c.created_at desc)
    from public.access_code_campaigns c
  ),'[]'::jsonb);
end;
$$;

create or replace function public.revoke_moderator_reader_access(
  p_campaign_id uuid,
  p_user_id uuid,
  p_access_key text
)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare v_deleted integer;
begin
  if auth.uid() is null or not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Moderator access required';
  end if;
  if not exists (
    select 1 from public.access_code_redemptions r
    where r.campaign_id=p_campaign_id and r.user_id=p_user_id
  ) then
    raise exception 'This reader has not redeemed that campaign';
  end if;
  if not exists (
    select 1 from public.access_code_campaigns c
    where c.campaign_id=p_campaign_id and p_access_key=any(c.access_keys)
  ) then
    raise exception 'That permission is not part of this campaign';
  end if;

  insert into public.reader_access_revocations(campaign_id,user_id,access_key,revoked_by)
  values(p_campaign_id,p_user_id,p_access_key,auth.uid())
  on conflict(campaign_id,user_id,access_key)
  do update set revoked_by=excluded.revoked_by,revoked_at=now();

  delete from public.reader_access_grants
  where campaign_id=p_campaign_id and user_id=p_user_id and access_key=p_access_key;
  get diagnostics v_deleted = row_count;

  return jsonb_build_object(
    'success',true,
    'removed_grant',v_deleted>0,
    'note','Only this campaign grant was revoked. Another campaign may independently grant the same permission.'
  );
end;
$$;

create or replace function public.set_moderator_access_code_archived(
  p_campaign_id uuid,
  p_archived boolean
)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null or not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Moderator access required';
  end if;
  update public.access_code_campaigns
  set archived_at=case when coalesce(p_archived,false) then coalesce(archived_at,now()) else null end,
      is_active=case when coalesce(p_archived,false) then false else is_active end,
      updated_at=now()
  where campaign_id=p_campaign_id;
  if not found then raise exception 'Access-code campaign not found'; end if;
  return jsonb_build_object('success',true,'archived',coalesce(p_archived,false));
end;
$$;

-- Permanent deletion is deliberately limited to campaigns with no redemptions,
-- grants or revocation history. Used campaigns should be archived instead.
create or replace function public.delete_unused_access_code_campaign(p_campaign_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare v_count integer;
begin
  if auth.uid() is null or not coalesce(public.is_reader_moderator(),false) then
    raise exception 'Moderator access required';
  end if;
  select redemption_count into v_count
  from public.access_code_campaigns where campaign_id=p_campaign_id for update;
  if not found then raise exception 'Access-code campaign not found'; end if;
  if coalesce(v_count,0)>0
    or exists(select 1 from public.access_code_redemptions where campaign_id=p_campaign_id)
    or exists(select 1 from public.reader_access_grants where campaign_id=p_campaign_id)
    or exists(select 1 from public.reader_access_revocations where campaign_id=p_campaign_id) then
    return jsonb_build_object('success',false,'message','This code has redemption or permission history. Archive it instead; its audit history is retained.');
  end if;
  delete from public.access_code_campaigns where campaign_id=p_campaign_id;
  return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.prevent_revoked_campaign_access_grant() from public,anon,authenticated;
revoke all on function public.get_moderator_access_code_campaigns() from public,anon;
revoke all on function public.revoke_moderator_reader_access(uuid,uuid,text) from public,anon;
revoke all on function public.set_moderator_access_code_archived(uuid,boolean) from public,anon;
revoke all on function public.delete_unused_access_code_campaign(uuid) from public,anon;
grant execute on function public.get_moderator_access_code_campaigns() to authenticated;
grant execute on function public.revoke_moderator_reader_access(uuid,uuid,text) to authenticated;
grant execute on function public.set_moderator_access_code_archived(uuid,boolean) to authenticated;
grant execute on function public.delete_unused_access_code_campaign(uuid) to authenticated;

-- Quick verification: revocations table and campaign archive column.
select table_name from information_schema.tables
where table_schema='public' and table_name='reader_access_revocations';
select column_name from information_schema.columns
where table_schema='public' and table_name='access_code_campaigns' and column_name='archived_at';
