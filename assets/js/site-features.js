(()=>{"use strict";
const URL="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const path=location.pathname;
const isModerator=path.startsWith("/moderator/");
const isFoundingReadersPage=path.startsWith("/founding-readers/");
if(isModerator||isFoundingReadersPage){document.body.style.visibility="visible";window.orlongSiteFeaturesReady=Promise.resolve();return;}
document.body.style.visibility="hidden";
let records=[],byId=new Map();
const fallback=[
 {feature_id:"reading-room",parent_id:null,enabled:true,route_prefixes:["/books/trials-of-eden/","/reading-room/"]},
 {feature_id:"reading-room.contents",parent_id:"reading-room",enabled:true,route_prefixes:["/books/trials-of-eden/contents.html"]},
 {feature_id:"reading-room.reader-account",parent_id:"reading-room",enabled:true,route_prefixes:["/books/trials-of-eden/account.html"]},
 {feature_id:"reading-room.statistics",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"reading-room.discussions",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"reading-room.companion",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"reading-room.soundtrack",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"reading-room.achievements",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"reading-room.feedback",parent_id:"reading-room",enabled:true,route_prefixes:[]},
 {feature_id:"home",parent_id:null,enabled:false,route_prefixes:["/","/index.html"]},
 {feature_id:"book-collection",parent_id:null,enabled:false,route_prefixes:["/book-collection/"]},
 {feature_id:"explore-eden",parent_id:null,enabled:false,route_prefixes:["/explore-eden/"]},
 {feature_id:"explore-eden.card-games",parent_id:"explore-eden",enabled:true,route_prefixes:["/explore-eden/card-games.html"]},
 {feature_id:"eden-archive",parent_id:"explore-eden",enabled:true,route_prefixes:["/eden-archive/"]},
 {feature_id:"events",parent_id:null,enabled:false,route_prefixes:["/events.html","/event/"]},
 {feature_id:"community",parent_id:null,enabled:false,route_prefixes:["/community/"]},
 {feature_id:"early-access",parent_id:null,enabled:false,route_prefixes:["/early-access/"]},
 {feature_id:"creative-arcade",parent_id:null,enabled:false,route_prefixes:["/arcade/"]},
 {feature_id:"arcade.story-mode",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.machines",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.character-creator",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.creature-creator",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.simulator",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.card-games",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.multiplayer",parent_id:"creative-arcade",enabled:false,route_prefixes:[]},
 {feature_id:"arcade.music",parent_id:"creative-arcade",enabled:false,route_prefixes:[]}
];
function ownEnabled(id){return byId.get(id)?.enabled===true;}
function enabled(id){let item=byId.get(id),guard=0;if(!item)return false;while(item&&guard++<20){if(item.enabled!==true)return false;item=item.parent_id?byId.get(item.parent_id):null;}return true;}
window.orlongFeatureEnabled=enabled;
window.orlongFeatureForPath=targetPath=>{const matches=records.filter(item=>(item.route_prefixes||[]).some(route=>route==="/"?(targetPath==="/"||targetPath==="/index.html"):targetPath===route||targetPath.startsWith(route))).sort((a,b)=>Math.max(...(b.route_prefixes||[]).map(x=>x.length),0)-Math.max(...(a.route_prefixes||[]).map(x=>x.length),0));return matches[0]?.feature_id||null;};
function routeFeature(){
 let matches=records.filter(item=>(item.route_prefixes||[]).some(route=>route==="/" ? path==="/"||path==="/index.html" : path===route||path.startsWith(route))).sort((a,b)=>Math.max(...(b.route_prefixes||[]).map(x=>x.length),0)-Math.max(...(a.route_prefixes||[]).map(x=>x.length),0));
 return matches[0]||null;
}
function unavailable(item){
 document.body.style.visibility="visible";
 document.body.innerHTML='<main style="min-height:100vh;display:grid;place-items:center;padding:32px;background:#080e18;color:#f1f5fb;font-family:Inter,Arial,sans-serif;text-align:center"><section style="max-width:620px"><p style="letter-spacing:4px;color:#a8ceff;font-size:10px">A NEW DISCOVERY AWAITS</p><h1 style="font:500 clamp(30px,6vw,48px) Cinzel,Georgia,serif">NOT YET REVEALED</h1><p style="color:#a8b5c8;line-height:1.9">This part of the Orlong Universe has not been released yet. Keep exploring the story — new discoveries will appear here when the time is right.</p><a href="/books/trials-of-eden/" style="display:inline-block;margin-top:18px;padding:14px 20px;background:#2675d6;color:white;text-decoration:none;font-size:11px;letter-spacing:1px">RETURN TO THE READING ROOM</a></section></main>';
 document.title="Not Yet Revealed | Orlong Universe";
}
async function start(){
 let client=window.supabase?.createClient?.(URL,KEY);
 if(client){
  try{const {data,error}=await client.rpc("get_public_orlong_site_features");if(!error&&Array.isArray(data))records=data;}
  catch(e){console.warn("Orlong feature settings unavailable; using launch-safe defaults.",e);}
 }
 if(!records.length)records=fallback;
 else { for(const item of fallback.filter(x=>x.feature_id==="creative-arcade"||x.feature_id.startsWith("arcade.")||x.feature_id==="explore-eden.card-games")){if(!records.some(existing=>existing.feature_id===item.feature_id))records.push(item);} }
 byId=new Map(records.map(item=>[item.feature_id,item]));
 // Eden Showdown is a deliberately public, standalone Explore Eden game page.
 // It must not inherit the parent Explore Eden release switch.
 const isCardGamesPage=path==="/explore-eden/card-games.html";
 if(isCardGamesPage){
  let cardGamesFeature=byId.get("explore-eden.card-games");
  if(!cardGamesFeature){cardGamesFeature={feature_id:"explore-eden.card-games",parent_id:null,enabled:true,route_prefixes:["/explore-eden/card-games.html"]};records.push(cardGamesFeature);byId.set(cardGamesFeature.feature_id,cardGamesFeature);}
  cardGamesFeature.parent_id=null;cardGamesFeature.enabled=true;
  if(!cardGamesFeature.route_prefixes?.includes("/explore-eden/card-games.html"))cardGamesFeature.route_prefixes=[...(cardGamesFeature.route_prefixes||[]),"/explore-eden/card-games.html"];
 }
 const current=routeFeature();
 if(current&&!enabled(current.feature_id)){
  // The arcade is always manager-only during development. Managers may preview it
  // while its public release switch remains OFF; everyone else stays blocked.
  let managerPreview=false;
  if(path.startsWith("/arcade/")&&client){
   try{const role=await client.rpc("is_reader_moderator");managerPreview=!role.error&&role.data===true;}catch(e){}
  }
  if(!managerPreview){unavailable(current);return;}
 }
 // Every public page must be registered. Unlisted page routes remain unreleased
 // until a moderator adds them to the feature registry. Private creator tools are exempt.
 if(!current&&(path.endsWith("/")||path.endsWith(".html"))&&!path.startsWith("/writing-studio/")){unavailable({label:"Unregistered feature"});return;}
 // Hide independently switchable modules embedded inside a page.
 document.querySelectorAll("[data-site-feature]").forEach(el=>{
  const id=el.getAttribute("data-site-feature");
  if(!enabled(id))el.hidden=true;
 });
 document.body.style.visibility="visible";
 window.dispatchEvent(new CustomEvent("orlong:features-ready",{detail:{features:records}}));
}
window.orlongSiteFeaturesReady=start();
})();