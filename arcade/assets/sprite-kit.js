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
function makeMangaPerson(hair,highlight,coat,accent,skin="#e8b596"){
 const g=Array.from({length:24},()=>Array(24).fill("."));
 const put=(x,y,c)=>{if(x>=0&&x<24&&y>=0&&y<24)g[y][x]=c;};
 const rect=(x1,y1,x2,y2,c)=>{for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)put(x,y,c);};
 const ellipse=(cx,cy,rx,ry,c)=>{for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)put(x,y,c);};
 const poly=(pts,c)=>{for(let y=0;y<24;y++)for(let x=0;x<24;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}if(inside)put(x,y,c);}};
 ellipse(12,8,8,7,"o");ellipse(12,8,7,6,"h"); // hair silhouette
 ellipse(12,9,5,6,"o");ellipse(12,9,4,5,"s"); // face
 ellipse(12,5,8,4,"o");ellipse(12,5,7,3,"h"); // crown
 poly([[5,5],[8,3],[11,6],[12,8],[10,7],[8,9],[7,7],[5,8]],"h");
 poly([[11,4],[15,3],[19,5],[17,7],[15,6],[14,9],[12,7]],"h");
 put(8,4,"H");put(9,3,"H");put(15,4,"H");put(16,5,"H");
 // side locks and expressive eyes
 rect(6,8,7,14,"h");rect(17,7,18,13,"h");
 put(9,8,"o");put(14,8,"o");put(9,9,"w");put(10,9,"b");put(14,9,"w");put(15,9,"b");put(10,10,"o");put(15,10,"o");
 put(11,12,"o");put(12,12,"s");put(13,12,"o");
 // neck and outfit
 rect(10,14,13,16,"s");poly([[8,15],[16,15],[19,22],[5,22]],"o");poly([[9,16],[15,16],[17,21],[7,21]],"c");
 poly([[9,15],[12,18],[15,15],[14,20],[10,20]],"a");
 rect(4,16,7,20,"o");rect(17,16,20,20,"o");rect(5,17,7,19,"c");rect(17,17,19,19,"c");
 rect(8,22,10,23,"o");rect(14,22,16,23,"o");rect(8,22,10,22,"d");rect(14,22,16,22,"d");
 put(8,17,"C");put(15,18,"C");put(7,19,"C");
 const palette={".":null,o:"#20263d",h:hair,H:highlight,s:skin,w:"#fff9ee",b:"#35b9ed",c:coat,C:"#ffffff",a:accent,d:"#26304b"};
 return {palette,rows:g.map(row=>row.join(""))};
}
function makeMangaCreature(){
 const g=Array.from({length:24},()=>Array(24).fill(".")),put=(x,y,c)=>{if(x>=0&&x<24&&y>=0&&y<24)g[y][x]=c;};
 const ellipse=(cx,cy,rx,ry,c)=>{for(let y=0;y<24;y++)for(let x=0;x<24;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)put(x,y,c);};
 const poly=(pts,c)=>{for(let y=0;y<24;y++)for(let x=0;x<24;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;}if(inside)put(x,y,c);}};
 poly([[4,9],[3,2],[9,6],[14,5],[20,2],[19,10],[22,13],[19,19],[15,22],[7,21],[3,17],[2,12]],"o");
 poly([[5,9],[4,4],[9,8],[14,7],[19,4],[18,10],[21,13],[18,18],[14,20],[8,20],[4,16],[3,12]],"v");
 ellipse(12,13,8,6,"V");ellipse(12,14,6,4,"v");
 put(8,12,"w");put(9,12,"e");put(10,12,"o");put(15,12,"w");put(14,12,"e");put(13,12,"o");
 put(11,16,"o");put(12,17,"o");put(13,16,"o");
 put(6,17,"V");put(7,18,"V");put(17,17,"V");put(16,18,"V");
 put(8,7,"L");put(9,8,"L");put(15,7,"L");put(14,8,"L");
 const palette={".":null,o:"#171528",v:"#463b72",V:"#8069bd",w:"#ffffff",e:"#8dfff1",L:"#c4b1ff"};
 return {palette,rows:g.map(row=>row.join(""))};
}
for(const [id,label,kind,hair,highlight,coat,accent] of [
 ["maya","Maya · Manga Blue Eel","character","#24233d","#4f83d9","#216cae","#6ee8ff"],
 ["kiera","Kiera · Manga Violet","character","#3b284e","#9a70c6","#67468f","#d9b4ff"],
 ["ethan","Ethan · Manga Guide","character","#4b3026","#a8754d","#4c6d65","#b9d6b9"]
]){const a=makeMangaPerson(hair,highlight,coat,accent);raw[id]={label,kind,...a};}
raw.hound={label:"Shadowvine Hound · Manga",kind:"enemy",...makeMangaCreature()};

// Guided silhouettes: use these as faint tracing references in the Sprite Workshop.
const male=makeMangaPerson("#3b2a24","#a8754d","#426f91","#a9e5f4");
const female=makeMangaPerson("#30213f","#a875d4","#754e9c","#e4c0ff");
for(let y=8;y<17;y++){const a=[...female.rows[y]];a[5]="h";a[6]="h";a[17]="h";a[18]="h";female.rows[y]=a.join("");}
raw["template-male"]={label:"Guide · Manga Boy",kind:"character",...male};
raw["template-female"]={label:"Guide · Manga Girl",kind:"character",...female};
raw["template-creature"]={label:"Guide · Fantasy Creature",kind:"enemy",...makeMangaCreature()};

const CUSTOM_STORE="orlong_custom_sprites_v1";
function customAll(){try{return JSON.parse(localStorage.getItem(CUSTOM_STORE)||"{}");}catch(e){return {};}}
function asset(id){return raw[id]||customAll()[id]||null;}
function draw(ctx,id,x,y,size=32,options={}){const a=asset(id);if(!a)return;const gridW=a.rows[0]?.length||16,gridH=a.rows.length||16,px=size/gridW,py=size/gridH;ctx.save();a.rows.forEach((row,ry)=>[...row].forEach((ch,cx)=>{const col=a.palette[ch];if(col){const dx=Math.round(x+cx*px),dy=Math.round(y+ry*py),pw=Math.ceil(px),ph=Math.ceil(py);ctx.fillStyle=col;ctx.fillRect(dx,dy,pw,ph);if(options.tint){ctx.globalAlpha=.22;ctx.fillStyle=options.tint;ctx.fillRect(dx,dy,pw,ph);ctx.globalAlpha=1;}}}));ctx.restore();}
function customAll(){try{return JSON.parse(localStorage.getItem(CUSTOM_STORE)||"{}");}catch(e){return {};}}
function asset(id){return raw[id]||customAll()[id]||null;}
function list(){return [...Object.entries(raw),...Object.entries(customAll())].map(([id,a])=>({id,label:a.label,kind:a.kind,custom:!!a.custom}));}
function get(id){return asset(id);}
function saveCustom(id,data){if(!id||!data||!Array.isArray(data.rows)||!data.palette)throw new Error("Invalid sprite template.");const all=customAll();all[id]={...data,custom:true};localStorage.setItem(CUSTOM_STORE,JSON.stringify(all));return all[id];}
function deleteCustom(id){const all=customAll();if(!all[id])return false;delete all[id];localStorage.setItem(CUSTOM_STORE,JSON.stringify(all));return true;}
function draw(ctx,id,x,y,size=32,options={}){const a=asset(id);if(!a)return;const gridW=a.rows[0]?.length||16,gridH=a.rows.length||16,px=size/gridW,py=size/gridH;ctx.save();a.rows.forEach((row,ry)=>[...row].forEach((ch,cx)=>{const col=a.palette[ch];if(col){const dx=Math.round(x+cx*px),dy=Math.round(y+ry*py),pw=Math.ceil(px),ph=Math.ceil(py);ctx.fillStyle=col;ctx.fillRect(dx,dy,pw,ph);if(options.tint){ctx.globalAlpha=.22;ctx.fillStyle=options.tint;ctx.fillRect(dx,dy,pw,ph);ctx.globalAlpha=1;}}}));ctx.restore();}
window.OrlongSpriteKit=Object.freeze({draw,list,get,saveCustom,deleteCustom,version:"1.2.0"});})();