(()=>{"use strict";
const URL="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const $=id=>document.getElementById(id);let client,rows=[];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const effective=item=>{let x=item,guard=0;while(x&&guard++<20){if(!x.enabled)return false;x=x.parent_id?rows.find(y=>y.feature_id===x.parent_id):null;}return true;};
function render(){
 const root=$("siteFeatureGroups");root.replaceChildren();
 const groups=new Map();rows.forEach(x=>{if(!groups.has(x.group_id))groups.set(x.group_id,[]);groups.get(x.group_id).push(x);});
 [...groups.entries()].sort((a,b)=>Math.min(...a[1].map(x=>x.sort_order))-Math.min(...b[1].map(x=>x.sort_order))).forEach(([id,items])=>{
  const parent=items.find(x=>!x.parent_id),children=items.filter(x=>x.parent_id);
  const card=document.createElement("section");card.className="feature-group-card";
  const head=document.createElement("header");head.className="feature-group-head";
  const title=document.createElement("div");const h=document.createElement("h3");h.textContent=parent?.label||id;const p=document.createElement("p");p.textContent=parent?.description||"Grouped website features";title.append(h,p);
  const master=document.createElement("label");master.className="feature-switch";const input=document.createElement("input");input.type="checkbox";input.checked=!!parent?.enabled;input.disabled=!parent||!!parent.is_core;input.setAttribute("aria-label","Enable "+(parent?.label||id));input.addEventListener("change",()=>save(parent.feature_id,input.checked));const slider=document.createElement("span");slider.className="feature-slider";master.append(input,slider);head.append(title,master);card.append(head);
  if(children.length){const list=document.createElement("div");list.className="feature-child-list";children.sort((a,b)=>a.sort_order-b.sort_order).forEach(item=>{
   const row=document.createElement("div");row.className="feature-child-row";
   const copy=document.createElement("div");const name=document.createElement("strong");name.textContent=item.label;const desc=document.createElement("small");desc.textContent=item.description||item.feature_id;copy.append(name,desc);
   const status=document.createElement("span");status.className="feature-status";status.textContent=effective(item)?"VISIBLE":"HIDDEN";
   const toggle=document.createElement("label");toggle.className="feature-switch";const check=document.createElement("input");check.type="checkbox";check.checked=!!item.enabled;check.disabled=!!item.is_core;check.setAttribute("aria-label","Enable "+item.label);check.addEventListener("change",()=>save(item.feature_id,check.checked));const slider2=document.createElement("span");slider2.className="feature-slider";toggle.append(check,slider2);
   row.append(copy,status,toggle);list.append(row);
  });card.append(list);}
  root.append(card);
 });
 $("featureCount").textContent=rows.length+" release switches · "+rows.filter(x=>effective(x)).length+" currently visible";
}
async function load(){const {data,error}=await client.rpc("get_public_orlong_site_features");if(error)throw error;rows=Array.isArray(data)?data:[];render();}
async function save(id,enabled){try{const {error}=await client.rpc("set_orlong_site_feature",{target_feature_id:id,target_enabled:enabled});if(error)throw error;await load();$("featureSaveStatus").textContent="Release settings saved. Public pages will update on their next load."; }catch(e){$("featureSaveStatus").textContent=e.message||"Could not save this switch.";await load().catch(()=>{});}}
function bindAdd(){\n $("refreshSiteFeatures").addEventListener("click",()=>load().catch(e=>$("siteFeatureStatus").textContent=e.message));\n window.addEventListener("orlong:refresh-features",()=>load().catch(e=>$("siteFeatureStatus").textContent=e.message));
 $("featureAddForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=$("featureNewId").value.trim().toLowerCase(),label=$("featureNewLabel").value.trim(),parent=$("featureNewParent").value||null,group=parent?(rows.find(x=>x.feature_id===parent)?.group_id||parent):id;
  const routes=$("featureNewRoutes").value.split(",").map(x=>x.trim()).filter(Boolean);
  try{const {error}=await client.rpc("create_orlong_site_feature",{target_feature_id:id,target_group_id:group,target_parent_id:parent,target_label:label,target_description:$("featureNewDescription").value.trim(),target_routes:routes,target_enabled:false});if(error)throw error;await load();e.target.reset();$("featureSaveStatus").textContent="New switch created and defaulted to OFF. Add its data-site-feature marker or route prefix where needed."; }catch(err){$("featureSaveStatus").textContent=err.message||"Could not create the feature.";}
 });
 $("featureNewParent").addEventListener("change",()=>{const parent=rows.find(x=>x.feature_id===$("featureNewParent").value);if(parent)$("featureNewGroupHint").textContent="This feature will be added inside "+parent.label+".";else $("featureNewGroupHint").textContent="This creates a new top-level release group.";});
}
document.addEventListener("DOMContentLoaded",async()=>{
 const root=$("siteFeatureGroups");if(!root)return;
 client=window.supabase.createClient(URL,KEY);
 const {data,error}=await client.auth.getSession();if(error||!data.session){$("siteFeatureStatus").textContent="Sign in with a moderator account to manage releases.";return;}
 const role=await client.rpc("is_reader_moderator");if(role.error||role.data!==true){$("siteFeatureStatus").textContent="Moderator access required.";return;}
 try{await load();const select=$("featureNewParent");rows.forEach(item=>{const o=document.createElement("option");o.value=item.feature_id;o.textContent=item.label;select.append(o);});bindAdd();$("siteFeatureStatus").textContent="Feature controls are connected."; }catch(e){$("siteFeatureStatus").textContent=e.message||"Feature controls could not load. Run the feature-release SQL migration first.";}
});
})();