(() => {
"use strict";
const URL_BASE="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const $=id=>document.getElementById(id);let client,campaigns=[];
const say=(text,error=false)=>{const n=$("accessAdminMessage");n.textContent=text;n.classList.toggle("error",error);};
const listValue=id=>$(id).value.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
function rules(){return{required_access_keys:listValue("accessRequiredKeys"),allowed_email_domains:listValue("accessAllowedDomains"),require_confirmed_email:$("accessRequireConfirmed").checked};}
function reset(){ $("accessAdminForm").reset();$("accessCampaignId").value="";$("accessCampaignLabel").value="";$("accessKeys").value="early_access";$("accessKeys").disabled=false;$("accessCustomCode").disabled=false;$("accessActive").checked=true;$("accessSaveButton").textContent="CREATE ACCESS CODE";$("accessCampaignMode").textContent="CREATE A NEW CAMPAIGN";$("accessCodeOutput").hidden=true;}
function edit(c){if(c.archivedAt){say("Archived campaigns are read-only. Restore the campaign first if you need to edit its settings.",true);return;}$("accessCampaignId").value=c.id;$("accessCampaignLabel").value=c.label;$("accessKeys").value=(c.accessKeys||[]).join(", ");$("accessKeys").disabled=true;$("accessCustomCode").value="";$("accessCustomCode").disabled=true;$("accessExpiry").value=c.expiresAt?new Date(c.expiresAt).toISOString().slice(0,16):"";$("accessMaxRedemptions").value=c.maxRedemptions??"";$("accessRequiredKeys").value=(c.eligibility?.required_access_keys||[]).join(", ");$("accessAllowedDomains").value=(c.eligibility?.allowed_email_domains||[]).join(", ");$("accessRequireConfirmed").checked=!!c.eligibility?.require_confirmed_email;$("accessActive").checked=!!c.active;$("accessSaveButton").textContent="SAVE CAMPAIGN CHANGES";$("accessCampaignMode").textContent="EDIT CAMPAIGN · ACCESS PERMISSIONS CANNOT BE CHANGED AFTER CREATION";$("accessCodeOutput").hidden=true;$("accessAdminForm").scrollIntoView({behavior:"smooth",block:"start"});}
function actionButton(label,kind,handler){const b=document.createElement("button");b.type="button";b.className=kind;b.textContent=label;b.addEventListener("click",handler);return b;}
async function campaignAction(c,action){
 if(action==="archive"&&!window.confirm("Archive “"+c.label+"”? The code will stop working and disappear from the normal list. Existing reader permissions and history will remain until you revoke them individually."))return;
 if(action==="restore"&&!window.confirm("Restore “"+c.label+"” to the campaign list? The code will remain disabled; you can reactivate it separately."))return;
 if(action==="delete"&&!window.confirm("Permanently delete this unused code? This is only allowed when nobody has redeemed it."))return;
 try{
  if(action==="delete"){
   const {data,error}=await client.rpc("delete_unused_access_code_campaign",{p_campaign_id:c.id});if(error)throw error;
   if(!data?.success)throw new Error(data?.message||"This campaign cannot be permanently deleted.");
   say("Unused access code permanently deleted.");
  }else{
   const {error}=await client.rpc("set_moderator_access_code_archived",{p_campaign_id:c.id,p_archived:action==="archive"});if(error)throw error;
   say(action==="archive"?"Campaign archived. Its history and reader grants are preserved.":"Campaign restored to the list. It remains disabled until you reactivate it.");
  }
  await load();
 }catch(error){console.error(error);say(error.message||"Could not update this access-code campaign.",true);}
}
async function revokeGrant(c,r,permission,button){
 if(!window.confirm("Revoke “"+permission.key+"” from "+(r.email||"this reader")+" for this campaign? If another campaign grants the same permission, that separate grant will remain."))return;
 button.disabled=true;button.textContent="REVOKING…";
 try{
  const {data,error}=await client.rpc("revoke_moderator_reader_access",{p_campaign_id:c.id,p_user_id:r.userId,p_access_key:permission.key});
  if(error)throw error;
  if(!data?.success)throw new Error("The permission could not be revoked.");
  say("Revoked "+permission.key+" from "+(r.email||"the selected reader")+".");
  await load();
 }catch(error){console.error(error);say(error.message||"Could not revoke this permission.",true);button.disabled=false;button.textContent="REVOKE ACCESS";}
}
function render(){
 const root=$("accessCampaignList");root.replaceChildren();
 const showArchived=$("showArchivedAccessCampaigns")?.checked===true;
 const visible=campaigns.filter(c=>showArchived||!c.archivedAt);
 if(!visible.length){const p=document.createElement("p");p.className="hint";p.textContent=campaigns.length?"No archived campaigns are currently shown. Tick “SHOW ARCHIVED” to view them.":"No access-code campaigns have been created.";root.append(p);return;}
 visible.forEach(c=>{
  const row=document.createElement("article");row.className="access-campaign-row"+(c.archivedAt?" is-archived":"");
  const info=document.createElement("div");const title=document.createElement("strong");title.textContent=c.label;
  const used=c.maxRedemptions===null?c.redemptionCount+" redeemed":c.redemptionCount+" / "+c.maxRedemptions+" redeemed";
  const meta=document.createElement("small");meta.textContent="Code prefix: "+c.prefix+" · "+used+" · "+(c.archivedAt?"ARCHIVED":c.active?"ACTIVE":"DISABLED")+(c.expiresAt?" · Expires "+new Date(c.expiresAt).toLocaleString():"");
  info.append(title,meta);const permissions=document.createElement("p");permissions.textContent="Grants: "+(c.accessKeys||[]).join(", ");info.append(permissions);
  const controls=document.createElement("div");controls.className="access-campaign-actions";
  if(c.archivedAt){controls.append(actionButton("RESTORE","secondary",()=>campaignAction(c,"restore")));}
  else{
   controls.append(actionButton("MANAGE","secondary",()=>edit(c)));
   if(Number(c.redemptionCount||0)===0&&(c.redemptions||[]).length===0)controls.append(actionButton("DELETE","danger",()=>campaignAction(c,"delete")));
   else controls.append(actionButton("ARCHIVE","danger",()=>campaignAction(c,"archive")));
  }
  row.append(info,controls);
  const history=document.createElement("details");history.className="access-redemption-history";
  const summary=document.createElement("summary");summary.textContent="REDEMPTION HISTORY ("+(c.redemptions||[]).length+")";history.append(summary);
  const list=document.createElement("div");
  (c.redemptions||[]).forEach(r=>{
   const person=document.createElement("section");person.className="access-redemption-person";
   const who=document.createElement("strong");who.textContent=r.email||"Reader";const when=document.createElement("small");when.textContent="Redeemed "+new Date(r.redeemedAt).toLocaleString();person.append(who,when);
   (r.permissions||[]).forEach(permission=>{
    const line=document.createElement("div");line.className="access-permission-line";
    const label=document.createElement("span");label.textContent=permission.key+" · "+(permission.active?"GRANTED":"REVOKED");
    line.append(label);
    if(permission.active)line.append(actionButton("REVOKE ACCESS","danger small",button=>revokeGrant(c,r,permission,button)));
    person.append(line);
   });
   list.append(person);
  });
  if(!(c.redemptions||[]).length)list.textContent="No redemptions yet.";
  history.append(list);row.append(history);root.append(row);
 });
}
async function load(){const {data,error}=await client.rpc("get_moderator_access_code_campaigns");if(error)throw error;campaigns=Array.isArray(data)?data:[];render();}
async function save(event){event.preventDefault();const id=$("accessCampaignId").value,label=$("accessCampaignLabel").value.trim();const keys=listValue("accessKeys");if(!label||!keys.length){say("Enter a campaign name and at least one access permission.",true);return;}const expiry=$("accessExpiry").value?new Date($("accessExpiry").value).toISOString():null;const limitValue=$("accessMaxRedemptions").value.trim();const limit=limitValue?Number(limitValue):null;if(limitValue&&(!Number.isInteger(limit)||limit<1)){say("Maximum redemptions must be a whole number greater than zero.",true);return;}const button=$("accessSaveButton");button.disabled=true;button.textContent="SAVING…";try{if(id){const {error}=await client.rpc("update_moderator_access_code_campaign",{p_campaign_id:id,p_label:label,p_expires_at:expiry,p_max_redemptions:limit,p_eligibility_rules:rules(),p_is_active:$("accessActive").checked});if(error)throw error;say("Campaign updated. Existing access grants are not revoked.");reset();await load();}else{const {data,error}=await client.rpc("create_access_code",{campaign_label:label,granted_access_keys:keys,code_expires_at:expiry,redemption_limit:limit,custom_code:$("accessCustomCode").value.trim()||null,eligibility_rules:rules()});if(error)throw error;$("accessCodeValue").textContent=data;$("accessCodeOutput").hidden=false;say("Code created. Copy and save the full code now; it is shown only once.");await load();}}catch(error){console.error(error);say(error.message||"Could not save the access-code campaign. Check the Stage 8C.4 migration.",true);}finally{button.disabled=false;button.textContent=$("accessCampaignId").value?"SAVE CAMPAIGN CHANGES":"CREATE ACCESS CODE";}}
async function init(){if(!$("accessCodeManagementPanel"))return;try{client=window.supabase.createClient(URL_BASE,KEY);const {data}=await client.auth.getSession();if(!data.session)return;const {data:ok}=await client.rpc("is_reader_moderator");if(ok!==true)return;$("accessCodeManagementPanel").hidden=false;$("accessAdminForm").addEventListener("submit",save);$("newAccessCampaignButton").addEventListener("click",reset);$("refreshAccessCampaigns").addEventListener("click",()=>load().catch(e=>say(e.message,true)));$("showArchivedAccessCampaigns").addEventListener("change",render);$("copyAccessCodeButton").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("accessCodeValue").textContent);say("Access code copied.");}catch(_){say("Select and copy the code displayed above.",true);}});reset();await load();}catch(error){console.error(error);say(error.message||"Access-code management could not load.",true);}}
document.addEventListener("DOMContentLoaded",init);
})();