-- Safe deletion controls for historical Orlong access codes and Writing Studio invitations.
-- Redeemed reader permissions are intentionally permanent and cannot be deleted through the campaign manager.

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
 from public.access_code_campaigns
 where campaign_id=p_campaign_id
 for update;
 if not found then raise exception 'Access-code campaign not found'; end if;
 if coalesce(v_count,0)>0
   or exists(select 1 from public.access_code_redemptions where campaign_id=p_campaign_id)
   or exists(select 1 from public.reader_access_grants where campaign_id=p_campaign_id) then
  return jsonb_build_object('success',false,'message','This code has redemption history or granted permissions. Disable it instead; its history and existing reader access are retained.');
 end if;
 delete from public.access_code_campaigns where campaign_id=p_campaign_id;
 return jsonb_build_object('success',true);
end;
$$;

create or replace function public.delete_revoked_writing_studio_invite(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare v_project uuid; v_owner uuid; v_active boolean;
begin
 if auth.uid() is null then raise exception 'Sign in before managing invitations'; end if;
 select project_id,is_active into v_project,v_active
 from public.writing_studio_invitations
 where invitation_id=p_invitation_id
 for update;
 if not found then raise exception 'Invitation not found'; end if;
 select owner_user_id into v_owner
 from public.writing_studio_projects where project_id=v_project;
 if v_owner<>auth.uid() and not coalesce(public.is_reader_moderator(),false) then
  raise exception 'Only the project owner or a moderator can delete this invitation';
 end if;
 if v_active then
  return jsonb_build_object('success',false,'message','Revoke this invitation before deleting its history.');
 end if;
 -- Membership rows cascade from invitation deletion. This is safe because
 -- the invitation is already revoked and therefore grants no current access.
 delete from public.writing_studio_invitations where invitation_id=p_invitation_id;
 return jsonb_build_object('success',true);
end;
$$;

revoke all on function public.delete_unused_access_code_campaign(uuid) from public,anon;
revoke all on function public.delete_revoked_writing_studio_invite(uuid) from public,anon;
grant execute on function public.delete_unused_access_code_campaign(uuid) to authenticated;
grant execute on function public.delete_revoked_writing_studio_invite(uuid) to authenticated;
