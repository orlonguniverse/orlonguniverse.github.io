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
  gate.hidden=true;app.hidden=false;bindMusic();startEngineDemo();
 }catch(error){message.textContent="We couldn't verify moderator access. Please return to the Reading Room and sign in again.";}
}
function bindMusic(){
 const audio=$("arcadeAudio"),file=$("musicFile"),toggle=$("musicToggle"),volume=$("musicVolume"),status=$("musicStatus");let objectUrl=null;
 file.addEventListener("change",()=>{const selected=file.files?.[0];if(!selected)return;if(!selected.type.startsWith("audio/")){status.textContent="Please choose an audio file.";file.value="";return;}if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(selected);audio.src=objectUrl;audio.volume=Number(volume.value);toggle.disabled=false;toggle.textContent="PLAY PREVIEW";status.textContent="Loaded locally: "+selected.name+" · not uploaded.";});
 toggle.addEventListener("click",async()=>{if(audio.paused){try{await audio.play();toggle.textContent="PAUSE PREVIEW";status.textContent="Now previewing: "+(file.files?.[0]?.name||"audio");}catch(e){status.textContent="The browser could not play this audio file.";}}else{audio.pause();toggle.textContent="PLAY PREVIEW";status.textContent="Preview paused.";}});volume.addEventListener("input",()=>{audio.volume=Number(volume.value);});audio.addEventListener("ended",()=>{toggle.textContent="PLAY PREVIEW";});window.addEventListener("beforeunload",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
}
function startEngineDemo(){
 const canvas=$("orlongDemoCanvas");if(!canvas||!window.OrlongGameEngine)return;
 let game=null,completed=false,shards=0,invulnerable=0;
 const score=$("demoScore"),lives=$("demoLives"),message=$("demoMessage"),state=$("engineState");
 const reset=()=>{if(game)game.destroy();completed=false;shards=0;invulnerable=0;score.textContent="0 / 5";lives.textContent="3";message.textContent="Collect all five shards";state.textContent="RUNNING";
  game=OrlongGameEngine.create(canvas,{width:800,height:360,background:"#091329"});
  game.addRoom("test-bay",{width:1000,height:360,background:"#091329"});game.setRoom("test-bay");
  // Arena boundaries and a few solid obstacles.
  const wall=(x,y,w,h)=>game.addEntity({type:"wall",x,y,w,h,color:"#263b60",solid:true,static:true});
  wall(0,0,1000,16);wall(0,344,1000,16);wall(0,0,16,360);wall(984,0,16,360);
  wall(220,92,22,150);wall(430,16,22,128);wall(630,220,22,124);
  const player=game.addEntity({type:"player",name:"Runner",x:52,y:160,w:22,h:28,color:"#63f5e6",update(dt,engine,self){const speed=205;self.vx=(engine.input.down("arrowright","d")?speed:0)-(engine.input.down("arrowleft","a")?speed:0);self.vy=(engine.input.down("arrowdown","s")?speed:0)-(engine.input.down("arrowup","w")?speed:0);engine.move(self,self.vx*dt,self.vy*dt);if(invulnerable>0)invulnerable=Math.max(0,invulnerable-dt);}});
  game.camera.follow=player;
  for(let i=0;i<5;i++){const p=[[145,65],[330,285],[520,72],[760,285],[900,95]][i];game.addEntity({type:"collectible",name:"Energy shard",x:p[0],y:p[1],w:15,h:15,color:"#ffd86b",trigger:true,static:true,onCollide(other,engine){if(other!==player||this.data.taken)return;this.data.taken=true;engine.addScore(100,"energy shard");shards++;score.textContent=shards+" / 5";engine.removeEntity(this);if(shards===5)message.textContent="Exit unlocked — reach the portal!";}});}
  const drone=game.addEntity({type:"enemy",name:"Patrol drone",x:340,y:175,w:28,h:22,color:"#ff5d9e",trigger:true,static:false,update(dt,engine,self){self.x+=Math.sin(engine.elapsed*1.7)*72*dt;},onCollide(other){if(other!==player||invulnerable>0||completed)return;invulnerable=1.2;game.loseLife();lives.textContent=String(game.lives);player.x=52;player.y=160;if(game.lives<=0){message.textContent="Out of lives — restart the test";state.textContent="GAME OVER";game.pause();}}});
  // Drone motion is updated separately so it remains simple to author.
  drone.update=(dt,engine,self)=>{self.x=340+Math.sin(engine.elapsed*1.8)*115;};
  game.addEntity({type:"exit",name:"Exit portal",x:940,y:150,w:26,h:54,color:"#7b72ff",trigger:true,static:true,draw(ctx){ctx.fillStyle=shards===5?"#7b72ff":"#39415f";ctx.fillRect(940,150,26,54);ctx.strokeStyle=shards===5?"#c5bfff":"#68718a";ctx.lineWidth=3;ctx.strokeRect(944,154,18,46);},onCollide(other){if(other!==player||completed)return;if(shards<5){message.textContent="The exit is sealed — find every shard";return;}completed=true;message.textContent="Test complete! Score: "+game.score;state.textContent="CLEARED";game.pause();}});
  game.on("game:over",()=>{state.textContent="GAME OVER";});
  game.start();
 };
 $("engineRestart").addEventListener("click",reset);reset();
}
document.addEventListener("DOMContentLoaded",boot);
})();