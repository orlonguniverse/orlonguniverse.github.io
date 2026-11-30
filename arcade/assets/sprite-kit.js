/* Orlong Story Mode sprite kit — original, editable pixel-art templates. */
(()=>{"use strict";
const raw={
 maya:{label:"Maya · Blue Eel",kind:"character",palette:{".":null,"o":"#20263d","s":"#e6b18c","h":"#30233b","b":"#247fc1","B":"#65d9f2","w":"#eaf7ff"},rows:[".....oo.........","....ohho........","...ohhhho.......","...ohsssho......","...ohsssho......","....osso........","....bbbb........","...bBbbBb.......","...bbbbbb.......","....b..b........","....b..b........","...bb..bb.......","...oo..oo.......","...oo..oo.......","..ooo..ooo......","................"]},
 kiera:{label:"Kiera · Violet",kind:"character",palette:{".":null,"o":"#22233b","s":"#f0c5a5","h":"#6b4b91","p":"#a78bd5","w":"#f4edff"},rows:[".....oooo.......","....ohhhho......","...ohhhhhho.....","...ohsssho......","...ohsssho......","....osso........","....pppp........","...phpphp.......","...pppppp.......","....p..p........","....p..p........","...pp..pp.......","...oo..oo.......","...oo..oo.......","..ooo..ooo......","................"]},
 ethan:{label:"Ethan · Guide",kind:"character",palette:{".":null,"o":"#22283a","s":"#d9a67f","h":"#4b3026","g":"#536b65","G":"#9cb4a5","w":"#f5f5e8"},rows:[".....oooo.......","....ohhhho......","...ohhhhhhho....","...ohsssho......","...ohsssho......","....osso........","....gggg........","...gGggGg.......","...gggggg.......","....g..g........","....g..g........","...gg..gg.......","...oo..oo.......","...oo..oo.......","..ooo..ooo......","................"]},
 drone:{label:"Patrol Drone",kind:"enemy",palette:{".":null,"x":"#281f3b","r":"#ed528e","R":"#ff9fbe","m":"#aebbd7","w":"#ffffff"},rows:["................","................",".....xxxx.......","...xxrrrrxx.....","..xrrRmmRrrx....",".xrRmmwwmmRrx...","xrRmmmmmmmmRrx..","xrRmmmmmmmmRrx..",".xrRmmwwmmRrx...","..xrrRmmRrrx....","...xxrrrrxx.....",".....xxxx.......","................","................","................","................"]},
 hound:{label:"Shadowvine Hound",kind:"enemy",palette:{".":null,"x":"#151525","v":"#40335e","V":"#725a96","e":"#a8fff0","t":"#8b573e"},rows:["................","....xx....xx....","...xvxx..xxvx...","...xvvxxxxvvx...","..xxvvvxxvvvxx..",".xvvxxvvxxvvvx..","xvvvevvvvvvevvx.","xvvvvvvvvvvvvvx.","xvvxxvvvvvvxxvx.","..x..xvvvvx..x..",".....xvvvx......",".....xvx.x......","....xx...xx.....","................","................","................"]},
 shard:{label:"Energy Shard",kind:"collectible",palette:{".":null,"b":"#1e789c","c":"#58f4e8","w":"#e7ffff","d":"#2b4e86"},rows:[".......w........","......wcw.......",".....wcccw......","....wcccccw.....","...wcccccccw....","....wcccccw.....",".....wcccw......","......wcw.......",".......d........","................","................","................","................","................","................","................"]},
 portal:{label:"Exit Portal",kind:"exit",palette:{".":null,"p":"#46377f","v":"#8274f4","V":"#c3bcff","w":"#f6f3ff"},rows:[".....vvvv.......","...vvVwwVvv.....","..vVww..wwVv....",".vVw......wVv...","vVw........wVv..","vVw........wVv..","vVw........wVv..","vVw........wVv..","vVw........wVv..",".vVw......wVv...","..vVww..wwVv....","...vvVwwVvv.....",".....vvvv.......","................","................","................"]},
 crate:{label:"Supply Crate",kind:"solid",palette:{".":null,"o":"#392c2b","b":"#875b39","B":"#bd8a58","w":"#e7c18a"},rows:[".oooooooooooooo.","obbbbbbbbbbbbbbo","obBbbbbbBbbbbBbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obBbbbbbBbbbbBbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obBbbbbbBbbbbBbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo","obbbbbbbbbbbbbbo",".oooooooooooooo."]},
 tree:{label:"Forest Tree",kind:"solid",palette:{".":null,"t":"#573b32","g":"#285a49","G":"#438c65","L":"#8acb7b"},rows:[".......gg.......",".....ggGGgg.....","....gGGGGGGg....","...gGGGGGGGGg...","..gGGGGGGGGGGg..",".gGGGGGGGGGGGGg.","gGGGGGGGGGGGGGGg","gGGGGGGGGGGGGGGg","..gGGGGGGGGGGg..","...gGGGGGGGGg...","....gGGGGGGg....",".....ggGGgg.....",".......tt.......",".......tt.......",".......tt.......",".......tt......."]},
 pillar:{label:"Stone Pillar",kind:"solid",palette:{".":null,"d":"#323d58","s":"#657493","l":"#aab7ce","g":"#1c263c"},rows:["..gggggggggggg..",".gllllllllllllg.","gllllllllllllllg","gssssssssssssssg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gddddddddddddddg","gssssssssssssssg",".gllllllllllllg.","..gggggggggggg..","................"]},
 sign:{label:"Story Sign",kind:"object",palette:{".":null,"o":"#30243b","b":"#8c6446","B":"#d0a477","w":"#fff1d2","g":"#45334c"},rows:["................","....bbbbbbbb....","...bBBBBBBBBb...","...bBwwwwwwBb...","...bBwwwwwwBb...","...bBwwwwwwBb...","...bBBBBBBBBb...","....bbbbbbbb....",".......oo.......",".......oo.......",".......oo.......",".......oo.......",".......oo.......",".......oo.......","......oooo......","................"]},
 flower:{label:"Glow Bloom",kind:"collectible",palette:{".":null,"g":"#2e795d","p":"#bd78e8","P":"#f0c4ff","y":"#ffe38b"},rows:[".......P........","......pPp.......",".....pPyPp......","......pPp.......",".......p........","......ggg.......",".....ggggg......",".......g........",".......g........","......gg........","................","................","................","................","................","................"]},
 floor:{label:"Floor Tile",kind:"tile",palette:{".":null,"d":"#17233a","s":"#233450","l":"#2d4263"},rows:["dddddddddddddddd","dssdddsdddsddssd","dssdddsdddsddssd","dddddddddddddddd","dddddddddddddddd","dssdddsdddsddssd","dssdddsdddsddssd","dddddddddddddddd","dddddddddddddddd","dssdddsdddsddssd","dssdddsdddsddssd","dddddddddddddddd","dddddddddddddddd","dssdddsdddsddssd","dssdddsdddsddssd","dddddddddddddddd"]},
 wall:{label:"Wall Tile",kind:"solid",palette:{".":null,"d":"#101a2c","s":"#2b3e5c","l":"#536986"},rows:["ssssssssssssssss","sdddsdddsdddsdds","sdddsdddsdddsdds","ssssssssssssssss","ssssssssssssssss","sdddsdddsdddsdds","sdddsdddsdddsdds","ssssssssssssssss","ssssssssssssssss","sdddsdddsdddsdds","sdddsdddsdddsdds","ssssssssssssssss","ssssssssssssssss","sdddsdddsdddsdds","sdddsdddsdddsdds","ssssssssssssssss"]}

};
// Compact handheld-RPG sprites: readable silhouettes, restrained faces and crisp outlines.
function retroPerson(hair,skin,shirt,pants,accent,style="short"){
 const g=Array.from({length:16},()=>Array(16).fill("."));
 const put=(x,y,c)=>{if(x>=0&&x<16&&y>=0&&y<16)g[y][x]=c;};
 const rect=(x1,y1,x2,y2,c)=>{for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)put(x,y,c);};
 // Hair silhouette and simple face — no oversized anime eyes.
 rect(5,1,10,1,"o");rect(4,2,11,5,"o");rect(5,2,10,4,"h");
 if(style==="long"){rect(4,4,4,8,"h");rect(11,4,11,8,"h");put(12,6,"h");}
 if(style==="ponytail"){rect(11,3,12,7,"h");put(13,6,"h");}
 rect(5,4,10,7,"s");rect(6,5,6,5,"e");rect(9,5,9,5,"e");put(8,7,"o");
 rect(6,8,9,8,"s");rect(4,9,11,11,"o");rect(5,9,10,11,"c");
 rect(3,9,4,11,"o");rect(11,9,12,11,"o");rect(3,10,4,11,"c");rect(11,10,12,11,"c");
 rect(6,12,7,14,"o");rect(9,12,10,14,"o");rect(6,12,7,13,"p");rect(9,12,10,13,"p");
 rect(5,14,7,14,"o");rect(9,14,11,14,"o");rect(5,15,7,15,"o");rect(9,15,11,15,"o");
 put(7,9,"a");put(8,10,"a");
 return {palette:{".":null,o:"#20263d",h:hair,s:skin,e:"#f8f0d8",c:shirt,p:pants,a:accent},rows:g.map(r=>r.join(""))};
}
function retroCreature(){
 const g=Array.from({length:16},()=>Array(16).fill(".")),p=(x,y,c)=>{if(x>=0&&x<16&&y>=0&&y<16)g[y][x]=c;};
 const row=(y,x1,x2,c)=>{for(let x=x1;x<=x2;x++)p(x,y,c);};
 row(3,4,5,"o");row(3,10,11,"o");row(4,3,12,"o");row(5,2,13,"o");row(6,2,13,"o");row(7,3,12,"o");row(8,4,11,"o");row(9,5,10,"o");
 row(4,4,5,"v");row(4,10,11,"v");row(5,3,12,"V");row(6,3,12,"V");row(7,4,11,"V");row(8,5,10,"V");
 p(5,6,"w");p(6,6,"e");p(10,6,"w");p(9,6,"e");p(7,8,"o");p(8,8,"o");
 row(9,3,4,"o");row(10,3,4,"o");row(9,11,12,"o");row(10,11,12,"o");
 p(2,5,"a");p(13,5,"a");p(4,2,"a");p(11,2,"a");
 return {palette:{".":null,o:"#20263d",v:"#31543e",V:"#6c9b55",w:"#fff5d8",e:"#24374c",a:"#e0b85c"},rows:g.map(r=>r.join(""))};
}
raw.maya={label:"Maya · Blue Eel",kind:"character",...retroPerson("#352a42","#e6b18c","#247fc1","#263b61","#65d9f2","long")};
raw.kiera={label:"Kiera · Violet",kind:"character",...retroPerson("#76529a","#f0c5a5","#875fb0","#34365c","#c5a0ef","ponytail")};
raw.ethan={label:"Ethan · Guide",kind:"character",...retroPerson("#68452f","#d9a67f","#536b65","#303f50","#9cb4a5","short")};
raw["template-male"]={label:"Classic RPG Boy · Guide",kind:"character",...retroPerson("#68452f","#d9a67f","#426f91","#303f50","#a9e5f4","short")};
raw["template-female"]={label:"Classic RPG Girl · Guide",kind:"character",...retroPerson("#76529a","#f0c5a5","#754e9c","#34365c","#e4c0ff","long")};
raw.hound={label:"Shadowvine Hound",kind:"enemy",...retroCreature()};
raw["template-creature"]={label:"Retro RPG Creature · Guide",kind:"enemy",...retroCreature()};

const CUSTOM_STORE="orlong_custom_sprites_v1";
let customCache=null;
function customAll(){if(customCache)return customCache;try{customCache=JSON.parse(localStorage.getItem(CUSTOM_STORE)||"{}");}catch(e){customCache={};}return customCache;}
function asset(id){return raw[id]||customAll()[id]||null;}
function list(){return [...Object.entries(raw),...Object.entries(customAll())].map(([id,a])=>({id,label:a.label,kind:a.kind,custom:!!a.custom}));}
function get(id){return asset(id);}
function saveCustom(id,data){if(!id||!data||!Array.isArray(data.rows)||!data.palette)throw new Error("Invalid sprite template.");const all=customAll();all[id]={...data,custom:true};customCache=all;localStorage.setItem(CUSTOM_STORE,JSON.stringify(all));return all[id];}
function deleteCustom(id){const all=customAll();if(!all[id])return false;delete all[id];customCache=all;localStorage.setItem(CUSTOM_STORE,JSON.stringify(all));return true;}
function draw(ctx,id,x,y,size=32,options={}){const a=asset(id);if(!a)return;const gridW=a.rows[0]?.length||16,gridH=a.rows.length||16,px=size/gridW,py=size/gridH;ctx.save();a.rows.forEach((row,ry)=>[...row].forEach((ch,cx)=>{const col=a.palette[ch];if(col){const dx=Math.round(x+cx*px),dy=Math.round(y+ry*py),pw=Math.ceil(px),ph=Math.ceil(py);ctx.fillStyle=col;ctx.fillRect(dx,dy,pw,ph);if(options.tint){ctx.globalAlpha=.22;ctx.fillStyle=options.tint;ctx.fillRect(dx,dy,pw,ph);ctx.globalAlpha=1;}}}));ctx.restore();}
window.OrlongSpriteKit=Object.freeze({draw,list,get,saveCustom,deleteCustom,version:"1.2.0"});})();