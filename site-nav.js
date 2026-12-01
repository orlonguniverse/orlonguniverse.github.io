// Shared Orlong navigation behaviour across every page.
if(!location.pathname.startsWith("/moderator/")){
 document.body.style.visibility="hidden";
 window.__orlongFeatureGatePromise=new Promise(resolve=>{const gate=document.createElement("script");gate.src="/assets/js/site-features.js?v=stage-9-founders-public-2";gate.onload=()=>Promise.resolve(window.orlongSiteFeaturesReady).then(resolve);gate.onerror=resolve;document.head.append(gate);});
}else{window.__orlongFeatureGatePromise=Promise.resolve();}
window.updateOrlongAccountLabel=function(user){
 const button=document.querySelector("#openAccountButton, #mainAccountButton, .nav-account-button");
 if(!button)return;
 const metadataName=user?.user_metadata?.display_name;
 const emailName=user?.email?.split("@")[0];
 button.textContent=user?String(metadataName||emailName||"READER").toUpperCase():"SIGN IN";
 button.setAttribute("aria-label",user?"Signed in as "+String(metadataName||emailName||"Reader"):"Sign in");
};
window.updateOrlongModeratorLink=async function(user,client){
 window.orlongNavUser=user||null;window.orlongNavigationClient=client||window.orlongNavigationClient;
 if(!window.orlongAccessRefreshBound){
  window.orlongAccessRefreshBound=true;
  window.addEventListener("focus",()=>{if(window.orlongNavUser&&window.orlongNavigationClient)window.updateOrlongModeratorLink(window.orlongNavUser,window.orlongNavigationClient);});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&window.orlongNavUser&&window.orlongNavigationClient)window.updateOrlongModeratorLink(window.orlongNavUser,window.orlongNavigationClient);});
 }
 const nav=document.querySelector(".topbar-right, .top-actions, .rr-links");
 if(!nav)return;
 const remove=(selector)=>nav.querySelector(selector)?.remove();
 if(!user){remove(".nav-moderator-icon");remove(".nav-arcade-icon");remove(".nav-writing-studio-icon");remove(".nav-social-studio-icon");return;}
 let isModerator=false,hasStudioAccess=false;
 try{
  const [moderatorResult,studioResult]=await Promise.all([
   client.rpc("is_reader_moderator"),
   client.rpc("has_writing_studio_access")
  ]);
  isModerator=!moderatorResult.error&&moderatorResult.data===true;
  hasStudioAccess=!studioResult.error&&studioResult.data===true;
 }catch(error){console.warn("Orlong access navigation could not be checked:",error);}
 let moderator=nav.querySelector(".nav-moderator-icon");
 if(isModerator){
  if(!moderator){
   moderator=document.createElement("a");moderator.href="/moderator/";moderator.className="nav-moderator-icon";
   moderator.setAttribute("aria-label","Moderator Headquarters");moderator.title="Moderator HQ";
   moderator.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 19 6v5c0 5-3.2 8.3-7 10-3.8-1.7-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>';
  }
 }else{moderator?.remove();}
 let socialStudio=nav.querySelector(".nav-social-studio-icon");
 if(isModerator){
  if(!socialStudio){
   socialStudio=document.createElement("a");socialStudio.href="/moderator/social-studio.html";socialStudio.className="nav-social-studio-icon";
   socialStudio.setAttribute("aria-label","Orlong Social Studio");socialStudio.title="Social Studio";
   socialStudio.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 15l3-3 2 2 3-4 3 5"/><path d="M7 8h.01"/></svg>';
  }
 }else{socialStudio?.remove();}
 let arcade=nav.querySelector(".nav-arcade-icon");
 if(isModerator){
  if(!arcade){
   arcade=document.createElement("a");arcade.href="/arcade/";arcade.className="nav-arcade-icon";
   arcade.setAttribute("aria-label","Orlong Arcade");arcade.title="Orlong Arcade";
   arcade.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8h11a4.5 4.5 0 0 1 4.3 5.8l-1 3.1a2.5 2.5 0 0 1-4.1 1.1L14.5 16h-5l-2.2 2a2.5 2.5 0 0 1-4.1-1.1l-1-3.1A4.5 4.5 0 0 1 6.5 8Z"/><path d="M7 11v4M5 13h4M16.5 12h.01M19 14.5h.01"/></svg>';
  }
 }else{arcade?.remove();}
 let studio=nav.querySelector(".nav-writing-studio-icon");
 if(hasStudioAccess){
  if(!studio){
   studio=document.createElement("a");studio.href="/writing-studio/";studio.className="nav-writing-studio-icon";
   studio.setAttribute("aria-label","Writing and Editing Studio");studio.title="Writing Studio";
   studio.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/><path d="m15 5 4 4"/></svg>';
  }
 }else{studio?.remove();}
 const instagram=nav.querySelector(".nav-social-link");
 // Newly-created links are detached until we append them. Do not gate insertion
 // on isConnected: that made every first-time icon silently disappear.
 if(moderator){if(instagram)nav.insertBefore(moderator,instagram);else if(moderator.parentElement!==nav)nav.append(moderator);}
  if(socialStudio){if(instagram)nav.insertBefore(socialStudio,instagram);else if(socialStudio.parentElement!==nav)nav.append(socialStudio);}
 if(arcade){if(instagram)nav.insertBefore(arcade,instagram);else if(arcade.parentElement!==nav)nav.append(arcade);}
 if(studio){if(instagram)nav.insertBefore(studio,instagram);else if(studio.parentElement!==nav)nav.append(studio);}
};
window.enterBookOnlyMode=function(){
 try{localStorage.setItem("orlongBookOnlyMode","true");localStorage.setItem("edenBookOnlyMode","true");}catch(error){}
 const readerPath="/books/trials-of-eden/";
 if(window.location.pathname===readerPath||window.location.pathname===readerPath+"index.html"){
  if(window.location.hash!=="#chapter")window.history.replaceState(null,"",window.location.pathname+window.location.search+"#chapter");
  window.location.reload();
  return;
 }
 window.location.href=readerPath+"#chapter";
};
window.toggleSiteTheme=function(){
 const light=document.body.classList.toggle("light");
 document.body.classList.toggle("dark",!light);
 localStorage.setItem("orlongSiteTheme",light?"light":"dark");
 const button=document.getElementById("mainMenuThemeButton");
 if(button)button.textContent=light?"DARK MODE":"LIGHT MODE";
};
document.addEventListener("DOMContentLoaded",()=>{
 const bookOnlyEnabled=localStorage.getItem("orlongBookOnlyMode")==="true"||localStorage.getItem("edenBookOnlyMode")==="true";
 const isReadingRoom=location.pathname==="/books/trials-of-eden/"||location.pathname==="/books/trials-of-eden/index.html";
 if(bookOnlyEnabled&&isReadingRoom)document.body.classList.add("book-only-mode");
 const saved=localStorage.getItem("orlongSiteTheme");
 if(saved==="light"||saved==="dark"){
  document.body.classList.toggle("light",saved==="light");
  document.body.classList.toggle("dark",saved==="dark");
 }
 // Build the same navigation on standard site headers. The compact Reading Room header keeps its layout, but its account button is wired below.
 const navLinks=document.querySelector(".topbar-right, .top-actions");
 if(navLinks&&!navLinks.dataset.orlongGrouped){
  const accountButton=navLinks.querySelector("#openAccountButton, #mainAccountButton, .nav-account-button");
  const statsLink=[...navLinks.querySelectorAll("a")].find(a=>/ACCOUNT & STATISTICS/i.test(a.textContent)||/account\.html(?:#dashboard|\?)/i.test(a.getAttribute("href")||""))||document.createElement("a");
  statsLink.textContent="ACCOUNT & STATISTICS";
  statsLink.href="/books/trials-of-eden/account.html#dashboard";
  statsLink.classList.add("nav-menu-statistics");
  const makeLink=(label,href,current=false)=>{
   const a=document.createElement("a");a.href=href;a.textContent=label;
   if(current)a.setAttribute("aria-current","page");
   return a;
  };
  const dropdown=(label,items)=>{
   const details=document.createElement("details");details.className="nav-dropdown";
   const summary=document.createElement("summary");summary.textContent=label;summary.setAttribute("aria-haspopup","true");
   const panel=document.createElement("div");panel.className="nav-dropdown-menu";
   let lastSection="";
   items.forEach(item=>{
    if(Array.isArray(item)){panel.append(makeLink(item[0],item[1],item[2]));return;}
    const section=String(item.section||"").trim();
    if(section&&section!==lastSection){const heading=document.createElement("span");heading.className="nav-dropdown-section-label";heading.textContent=section.toUpperCase();panel.append(heading);}
    lastSection=section;panel.append(makeLink(item.label,item.href,item.current));
   });
   details.append(summary,panel);
   summary.addEventListener("click",()=>navLinks.querySelectorAll(".nav-dropdown[open]").forEach(openMenu=>{if(openMenu!==details)openMenu.removeAttribute("open");}));
   return details;
  };
  const bookCollection=makeLink("BOOK COLLECTION","/book-collection/",location.pathname.startsWith("/book-collection/"));
  bookCollection.classList.add("nav-book-collection");
  const community=dropdown("DISCOVER",[
   {label:"EXPLORE EDEN",href:"/explore-eden/",current:location.pathname.startsWith("/explore-eden"),section:"EXPLORE"},
   {label:"EDEN ARCHIVE",href:"/eden-archive/",current:location.pathname.startsWith("/eden-archive"),section:"EXPLORE"},
   {label:"EVENTS",href:"/events.html",current:location.pathname.endsWith("/events.html"),section:"COMMUNITY"},
   {label:"FOUNDING READERS",href:"/founding-readers/",current:location.pathname.startsWith("/founding-readers"),section:"COMMUNITY"},
   {label:"EARLY ACCESS",href:"/early-access/",current:location.pathname.startsWith("/early-access"),section:"ACCESS"}
  ]);
  const main=document.createElement("details");main.className="nav-dropdown nav-main-menu";
  const mainSummary=document.createElement("summary");mainSummary.textContent="MAIN MENU";mainSummary.setAttribute("aria-haspopup","true");
  const panel=document.createElement("div");panel.className="nav-dropdown-menu nav-main-menu-panel";
  const settingsLabel=document.createElement("span");settingsLabel.className="nav-menu-section-label";settingsLabel.textContent="SETTINGS";
  const theme=document.createElement("button");theme.type="button";theme.id="mainMenuThemeButton";theme.className="nav-menu-action";theme.textContent=document.body.classList.contains("light")?"DARK MODE":"LIGHT MODE";theme.addEventListener("click",window.toggleSiteTheme);
  const bookOnly=document.createElement("button");bookOnly.type="button";bookOnly.id="mainMenuBookOnlyButton";bookOnly.className="nav-menu-action";bookOnly.textContent="TURN ON BOOK-ONLY MODE";bookOnly.addEventListener("click",()=>window.enterBookOnlyMode());
  const musicSlot=document.createElement("div");musicSlot.className="nav-menu-music-slot";musicSlot.id="orlongMenuMusicSlot";
  const guideLink=makeLink("READER GUIDE","/getting-started.html",location.pathname.endsWith("/getting-started.html"));
  guideLink.classList.add("nav-guide-link");
  panel.append(guideLink,settingsLabel,theme,bookOnly,statsLink,musicSlot);
  main.append(mainSummary,panel);
  mainSummary.addEventListener("click",()=>navLinks.querySelectorAll(".nav-dropdown[open]").forEach(openMenu=>{if(openMenu!==main)openMenu.removeAttribute("open");}));
  const instagram=document.createElement("a");instagram.className="nav-social-link";instagram.href="https://www.instagram.com/orlong_official/";instagram.target="_blank";instagram.rel="noopener noreferrer";instagram.setAttribute("aria-label","Orlong on Instagram");instagram.title="Instagram";instagram.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
  if(bookOnlyEnabled&&isReadingRoom){
   const exitBookOnly=document.createElement("button");
   exitBookOnly.type="button";
   exitBookOnly.id="exitBookOnlyModeButton";
   exitBookOnly.className="nav-menu-action nav-book-only-exit";
   exitBookOnly.textContent="EXIT BOOK-ONLY MODE";
   exitBookOnly.setAttribute("aria-label","Exit Book-Only Mode and restore website navigation");
   exitBookOnly.addEventListener("click",()=>{
    localStorage.setItem("orlongBookOnlyMode","false");
    localStorage.setItem("edenBookOnlyMode","false");
    window.location.reload();
   });
   navLinks.replaceChildren();
   if(accountButton)navLinks.append(accountButton);
   navLinks.append(exitBookOnly,instagram);
  }else{
   navLinks.replaceChildren(main,bookCollection,community);
   if(accountButton)navLinks.append(accountButton);
   navLinks.append(instagram);
  }
  navLinks.dataset.orlongGrouped="true";
  // Load moderator-managed navigation when the Website Map migration is installed.
  const loadManagedNavigation=async()=>{
   if(bookOnlyEnabled&&isReadingRoom)return;
   try{
    const navClient=window.orlongNavigationClient||window.supabase?.createClient?.("https://kqfwtzrfqsfampqfzoal.supabase.co","sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes");
    if(!navClient)return;
    const {data,error}=await navClient.rpc("get_public_orlong_navigation");
    if(error||!data||!Array.isArray(data.links)){
     // Managed navigation is optional. Access icons must still be restored.
     const sessionResult=await navClient.auth.getSession();
     await window.updateOrlongModeratorLink?.(sessionResult.data?.session?.user||null,navClient);
     return;
    }
    const isAlwaysPublicPath=href=>{try{return new URL(href,location.origin).pathname.startsWith("/founding-readers/")}catch(error){return false}};
     const pathIsEnabled=href=>{try{const target=new URL(href,location.origin);if(isAlwaysPublicPath(target.href))return true;if(target.origin!==location.origin)return true;if(!window.orlongFeatureForPath)return true;const feature=window.orlongFeatureForPath(target.pathname);return Boolean(feature)&&window.orlongFeatureEnabled?.(feature)===true;}catch(error){return false;}};
    const items=data.links.filter(item=>item.enabled!==false&&pathIsEnabled(item.href)).sort((a,b)=>(a.group||"").localeCompare(b.group||"")||(a.order??0)-(b.order??0));
    const makeManagedLink=item=>{const a=makeLink(item.label,item.href,location.pathname===item.href||location.pathname===item.href.replace(/index\\.html$/,""));a.dataset.navigationId=item.id;return a;};
    const bookCollectionLink=pathIsEnabled("/book-collection/")?makeManagedLink({id:"book-collection",label:"BOOK COLLECTION",href:"/book-collection/"}):null;
    const primary=[...(bookCollectionLink?[bookCollectionLink]:[]),...items.filter(item=>item.group==="primary"&&item.href!=="/book-collection/").map(makeManagedLink)];
    const bookItems=items.filter(item=>item.group==="book").map(item=>[item.label,item.href,location.pathname===item.href]);
    const discoverItems=items.filter(item=>item.group==="discover").map(item=>({label:item.label,href:item.href,current:location.pathname===item.href,section:item.section||""}));
     if(!discoverItems.some(item=>isAlwaysPublicPath(item.href)))discoverItems.push({label:"FOUNDING READERS",href:"/founding-readers/",current:location.pathname.startsWith("/founding-readers/"),section:"COMMUNITY"});
    const menuSettings=Array.isArray(data.menus)?data.menus:[{id:"discover",label:"DISCOVER",enabled:true}];
    const mainSettings=data.mainMenu||{};
    mainSummary.textContent=mainSettings.label||"MAIN MENU";
    panel.replaceChildren();
    if(mainSettings.showGuide!==false&&window.orlongFeatureEnabled?.("home"))panel.append(guideLink);
    (mainSettings.links||[]).filter(item=>pathIsEnabled(item.href)).forEach(item=>{const customLink=makeLink(item.label,item.href,location.pathname===item.href);customLink.classList.add("nav-menu-statistics");panel.append(customLink);});
    if(mainSettings.showTheme!==false||mainSettings.showBookOnly!==false){
     panel.append(settingsLabel);
     if(mainSettings.showTheme!==false)panel.append(theme);
     if(mainSettings.showBookOnly!==false)panel.append(bookOnly);
    }
    if(mainSettings.showStatistics!==false&&pathIsEnabled(statsLink.href))panel.append(statsLink);
    if(mainSettings.showSoundtrack!==false)panel.append(musicSlot);
    const enabledMenuSettings=menuSettings.filter(item=>item.enabled!==false&&(item.id==="book"?bookItems.length>0:discoverItems.length>0)).sort((a,b)=>(a.order??0)-(b.order??0));
    const managedMenus=enabledMenuSettings.map(item=>dropdown(item.label||(item.id==="book"?"READING":"DISCOVER"),item.id==="book"?bookItems:discoverItems));
    const topLevel=new Map([["book-collection",primary[0]]]);
    if(mainSettings.enabled!==false)topLevel.set("main-menu",main);
    primary.slice(1).forEach(link=>topLevel.set("link:"+link.dataset.navigationId,link));
    enabledMenuSettings.forEach((item,index)=>topLevel.set("menu:"+item.id,managedMenus[index]));
    const fallbackOrder=["main-menu","book-collection",...primary.filter(link=>link!==bookCollectionLink).map(link=>"link:"+link.dataset.navigationId),...enabledMenuSettings.map(item=>"menu:"+item.id)];
    const savedOrder=Array.isArray(data.navigationOrder)?data.navigationOrder:[];
    const orderedIds=[...savedOrder.filter(id=>topLevel.has(id)),...fallbackOrder.filter(id=>!savedOrder.includes(id)&&topLevel.has(id))];
    const orderedElements=orderedIds.map(id=>topLevel.get(id)).filter(Boolean);
    if(accountButton&&pathIsEnabled(accountButton.dataset.accountHref||"/books/trials-of-eden/account.html"))orderedElements.push(accountButton);
    orderedElements.push(instagram);
    navLinks.replaceChildren(...orderedElements);
    // Re-check access after replaceChildren(), which removes any icons that
    // were inserted during the initial page load.
    const sessionResult=await navClient.auth.getSession();
    await window.updateOrlongModeratorLink?.(sessionResult.data?.session?.user||null,navClient);
   }catch(error){console.warn("Managed Orlong navigation could not load:",error);}
  };
  window.applyOrlongManagedNavigation=loadManagedNavigation;
  document.addEventListener("click",event=>{if(!navLinks.contains(event.target))navLinks.querySelectorAll(".nav-dropdown[open]").forEach(d=>d.removeAttribute("open"));});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")navLinks.querySelectorAll(".nav-dropdown[open]").forEach(d=>d.removeAttribute("open"));});
 }
 const accountButton=document.querySelector("#openAccountButton, #mainAccountButton, .nav-account-button");
 if(accountButton&&!document.getElementById("authForm")&&!document.getElementById("accountDialog")){
  accountButton.addEventListener("click",()=>{
   const target=accountButton.dataset.accountTarget;
   if(target){const panel=document.querySelector(target);if(panel){panel.scrollIntoView({behavior:"smooth",block:"start"});return;}}
   window.location.href=accountButton.dataset.accountHref||"/books/trials-of-eden/account.html";
  });
 }
 // Install reveal/audio features only after their functions are defined, avoiding
 // the intermittent temporal-dead-zone error on pages where Supabase loads first.
 const installCardRevealSystem=()=>{
  if(!document.querySelector("link[data-orlong-reveal-css]")){
   const css=document.createElement("link");css.rel="stylesheet";css.href="/assets/css/card-reveal.css?v=stage-8h9";css.dataset.orlongRevealCss="true";document.head.append(css);
  }
  const loadWatcher=()=>{
   if(window.OrlongCardRevealWatcher){window.OrlongCardRevealWatcher.start();return;}
   if(document.querySelector("script[data-orlong-reveal-watcher]"))return;
   const watcher=document.createElement("script");watcher.src="/assets/js/card-reveal-watcher.js?v=stage-8h9";watcher.dataset.orlongRevealWatcher="true";document.body.append(watcher);
  };
  if(window.OrlongCardReveal){loadWatcher();return;}
  if(document.querySelector("script[data-orlong-reveal-core]"))return;
  const reveal=document.createElement("script");reveal.src="/assets/js/card-reveal.js?v=stage-8h9";reveal.dataset.orlongRevealCore="true";reveal.onload=loadWatcher;document.body.append(reveal);
 };
 const initialiseSharedAccountLabel=()=>{
  if(!window.supabase?.createClient)return;
  if(!window.orlongNavigationClient){
   window.orlongNavigationClient=window.supabase.createClient("https://kqfwtzrfqsfampqfzoal.supabase.co","sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes");
  }
  const client=window.orlongNavigationClient;
  client.auth.getSession().then(({data,error})=>{
   if(!error){const user=data.session?.user||null;window.updateOrlongAccountLabel(user);window.updateOrlongModeratorLink?.(user,client);}
  }).catch(()=>{});
  client.auth.onAuthStateChange((_event,session)=>{
   window.setTimeout(()=>{const user=session?.user||null;window.updateOrlongAccountLabel(user);window.updateOrlongModeratorLink?.(user,client);},0);
  });
 };
 const installSharedAudio=()=>{
  if(!document.querySelector("script[data-orlong-music]")){
   const script=document.createElement("script");script.src="/assets/js/orlong-audio.js?v=stage-8d3d";script.dataset.orlongMusic="true";document.body.appendChild(script);
  }
 };
 const installSharedContentManager=()=>{if(!document.querySelector("script[data-orlong-site-content]")){const script=document.createElement("script");script.src="/assets/js/site-content.js?v=stage-8d5c";script.dataset.orlongSiteContent="true";document.body.appendChild(script);}};
 const installSharedSiteDesign=()=>{if(!document.querySelector("script[data-orlong-site-design],script[src*=\"/assets/js/site-design.js\"]")){const script=document.createElement("script");script.src="/assets/js/site-design.js?v=stage-8d11";script.dataset.orlongSiteDesign="true";document.body.appendChild(script);}};
 const installSharedEasterEggs=()=>{if(!document.querySelector("script[data-orlong-easter-eggs]")){const script=document.createElement("script");script.src="/assets/js/easter-eggs.js?v=stage-8h5";script.dataset.orlongEasterEggs="true";document.body.appendChild(script);}};
 const initialiseSharedFeatures=()=>{Promise.resolve(window.__orlongFeatureGatePromise).then(()=>{initialiseSharedAccountLabel();if(window.orlongFeatureEnabled?.("cards.reveals"))installCardRevealSystem();if(window.orlongFeatureEnabled?.("soundtrack")||window.orlongFeatureEnabled?.("reading-room.soundtrack"))installSharedAudio();if(window.orlongFeatureEnabled?.("easter-eggs"))installSharedEasterEggs();if(window.orlongFeatureEnabled?.("home")||window.orlongFeatureEnabled?.("site-extras.announcements"))installSharedContentManager();installSharedSiteDesign();window.applyOrlongManagedNavigation?.();});};
 if(window.supabase?.createClient)initialiseSharedFeatures();
 else{
  if(!window.__orlongSupabaseLoad){
   window.__orlongSupabaseLoad=new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.onload=resolve;script.onerror=reject;document.head.appendChild(script);
   });
  }
  window.__orlongSupabaseLoad.then(initialiseSharedFeatures).catch(()=>{installCardRevealSystem();installSharedAudio();});
 }
});
