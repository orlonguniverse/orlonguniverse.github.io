// THE TRIALS OF EDEN — PRIVATE READER STATISTICS
const ACCOUNT_SUPABASE_URL="https://kqfwtzrfqsfampqfzoal.supabase.co";
const ACCOUNT_SUPABASE_KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const accountClient=window.supabase.createClient(ACCOUNT_SUPABASE_URL,ACCOUNT_SUPABASE_KEY);
window.accountClient=accountClient;
let accountMode="signin";
let lastDashboardUserId=undefined;
const accountById=id=>document.getElementById(id);
const chapterInfo=id=>(window.EDEN_CHAPTERS||[]).find(chapter=>chapter.id===id);
const safeDate=value=>value?new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}):"";
const setAuthMessage=message=>{
 const dashboardMessage=accountById("dashboardMessage");
 const authMessage=accountById("authMessage");
 if(dashboardMessage && !accountById("dashboard").hidden){
  dashboardMessage.textContent=message;
  dashboardMessage.hidden=false;
 }else if(authMessage){authMessage.textContent=message;}
};
function setMode(mode){
 accountMode=["signin","signup","recovery"].includes(mode)?mode:"signin";
 const creating=accountMode==="signup",recovering=accountMode==="recovery";
 accountById("nameField").hidden=!creating;
 accountById("password").autocomplete=creating||recovering?"new-password":"current-password";
 accountById("password").placeholder=creating?"At least 8 characters":recovering?"Enter your new password":"Your password";
 document.querySelector('label[for="password"]').childNodes[0].textContent=creating?"Create a password":recovering?"New password":"Your password";
 accountById("password").minLength=creating||recovering?8:1;
 accountById("authMessage").dataset.state="";
 accountById("authMessage").textContent=creating?"No payment or subscription required. Your reading activity is private to your account.":recovering?"Choose a new password for your Reading Room account.":"Use the email address and password you registered with. If you cannot remember your password, use the password-reset link below.";
 accountById("authHeading").textContent=creating?"WELCOME TO THE READING ROOM":recovering?"RESET YOUR PASSWORD":"WELCOME BACK";
 accountById("authIntro").textContent=creating?"Create a free account to read, save your progress and join the community. It only takes a moment.":recovering?"You're nearly there. Choose a new password to regain access to your account.":"Good to see you again. Sign in with the email address and password you used when you joined.";
 accountById("authSubmit").textContent=creating?"CREATE MY FREE ACCOUNT":recovering?"SAVE NEW PASSWORD":"SIGN IN TO MY ACCOUNT";
 accountById("passwordHint").textContent=creating||recovering?"Use at least 8 characters. Choose a password you haven't used elsewhere.":"Enter the password for your existing account.";
 document.querySelectorAll("[data-mode]").forEach(button=>{button.classList.toggle("active",button.dataset.mode===accountMode);button.setAttribute("aria-pressed",String(button.dataset.mode===accountMode));});
 const switcher=accountById("authModeSwitch");if(switcher)switcher.hidden=recovering;
 const emailLabel=accountById("emailLabel");if(emailLabel)emailLabel.hidden=recovering;
 accountById("email").hidden=recovering;
 const resetButton=accountById("forgotPasswordButton");if(resetButton)resetButton.hidden=creating||recovering;
 const resendButton=accountById("resendConfirmationButton");if(resendButton)resendButton.hidden=recovering;
 const cancelRecovery=accountById("cancelRecoveryButton");if(cancelRecovery)cancelRecovery.hidden=!recovering;
 accountById("authStepOne").classList.toggle("active",!recovering);accountById("authStepTwo").classList.toggle("active",recovering);
}
function addActivity(containerId,rows,emptyMessage,renderRow){
 const container=accountById(containerId);container.replaceChildren();
 if(!rows.length){const empty=document.createElement("div");empty.className="empty";empty.textContent=emptyMessage;container.appendChild(empty);return;}
 rows.forEach(row=>container.appendChild(renderRow(row)));
}
function activityCard(title,detail,body){
 const card=document.createElement("article");card.className="activity-item";
 const heading=document.createElement("strong");heading.textContent=title;
 const small=document.createElement("small");small.textContent=detail;card.append(heading,small);
 if(body){const paragraph=document.createElement("p");paragraph.textContent=body;card.appendChild(paragraph);}return card;
}
async function loadPersonalDashboard(user,cachedData=null,silent=false){
 let profile,completionsResult,reactionsResult,commentsResult,preferencesResult,quizResult;
 if(cachedData){
  profile={data:cachedData.profile};
  completionsResult={data:cachedData.completions||[]};
  reactionsResult={data:cachedData.reactions||[]};
  commentsResult={data:cachedData.comments||[]};
  preferencesResult={data:cachedData.preferences||[]};
  quizResult={data:cachedData.quizAttempts||[]};
 }else{
  [profile,completionsResult,reactionsResult,commentsResult,preferencesResult,quizResult]=await Promise.all([
   accountClient.from("reader_profiles").select("display_name,avatar_url").eq("user_id",user.id).maybeSingle(),
   accountClient.from("chapter_completions").select("chapter_id,completed_at").eq("user_id",user.id).order("completed_at",{ascending:false}),
   accountClient.from("chapter_reactions").select("chapter_id,reaction,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}),
   accountClient.from("chapter_comments").select("id,chapter_id,body,moderation_status,created_at,contains_spoiler").eq("user_id",user.id).order("created_at",{ascending:false}),
   accountClient.from("reader_content_interests").select("interest_id,other_detail,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}),
   accountClient.from("chapter_quiz_attempts").select("id,chapter_id,answers,score,total_questions,submitted_at").eq("user_id",user.id).order("submitted_at",{ascending:false})
  ]);
  const errors=[completionsResult,reactionsResult,commentsResult,preferencesResult,quizResult].filter(result=>result.error);
  if(errors.length){if(!silent)setAuthMessage("We couldn't load all your statistics. Please refresh and try again.");console.error(errors);return;}
  try{
   sessionStorage.setItem("edenDashboard:"+user.id,JSON.stringify({
    profile:profile.data,completions:completionsResult.data||[],reactions:reactionsResult.data||[],
    comments:commentsResult.data||[],preferences:preferencesResult.data||[],quizAttempts:quizResult.data||[]
   }));
  }catch(cacheError){console.warn("Could not cache the statistics dashboard.",cacheError);}
 }
 const completions=completionsResult.data||[],reactions=reactionsResult.data||[],comments=commentsResult.data||[],preferences=preferencesResult.data||[],quizAttempts=quizResult.data||[];
 accountById("profileName").textContent=(profile.data?.display_name||"Reader").toUpperCase();
 const avatarPreview=accountById("accountAvatarPreview");
 if(avatarPreview){if(profile.data?.avatar_url){avatarPreview.src=profile.data.avatar_url;avatarPreview.hidden=false;}else{avatarPreview.removeAttribute("src");avatarPreview.hidden=true;}}

 const approved=comments.filter(x=>x.moderation_status==="approved").length,pending=comments.filter(x=>x.moderation_status==="pending").length,hidden=comments.filter(x=>x.moderation_status==="hidden").length;
 const reactionCounts=reactions.reduce((counts,item)=>{counts[item.reaction]=(counts[item.reaction]||0)+1;return counts;},{});
 const statGroups=[
  {title:"READING",description:"Your progress through the released manuscript.",items:[[completions.length,"CHAPTERS COMPLETED"],[quizAttempts.length,"CHALLENGE ATTEMPTS"]]},
  {title:"COMMUNITY",description:"How you've joined the conversation.",items:[[reactions.length,"CHAPTER REACTIONS"],[comments.length,"COMMENTS SUBMITTED"],[approved,"COMMENTS APPROVED"],[pending,"COMMENTS PENDING"],[hidden,"COMMENTS HIDDEN"]]},
  {title:"PREFERENCES",description:"The interests and reactions you've shared.",items:[[preferences.length,"CONTENT PREFERENCES"],[Object.keys(reactionCounts).length,"REACTION TYPES USED"]]}
 ];
 const statsRoot=accountById("personalStats");statsRoot.replaceChildren();
 statGroups.forEach(group=>{
  const section=document.createElement("section");section.className="stats-category";
  const heading=document.createElement("h3");heading.textContent=group.title;
  const description=document.createElement("p");description.className="stats-category-description";description.textContent=group.description;
  const grid=document.createElement("div");grid.className="stats-grid";
  group.items.forEach(([value,label])=>{
   const card=document.createElement("div");card.className="stat";
   const number=document.createElement("strong");number.textContent=value.toLocaleString();
   const caption=document.createElement("span");caption.textContent=label;
   card.append(number,caption);grid.appendChild(card);
  });
  section.append(heading,description,grid);statsRoot.appendChild(section);
 });
 const released=(window.EDEN_CHAPTERS||[]).filter(chapter=>chapter.available);
 const completedIds=new Set(completions.map(item=>item.chapter_id));
 const completedReleased=released.filter(chapter=>completedIds.has(chapter.id)).length;
 const percent=released.length?Math.round(completedReleased/released.length*100):0;
 const progressText=accountById("progressSummary");
 if(progressText)progressText.textContent=released.length?completedReleased+" of "+released.length+" released chapters completed · "+percent+"%":"No chapters have been released yet.";
 const progressFill=accountById("accountProgressFill");
 if(progressFill)progressFill.style.width=percent+"%";
 const progressTrack=accountById("accountProgressTrack");
 if(progressTrack)progressTrack.setAttribute("aria-valuenow",String(percent));
 const progressList=accountById("releasedChapterProgress");
 if(progressList){
  progressList.replaceChildren();
  if(!released.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="Released chapters will appear here.";progressList.appendChild(empty);}
  released.forEach(chapter=>{
   const card=activityCard(chapter.number+" — "+chapter.title,completedIds.has(chapter.id)?"COMPLETED":"NOT YET COMPLETED");
   const action=document.createElement("button");action.type="button";action.className="personal-remove-button";
   action.textContent=completedIds.has(chapter.id)?"UNMARK COMPLETE":"MARK COMPLETE";
   action.addEventListener("click",async()=>{
    action.disabled=true;
    const result=completedIds.has(chapter.id)
     ? await accountClient.from("chapter_completions").delete().eq("user_id",user.id).eq("chapter_id",chapter.id)
     : await accountClient.from("chapter_completions").upsert({user_id:user.id,chapter_id:chapter.id},{onConflict:"user_id,chapter_id",ignoreDuplicates:true});
    if(result.error){setAuthMessage("We couldn't update that chapter milestone. Please try again.");action.disabled=false;return;}
    await loadPersonalDashboard(user);
   });
   card.appendChild(action);progressList.appendChild(card);
  });
 }

  const reactionLabels={like:"👍 Like",love:"❤️ Love",shocked:"😮 Shocked",sad:"😢 Sad",excited:"⚡ Excited"};
  addActivity("reactionList",reactions,"You haven't reacted to any chapters yet.",item=>{
    const c=chapterInfo(item.chapter_id),card=activityCard(c?c.number+" — "+c.title:item.chapter_id,(reactionLabels[item.reaction]||item.reaction)+" · "+safeDate(item.updated_at));
    const remove=document.createElement("button");remove.type="button";remove.className="personal-remove-button";remove.textContent="REMOVE REACTION";
    remove.addEventListener("click",async()=>{
      if(remove.disabled)return;
      remove.disabled=true;
      remove.textContent="REMOVING…";
      setAuthMessage("Removing your reaction…");
      try{
        const {data:removed,error}=await accountClient.rpc("remove_own_chapter_reaction",{
          target_chapter_id:item.chapter_id
        });
        if(error)throw error;
        if(removed!==true){
          throw new Error("No matching saved reaction was removed. Refresh your statistics and try again.");
        }

        try {
          await loadPersonalDashboard(user);
          setAuthMessage("Your reaction has been removed.");
        } catch(refreshError) {
          console.error("Reaction removed, but statistics could not refresh:",refreshError);
          setAuthMessage("Your reaction was removed, but your statistics could not refresh. Please reload this page.");
        }
      }catch(error){
        console.error("Could not remove chapter reaction:",error);
        setAuthMessage(error && error.message && error.message.includes("remove_own_chapter_reaction")
          ? "The reaction-removal database update has not been installed yet. Please run the SQL migration supplied with this update in Supabase."
          : "We couldn't remove that reaction. Your other statistics are still safe. Please try again.");
        remove.disabled=false;
        remove.textContent="REMOVE REACTION";
      }
    });
    card.appendChild(remove);return card;
  });
  const breakdown=accountById("reactionBreakdown");breakdown.replaceChildren();
  Object.entries(reactionCounts).sort((a,b)=>b[1]-a[1]).forEach(([key,count])=>{const row=document.createElement("div");row.className="activity-item";const label=document.createElement("strong");label.textContent=(reactionLabels[key]||key)+" — "+count;const note=document.createElement("small");note.textContent="Across your chapter reactions";row.append(label,note);breakdown.appendChild(row);});
  if(!Object.keys(reactionCounts).length){const empty=document.createElement("div");empty.className="empty";empty.textContent="Your reaction breakdown will appear here once you react to chapters.";breakdown.appendChild(empty);}
 addActivity("commentList",comments,"You haven't submitted any comments yet.",item=>{const c=chapterInfo(item.chapter_id),status={approved:"APPROVED",pending:"AWAITING REVIEW",hidden:"HIDDEN"}[item.moderation_status]||item.moderation_status.toUpperCase();return activityCard(c?c.number+" — "+c.title:item.chapter_id,status+" · "+safeDate(item.created_at),item.body);});
 addActivity("quizAttemptList",quizAttempts,"You haven't completed any chapter challenges yet.",item=>{
  const c=chapterInfo(item.chapter_id);
  const card=activityCard(c?c.number+" — "+c.title:item.chapter_id,"SCORE: "+item.score+" / "+item.total_questions+" · "+safeDate(item.submitted_at),"Your submitted answers are saved as a locked attempt.");
  return card;
 });
 const labels={characters:"Characters",plot:"Plot and twists",worldbuilding:"Worldbuilding and lore",relationships:"Relationships",action:"Action and challenges",other:"Other"},container=accountById("preferenceList");container.replaceChildren();
 if(!preferences.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="You haven't saved any content preferences yet.";container.appendChild(empty);}
  preferences.forEach(item=>{
    const wrap=document.createElement("div");wrap.className="activity-item";
    const tag=document.createElement("strong");tag.textContent=labels[item.interest_id]||item.interest_id;wrap.appendChild(tag);
    if(item.other_detail){const detail=document.createElement("small");detail.textContent=item.other_detail;wrap.appendChild(detail);}
    const remove=document.createElement("button");remove.type="button";remove.className="personal-remove-button";remove.textContent="REMOVE SELECTION";
    remove.addEventListener("click",async()=>{const {error}=await accountClient.from("reader_content_interests").delete().eq("user_id",user.id).eq("interest_id",item.interest_id);if(error){setAuthMessage("We couldn't remove that preference. Please try again.");return;}await loadPersonalDashboard(user);});
    wrap.appendChild(remove);container.appendChild(wrap);
  });
}


async function loadCardCollection(user){
 const grid=accountById("cardCollectionGrid");
 const summary=accountById("cardCollectionSummary");
 const filters=accountById("cardCategoryFilters");
 const dialog=accountById("cardDetailDialog");
 if(!grid||!summary)return;
 grid.replaceChildren();
 if(filters)filters.replaceChildren();
 summary.textContent="LOADING YOUR COLLECTION...";
 const {data,error}=await accountClient.rpc("get_my_card_collection");
 if(error){
  const note=document.createElement("div");note.className="empty";
  note.textContent="Your card collection is temporarily unavailable. The Stage 3 database update may still need to be run.";
  grid.appendChild(note);summary.textContent="COLLECTION UNAVAILABLE";console.error("Could not load card collection:",error);return;
 }
 const cards=data||[];
 const totalCopies=cards.reduce((total,card)=>total+Number(card.copy_count||0),0);
 summary.textContent=totalCopies+" CARD "+(totalCopies===1?"COPY":"COPIES")+" · "+cards.length+" UNIQUE "+(cards.length===1?"CARD":"CARDS");
 if(!cards.length){
  const empty=document.createElement("div");empty.className="empty";
  empty.textContent="Your binder is empty for now. Earn your first collectible by completing an eligible Reading Room activity.";
  grid.appendChild(empty);return;
 }
 let selectedCategory="all";
 const categories=[...new Set(cards.map(card=>card.category_label||"Other"))];
 const renderCards=()=>{
  grid.replaceChildren();
  const visible=selectedCategory==="all"?cards:cards.filter(card=>(card.category_label||"Other")===selectedCategory);
  visible.forEach(card=>{
   const item=document.createElement("button");item.type="button";item.className="owned-card";
   item.setAttribute("aria-label","View "+card.card_name+", "+card.card_number);
   if(card.artwork_url){
    const image=document.createElement("img");image.className="owned-card-image";
    image.src=new URL(card.artwork_url,window.location.origin).href;
    image.alt=card.card_name+" collectible card";image.loading="lazy";
    image.onerror=()=>{image.hidden=true;};
    item.appendChild(image);
   }
   const number=document.createElement("p");number.className="owned-card-number";number.textContent=card.card_number||"COLLECTIBLE";
   const name=document.createElement("h3");name.textContent=card.card_name;
   const meta=document.createElement("p");meta.className="owned-card-meta";
   meta.textContent=[card.category_label,card.rarity].filter(Boolean).join(" · ");
   const count=document.createElement("span");count.className="owned-card-count";
   const copies=Number(card.copy_count||0);count.textContent=copies+" "+(copies===1?"COPY":"COPIES");
   item.append(number,name,meta,count);
   item.addEventListener("click",()=>openCardDetails(card));
   grid.appendChild(item);
  });
 };
 const renderFilters=()=>{
  if(!filters)return;
  filters.replaceChildren();
  const options=[{id:"all",label:"ALL CARDS"},...categories.map(category=>({id:category,label:category.toUpperCase()}))];
  options.forEach(option=>{
   const button=document.createElement("button");button.type="button";button.className="card-category-filter";
   button.textContent=option.label;button.setAttribute("aria-pressed",String(selectedCategory===option.id));
   button.addEventListener("click",()=>{selectedCategory=option.id;renderFilters();renderCards();});
   filters.appendChild(button);
  });
 };
 function openCardDetails(card){
  if(!dialog)return;
  const artwork=accountById("cardDetailArtwork");
  const number=accountById("cardDetailNumber");
  const name=accountById("cardDetailName");
  const meta=accountById("cardDetailMeta");
  const description=accountById("cardDetailDescription");
  const copies=accountById("cardDetailCopies");
  number.textContent=card.card_number||"COLLECTIBLE";
  name.textContent=card.card_name||"Collectible";
  meta.textContent=[card.category_label,card.rarity].filter(Boolean).join(" · ").toUpperCase();
  description.textContent=card.spoiler_safe_description||"More information about this collectible will be added to Explore Eden as its companion entry is released.";
  const copyCount=Number(card.copy_count||0);
  copies.textContent=copyCount+" "+(copyCount===1?"COPY":"COPIES")+" IN YOUR BINDER";
  if(card.artwork_url){
   artwork.src=new URL(card.artwork_url,window.location.origin).href;
   artwork.alt=card.card_name+" collectible card";
   artwork.hidden=false;
  }else{
   artwork.removeAttribute("src");artwork.alt="";artwork.hidden=true;
  }
  if(typeof dialog.showModal==="function")dialog.showModal();
 }
 const closeButton=accountById("closeCardDetail");
 if(closeButton&&dialog&&!closeButton.dataset.bound){
  closeButton.dataset.bound="true";
  closeButton.addEventListener("click",()=>dialog.close());
 }
 if(dialog&&!dialog.dataset.backdropBound){
  dialog.dataset.backdropBound="true";
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
 }
 renderFilters();
 renderCards();
}

async function loadReaderAchievements(){
 const grid=accountById("achievementGrid");
 const summary=accountById("achievementSummary");
 if(!grid||!summary)return;
 grid.replaceChildren();
 summary.textContent="CHECKING YOUR MILESTONES...";
 const {data,error}=await accountClient.rpc("get_my_achievements");
 if(error){
  const note=document.createElement("div");note.className="empty";
  note.textContent="Your achievements are temporarily unavailable. The Stage 5 database update may still need to be run.";
  grid.appendChild(note);summary.textContent="ACHIEVEMENTS UNAVAILABLE";
  console.error("Could not load reader achievements:",error);return;
 }
 const achievements=data||[];
 const unlocked=achievements.filter(item=>item.is_unlocked).length;
 summary.textContent=unlocked+" OF "+achievements.length+" ACHIEVEMENTS UNLOCKED";
 const wrap=document.createElement("div");wrap.className="achievement-grid";
 achievements.forEach(item=>{
  const card=document.createElement("article");
  card.className="achievement-item"+(item.is_unlocked?" is-unlocked":"");
  const top=document.createElement("div");top.className="achievement-topline";
  const title=document.createElement("strong");title.className="achievement-title";title.textContent=item.title;
  const status=document.createElement("span");status.className="achievement-status";status.textContent=item.is_unlocked?"UNLOCKED":"IN PROGRESS";
  top.append(title,status);
  const description=document.createElement("p");description.className="achievement-description";description.textContent=item.description;
  const track=document.createElement("div");track.className="achievement-progress";
  track.setAttribute("role","progressbar");track.setAttribute("aria-label",item.title+" progress");
  track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(item.target_progress));
  track.setAttribute("aria-valuenow",String(item.progress));
  const fill=document.createElement("div");fill.className="achievement-progress-fill";
  fill.style.width=Math.min(100,Math.round(Number(item.progress)/Math.max(1,Number(item.target_progress))*100))+"%";
  track.appendChild(fill);
  const label=document.createElement("small");label.className="achievement-progress-label";
  label.textContent=item.is_unlocked
   ?"MILESTONE ACHIEVED"+(item.unlocked_at?" · "+safeDate(item.unlocked_at):"")
   :Math.min(Number(item.progress),Number(item.target_progress))+" / "+item.target_progress+" COMPLETE";
  card.append(top,description,track,label);wrap.appendChild(card);
 });
 grid.appendChild(wrap);
}


function getDismissedTradeIds(userId){
 try{return new Set(JSON.parse(localStorage.getItem("edenDismissedTrades:"+userId)||"[]"));}
 catch(_){return new Set();}
}
function saveDismissedTradeIds(userId,ids){
 try{localStorage.setItem("edenDismissedTrades:"+userId,JSON.stringify([...ids]));}
 catch(error){console.warn("Could not save dismissed trade offers:",error);}
}

async function loadTradingPost(){
 const status=accountById("tradeStatus"),directory=accountById("publicCollectionDirectory"),offers=accountById("myTradeOffers"),toggle=accountById("publicCollectionToggle");
 if(!status||!directory||!offers||!toggle)return;
 status.textContent="Loading Trading Post...";
 const [visibilityResult,copiesResult,directoryResult,tradesResult]=await Promise.all([
  accountClient.rpc("get_my_card_collection_visibility"),
  accountClient.rpc("get_my_tradeable_card_copies"),
  accountClient.rpc("get_public_card_collections"),
  accountClient.rpc("get_my_card_trades")
 ]);
 const failed=[visibilityResult,copiesResult,directoryResult,tradesResult].find(result=>result.error);
 if(failed){console.error("Could not load Trading Post:",failed.error);status.textContent="The Trading Post could not load. Please check that the Stage 6 database update completed successfully.";return;}
 toggle.checked=visibilityResult.data===true;
 const myCopies=copiesResult.data||[];
 const readers=directoryResult.data||[];
 const myTrades=tradesResult.data||[];
 const {data:userResult}=await accountClient.auth.getUser();
 const currentUserId=userResult?.user?.id;
 const dismissedTradeIds=currentUserId?getDismissedTradeIds(currentUserId):new Set();
 const now=Date.now();
 const visibleTrades=myTrades.filter(trade=>{
  if(trade.status==="pending")return true;
  if(dismissedTradeIds.has(trade.offer_id))return false;
  const resolvedAt=trade.responded_at?new Date(trade.responded_at).getTime():new Date(trade.created_at).getTime();
  return !Number.isFinite(resolvedAt)||now-resolvedAt<24*60*60*1000;
 });
 status.textContent="Your binder is "+(toggle.checked?"PUBLIC":"PRIVATE")+" · "+myCopies.length+" card copies currently available to offer.";
 if(!toggle.dataset.bound){
  toggle.dataset.bound="true";
  toggle.addEventListener("change",async()=>{
   toggle.disabled=true;
   const {data,error}=await accountClient.rpc("set_my_card_collection_visibility",{make_public:toggle.checked});
   if(error){console.error(error);toggle.checked=!toggle.checked;status.textContent="We couldn't update your collection visibility. Please try again.";}
   else status.textContent=data?"Your binder is now public. Other signed-in readers can browse it and make offers.":"Your binder is private. Other readers can no longer browse it.";
   toggle.disabled=false;
   await loadTradingPost();
  });
 }
 directory.replaceChildren();
 if(!readers.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="No readers have made their collections public yet. You can make your own binder public using the setting above.";directory.appendChild(empty);}
 for(const reader of readers){
  const article=document.createElement("article");article.className="trade-reader";
  const heading=document.createElement("div");heading.className="trade-reader-heading";
  const identity=document.createElement("div");identity.className="trade-reader-identity";
  const avatar=reader.avatar_url?document.createElement("img"):document.createElement("span");
  avatar.className="trade-reader-avatar";
  if(reader.avatar_url){avatar.src=reader.avatar_url;avatar.alt="";avatar.loading="lazy";}
  else{avatar.classList.add("trade-reader-avatar-fallback");avatar.textContent=(reader.display_name||"R").trim().charAt(0).toUpperCase();}
  const name=document.createElement("strong");name.textContent=reader.display_name||"Reader";
  identity.append(avatar,name);
  const count=document.createElement("span");count.className="trade-reader-count";count.textContent=Number(reader.unique_cards||0)+" UNIQUE CARDS · "+Number(reader.total_copies||0)+" COPIES";
  heading.append(identity,count);article.appendChild(heading);
  const cardsWrap=document.createElement("div");cardsWrap.className="trade-card-options";
  const view=document.createElement("button");view.type="button";view.className="trade-action secondary";view.textContent="VIEW COLLECTION";
  const cardHolder=document.createElement("div");cardHolder.hidden=true;
  view.addEventListener("click",async()=>{
   if(!cardHolder.hidden){cardHolder.hidden=true;view.textContent="VIEW COLLECTION";return;}
   view.disabled=true;view.textContent="LOADING...";
   const {data,error}=await accountClient.rpc("get_public_card_collection",{target_reader_id:reader.reader_id});
   view.disabled=false;
   if(error){console.error(error);view.textContent="TRY AGAIN";status.textContent="We couldn't open that public binder.";return;}
   cardHolder.replaceChildren();
   cardsWrap.replaceChildren();
   if(!data?.length){const empty=document.createElement("p");empty.className="empty";empty.textContent="This reader's public binder is currently empty.";cardHolder.appendChild(empty);}
   (data||[]).forEach(card=>{
    const option=document.createElement("div");option.className="trade-card-option";
    const title=document.createElement("strong");title.textContent=(card.card_number||"CARD")+" · "+card.card_name;
    const meta=document.createElement("small");meta.textContent=[card.category_label,card.rarity,Number(card.copy_count||0)+" owned"].filter(Boolean).join(" · ");
    option.append(title,meta);
    if(myCopies.length){
     const select=document.createElement("select");select.setAttribute("aria-label","Choose a card to offer for "+card.card_name);
     const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Choose one of your cards to offer";select.appendChild(placeholder);
     myCopies.forEach(copy=>{const opt=document.createElement("option");opt.value=copy.copy_id;opt.textContent=copy.card_number+" · "+copy.card_name;select.appendChild(opt);});
     const send=document.createElement("button");send.type="button";send.textContent="OFFER THIS CARD";send.disabled=true;
     select.addEventListener("change",()=>{send.disabled=!select.value;});
     send.addEventListener("click",async()=>{
      send.disabled=true;send.textContent="SENDING...";
      const {error:offerError}=await accountClient.rpc("create_card_trade_offer",{target_recipient_id:reader.reader_id,offered_copy:select.value,requested_card:card.card_id});
      if(offerError){console.error(offerError);status.textContent=offerError.message||"We couldn't send that offer.";send.disabled=false;send.textContent="OFFER THIS CARD";return;}
      status.textContent="Your trade offer has been sent to "+(reader.display_name||"the reader")+".";
      await loadTradingPost();
     });
     option.append(select,send);
    }else{
     const note=document.createElement("small");note.textContent="You don't currently have an available card copy to offer.";option.appendChild(note);
    }
    cardsWrap.appendChild(option);
   });
   cardHolder.appendChild(cardsWrap);cardHolder.hidden=false;view.textContent="HIDE COLLECTION";
  });
  article.append(view,cardHolder);directory.appendChild(article);
 }
 offers.replaceChildren();
 const historyNote=document.createElement("p");historyNote.className="trade-history-note";
 historyNote.textContent="Completed offers disappear automatically after 24 hours. You can also dismiss them sooner.";
 offers.appendChild(historyNote);
 if(!visibleTrades.length){const empty=document.createElement("div");empty.className="empty";empty.textContent=myTrades.length?"No active or recent trade offers. Completed offers are hidden after 24 hours or when dismissed.":"You don't have any trade offers yet. Offers you send or receive will appear here.";offers.appendChild(empty);}
 visibleTrades.forEach(trade=>{
  const article=document.createElement("article");article.className="trade-offer";
  const role=trade.trade_role==="incoming"?"OFFER RECEIVED FROM ":"OFFER SENT TO ";
  const headingRow=document.createElement("div");headingRow.className="trade-offer-heading";
  const avatar=trade.other_avatar_url?document.createElement("img"):document.createElement("span");
  avatar.className="trade-reader-avatar";
  if(trade.other_avatar_url){avatar.src=trade.other_avatar_url;avatar.alt="";avatar.loading="lazy";}
  else{avatar.classList.add("trade-reader-avatar-fallback");avatar.textContent=(trade.other_display_name||"R").trim().charAt(0).toUpperCase();}
  const heading=document.createElement("strong");heading.textContent=role+(trade.other_display_name||"Reader");
  headingRow.append(avatar,heading);
  const detail=document.createElement("p");detail.className="muted";detail.textContent="You offer: "+trade.offered_card_number+" · "+trade.offered_card_name+"  |  You request: "+trade.requested_card_number+" · "+trade.requested_card_name;
  const state=document.createElement("p");state.className="trade-status";state.textContent=String(trade.status||"").toUpperCase()+" · "+safeDate(trade.created_at);
  article.append(headingRow,detail,state);
  if(trade.status==="pending"){
   const actions=document.createElement("div");actions.className="trade-offer-actions";
   const action=(label,accept,secondary,kind)=>{const button=document.createElement("button");button.type="button";button.className="trade-action"+(secondary?" secondary":"");button.textContent=label;button.addEventListener("click",async()=>{button.disabled=true;const result=kind==="cancel"?await accountClient.rpc("cancel_card_trade_offer",{target_offer_id:trade.offer_id}):await accountClient.rpc("respond_to_card_trade",{target_offer_id:trade.offer_id,accept_offer:accept});if(result.error||result.data===false){console.error(result.error);status.textContent=result.error?.message||"We couldn't update this trade.";button.disabled=false;return;}status.textContent=accept?"Trade accepted! Both card copies have been transferred.":"Trade updated.";await loadTradingPost();});actions.appendChild(button);};
   if(trade.trade_role==="incoming"){action("ACCEPT TRADE",true,false);action("DECLINE",false,true);}
   else action("CANCEL OFFER",false,true,"cancel");
   article.appendChild(actions);
  }else{
   const dismiss=document.createElement("button");dismiss.type="button";dismiss.className="trade-action secondary trade-dismiss";
   dismiss.textContent="DISMISS OFFER";
   dismiss.addEventListener("click",()=>{
    dismissedTradeIds.add(trade.offer_id);
    if(currentUserId)saveDismissedTradeIds(currentUserId,dismissedTradeIds);
    article.remove();
    if(!offers.querySelector(".trade-offer")){const empty=document.createElement("div");empty.className="empty";empty.textContent="No active or recent trade offers. Completed offers are hidden after 24 hours or when dismissed.";offers.appendChild(empty);}
   });
   article.appendChild(dismiss);
  }
  offers.appendChild(article);
 });
}

let avatarCropImage=null,avatarCropObjectUrl=null,avatarCropCenterX=0,avatarCropCenterY=0,avatarCropZoom=1,avatarCropPointer=null;
function renderAvatarCrop(){
 const canvas=accountById("avatarCropCanvas"),context=canvas?.getContext("2d");
 if(!canvas||!context||!avatarCropImage)return;
 const base=Math.min(avatarCropImage.naturalWidth,avatarCropImage.naturalHeight);
 const cropSize=base/avatarCropZoom,half=cropSize/2;
 avatarCropCenterX=Math.max(half,Math.min(avatarCropImage.naturalWidth-half,avatarCropCenterX));
 avatarCropCenterY=Math.max(half,Math.min(avatarCropImage.naturalHeight-half,avatarCropCenterY));
 context.clearRect(0,0,canvas.width,canvas.height);
 context.fillStyle="#0d1726";context.fillRect(0,0,canvas.width,canvas.height);
 context.drawImage(avatarCropImage,avatarCropCenterX-half,avatarCropCenterY-half,cropSize,cropSize,0,0,canvas.width,canvas.height);
}
function openAvatarCrop(){
 const input=accountById("accountAvatarInput"),file=input?.files?.[0],message=accountById("avatarUploadMessage");
 if(!file){if(message)message.textContent="Choose an image first.";return;}
 if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){message.textContent="Please choose a JPG, PNG, WebP or GIF image.";input.value="";return;}
 if(file.size>2*1024*1024){message.textContent="That image is larger than 2 MB. Please choose a smaller file.";input.value="";return;}
 if(avatarCropObjectUrl)URL.revokeObjectURL(avatarCropObjectUrl);
 avatarCropObjectUrl=URL.createObjectURL(file);
 avatarCropImage=new Image();
 avatarCropImage.onload=()=>{
  avatarCropCenterX=avatarCropImage.naturalWidth/2;avatarCropCenterY=avatarCropImage.naturalHeight/2;avatarCropZoom=1;
  accountById("avatarCropZoom").value="1";renderAvatarCrop();
  const dialog=accountById("avatarCropDialog");if(!dialog.open)dialog.showModal();
 };
 avatarCropImage.onerror=()=>{message.textContent="That image could not be opened. Please choose another one.";};
 avatarCropImage.src=avatarCropObjectUrl;
}
async function saveAvatarCrop(){
 const button=accountById("saveAvatarCrop"),message=accountById("avatarCropMessage"),canvas=accountById("avatarCropCanvas");
 if(!canvas||!avatarCropImage)return;
 button.disabled=true;message.textContent="Preparing your profile picture...";
 try{
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("The image could not be prepared.")),"image/jpeg",0.92));
  await uploadProfilePicture(blob);
  accountById("avatarCropDialog").close();
 }catch(error){console.error("Could not save cropped profile picture:",error);message.textContent=error.message||"We could not prepare that image. Please try again.";}
 finally{button.disabled=false;}
}
async function uploadProfilePicture(blob){
 const button=accountById("uploadAvatarButton"),message=accountById("avatarUploadMessage");
 const result=await accountClient.auth.getUser(),user=result.data.user;
 if(!user){message.textContent="Please sign in again before uploading.";throw new Error("Please sign in again before uploading.");}
 button.disabled=true;message.textContent="Uploading your profile picture...";
 try{
  const uploaded=await accountClient.storage.from("reader-avatars").upload(user.id+"/avatar.jpg",blob,{upsert:true,contentType:"image/jpeg",cacheControl:"3600"});
  if(uploaded.error)throw uploaded.error;
  const urlResult=accountClient.storage.from("reader-avatars").getPublicUrl(user.id+"/avatar.jpg");
  const publicUrl=urlResult.data.publicUrl+"?v="+Date.now();
  const updated=await accountClient.from("reader_profiles").update({avatar_url:publicUrl}).eq("user_id",user.id);
  if(updated.error)throw updated.error;
  const preview=accountById("accountAvatarPreview");preview.src=publicUrl;preview.hidden=false;
  accountById("accountAvatarInput").value="";
  message.textContent="Your profile picture has been updated.";
 }catch(error){console.error("Profile picture upload failed:",error);message.textContent=error.message||"We could not upload that picture. Please try again.";throw error;}
 finally{button.disabled=false;}
}

async function loadFoundingReaderSettings(){
 const eligibility=accountById("foundingReaderEligibility"),controls=accountById("foundingReaderPrivacyControls"),status=accountById("foundingReaderListingStatus"),show=accountById("foundingReaderOptIn"),hide=accountById("foundingReaderOptOut");
 if(!eligibility||!controls)return;
 try{
  const {data,error}=await accountClient.rpc("get_my_founding_reader_status");if(error)throw error;
  const row=Array.isArray(data)?data[0]:data;
  if(!row?.is_eligible){eligibility.textContent="Your account does not currently have Founding Reader status. Readers who receive Early Access before 1 January 2027 qualify automatically.";controls.hidden=true;return;}
  eligibility.textContent="Your Founding Reader status is permanent.";controls.hidden=false;
  const listed=!!row.is_public;
  status.textContent=listed?"Your name is currently visible on the public acknowledgements page. You can hide it whenever you wish.":"Your name is private and does not appear on the public acknowledgements page. You can choose to be listed at any time.";
  show.disabled=listed;hide.disabled=!listed;show.setAttribute("aria-pressed",String(listed));hide.setAttribute("aria-pressed",String(!listed));
 }catch(error){console.error("Could not load Founding Reader settings:",error);eligibility.textContent="Your Founding Reader settings are temporarily unavailable. Please try again shortly.";controls.hidden=true;}
}
async function setFoundingReaderListing(isPublic){
 const show=accountById("foundingReaderOptIn"),hide=accountById("foundingReaderOptOut"),status=accountById("foundingReaderListingStatus");
 show.disabled=true;hide.disabled=true;status.textContent="Updating your acknowledgement preference…";
 try{const {error}=await accountClient.rpc("set_my_founding_reader_public_listing",{show_publicly:isPublic});if(error)throw error;await loadFoundingReaderSettings();}
 catch(error){console.error("Could not update Founding Reader preference:",error);status.textContent=error.message||"We couldn't update your preference. Please try again.";show.disabled=false;hide.disabled=false;}
}

async function loadAccessCodeAdmin(){
 const panel=accountById("accessCodeAdminPanel");
 if(!panel)return;
 panel.hidden=true;
 try{
  const {data,error}=await accountClient.rpc("is_reader_moderator");
  if(error)throw error;
  if(data===true){panel.hidden=false;await loadAccessCodeCampaigns();}
 }catch(error){console.warn("Access-code administration is unavailable:",error);}
}
async function loadAccessCodeCampaigns(){
 const host=accountById("accessCodeCampaignList");if(!host)return;
 host.replaceChildren();
 const {data,error}=await accountClient.rpc("get_moderator_access_code_campaigns");
 if(error){const p=document.createElement("p");p.className="muted";p.textContent="Access-code history could not be loaded: "+error.message;host.append(p);return;}
 const campaigns=Array.isArray(data)?data:[];
 if(!campaigns.length){const p=document.createElement("p");p.className="muted";p.textContent="No access-code campaigns have been created yet.";host.append(p);return;}
 campaigns.forEach(campaign=>{
  const card=document.createElement("article");card.className="access-grant-card access-code-campaign";
  const heading=document.createElement("strong");heading.textContent=campaign.label||"Untitled campaign";card.append(heading);
  const meta=document.createElement("p");meta.className="muted";
  const expired=campaign.expiresAt&&new Date(campaign.expiresAt)<=new Date();
  meta.textContent="Code prefix: "+(campaign.prefix||"—")+" · "+(campaign.active?"ACTIVE":"DISABLED")+(expired?" · EXPIRED":"")+" · "+campaign.redemptionCount+" redeemed"+(campaign.maxRedemptions?" / "+campaign.maxRedemptions+" max":" · unlimited uses");
  card.append(meta);
  const permissions=document.createElement("p");permissions.className="muted";permissions.textContent="Permissions: "+(campaign.accessKeys||[]).join(", ");card.append(permissions);
  const created=document.createElement("p");created.className="muted";created.textContent="Created "+(campaign.createdAt?new Date(campaign.createdAt).toLocaleString():"");card.append(created);
  const redeems=Array.isArray(campaign.redemptions)?campaign.redemptions:[];
  if(redeems.length){const details=document.createElement("details");const summary=document.createElement("summary");summary.textContent="REDEMPTION HISTORY ("+redeems.length+")";details.append(summary);const list=document.createElement("ul");redeems.forEach(r=>{const li=document.createElement("li");li.textContent=(r.email||"Reader account")+" · "+(r.redeemedAt?new Date(r.redeemedAt).toLocaleString():"");list.append(li);});details.append(list);card.append(details);}
  const actions=document.createElement("div");actions.className="access-code-actions";
  if(campaign.active){
   const disable=document.createElement("button");disable.type="button";disable.className="secondary";disable.textContent="DISABLE CODE";
   disable.addEventListener("click",async()=>{
    if(!confirm("Disable this code? Nobody new will be able to redeem it. Readers who already redeemed it will keep their existing permissions."))return;
    disable.disabled=true;
    try{const {error}=await accountClient.rpc("update_moderator_access_code_campaign",{p_campaign_id:campaign.id,p_label:campaign.label,p_expires_at:campaign.expiresAt,p_max_redemptions:campaign.maxRedemptions,p_eligibility_rules:campaign.eligibility||{},p_is_active:false});if(error)throw error;await loadAccessCodeCampaigns();}
    catch(err){disable.disabled=false;alert(err.message||"Could not disable this code.");}
   });actions.append(disable);
  }
  if(Number(campaign.redemptionCount||0)===0){
   const remove=document.createElement("button");remove.type="button";remove.className="secondary danger";remove.textContent="DELETE UNUSED CODE";
   remove.addEventListener("click",async()=>{
    if(!confirm("Permanently delete this unused access code campaign? This cannot be undone."))return;
    remove.disabled=true;remove.textContent="DELETING…";
    try{const {data:result,error}=await accountClient.rpc("delete_unused_access_code_campaign",{p_campaign_id:campaign.id});if(error)throw error;if(!result?.success)throw new Error(result?.message||"The code could not be deleted.");await loadAccessCodeCampaigns();}
    catch(err){remove.disabled=false;remove.textContent="DELETE UNUSED CODE";alert(err.message||"Could not delete this code.");}
   });actions.append(remove);
  }else{
   const note=document.createElement("small");note.className="muted";note.textContent="Permanent history retained · redeemed reader access is not removed by deleting or disabling the code.";actions.append(note);
  }
  card.append(actions);host.append(card);
 });
}
async function createReaderAccessCode(){
 const button=accountById("createAccessCodeButton");
 const message=accountById("createAccessCodeMessage");
 const output=accountById("createdAccessCode");
 const label=accountById("accessCampaignLabel").value.trim();
 const keys=accountById("accessCampaignKeys").value.split(",").map(value=>value.trim()).filter(Boolean);
 const customCode=accountById("accessCampaignCustomCode").value.trim();
 const expiryValue=accountById("accessCampaignExpiry").value;
 const limitValue=accountById("accessCampaignLimit").value.trim();
 if(!label||!keys.length){message.textContent="Enter a campaign name and at least one access permission.";return;}
 if(customCode&&!/^[A-Za-z0-9]{6,40}$/.test(customCode)){message.textContent="Custom codes must be 6–40 letters or numbers, with no spaces or symbols.";return;}
 const expiry=expiryValue?new Date(expiryValue):null;
 if(expiryValue&&Number.isNaN(expiry.getTime())){message.textContent="Please choose a valid expiry date.";return;}
 const limit=limitValue?Number.parseInt(limitValue,10):null;
 if(limitValue&&(!Number.isInteger(limit)||limit<1)){message.textContent="The redemption limit must be a whole number greater than zero.";return;}
 button.disabled=true;button.textContent="CREATING CODE…";message.textContent="Creating your access code…";output.hidden=true;
 try{
  const {data,error}=await accountClient.rpc("create_access_code",{
   campaign_label:label,
   granted_access_keys:keys,
   code_expires_at:expiry?expiry.toISOString():null,
   redemption_limit:limit,
   custom_code:customCode||null,
   eligibility_rules:{}
  });
  if(error)throw error;
  output.textContent=data;
  output.hidden=false;
  message.textContent="Code created. Copy and save it now — the full code is shown only once.";
  accountById("accessCampaignCustomCode").value="";
 }catch(error){
  console.error("Could not create access code:",error);
  const detail=[error.message,error.details,error.hint].filter(Boolean).join(" — ");
  message.textContent=detail
   ? "Supabase error: "+detail
   : "We couldn't create that code. Please check the browser console for the Supabase error.";
 }finally{button.disabled=false;button.textContent="CREATE ACCESS CODE";}
}
async function loadMyAccessGrants(){
 const list=accountById("readerAccessGrantList");
 const status=accountById("accessCodeMessage");
 if(!list)return;
 list.replaceChildren();
 if(status)status.textContent="";
 const {data,error}=await accountClient.rpc("get_my_access_grants");
 if(error){
  const note=document.createElement("div");note.className="access-grant-empty";note.textContent="Your access permissions are temporarily unavailable. Please try again shortly.";
  list.appendChild(note);return;
 }
 const grants=Array.isArray(data)?data:[];
 const uniqueGrants=[...new Map(grants.filter(grant=>grant?.access_key).map(grant=>[String(grant.access_key).trim().toLowerCase(),grant])).values()];
 if(!uniqueGrants.length){
  const note=document.createElement("div");note.className="access-grant-empty";note.textContent="You haven't unlocked any special access yet. Enter an access code above when you receive one.";
  list.appendChild(note);return;
 }
 uniqueGrants.forEach(grant=>{
  const key=String(grant.access_key).trim().toLowerCase();
  const card=document.createElement("div");card.className="access-grant-card";
  const title=document.createElement("strong");title.textContent=key.replace(/[_:-]+/g," ").toUpperCase();
  card.appendChild(title);
  if(key==="early_access"){
   const link=document.createElement("a");link.href="../../early-access/";link.textContent="OPEN EARLY ACCESS →";card.appendChild(link);
  }
  list.appendChild(card);
 });
 if(status)status.textContent="Your unlocked permissions are saved to your account.";
}
async function redeemReaderAccessCode(){
 const input=accountById("accessCodeInput");
 const button=accountById("redeemAccessCodeButton");
 const message=accountById("accessCodeMessage");
 const code=input?.value.trim();
 if(!code){if(message)message.textContent="Enter an access code first.";return;}
 if(button){button.disabled=true;button.textContent="CHECKING CODE…";}
 if(message)message.textContent="Checking your access code…";
 try{
  const {data,error}=await accountClient.rpc("redeem_access_code",{input_code:code});
  if(error)throw error;
  if(!data?.success){
   if(message)message.textContent=data?.message||"That code could not be redeemed.";
   return;
  }
  input.value="";
  if(message)message.textContent=data.message||"Your access has been updated.";
  await loadMyAccessGrants();
 }catch(error){
  console.error("Access-code redemption failed:",error);
  if(message)message.textContent=error.message?.includes("redeem_access_code")
   ?"The Stage 1 access-code database update has not been installed yet. Please run its SQL file in Supabase."
   :"We couldn't redeem that code. Please try again.";
 }finally{
  if(button){button.disabled=false;button.textContent="REDEEM ACCESS CODE";}
 }
}
async function loadMyWritingStudioInvitations(){
 const list=accountById("myWritingStudioInvitations");if(!list)return;
 list.replaceChildren();
 const {data,error}=await accountClient.rpc("list_my_writing_studio_invitations");
 if(error){const p=document.createElement("p");p.className="muted";p.textContent="Your Writing Studio invitations could not be loaded. Please try again shortly.";list.append(p);console.warn("Could not load Writing Studio invitations:",error);return;}
 const invitations=Array.isArray(data)?data:[];
 if(!invitations.length){const p=document.createElement("p");p.className="muted";p.textContent="No Writing Studio invitations have been added to this account.";list.append(p);return;}
 invitations.forEach(invite=>{
  const card=document.createElement("div");card.className="access-grant-card";
  const title=document.createElement("strong");title.textContent=invite.document_title||invite.project_title||"Writing Studio invitation";card.append(title);
  const detail=document.createElement("p");detail.className="muted";
  detail.textContent=(invite.document_title?"Document invitation · ":"Project invitation · ")+(invite.access_role==="editor"?"Editor access":"Reviewer access");
  card.append(detail);
  const status=document.createElement("p");status.className="muted";
  const active=invite.is_active===true;
  status.textContent=active?"ACTIVE · Access available": "REVOKED · Access removed";
  card.append(status);
  if(!active){
   const dismiss=document.createElement("button");dismiss.type="button";dismiss.className="secondary";dismiss.textContent="DISMISS";
   dismiss.addEventListener("click",async()=>{
    dismiss.disabled=true;dismiss.textContent="DISMISSING…";
    try{
     const {data:result,error:dismissError}=await accountClient.rpc("dismiss_revoked_writing_studio_invitation",{p_membership_id:invite.membership_id});
     if(dismissError)throw dismissError;
     if(!result?.success)throw new Error(result?.message||"This invitation could not be dismissed.");
     await loadMyWritingStudioInvitations();
    }catch(err){dismiss.disabled=false;dismiss.textContent="DISMISS";status.textContent=err.message||"Unable to dismiss this invitation.";}
   });
   card.append(dismiss);
  }
  list.append(card);
 });
}
async function redeemWritingStudioInvitation(){
 const input=accountById("writingStudioInviteCode");
 const button=accountById("redeemWritingStudioInviteButton");
 const message=accountById("writingStudioInviteMessage");
 const code=input?.value.trim();
 if(!code){if(message)message.textContent="Enter your invitation code first.";return;}
 if(button){button.disabled=true;button.textContent="CHECKING INVITATION…";}
 if(message)message.textContent="Checking your private Writing Studio invitation…";
 try{
  const {data,error}=await accountClient.rpc("redeem_writing_studio_invite",{p_code:code});
  if(error)throw error;
  if(!data?.success){if(message)message.textContent=data?.message||"That invitation could not be redeemed.";return;}
  if(input)input.value="";
  if(message)message.textContent=data.message||"Invitation accepted. Your account now has access to the invited Writing Studio content.";
  await loadMyAccessGrants();
  await loadMyWritingStudioInvitations();
  const {data:sessionData}=await accountClient.auth.getSession();
  if(sessionData?.session?.user)await window.updateOrlongModeratorLink?.(sessionData.session.user,accountClient);
 }catch(error){
  console.error("Writing Studio invitation redemption failed:",error);
  if(message)message.textContent=error.message||"We couldn't redeem that invitation. Please check the code and try again.";
 }finally{
  if(button){button.disabled=false;button.textContent="REDEEM STUDIO INVITATION";}
 }
}
async function showSession(session){
 window.updateOrlongAccountLabel?.(session?.user||null);
 const signedIn=Boolean(session?.user);accountById("authPanel").hidden=signedIn;accountById("dashboard").hidden=!signedIn;
 const userId=signedIn?session.user.id:null;
 if(userId===lastDashboardUserId){
  if(signedIn){
   await Promise.all([loadMyAccessGrants(),loadMyWritingStudioInvitations(),loadAccessCodeAdmin(),loadFoundingReaderSettings()]);
  }
  return;
 }
 if(!userId&&lastDashboardUserId){try{sessionStorage.removeItem("edenDashboard:"+lastDashboardUserId);}catch(_){}}
 lastDashboardUserId=userId;
 if(signedIn){
  const name=session.user.user_metadata?.display_name;
  if(name)accountById("profileName").textContent=String(name).toUpperCase();
  let cached=null;
  try{cached=JSON.parse(sessionStorage.getItem("edenDashboard:"+userId)||"null");}catch(_){}
  if(cached){
   await loadPersonalDashboard(session.user,cached);
   loadPersonalDashboard(session.user,null,true);
  }else{
   await loadPersonalDashboard(session.user);
  }
  await Promise.all([loadCardCollection(session.user),loadReaderAchievements(),loadTradingPost(),loadMyAccessGrants(),loadMyWritingStudioInvitations(),loadAccessCodeAdmin(),loadFoundingReaderSettings()]);
 }
}
function friendlyAuthError(error,mode){
 const message=String(error?.message||""),code=String(error?.code||"");
 const combined=message+" "+code;
 if(/invalid login credentials|invalid_credentials/i.test(combined))return "That email and password combination wasn't recognised. If this is an existing account, choose Forgot your password? to set a new password. Your account and reading progress are safe.";
 if(/email not confirmed|email_not_confirmed/i.test(combined))return "Your email still needs confirming. Use the confirmation email option below. You can request a fresh email without creating another account.";
 if(/already registered|user already exists|email_exists/i.test(combined))return "This email already has an account. We've switched you to sign-in. Use Forgot your password? if you don't remember its password, or send a fresh confirmation email if it is not verified.";
 if(/password.*(least|characters|short)/i.test(message))return "Your password needs at least 8 characters.";
 if(/invalid email/i.test(message))return "Please enter a valid email address.";
 if(/rate limit|too many requests|over_email_send_rate_limit/i.test(combined))return "The email service is temporarily limiting requests. Wait a few minutes before trying again; repeated attempts can extend the limit.";
 if(/error sending confirmation email|smtp|email provider|sending.*email/i.test(combined))return "The account service could not send its email. Your account may not have been created. Check the SMTP settings and Resend email logs before trying again.";
 if(/network|fetch failed|failed to fetch/i.test(message))return "We couldn't reach the account service. Check your internet connection and try again.";
 const detail=message?(" Details: "+message.slice(0,180)):"";
 return (mode==="signup"?"We couldn't create your account.":"We couldn't complete sign-in.")+detail+" If this continues, send the displayed details to the site moderator.";
}
async function sendPasswordReset(){
 const email=accountById("email").value.trim().toLowerCase();
 if(!email||!accountById("email").checkValidity()){accountById("email").reportValidity();setAuthMessage("Enter your account email address first, then choose Forgot your password.");return;}
 const button=accountById("forgotPasswordButton");button.disabled=true;button.textContent="SENDING RESET EMAIL…";
 try{
  const {error}=await accountClient.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
  if(error)throw error;
  accountById("authMessage").dataset.state="success";
  setAuthMessage("If an account exists for "+email+", a password-reset link has been sent. Check your inbox and spam folder, open the link on this device, then choose a new password here.");
 }catch(error){console.error("Reader password reset request:",error);accountById("authMessage").dataset.state="error";setAuthMessage(friendlyAuthError(error,"signin"));}
 finally{button.disabled=false;button.textContent="FORGOT YOUR PASSWORD?";}
}
async function resendConfirmationEmail(){
 const email=accountById("email").value.trim().toLowerCase();
 if(!email||!accountById("email").checkValidity()){accountById("email").reportValidity();setAuthMessage("Enter the email address you used to create your account, then choose Resend confirmation email.");return;}
 const button=accountById("resendConfirmationButton");button.disabled=true;button.textContent="SENDING CONFIRMATION…";
 try{
  const {data,error}=await accountClient.auth.resend({type:"signup",email,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)throw error;
  accountById("authMessage").dataset.state="success";
  setAuthMessage("A new confirmation request has been sent for "+email+". Check Inbox, Spam, Junk and Promotions. Use only the newest confirmation email; older links may have expired. If no email arrives within a few minutes, the Supabase email sender needs attention.");
 }catch(error){
  console.error("Reader confirmation resend:",error);
  accountById("authMessage").dataset.state="error";
  const message=String(error?.message||"");
  if(/rate limit|too many requests/i.test(message))setAuthMessage("Supabase is temporarily limiting confirmation emails. Wait before trying again. Repeated requests can extend the delay.");
  else setAuthMessage(friendlyAuthError(error,"signup"));
 }finally{button.disabled=false;button.textContent="SEND / RESEND CONFIRMATION EMAIL";}
}
async function submitAccount(event){
 event.preventDefault();
 const email=accountById("email").value.trim().toLowerCase(),password=accountById("password").value,button=accountById("authSubmit");
 if(accountMode!=="recovery"&&(!email||!accountById("email").checkValidity())){accountById("email").reportValidity();return;}
 if(!password){accountById("password").focus();setAuthMessage("Please enter a password to continue.");return;}
 if((accountMode==="signup"||accountMode==="recovery")&&password.length<8){accountById("password").focus();setAuthMessage("Choose a password with at least 8 characters.");return;}
 const submittingMode=accountMode;button.disabled=true;button.textContent=submittingMode==="signup"?"CREATING YOUR ACCOUNT…":submittingMode==="recovery"?"SAVING YOUR NEW PASSWORD…":"SIGNING YOU IN…";accountById("authMessage").dataset.state="";
 try{
  if(submittingMode==="recovery"){
   const {error}=await accountClient.auth.updateUser({password});if(error)throw error;
   accountById("authMessage").dataset.state="success";setAuthMessage("Your password has been updated. You're now signed in.");
   const {data}=await accountClient.auth.getSession();await showSession(data.session);return;
  }
  if(submittingMode==="signin"){
   const {data,error}=await accountClient.auth.signInWithPassword({email,password});if(error)throw error;
   accountById("authStepTwo").classList.add("active");await showSession(data.session);return;
  }
  const displayName=accountById("displayName").value.trim()||"Reader";
  const {data,error}=await accountClient.auth.signUp({email,password,options:{data:{display_name:displayName},emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)throw error;
  if(data.session){accountById("authMessage").dataset.state="success";accountById("authStepTwo").classList.add("active");await showSession(data.session);}
  else if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0){
   setMode("signin");accountById("authMessage").dataset.state="success";setAuthMessage("An account with this email already exists. Sign in with your existing password, or use “Forgot your password?” to reset it.");accountById("email").value=email;
  }else{
   setMode("signin");accountById("authMessage").dataset.state="success";setAuthMessage("Your account has been created. Check your inbox for the confirmation email, open the link inside it, then return here and sign in with the same email and password. If signing in doesn't work after confirmation, use “Forgot your password?” to set a new one.");accountById("email").value=email;accountById("password").value="";
  }
 }catch(error){
  console.error("Reader account authentication:",error);
  accountById("authMessage").dataset.state="error";
  const raw=String(error?.message||"");
  if(submittingMode==="signup"&&/already registered|user already exists|email_exists/i.test(raw+" "+String(error?.code||""))){
   setMode("signin");accountById("email").value=email;
  }
  setAuthMessage(friendlyAuthError(error,submittingMode));
 }
 finally{button.disabled=false;button.textContent=accountMode==="signup"?"CREATE MY FREE ACCOUNT":accountMode==="recovery"?"SAVE NEW PASSWORD":"SIGN IN TO MY ACCOUNT";}
}
async function signOutAccount(){const {error}=await accountClient.auth.signOut();if(error){setAuthMessage("We couldn't sign you out. Please try again.");return;}window.updateOrlongAccountLabel?.(null);lastDashboardUserId=null;accountById("authPanel").hidden=false;accountById("dashboard").hidden=true;setMode("signin");setAuthMessage("You have signed out.");}
document.addEventListener("DOMContentLoaded",async()=>{
 document.querySelectorAll("[data-mode]").forEach(button=>button.addEventListener("click",()=>setMode(button.dataset.mode)));
 accountById("togglePassword")?.addEventListener("click",()=>{
  const input=accountById("password"),visible=input.type==="password";
  input.type=visible?"text":"password";
  const toggle=accountById("togglePassword");
  toggle.textContent=visible?"HIDE":"SHOW";
  toggle.setAttribute("aria-label",visible?"Hide password":"Show password");
  toggle.setAttribute("aria-pressed",String(visible));
 });
 document.querySelectorAll(".account-menu-card").forEach(link=>link.addEventListener("click",()=>{
  const target=document.querySelector(link.getAttribute("href"));
  if(target?.matches("details"))target.open=true;
 }));
 accountById("authForm").addEventListener("submit",submitAccount);accountById("resendConfirmationButton")?.addEventListener("click",resendConfirmationEmail);accountById("signOutButton").addEventListener("click",signOutAccount);accountById("uploadAvatarButton")?.addEventListener("click",openAvatarCrop);
 accountById("accountAvatarInput")?.addEventListener("change",openAvatarCrop);
 accountById("avatarCropZoom")?.addEventListener("input",event=>{avatarCropZoom=Number(event.target.value)||1;renderAvatarCrop();});
 accountById("cancelAvatarCrop")?.addEventListener("click",()=>accountById("avatarCropDialog").close());
 accountById("saveAvatarCrop")?.addEventListener("click",saveAvatarCrop);
 const cropCanvas=accountById("avatarCropCanvas");
 cropCanvas?.addEventListener("pointerdown",event=>{if(!avatarCropImage)return;avatarCropPointer={x:event.clientX,y:event.clientY};cropCanvas.setPointerCapture(event.pointerId);});
 cropCanvas?.addEventListener("pointermove",event=>{if(!avatarCropPointer||!avatarCropImage)return;const rect=cropCanvas.getBoundingClientRect(),cropSize=Math.min(avatarCropImage.naturalWidth,avatarCropImage.naturalHeight)/avatarCropZoom;avatarCropCenterX-=(event.clientX-avatarCropPointer.x)*cropSize/rect.width;avatarCropCenterY-=(event.clientY-avatarCropPointer.y)*cropSize/rect.height;avatarCropPointer={x:event.clientX,y:event.clientY};renderAvatarCrop();});
 ["pointerup","pointercancel","lostpointercapture"].forEach(name=>cropCanvas?.addEventListener(name,()=>{avatarCropPointer=null;}));accountById("foundingReaderOptIn")?.addEventListener("click",()=>setFoundingReaderListing(true));accountById("foundingReaderOptOut")?.addEventListener("click",()=>setFoundingReaderListing(false));accountById("redeemAccessCodeButton")?.addEventListener("click",redeemReaderAccessCode);accountById("redeemWritingStudioInviteButton")?.addEventListener("click",redeemWritingStudioInvitation);accountById("createAccessCodeButton")?.addEventListener("click",createReaderAccessCode);accountById("copyCreatedAccessCode")?.addEventListener("click",async()=>{const code=accountById("createdAccessCode")?.textContent||"";try{await navigator.clipboard.writeText(code);accountById("createAccessCodeMessage").textContent="Access code copied. Keep it somewhere safe."; }catch(error){accountById("createAccessCodeMessage").textContent="Select and copy the code shown above.";}});accountById("accessCodeInput")?.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();redeemReaderAccessCode();}});setMode("signup");
 let passwordRecoveryPending=false;
 accountClient.auth.onAuthStateChange((event,session)=>{
  if(event==="PASSWORD_RECOVERY"){
   passwordRecoveryPending=true;setMode("recovery");accountById("authPanel").hidden=false;accountById("dashboard").hidden=true;
   setAuthMessage("Password reset link verified. Enter your new password below.");
  }else if(event==="SIGNED_IN"||event==="SIGNED_OUT"||event==="TOKEN_REFRESHED"){
   window.setTimeout(()=>{if(!passwordRecoveryPending)showSession(session);},0);
  }
 });
 if(window.EDEN_STRUCTURE_READY) await window.EDEN_STRUCTURE_READY;
 const {data}=await accountClient.auth.getSession();
 const hashParams=new URLSearchParams(window.location.hash.replace(/^#/,""));
 if(hashParams.get("type")==="recovery")passwordRecoveryPending=true;
 const authError=hashParams.get("error_code")||hashParams.get("error");
 if(authError){
  const description=hashParams.get("error_description")||"";
  setMode("signin");
  accountById("authPanel").hidden=false;accountById("dashboard").hidden=true;
  if(authError==="otp_expired"||/expired|invalid/i.test(description)){
   accountById("authMessage").dataset.state="error";
   setAuthMessage("That confirmation link has expired or has already been used. Enter the same email address below and choose RESEND CONFIRMATION EMAIL. Then open the newest email on this device.");
  }else{
   accountById("authMessage").dataset.state="error";
   setAuthMessage("We couldn't complete email confirmation ("+authError+"). Please request a fresh confirmation email and use the newest link.");
  }
  history.replaceState(null,"",window.location.pathname+window.location.search);
 }
 if(passwordRecoveryPending){setMode("recovery");accountById("authPanel").hidden=false;accountById("dashboard").hidden=true;setAuthMessage("Password reset link verified. Enter your new password below.");}
 else{await showSession(data.session);}
});
