/* Stage 8H — Moderator Easter Egg Studio */
(()=>{
"use strict";
const URL_BASE="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const client=window.supabase.createClient(URL_BASE,KEY),$=id=>document.getElementById(id);
let activeId=null,items=[],catalogueCards=[];
const root=$("easterEggAdminRoot");
const say=value=>{const el=$("easterEggStatus");if(el)el.textContent=value;};
const slug=s=>String(s||"egg").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
function build(){
 root.innerHTML=`
 <div class="egg-admin-grid">
  <section class="expression-admin-card">
   <p class="eyebrow">EGG CREATOR</p><h3 id="eggFormHeading">CREATE AN EASTER EGG</h3>
   <form id="easterEggForm" class="egg-form">
    <label>INTERNAL NAME <input id="eggTitle" maxlength="120" value="Easter Egg" required><small>Reader-facing reward cards are always titled Easter Egg.</small></label>
    <label>EGG NUMBER (OPTIONAL) <input id="eggNumber" type="number" min="1" max="999999999" step="1" placeholder="Automatic next number"><small>Choose a number manually to reuse a vacant number, such as 1 for EGG-001. Leave blank to assign the next number.</small></label>
    <label>OPTIONAL DISCOVERY DESCRIPTION <textarea id="eggDescription" rows="2" maxlength="500" placeholder="A short note shown during the reveal."></textarea></label>
    <label>COLLECTIBLE REWARD CARD <select id="eggCardId" required><option value="">Loading collectible cards…</option></select><small>Create or edit the actual card in Card Studio first. Its artwork, rarity, release settings and game attributes all come from that card.</small></label><p><a href="#tab-studio" id="openEggCardStudio">OPEN CARD STUDIO ↗</a></p>
    <div class="field-grid">
     <label>DISCOVERY METHOD <select id="eggTriggerType"><option value="secret_phrase">Type a secret phrase anywhere on the site</option><option value="floating_icon">Click the floating egg icon</option><option value="click_target">Click a matching site element</option><option value="page_visit">Visit a particular page</option></select></label>
     <label>TRIGGER VALUE <input id="eggTriggerValue" required placeholder="e.g. ORLONGLIVES"><small id="eggTriggerHelp">The exact phrase readers must type.</small></label>
    </div>
    <div class="egg-upload-grid">
     <label>SITE ICON <input id="eggIconFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><small>Small image shown as the hidden egg marker. Optional.</small><input id="eggIconUrl" type="url" placeholder="Or paste an HTTPS image URL"></label>
     <label>REVEAL IMAGE <input id="eggRevealFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><small>Main artwork revealed after the animation. Optional.</small><input id="eggRevealUrl" type="url" placeholder="Or paste an HTTPS image URL"></label>
     <label>REVEAL AUDIO <input id="eggAudioFile" type="file" accept="audio/*"><small>Optional MP3, WAV, OGG or other browser-supported audio.</small><input id="eggAudioUrl" type="url" placeholder="Or paste an HTTPS audio URL"></label>
    </div>
    <div class="field-grid">
     <label>REVEAL ANIMATION <select id="eggAnimation"><option value="crack">Cracking egg</option><option value="fade">Soft reveal</option><option value="burst">Particle burst</option><option value="glitch">Glitch reveal</option><option value="none">No animation</option></select></label>
     <label>ANIMATION LENGTH (MS) <input id="eggDuration" type="number" min="300" max="10000" step="100" value="1800"></label>
    </div>
    <label class="expression-admin-check"><input type="checkbox" id="eggActive" checked> Enabled and discoverable</label>
    <div class="form-actions"><button class="primary" type="submit" id="saveEasterEgg">SAVE EASTER EGG</button><button class="secondary" type="button" id="newEasterEgg">NEW EGG</button></div>
    <p id="easterEggStatus" role="status"></p>
   </form>
  </section>
  <section class="expression-admin-card">
   <p class="eyebrow">HOW TO HIDE IT</p><h3>TRIGGER QUICK GUIDE</h3>
   <div class="egg-help-card"><strong>Secret phrase</strong><p>Readers type the phrase anywhere on any page. Great for clues hidden in chapter text, menus or images. Matching is case-insensitive.</p></div>
   <div class="egg-help-card"><strong>Click target</strong><p>Enter a CSS selector, for example <code>.logo</code>, <code>#someButton</code>, or <code>[data-egg-trigger="moon"]</code>. Readers discover it by clicking that element.</p></div>
   <div class="egg-help-card"><strong>Page visit</strong><p>Enter a path such as <code>/explore-eden/</code>. The egg is awarded when a signed-in reader visits that page.</p></div>
   <div class="egg-help-card"><strong>Collectible reward</strong><p>Choose an existing card from the Card Studio. When a reader discovers this secret, that exact card is added to their normal binder. Use an independent release such as Achievement so it is not chapter-locked.</p></div>
   <div id="eggAssetPreview" class="egg-asset-preview"><p class="hint">Your icon, reveal artwork and audio previews will appear here.</p></div>
  </section>
 </div>
 <section class="expression-admin-card"><div class="catalogue-heading"><div><p class="eyebrow">DISCOVERY REGISTER</p><h3>ALL EASTER EGGS</h3></div><button type="button" class="secondary" id="refreshEasterEggs">REFRESH</button></div><div id="easterEggList"><p class="hint">Loading Easter eggs…</p></div></section>`;
 $("easterEggForm").addEventListener("submit",save);
 $("newEasterEgg").addEventListener("click",reset);
 $("refreshEasterEggs").addEventListener("click",load);$("openEggCardStudio").addEventListener("click",()=>{document.querySelector('.mod-tabs button[data-tab="studio"]')?.click();});
 $("eggTriggerType").addEventListener("change",syncHelp);
 ["eggIconFile","eggRevealFile","eggAudioFile"].forEach(id=>$(id).addEventListener("change",preview));
 ["eggIconUrl","eggRevealUrl","eggAudioUrl"].forEach(id=>$(id).addEventListener("input",preview));
 syncHelp();loadCards().then(load);
}
function syncHelp(){
 const type=$("eggTriggerType").value,field=$("eggTriggerValue"),help=$("eggTriggerHelp");
 if(type==="secret_phrase"){field.readOnly=false;field.placeholder="e.g. ORLONGLIVES";help.textContent="The exact phrase readers must type.";}
 if(type==="click_target"){field.readOnly=false;field.placeholder='e.g. .logo or [data-egg-trigger="moon"]';help.textContent="A CSS selector matching the element readers click.";}
 if(type==="page_visit"){field.readOnly=false;field.placeholder="/explore-eden/";help.textContent="A site path. Use a leading slash; no domain required.";}
 if(type==="floating_icon"){field.value="floating_icon";field.readOnly=true;field.placeholder="floating_icon";help.textContent="The uploaded site icon appears as a small clickable egg marker.";}
}
function preview(){
 const box=$("eggAssetPreview");box.replaceChildren();
 const add=(label,url,file,type)=>{
  const wrap=document.createElement("div");wrap.className="egg-preview-item";
  const strong=document.createElement("strong");strong.textContent=label;wrap.append(strong);
  const src=file?URL.createObjectURL(file):url;
  if(src){if(type==="audio"){const a=document.createElement("audio");a.controls=true;a.src=src;wrap.append(a);}else{const img=document.createElement("img");img.src=src;img.alt=label;wrap.append(img);}}
  else{const p=document.createElement("small");p.textContent="Not supplied";wrap.append(p);}
  box.append(wrap);
 };
 add("SITE ICON",$("eggIconUrl").value,$("eggIconFile").files[0],"image");
 add("REVEAL ARTWORK",$("eggRevealUrl").value,$("eggRevealFile").files[0],"image");
 add("AUDIO",$("eggAudioUrl").value,$("eggAudioFile").files[0],"audio");
}
async function upload(id){
 const file=$(id).files[0];if(!file)return null;
 const isAudio=id==="eggAudioFile";
 if(file.size>(isAudio?15:15)*1024*1024)throw new Error("Each Easter Egg asset must be smaller than 15 MB.");
 if(isAudio&&!file.type.startsWith("audio/"))throw new Error("Choose an audio file for the audio field.");
 if(!isAudio&&!file.type.startsWith("image/"))throw new Error("Choose an image file for this artwork field.");
 const ext=(file.name.split(".").pop()|| (isAudio?"mp3":"png")).toLowerCase().replace(/[^a-z0-9]/g,"");
 const path=crypto.randomUUID()+"."+ext;
 const {error}=await client.storage.from("orlong-easter-eggs").upload(path,file,{upsert:false,contentType:file.type});
 if(error)throw error;
 return client.storage.from("orlong-easter-eggs").getPublicUrl(path).data.publicUrl;
}
async function loadCards(){const {data,error}=await client.rpc("get_moderator_card_studio");if(error){say("Could not load Card Studio catalogue: "+error.message);return;}catalogueCards=data?.cards||[];const select=$("eggCardId"),selected=select.value;select.replaceChildren();const first=document.createElement("option");first.value="";first.textContent="Choose the collectible card readers will receive";select.append(first);catalogueCards.forEach(card=>{const option=document.createElement("option");option.value=card.id;option.textContent=(card.number?card.number+" · ":"")+card.name;select.append(option);});if(catalogueCards.some(card=>card.id===selected))select.value=selected;}
 async function save(event){
 event.preventDefault();const button=$("saveEasterEgg");button.disabled=true;button.textContent="SAVING…";
 try{
  const icon=await upload("eggIconFile")||$("eggIconUrl").value.trim();
  const image=await upload("eggRevealFile")||$("eggRevealUrl").value.trim();
  const audio=await upload("eggAudioFile")||$("eggAudioUrl").value.trim();
  for(const url of [icon,image,audio])if(url&&!url.startsWith("https://"))throw new Error("Asset URLs must use HTTPS.");
  const args={p_id:activeId,p_title:$("eggTitle").value.trim()||"Easter Egg",p_description:$("eggDescription").value.trim(),
   p_trigger_type:$("eggTriggerType").value,p_trigger_value:$("eggTriggerValue").value.trim(),
   p_icon_url:icon||null,p_reveal_image_url:image||null,p_audio_url:audio||null,
   p_animation_style:$("eggAnimation").value,p_animation_duration_ms:Number($("eggDuration").value),
   p_is_active:$("eggActive").checked,p_collectible_card_id:$("eggCardId").value||null,
   p_egg_number:$("eggNumber").value?Number($("eggNumber").value):null};
  const {data,error}=await client.rpc("moderator_save_easter_egg",args);if(error)throw error;
  activeId=data?.[0]?.id||data?.id||activeId;
  say("Saved successfully. Reward card "+(data?.[0]?.egg_code||data?.egg_code||"number assigned")+".");
  await load();reset(false);
 }catch(error){console.error(error);say(error.message||"Could not save this Easter Egg.");}
 finally{button.disabled=false;button.textContent=activeId?"UPDATE EASTER EGG":"SAVE EASTER EGG";}
}
function reset(showMessage=true){
 activeId=null;$("easterEggForm").reset();$("eggCardId").value="";$("eggTitle").value="Easter Egg";$("eggDuration").value="1800";$("eggActive").checked=true;
 $("eggAnimation").value="crack";$("eggTriggerType").value="secret_phrase";$("eggTriggerValue").value="";
 $("eggIconUrl").value="";$("eggRevealUrl").value="";$("eggAudioUrl").value="";
 $("eggFormHeading").textContent="CREATE AN EASTER EGG";$("saveEasterEgg").textContent="SAVE EASTER EGG";syncHelp();preview();
 if(showMessage)say("Ready to create another Easter Egg.");
}
async function load(){
 const root=$("easterEggList");root.textContent="Loading Easter eggs…";
 const {data,error}=await client.rpc("moderator_list_easter_eggs");
 if(error){root.textContent=error.message;return;}items=data||[];root.replaceChildren();
 items.forEach(item=>{
  const row=document.createElement("article");row.className="expression-admin-row egg-list-row";
  const thumb=document.createElement("div");thumb.className="egg-list-icon";
  if(item.icon_url){const img=document.createElement("img");img.src=item.icon_url;img.alt="";thumb.append(img);}else thumb.textContent="🥚";
  const info=document.createElement("div");const name=document.createElement("strong");name.textContent=item.egg_code+" · Easter Egg";
  const meta=document.createElement("small");const linked=catalogueCards.find(card=>card.id===item.collectible_card_id);meta.textContent=(item.is_active?"ACTIVE":"DISABLED")+" · "+item.trigger_type.replaceAll("_"," ").toUpperCase()+" · REWARD: "+(linked?(linked.number?linked.number+" · ":"")+linked.name:"CARD NOT FOUND");
  const detail=document.createElement("small");detail.textContent=item.trigger_type==="secret_phrase"?"Secret phrase configured":item.trigger_value;
  info.append(name,meta,detail);const actions=document.createElement("div");
  const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="EDIT";edit.addEventListener("click",()=>editItem(item));
  const toggle=document.createElement("button");toggle.type="button";toggle.className="secondary";toggle.textContent=item.is_active?"DISABLE":"ENABLE";toggle.addEventListener("click",()=>toggleItem(item));
  const removeEverywhere=document.createElement("button");removeEverywhere.type="button";removeEverywhere.className="danger";removeEverywhere.textContent="REMOVE FROM ALL DEVICES";removeEverywhere.title="Testing reset: remove every reader\u2019s discovery and reward, then restore the egg.";removeEverywhere.addEventListener("click",()=>removeEverywhereItem(item));
  const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="DELETE";del.addEventListener("click",()=>deleteItem(item));
  actions.append(edit,toggle,removeEverywhere,del);row.append(thumb,info,actions);root.append(row);
 });
 if(!items.length)root.textContent="No Easter Eggs yet. Create your first one above.";
}
function editItem(item){
 activeId=item.id;$("eggCardId").value=item.collectible_card_id||"";$("eggNumber").value=item.egg_number||"";$("eggTitle").value=item.title;$("eggDescription").value=item.description||"";
 $("eggTriggerType").value=item.trigger_type;$("eggTriggerValue").value=item.trigger_value;
 $("eggIconUrl").value=item.icon_url||"";$("eggRevealUrl").value=item.reveal_image_url||"";$("eggAudioUrl").value=item.audio_url||"";
 $("eggAnimation").value=item.animation_style;$("eggDuration").value=item.animation_duration_ms;$("eggActive").checked=item.is_active;
 $("eggFormHeading").textContent="EDIT "+item.egg_code;$("saveEasterEgg").textContent="UPDATE EASTER EGG";syncHelp();preview();
 $("easterEggForm").scrollIntoView({behavior:"smooth",block:"start"});
}
async function toggleItem(item){
 const {error}=await client.rpc("moderator_save_easter_egg",{p_id:item.id,p_title:item.title,p_description:item.description||"",p_collectible_card_id:item.collectible_card_id,
  p_trigger_type:item.trigger_type,p_trigger_value:item.trigger_value,p_icon_url:item.icon_url,p_reveal_image_url:item.reveal_image_url,
  p_audio_url:item.audio_url,p_animation_style:item.animation_style,p_animation_duration_ms:item.animation_duration_ms,p_is_active:!item.is_active});
 if(error)say(error.message);else{say(item.egg_code+(item.is_active?" disabled.":" enabled."));load();}
}
async function removeEverywhereItem(item){
 if(!confirm("TESTING RESET — "+item.egg_code+"\n\nThis will reset EVERY reader's interaction with this Easter Egg across all devices:\n\n• Remove every recorded discovery\n• Remove the Easter Egg reward card from every reader's binder\n• Remove pending card-reveal entries for those rewards\n• Restore the Easter Egg icon and make it discoverable again\n\nReaders can then collect it again, including you on this same device. This cannot be undone. Continue?"))return;
 const button=[...document.querySelectorAll("#easterEggList button")].find(el=>el.textContent==="REMOVE FROM ALL DEVICES"&&el.closest(".egg-list-row")?.contains(el));
 if(button){button.disabled=true;button.textContent="RESETTING…";}
 try{
  const {data,error}=await client.rpc("moderator_reset_easter_egg",{p_egg_id:item.id});
  if(error)throw error;
  const result=Array.isArray(data)?data[0]:data;
  say(item.egg_code+" reset globally. "+(result?.discoveries_removed??"All")+" discoveries and "+(result?.copies_removed??"all")+" reward card copies removed. The egg is active and ready to be found again.");
  await load();
 }catch(error){console.error(error);say("Could not reset "+item.egg_code+": "+(error.message||"Unknown error"));}
 finally{if(button){button.disabled=false;button.textContent="REMOVE FROM ALL DEVICES";}}
}
async function deleteItem(item){
 if(!confirm("Permanently delete "+item.egg_code+" and its discovery trigger? Collectible card copies already awarded will remain in readers’ binders."))return;
 const {error}=await client.rpc("moderator_delete_easter_egg",{p_id:item.id});
 if(error)say(error.message);else{say(item.egg_code+" deleted.");load();reset(false);}
}
document.addEventListener("DOMContentLoaded",async()=>{
 if(!$("easterEggAdminRoot"))return;
 const {data:{session}}=await client.auth.getSession();
 if(!session)return;
 const {data,error}=await client.rpc("is_reader_moderator");
 if(error||data!==true)return;
 build();
});
})();