/* Stage 8H — Site-wide Easter Egg discovery and reward cards */
(()=>{
"use strict";
if(window.OrlongEasterEggs)return;
const URL_BASE="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const client=window.orlongNavigationClient||window.supabase.createClient(URL_BASE,KEY);
const state={user:null,triggers:[],buffer:"",busy:new Set(),audio:null,collection:[],queue:[],revealing:false,authBound:false,pollTimer:null,loadingTriggers:false};
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function installCss(){if(document.querySelector("[data-orlong-egg-css]"))return;const link=document.createElement("link");link.rel="stylesheet";link.href="/assets/css/easter-eggs.css?v=stage-8h4";link.dataset.orlongEggCss="true";document.head.append(link);}
function shell(){
 if(document.getElementById("orlongEggLayer"))return;
 const layer=document.createElement("div");layer.id="orlongEggLayer";layer.innerHTML='<div class="orlong-egg-backdrop" data-egg-close></div><section class="orlong-egg-modal" role="dialog" aria-modal="true" aria-labelledby="orlongEggHeading"><button class="orlong-egg-close" type="button" aria-label="Close" data-egg-close>×</button><div id="orlongEggBody"></div></section>';
 document.body.append(layer);layer.querySelectorAll("[data-egg-close]").forEach(el=>el.addEventListener("click",closeModal));
}
function closeModal(){const layer=document.getElementById("orlongEggLayer");if(layer)layer.classList.remove("is-open");if(state.audio){state.audio.pause();state.audio=null;}}
function openModal(html){shell();const layer=document.getElementById("orlongEggLayer");layer.querySelector("#orlongEggBody").innerHTML=html;layer.classList.add("is-open");}
function addClickMarkers(){
 document.querySelectorAll(".orlong-egg-marker").forEach(x=>x.remove());
 const clickEggs=state.triggers.filter(e=>e.trigger_type==="click_target"||e.trigger_type==="floating_icon");
 clickEggs.forEach((egg,index)=>{
  if(egg.trigger_type==="click_target"&&!egg.icon_url)return;
  const button=document.createElement("button");button.type="button";button.className="orlong-egg-marker";button.dataset.eggId=egg.id;button.title="A hidden Orlong Easter Egg";
  button.style.setProperty("--egg-marker-index",String(index));
  button.innerHTML=egg.icon_url?'<img src="'+esc(egg.icon_url)+'" alt="Discover Easter Egg">':"🥚";
  button.addEventListener("click",event=>{event.preventDefault();event.stopPropagation();discover(egg.id,button);});document.body.append(button);
 });
}
function matchesPage(value){try{return location.pathname===value||location.pathname.startsWith(value.endsWith("/")?value:value+"/");}catch{return false;}}
function checkPageTriggers(){state.triggers.filter(e=>e.trigger_type==="page_visit"&&matchesPage(e.trigger_value)).forEach(e=>discover(e.id));}
function checkClickTriggers(target){
 state.triggers.filter(e=>e.trigger_type==="click_target").forEach(egg=>{
  try{if(target.closest(egg.trigger_value))discover(egg.id);}catch(error){console.warn("Invalid Easter Egg selector:",egg.trigger_value);}
 });
}
function checkPhrase(event){
 if(event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1)return;
 state.buffer=(state.buffer+event.key).slice(-180);
 const lower=state.buffer.toLocaleLowerCase();
 state.triggers.filter(e=>e.trigger_type==="secret_phrase"&&e.trigger_value&&lower.endsWith(e.trigger_value.toLocaleLowerCase())).forEach(e=>discover(e.id));
}
function showDiscoveryError(message){
 const safe=esc(message||"The discovery could not be completed.");
 openModal('<p class="egg-kicker">ORLONG SECRET ARCHIVE</p><h2 id="orlongEggHeading">THE SECRET IS STILL HIDDEN</h2><p>We found the Easter Egg, but could not add it to your collection.</p><p class="orlong-egg-error-detail">'+safe+'</p><button type="button" class="orlong-egg-action" data-egg-retry-close>CLOSE</button>');
 document.querySelector("[data-egg-retry-close]")?.addEventListener("click",closeModal);
}
function hideDiscoveredTrigger(id,marker){state.triggers=state.triggers.filter(item=>item.id!==id);marker?.remove();document.querySelectorAll(".orlong-egg-marker").forEach(node=>{if(node.dataset.eggId===id)node.remove();});}
async function discover(id,marker){
 if(!state.user){const signIn=document.getElementById("openAccountButton");signIn?.click();showDiscoveryError("Please sign in, then try clicking the Easter Egg again.");return;}
 if(state.busy.has(id))return;state.busy.add(id);
 if(marker){marker.disabled=true;marker.classList.add("is-loading");}
 try{
  const {data,error}=await client.rpc("discover_easter_egg",{p_egg_id:id});
  if(error)throw error;
  const egg=Array.isArray(data)?data[0]:data;
  if(!egg)throw new Error("The database did not return a discovery record. Please check that the Stage 8H database migration completed successfully.");
  if(egg.already_discovered){showDiscoveryError("You have already collected this Easter Egg. Check your Egg Cards collection.");return;}
  state.triggers=state.triggers.filter(item=>item.id!==id);marker?.remove();document.querySelectorAll(".orlong-egg-marker").forEach(node=>{if(node.dataset.eggId===id)node.remove();});state.queue.push(egg);processRevealQueue();
 }catch(error){
  console.error("Easter Egg discovery failed:",error);
  showDiscoveryError(error.message||"An unexpected error occurred. Please try again.");
 }finally{
  state.busy.delete(id);
  if(marker){marker.disabled=false;marker.classList.remove("is-loading");}
 }
}
async function processRevealQueue(){
 if(state.revealing)return;state.revealing=true;
 try{
  while(state.queue.length){await reveal(state.queue.shift());}
  
 }finally{state.revealing=false;if(state.queue.length)processRevealQueue();}
}
function reveal(egg){
 return new Promise(resolve=>{
  const duration=Number(egg.animation_duration_ms)||1800;
  const animation=egg.animation_style||"crack";
  const image='';
  const icon=egg.icon_url?'<img class="orlong-egg-reveal-icon" src="'+esc(egg.icon_url)+'" alt="">':'🥚';
  openModal('<p class="egg-kicker">A SECRET HAS BEEN FOUND</p><h2 id="orlongEggHeading">SOMETHING IS HATCHING…</h2><div class="orlong-egg-animation animation-'+esc(animation)+'" style="--egg-duration:'+duration+'ms"><div class="orlong-egg-shell">'+icon+'</div><div class="orlong-egg-art" hidden>'+image+'</div></div><p class="orlong-egg-status">The Orlong archive is revealing your discovery.</p>');
  if(egg.audio_url){try{state.audio=new Audio(egg.audio_url);state.audio.volume=.85;state.audio.play().catch(()=>{});}catch{}}
  const body=document.getElementById("orlongEggBody");
  const shell=body?.querySelector(".orlong-egg-shell"),art=body?.querySelector(".orlong-egg-art");
  if(art&&egg.reveal_image_url){const safeUrl=String(egg.reveal_image_url).replace(/["\\\n\r]/g,"");art.style.backgroundImage='linear-gradient(180deg,rgba(5,10,18,.12),rgba(5,10,18,.48)),url("'+safeUrl+'")';}else if(art){art.textContent="🥚";}
  window.setTimeout(()=>{
   if(shell)shell.hidden=true;if(art)art.hidden=false;
   const heading=body?.querySelector("#orlongEggHeading");if(heading)heading.textContent="EASTER EGG DISCOVERED!";
   const status=body?.querySelector(".orlong-egg-status");if(status)status.innerHTML='<strong>'+esc(egg.egg_code)+'</strong> · EASTER EGG CARD ADDED TO YOUR COLLECTION';
   const close=document.createElement("button");close.type="button";close.className="orlong-egg-action";close.textContent="CONTINUE EXPLORING";close.addEventListener("click",closeModal);body?.append(close);
   resolve();
  },animation==="none"?0:duration);
 });
}
async function loadForUser(){
 if(state.loadingTriggers||!state.user)return;state.loadingTriggers=true;
 try{const {data:triggers,error}=await client.rpc("get_active_easter_egg_triggers");if(error){console.warn("Easter Egg triggers unavailable:",error.message);return;}
 state.triggers=triggers||[];addClickMarkers();checkPageTriggers();
 }finally{state.loadingTriggers=false;}
}
async function init(){
 if(!window.supabase?.createClient)return;
 if(!state.authBound){
  document.addEventListener("click",event=>checkClickTriggers(event.target),true);
  document.addEventListener("keydown",checkPhrase,true);
  client.auth.onAuthStateChange((_event,session)=>{
   state.user=session?.user||null;
   if(!state.user){state.triggers=[];state.collection=[];state.queue=[];document.querySelectorAll(".orlong-egg-marker").forEach(x=>x.remove());}
   else loadForUser().catch(error=>console.warn("Easter Egg session refresh failed:",error));
  });
  state.authBound=true;
 }
 const {data:{session}}=await client.auth.getSession();state.user=session?.user||null;
 if(!state.user)return;
 await loadForUser();
 if(!state.pollTimer)state.pollTimer=window.setInterval(()=>{if(state.user&&document.visibilityState==="visible")loadForUser().catch(error=>console.warn("Easter Egg refresh failed:",error));},15000);
}
window.OrlongEasterEggs={start:init};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{installCss();shell();init().catch(error=>console.warn("Easter Egg system unavailable:",error));});else{installCss();shell();init().catch(error=>console.warn("Easter Egg system unavailable:",error));}
})();