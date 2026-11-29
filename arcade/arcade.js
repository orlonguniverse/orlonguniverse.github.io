(()=>{"use strict";
const SUPABASE_URL="https://kqfwtzrfqsfampqfzoal.supabase.co",KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const $=id=>document.getElementById(id);
async function boot(){
 const gate=$("arcadeGate"),message=$("gateMessage"),app=$("arcadeApp");
 try{
  const client=window.supabase.createClient(SUPABASE_URL,KEY);
  const {data,error}=await client.auth.getSession();
  if(error||!data.session){message.textContent="Please sign in with your Orlong moderator account to access this private development area.";setTimeout(()=>location.href="/books/trials-of-eden/account.html",1800);return;}
  const role=await client.rpc("is_reader_moderator");
  if(role.error||role.data!==true){message.textContent="This arcade is currently restricted to authorised moderators. Returning to the Reading Room…";setTimeout(()=>location.href="/books/trials-of-eden/",2200);return;}
  gate.hidden=true;app.hidden=false;bindMusic();
 }catch(error){message.textContent="We couldn't verify moderator access. Please return to the Reading Room and sign in again.";}
}
function bindMusic(){
 const audio=$("arcadeAudio"),file=$("musicFile"),toggle=$("musicToggle"),volume=$("musicVolume"),status=$("musicStatus");let objectUrl=null;
 file.addEventListener("change",()=>{
  const selected=file.files?.[0];if(!selected)return;
  if(!selected.type.startsWith("audio/")){status.textContent="Please choose an audio file.";file.value="";return;}
  if(objectUrl)URL.revokeObjectURL(objectUrl);
  objectUrl=URL.createObjectURL(selected);audio.src=objectUrl;audio.volume=Number(volume.value);toggle.disabled=false;toggle.textContent="PLAY PREVIEW";status.textContent="Loaded locally: "+selected.name+" · not uploaded.";
 });
 toggle.addEventListener("click",async()=>{
  if(audio.paused){try{await audio.play();toggle.textContent="PAUSE PREVIEW";status.textContent="Now previewing: "+(file.files?.[0]?.name||"audio");}catch(e){status.textContent="The browser could not play this audio file.";}}
  else{audio.pause();toggle.textContent="PLAY PREVIEW";status.textContent="Preview paused.";}
 });
 volume.addEventListener("input",()=>{audio.volume=Number(volume.value);});
 audio.addEventListener("ended",()=>{toggle.textContent="PLAY PREVIEW";});
 window.addEventListener("beforeunload",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
}
document.addEventListener("DOMContentLoaded",boot);
})();