(()=>{"use strict";
const SUPABASE_URL="https://kqfwtzrfqsfampqfzoal.supabase.co",SUPABASE_KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const RESUME_KEY="orlong-writing-studio-last:";
function resumeState(){const p=new URLSearchParams(location.search);let s={};try{s=JSON.parse(localStorage.getItem(RESUME_KEY+(user?.id||""))||"{}")}catch{}return {projectId:p.get("project")||s.projectId||null,documentId:p.get("document")||s.documentId||null,view:p.get("view")||s.view||"home"};}
function rememberLocation(projectId=activeProject?.project_id||null,documentId=activeDocument?.document_id||null,view=studioView){if(!user)return;try{localStorage.setItem(RESUME_KEY+user.id,JSON.stringify({projectId,documentId,view,updatedAt:Date.now()}))}catch{}const u=new URL(location.href);projectId?u.searchParams.set("project",projectId):u.searchParams.delete("project");documentId?u.searchParams.set("document",documentId):u.searchParams.delete("document");u.searchParams.set("view",view);history.replaceState({writingStudio:true},"",u.pathname+u.search+u.hash);}
function quizValues(){return [1,2,3].map(n=>({question:$("wsQuizQ"+n).value.trim(),options:[1,2,3,4].map(k=>({text:$("wsQuizQ"+n+"O"+k).value.trim(),correct:$("wsQuizQ"+n+"C"+k).checked}))}));}
function renderQuiz(items){const a=Array.isArray(items)?items:[];[1,2,3].forEach((n,i)=>{const q=a[i]||{};$("wsQuizQ"+n).value=q.question||"";let opts=Array.isArray(q.options)?q.options:[{text:q.answer||"",correct:!!String(q.answer||"").trim()}];for(let k=1;k<=4;k++){const o=opts[k-1]||{};$("wsQuizQ"+n+"O"+k).value=o.text||o.label||"";$("wsQuizQ"+n+"C"+k).checked=!!(o.correct??o.is_correct);}});$("wsQuizStatus").textContent="Quiz is saved with this chapter.";}
function quizForExport(items){return (Array.isArray(items)?items:[]).map(q=>{if(Array.isArray(q.options))return q;const opts=[{text:q.answer||"",correct:!!String(q.answer||"").trim()}];while(opts.length<4)opts.push({text:"",correct:false});return {question:q.question||"",options:opts};});}

const $=id=>document.getElementById(id);let db,user,projects=[],documents=[],activeProject=null,activeDocument=null,saveTimer=null,lastSavedContent="",analysisTimer=null,studioView="home",quill=null,documentSaveQueue=Promise.resolve(),studioEntryPromise=null,studioEntryUserId=null,studioReadyUserId=null,activeProjectRole=null,activeDocumentRole=null,suggestionSelectionStart=null,suggestionSelectedText=null;
const status=message=>{$("wsSaveState").textContent=message;const focusState=$("wsFocusSaveState");if(focusState)focusState.textContent=message;};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const words=s=>(String(s||"").match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]);
const countWords=s=>words(s).length;
const formatDate=s=>new Date(s).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
async function init(){
 initRichEditor();
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 // Bind the interface before waiting on network/auth restoration so the page is usable immediately.
 bind();
 db.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>{if(session?.user){user=session.user;enterStudio().catch(showError);}else{user=null;$("wsApp").hidden=true;$("wsBootScreen").hidden=true;$("wsDenied").hidden=true;$("wsAccess").hidden=false;studioReadyUserId=null;}},0);});
 const {data,error}=await db.auth.getSession();if(error)throw error;
 if(data.session){user=data.session.user;enterStudio().catch(showError);}else{$("wsAccess").hidden=false;$("wsBootScreen").hidden=true;}
}
function setFocusMode(enabled){
 const shell=document.querySelector(".ws-shell"),focusButton=$("wsFocusMode"),focusBar=$("wsFocusBar");
 if(!shell||!focusButton||!focusBar)return;
 const active=Boolean(enabled);
 shell.classList.toggle("focus-mode",active);
 focusBar.hidden=!active;
 focusButton.setAttribute("aria-pressed",String(active));
 focusButton.textContent=active?"✕ EXIT FOCUS":"◉ FOCUS MODE";
 focusButton.setAttribute("aria-label",active?"Exit focus mode":"Enter focus mode");
 if(active){
  $("wsFocusSaveState").textContent=$("wsSaveState").textContent||"AUTOSAVE ACTIVE";
  $("wsFocusExit").focus();
 }else{
  focusButton.focus();
 }
}
function bind(){
 $("wsLoginForm").addEventListener("submit",async e=>{e.preventDefault();const b=$("wsLoginButton");b.disabled=true;b.textContent="SIGNING IN…";$("wsAuthMessage").textContent="";try{const {error}=await db.auth.signInWithPassword({email:$("wsEmail").value.trim(),password:$("wsPassword").value});if(error)throw error;}catch(err){$("wsAuthMessage").textContent=err.message||"Sign-in failed.";}finally{b.disabled=false;b.textContent="SIGN IN TO THE STUDIO";}});
 $("wsSignOut").addEventListener("click",()=>db.auth.signOut());
 $("wsHomeButton").addEventListener("click",()=>showStudioHome().catch(showError));
 $("wsStartupRetry").addEventListener("click",()=>{if(user){studioReadyUserId=null;enterStudio().catch(showError);}});

 $("wsChooseRevise").addEventListener("click",()=>showProjectsHome().catch(showError));
 $("wsProjectsNew").addEventListener("click",()=>openProjectDialog());
 $("wsProjectsBack").addEventListener("click",()=>showStudioHome().catch(showError));
 $("wsChoosePlan").addEventListener("click",()=>showPlanningView().catch(showError));
 $("wsPlanningHome").addEventListener("click",()=>showStudioHome().catch(showError));
 $("wsPlanningProjects").addEventListener("click",()=>showProjectsHome().catch(showError));
 $("wsSavePlanningDocument").addEventListener("click",()=>savePlanningDocument().catch(showError));
 $("wsCopyPlanningNotes").addEventListener("click",()=>{const v=$("wsPlanningNotes").value;if(!v.trim()){$("wsPlanningStatus").textContent="Add some notes first.";return;}navigator.clipboard?.writeText(v).then(()=>$("wsPlanningStatus").textContent="Planning notes copied.").catch(()=>$("wsPlanningStatus").textContent="Clipboard unavailable; select and copy your notes manually.");});
 $("wsPlanningNotes").addEventListener("input",()=>{try{localStorage.setItem("orlong-writing-planning:"+user.id,$("wsPlanningNotes").value);$("wsPlanningStatus").textContent="Draft notes saved in this browser. Use SAVE AS PROJECT DOCUMENT to store them in your project."; }catch{ $("wsPlanningStatus").textContent="Browser storage unavailable; copy your notes before leaving."; }});
 document.querySelectorAll("[data-plan-prompt]").forEach(b=>b.addEventListener("click",()=>insertPlanningPrompt(b.dataset.planPrompt)));$("wsSignOutDenied").addEventListener("click",()=>db.auth.signOut());
 $("wsRedeemInviteForm").addEventListener("submit",redeemStudioInvite);
 $("wsInviteForm").addEventListener("submit",createStudioInvite);
 $("wsResearchSourceForm").addEventListener("submit",createResearchSource);
 $("wsGlobalSearchRun").addEventListener("click",runGlobalSearch);$("wsGlobalSearchText").addEventListener("keydown",e=>{if(e.key==="Enter")runGlobalSearch()});$("wsGlobalSearchType").addEventListener("change",runGlobalSearch);$("wsGlobalSearchCase").addEventListener("change",runGlobalSearch);
 $("wsReferenceForm").addEventListener("submit",createGlobalReference);$("wsReferenceFilter").addEventListener("input",renderGlobalReferences);$("wsReferenceFilterType").addEventListener("change",renderGlobalReferences);
 $("wsGroupForm").addEventListener("submit",createDocumentGroup);$("wsBulkImportButton").addEventListener("click",()=>bulkImportDocuments().catch(showError));$("wsExportFullBackup").addEventListener("click",()=>exportAdvancedProjectBackup().catch(showError));
 $("wsResearchNoteForm").addEventListener("submit",createResearchNote);
 $("wsResearchClaimForm").addEventListener("submit",createResearchClaim);
 $("wsResearchStyle").addEventListener("change",()=>{if(activeProject)try{localStorage.setItem("orlong-research-style:"+activeProject.project_id,$("wsResearchStyle").value)}catch{}renderResearchSources(researchSources)});
 $("wsResearchCopyBibliography").addEventListener("click",copyResearchBibliography);
 $("wsMarkActivityRead").addEventListener("click",markProjectActivityRead);
 $("wsInviteScope").addEventListener("change",()=>{$("wsInviteDocumentWrap").hidden=$("wsInviteScope").value!=="document";});
 $("wsCopyInviteCode").addEventListener("click",async()=>{const code=$("wsInviteCodeValue").textContent;try{await navigator.clipboard.writeText(code);$("wsInviteStatus").textContent="Invitation code copied. Send it privately to your collaborator.";}catch{$("wsInviteStatus").textContent="Clipboard unavailable. Select and copy the code manually.";}});
 ["wsNewProject","wsWelcomeNewProject"].forEach(id=>$(id).addEventListener("click",()=>openProjectDialog()));
 $("wsNewDocument").addEventListener("click",()=>createDocument());$("wsDeleteDocument").addEventListener("click",()=>activeDocument&&deleteDocument(activeDocument.document_id).catch(showError));$("wsFirstDocument").addEventListener("click",()=>createDocument());
 $("wsCancelNewDocument").addEventListener("click",()=>$("wsCreateDocumentDialog").close());
 $("wsNewDocumentType").addEventListener("change",()=>{$("wsNewChapterNumberLabel").hidden=$("wsNewDocumentType").value!=="chapter";});
 $("wsCreateDocumentForm").addEventListener("submit",e=>{e.preventDefault();createDocumentNow().catch(showError);});

 $("wsCancelProject").addEventListener("click",()=>$("wsProjectDialog").close());
 $("wsProjectForm").addEventListener("submit",saveProject);
 $("wsEditProject").addEventListener("click",()=>openProjectDialog(activeProject));
 $("wsSaveContext").addEventListener("click",()=>saveProjectContext().catch(showError));
 $("wsSaveIntelligence").addEventListener("click",()=>saveManuscriptIntelligence().catch(showError));
 document.querySelectorAll("[data-intel-tab]").forEach(button=>button.addEventListener("click",()=>setManuscriptIntelTab(button.dataset.intelTab)));
 document.querySelectorAll("[data-intel-add]").forEach(button=>button.addEventListener("click",()=>addIntelEntry(button.dataset.intelAdd)));

 $("wsRunIntelligence").addEventListener("click",()=>runManuscriptIntelligence());
 $("wsRunContextual").addEventListener("click",()=>runContextualManuscriptReview().catch(showAiError));
 $("wsRunCharacterArc").addEventListener("click",()=>runCharacterArcReview().catch(showAiError));
 $("wsIntelArcCharacter").addEventListener("change",updateContextualReviewTarget);
 $("wsIntelChapterSelect").addEventListener("change",selectIntelChapter);
 $("wsIntelOpenChapter").addEventListener("click",()=>{const id=$("wsIntelChapterSelect").value;if(id)openDocument(id).catch(showError);});
 $("wsIntelLoadModel").addEventListener("click",()=>loadLocalAiModel().then(()=>{updateContextualReviewTarget();$("wsIntelModelStatus").textContent="LOCAL MODEL READY · Select a chapter and click DEEP CONTEXT REVIEW.";$("wsIntelStatus").textContent="Local model ready for Manuscript Intelligence."}).catch(showAiError));

 $("wsBackToProject").addEventListener("click",()=>showProject().catch(showError));
 $("wsDocumentTitle").addEventListener("input",scheduleSave);$("wsDocumentType").addEventListener("change",scheduleSave);$("wsChapterNumber").addEventListener("input",scheduleSave);$("wsSequenceOrder").addEventListener("input",scheduleSave);
 $("wsEditorText").addEventListener("input",()=>{updateEditorMetrics();scheduleSave();scheduleAnalysis();});
 $("wsRunAnalysis").addEventListener("click",()=>runAnalysis(true));
 $("wsAiLoadModel").addEventListener("click",()=>loadLocalAiModel().catch(showAiError));$("wsAiGenerate").addEventListener("click",()=>runAiEdits().catch(showAiError));$("wsAiClear").addEventListener("click",clearAiResults);$("wsAiTarget").addEventListener("input",()=>{$("wsAiTargetLabel").textContent=$("wsAiTarget").value+" / 100";if(lastAiRequest)renderAiProposals(lastAiRequest);});$("wsAiTask").addEventListener("change",()=>{$("wsAiInstructions").placeholder=$("wsAiTask").value==="custom"?"Describe exactly what you want changed.":"Add any extra requirements, voice notes or details the AI should preserve.";});
 document.querySelectorAll("[data-analysis-jump]").forEach(button=>button.addEventListener("click",()=>{
  const target=$(button.dataset.analysisJump);if(!target)return;
  target.scrollIntoView({behavior:"smooth",block:"start"});
  target.classList.add("ws-analysis-target");
  setTimeout(()=>target.classList.remove("ws-analysis-target"),1100);
 }));

 $("wsIssueFilter")?.addEventListener("change",()=>runAnalysis(false));
 $("wsRestoreDismissed")?.addEventListener("click",()=>{dismissedIssueKeys.clear();saveDismissedIssues();runAnalysis(false);status("DISMISSED SUGGESTIONS RESTORED");});$("wsRunContinuity").addEventListener("click",()=>runContinuity(true));
 $("wsHistoryButton").addEventListener("click",()=>loadVersions().catch(showError));$("wsCloseHistory").addEventListener("click",()=>$("wsHistoryDialog").close());
 $("wsExportText").addEventListener("click",exportText);
 $("wsExportScrivener").addEventListener("click",()=>exportScrivenerRtf().catch(showError));$("wsExportChapterHtml").addEventListener("click",exportChapterHtml);$("wsExportProjectScrivener").addEventListener("click",()=>exportProjectScrivener().catch(showError));$("wsExportProjectHtml").addEventListener("click",()=>exportProjectHtml().catch(showError));
 $("wsSaveQuiz").addEventListener("click",()=>saveDocument().then(()=>$("wsQuizStatus").textContent="Quiz saved with this chapter.").catch(showError));
 $("wsCommentForm").addEventListener("submit",postDocumentComment);
 $("wsSuggestionForm").addEventListener("submit",submitDocumentSuggestion);
 $("wsSuggestionOriginal").addEventListener("input",()=>{suggestionSelectionStart=null;suggestionSelectedText=null;});
 $("wsUseSelection").addEventListener("mousedown",()=>{const range=quill?.getSelection();if(range&&range.length){suggestionSelectionStart=range.index;suggestionSelectedText=quill.getText(range.index,range.length).trim();}});
 $("wsUseSelection").addEventListener("click",useSelectedTextForSuggestion);

 [1,2,3].flatMap(n=>["wsQuizQ"+n,...[1,2,3,4].flatMap(k=>["wsQuizQ"+n+"O"+k,"wsQuizQ"+n+"C"+k])]).forEach(id=>$(id).addEventListener("input",()=>{$("wsQuizStatus").textContent="Unsaved quiz changes…";scheduleSave();}));

 document.querySelectorAll("[data-format]").forEach(b=>{b.addEventListener("mousedown",e=>e.preventDefault());b.addEventListener("click",()=>formatRichText(b.dataset.format,b));});
 $("wsUndo").addEventListener("click",editorUndo);$("wsRedo").addEventListener("click",editorRedo);
 $("wsFindToggle").addEventListener("click",()=>{$("wsFindPanel").hidden=!$("wsFindPanel").hidden;if(!$("wsFindPanel").hidden)$("wsFindText").focus();});
 $("wsFindNext").addEventListener("click",findNext);$("wsReplaceOne").addEventListener("click",replaceOne);$("wsReplaceAll").addEventListener("click",replaceAll);
 $("wsFindText").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();findNext();}});
 $("wsFocusMode").addEventListener("click",()=>setFocusMode(!document.querySelector(".ws-shell").classList.contains("focus-mode")));
 $("wsFocusExit").addEventListener("click",()=>setFocusMode(false));
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.querySelector(".ws-shell").classList.contains("focus-mode")){e.preventDefault();setFocusMode(false);}});
 ["wsFontFamily","wsFontSize","wsLineSpacing"].forEach(id=>$(id).addEventListener("input",applyEditorPreferences));
 $("wsImportFile").addEventListener("change",e=>importDocument(e.target.files?.[0]).catch(showError).finally(()=>e.target.value=""));
 $("wsExportDocx").addEventListener("click",()=>exportDocx().catch(showError));$("wsExportMarkdown").addEventListener("click",exportMarkdown);$("wsExportPdf").addEventListener("click",exportPdf);
 $("wsEditorText").addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="b"){e.preventDefault();wrapSelection("**");}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="i"){e.preventDefault();wrapSelection("*");}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="f"){e.preventDefault();$("wsFindPanel").hidden=false;$("wsFindText").focus();}else if(e.key==="Tab"){e.preventDefault();const el=e.currentTarget;el.setRangeText("    ",el.selectionStart,el.selectionEnd,"end");scheduleSave();}});

 document.querySelectorAll("[data-insight]").forEach(button=>button.addEventListener("click",()=>showInsight(button.dataset.insight)));
 window.addEventListener("beforeunload",e=>{if(hasPendingDocumentChanges()){e.preventDefault();e.returnValue="";}});
}
async function enterStudio(){
 const uid=user?.id;if(!uid)return;
 if(studioReadyUserId===uid&&!$("wsApp").hidden)return;
 if(studioEntryPromise&&studioEntryUserId===uid)return studioEntryPromise;
 studioEntryUserId=uid;
 // Reveal the authenticated workspace shell immediately. Private project data is still
 // fetched only after the server-side access check, and every query remains RLS protected.
 $("wsAccess").hidden=true;$("wsDenied").hidden=true;$("wsBootScreen").hidden=true;$("wsApp").hidden=false;
 $("wsWelcome").hidden=false;$("wsProjectView").hidden=true;$("wsEditor").hidden=true;$("wsPlanningView").hidden=true;$("wsProjectsBrowser").hidden=true;
 $("wsProjectList").innerHTML='<p class="muted">Restoring your projects in the background…</p>';
 $("wsStartupRetry").hidden=true;status("CONNECTING TO YOUR PRIVATE WORKSPACE…");
 studioEntryPromise=(async()=>{
  const {data:allowed,error}=await db.rpc("has_writing_studio_access");if(error)throw error;
  if(!allowed){$("wsApp").hidden=true;$("wsDenied").hidden=false;studioReadyUserId=null;return;}
  studioReadyUserId=uid;status("PRIVATE WORKSPACE · RESTORING PROJECTS…");
  await loadProjects();studioReadyUserId=uid;$("wsStartupRetry").hidden=true;status("PRIVATE WORKSPACE · CONNECTED");
 })();
 try{return await studioEntryPromise;}catch(err){
  $("wsStartupRetry").hidden=false;
  $("wsProjectList").innerHTML='<p class="muted">Your workspace is open, but projects could not be restored. Your saved work has not been changed.</p>';
  status("WORKSPACE OPEN · PROJECT RESTORE NEEDS RETRY");
  throw err;
 }finally{studioEntryPromise=null;studioEntryUserId=null;}
}



async function loadDocumentCollaboration(){
 if(!activeDocument)return;
 const [comments,suggestions]=await Promise.all([
  db.from("writing_studio_document_comments").select("*").eq("document_id",activeDocument.document_id).order("created_at",{ascending:true}),
  db.from("writing_studio_document_suggestions").select("*").eq("document_id",activeDocument.document_id).order("created_at",{ascending:false})
 ]);
 if(comments.error)throw comments.error;if(suggestions.error)throw suggestions.error;
 renderDocumentComments(comments.data||[]);renderDocumentSuggestions(suggestions.data||[]);
}
function renderDocumentComments(items){
 const host=$("wsCommentsList");host.replaceChildren();
 if(!items.length){const p=document.createElement("p");p.className="muted";p.textContent="No comments yet. Start the discussion.";host.append(p);return;}
 items.forEach(item=>{const card=document.createElement("article");card.className="ws-shared-comment";const head=document.createElement("div");head.className="ws-shared-comment-head";const who=document.createElement("strong");who.textContent=item.user_id===user.id?"YOU":"COLLABORATOR";const when=document.createElement("span");when.textContent=formatDate(item.created_at);const body=document.createElement("p");body.textContent=item.body;head.append(who,when);card.append(head,body);host.append(card);});
}
function renderDocumentSuggestions(items){
 const host=$("wsSuggestionsList");host.replaceChildren();
 if(!items.length){const p=document.createElement("p");p.className="muted";p.textContent="No tracked suggestions yet.";host.append(p);return;}
 items.forEach(item=>{
  const card=document.createElement("article");card.className="ws-shared-suggestion";
  const head=document.createElement("div");head.className="ws-shared-suggestion-head";
  const who=document.createElement("strong");who.textContent=item.author_id===user.id?"YOUR SUGGESTION":"COLLABORATOR SUGGESTION";
  const state=document.createElement("span");state.className="ws-suggestion-status "+item.status;state.textContent=String(item.status).toUpperCase();head.append(who,state);
  const compare=document.createElement("div");compare.className="ws-suggestion-compare";
  const old=document.createElement("div"),oldLabel=document.createElement("small"),oldText=document.createElement("p");oldLabel.textContent="EXISTING TEXT";oldText.textContent=item.original_text;old.append(oldLabel,oldText);
  const next=document.createElement("div"),nextLabel=document.createElement("small"),nextText=document.createElement("p");nextLabel.textContent="PROPOSED REPLACEMENT";nextText.textContent=item.suggested_text;next.append(nextLabel,nextText);compare.append(old,next);card.append(head,compare);
  if(item.rationale){const rationale=document.createElement("p");rationale.textContent="Reason: "+item.rationale;card.append(rationale);}
  if(item.status==="pending"&&(activeDocumentRole==="owner"||activeDocumentRole==="editor")){
   const actions=document.createElement("div");actions.className="ws-suggestion-actions";
   const accept=document.createElement("button");accept.type="button";accept.className="primary";accept.textContent="ACCEPT & APPLY";accept.addEventListener("click",()=>resolveDocumentSuggestion(item,"accepted",accept));
   const reject=document.createElement("button");reject.type="button";reject.className="secondary";reject.textContent="REJECT";reject.addEventListener("click",()=>resolveDocumentSuggestion(item,"rejected",reject));
   actions.append(accept,reject);card.append(actions);
  }
  host.append(card);
 });
}
async function postDocumentComment(event){
 event.preventDefault();if(!activeDocument)return;
 const body=$("wsCommentBody").value.trim();if(!body)return;
 const button=$("wsCommentForm").querySelector("button[type=submit]");button.disabled=true;
 try{const {error}=await db.from("writing_studio_document_comments").insert({project_id:activeProject.project_id,document_id:activeDocument.document_id,user_id:user.id,body});if(error)throw error;$("wsCommentBody").value="";$("wsCommentStatus").textContent="Comment posted.";await loadDocumentCollaboration();}
 catch(err){$("wsCommentStatus").textContent=err.message||"Unable to post comment.";}
 finally{button.disabled=false;}
}
function useSelectedTextForSuggestion(){
 let selected=suggestionSelectedText||"";
 if(!selected&&quill){const range=quill.getSelection();if(range&&range.length){selected=quill.getText(range.index,range.length).trim();suggestionSelectionStart=range.index;}}
 if(!selected){const s=window.getSelection?.();selected=String(s||"").trim();}
 if(!selected){$("wsSuggestionStatus").textContent="Select some text in the document first.";return;}
 $("wsSuggestionOriginal").value=selected;suggestionSelectedText=null;$("wsSuggestionStatus").textContent="Selected text added with its exact document position. Write the replacement below.";
}
async function submitDocumentSuggestion(event){
 event.preventDefault();if(!activeDocument)return;
 const original=$("wsSuggestionOriginal").value.trim(),replacement=$("wsSuggestionReplacement").value,rationale=$("wsSuggestionRationale").value.trim();
 if(!original||!replacement.trim()){$("wsSuggestionStatus").textContent="Add both the existing text and its proposed replacement.";return;}
 const button=$("wsSuggestionForm").querySelector('button[type="submit"]');button.disabled=true;
 try{const {error}=await db.from("writing_studio_document_suggestions").insert({project_id:activeProject.project_id,document_id:activeDocument.document_id,author_id:user.id,original_text:original,original_start:suggestionSelectionStart,suggested_text:replacement,rationale});if(error)throw error;$("wsSuggestionForm").reset();suggestionSelectionStart=null;suggestionSelectedText=null;$("wsSuggestionStatus").textContent="Suggestion submitted for review.";await loadDocumentCollaboration();}
 catch(err){$("wsSuggestionStatus").textContent=err.message||"Unable to submit suggestion.";}
 finally{button.disabled=false;}
}
async function resolveDocumentSuggestion(item,action,button){
 if(action==="accepted"){
  const currentText=quill?quill.getText():editorText(),selectedStart=Number.isInteger(item.original_start)&&currentText.slice(item.original_start,item.original_start+item.original_text.length)===item.original_text?item.original_start:-1,first=selectedStart>=0?selectedStart:currentText.indexOf(item.original_text);
  if(first<0){$("wsSuggestionStatus").textContent="The original text could not be found in the current document. Refresh and check the latest version.";return;}
  if(selectedStart<0&&currentText.indexOf(item.original_text,first+item.original_text.length)>=0){$("wsSuggestionStatus").textContent="The original text appears more than once. Use USE SELECTED TEXT FROM DOCUMENT when creating the suggestion so its exact location is recorded.";return;}
  if(!quill){$("wsSuggestionStatus").textContent="Tracked replacement requires the rich-text editor to be available.";return;}
  const previousHtml=editorHtml(),previousSaved=lastSavedContent;
  quill.deleteText(first,item.original_text.length,"user");quill.insertText(first,item.suggested_text,"user");
  const newHtml=editorHtml(),newCount=countWords(editorText());button.disabled=true;
  try{
   const {data,error}=await db.rpc("resolve_writing_studio_suggestion",{p_suggestion_id:item.suggestion_id,p_action:"accepted",p_new_content:newHtml,p_word_count:newCount,p_expected_updated_at:activeDocument.updated_at});
   if(error)throw error;
   activeDocument.content=newHtml;activeDocument.word_count=newCount;activeDocument.updated_at=data.updated_at;lastSavedContent=newHtml;documents=documents.map(d=>d.document_id===activeDocument.document_id?activeDocument:d);updateEditorMetrics();renderDocuments();status("SUGGESTION ACCEPTED · DOCUMENT UPDATED");
  }catch(err){loadRichContent(previousHtml);lastSavedContent=previousSaved;$("wsSuggestionStatus").textContent=err.message||"Unable to apply this suggestion.";button.disabled=false;return;}
 }else{
  button.disabled=true;
  try{const {error}=await db.rpc("resolve_writing_studio_suggestion",{p_suggestion_id:item.suggestion_id,p_action:"rejected",p_new_content:null,p_word_count:null,p_expected_updated_at:null});if(error)throw error;}
  catch(err){$("wsSuggestionStatus").textContent=err.message||"Unable to reject this suggestion.";button.disabled=false;return;}
 }
 await loadDocumentCollaboration();
}

async function applyProjectPermissions(){
 const owner=activeProject?.owner_user_id===user?.id;
 const projectWide=Boolean(activeProjectRole);
 const guidance=document.querySelector("#wsProjectView > details.project-context");
 if(guidance)guidance.hidden=!projectWide;
 $("wsManuscriptIntelligence").hidden=!projectWide;
 $("wsProjectDescription").hidden=!projectWide;
 $("wsEditProject").hidden=!owner;
 $("wsSaveContext").disabled=!owner;$("wsSaveIntelligence").disabled=!owner;
 $("wsEditorialBrief").readOnly=!owner;$("wsContinuityNotes").readOnly=!owner;
 $("wsNewDocument").disabled=!(owner||activeProjectRole==="editor");
}
async function applyDocumentPermissions(){
 if(!activeDocument)return;
 const {data,error}=await db.rpc("writing_studio_project_role",{p_project_id:activeProject.project_id,p_document_id:activeDocument.document_id});
 activeDocumentRole=error?null:(data||activeProjectRole||null);
 const canEdit=activeDocumentRole==="owner"||activeDocumentRole==="editor";
 ["wsDocumentTitle","wsDocumentType","wsChapterNumber","wsSequenceOrder","wsSaveQuiz"].forEach(id=>{const el=$(id);if(el)el.disabled=!canEdit;});
 document.querySelectorAll("#wsQuizEditor input").forEach(el=>el.disabled=!canEdit);
 if(quill)quill.enable(canEdit);
 const editor=$("wsEditorText");if(editor)editor.readOnly=!canEdit;
 $("wsDeleteDocument").hidden=activeDocumentRole!=="owner";
 $("wsNewDocument").disabled=!(activeProjectRole==="owner"||activeProjectRole==="editor");
 if(!canEdit){
  document.querySelectorAll("#wsEditor [data-format],#wsEditor .ql-toolbar button,#wsEditor .ql-toolbar select,#wsEditor #wsAiGenerate,#wsEditor #wsAiClear,#wsEditor #wsReplaceOne,#wsEditor #wsReplaceAll,#wsEditor #wsUndo,#wsEditor #wsRedo").forEach(el=>{el.disabled=true;});
  status(activeDocumentRole==="reviewer"?"REVIEWER ACCESS · READ ONLY":"DOCUMENT ACCESS · READ ONLY");
 }else{
  document.querySelectorAll("#wsEditor [data-format],#wsEditor .ql-toolbar button,#wsEditor .ql-toolbar select,#wsEditor #wsAiGenerate,#wsEditor #wsAiClear,#wsEditor #wsReplaceOne,#wsEditor #wsReplaceAll,#wsEditor #wsUndo,#wsEditor #wsRedo").forEach(el=>{el.disabled=false;});
 }
}

async function redeemStudioInvite(event){
 event.preventDefault();const code=$("wsRedeemInviteCode").value.trim();if(!code)return;
 const button=$("wsRedeemInviteButton");button.disabled=true;button.textContent="CHECKING CODE…";$("wsRedeemInviteMessage").textContent="";
 try{
  const {data,error}=await db.rpc("redeem_writing_studio_invite",{p_code:code});if(error)throw error;
  if(!data?.success){$("wsRedeemInviteMessage").textContent=data?.message||"That invitation could not be redeemed.";return;}
  $("wsRedeemInviteMessage").textContent=data.message||"Invitation accepted. Opening your workspace…";
  $("wsRedeemInviteCode").value="";studioReadyUserId=null;await enterStudio();
 }catch(err){$("wsRedeemInviteMessage").textContent=err.message||"Unable to redeem this invitation.";}
 finally{button.disabled=false;button.textContent="REDEEM INVITATION";}
}
async function loadProjectInvitations(){
 const panel=$("wsCollaborationPanel");if(!panel||!activeProject)return;
 const canViewActivity=Boolean(activeProjectRole),canManage=activeProjectRole==="owner";
 panel.hidden=!canViewActivity;if(!canViewActivity)return;
 $("wsInviteManagement").hidden=!canManage;$("wsCollabMembersSection").hidden=!canManage;
 await loadProjectCollaborationOverview();if(!canManage)return;
 const select=$("wsInviteDocument");select.replaceChildren();const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Choose a document…";select.append(placeholder);
 documents.forEach(doc=>{const option=document.createElement("option");option.value=doc.document_id;option.textContent=doc.title;select.append(option);});
 $("wsInviteDocumentWrap").hidden=$("wsInviteScope").value!=="document";
 $("wsInviteList").replaceChildren();const loading=document.createElement("p");loading.className="muted";loading.textContent="Loading invitations…";$("wsInviteList").append(loading);
 const {data,error}=await db.rpc("list_writing_studio_invites",{p_project_id:activeProject.project_id});if(error){$("wsInviteList").textContent=error.message;return;}
 renderProjectInvitations(Array.isArray(data)?data:[]);
}
function renderProjectInvitations(items){
 const host=$("wsInviteList");if(!host)return;host.replaceChildren();
 const invitations=Array.isArray(items)?items:[];
 if(!invitations.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="No invitation codes have been created for this project yet.";host.append(empty);return;}
 invitations.forEach(item=>{
  const card=document.createElement("article");card.className="ws-invite-card";
  const head=document.createElement("div");head.className="ws-invite-card-head";
  const title=document.createElement("strong");title.textContent=item.label||"Private invitation";
  const expired=Boolean(item.expires_at&&new Date(item.expires_at)<=new Date());
  const active=Boolean(item.is_active)&&!expired;
  const state=document.createElement("span");state.className="ws-collaborator-status"+(active?"":" revoked");state.textContent=active?"ACTIVE":(expired?"EXPIRED":"REVOKED");
  head.append(title,state);
  const details=document.createElement("p");details.className="muted";
  const doc=documents.find(d=>d.document_id===item.document_id);
  const scope=item.scope==="document"?"Document · "+(doc?.title||"Selected document"):"Entire project";
  const role=String(item.access_role||"reviewer").toUpperCase();
  const usage=Number(item.redemption_count||0)+" / "+Number(item.max_uses||0)+" REDEMPTIONS";
  const expiry=item.expires_at?" · "+(expired?"Expired ":"Expires ")+formatDate(item.expires_at):" · No expiry";
  details.textContent=scope+" · "+role+" · "+usage+expiry;
  const prefix=document.createElement("code");prefix.textContent=item.code_prefix?item.code_prefix+"••••••":"Code hidden for security";
  const footer=document.createElement("div");footer.className="ws-invite-card-actions";footer.append(prefix);
  if(active){
   const revoke=document.createElement("button");revoke.type="button";revoke.className="secondary danger";revoke.textContent="REVOKE CODE";
   revoke.addEventListener("click",async()=>{
    if(!confirm("Revoke this invitation code? Anyone who has not redeemed it will no longer be able to use it."))return;
    revoke.disabled=true;revoke.textContent="REVOKING…";
    try{const {data,error}=await db.rpc("revoke_writing_studio_invite",{p_invitation_id:item.invitation_id});if(error)throw error;if(data?.success===false)throw new Error(data.message||"The invitation could not be revoked.");await loadProjectInvitations();
  loadResearchDesk().catch(showResearchError);loadAdvancedManuscriptTools().catch(showError);}
    catch(err){$("wsInviteStatus").textContent=err.message||"Unable to revoke this invitation.";revoke.disabled=false;revoke.textContent="REVOKE CODE";}
   });
   footer.append(revoke);
  }
  card.append(head,details,footer);host.append(card);
 });
}
async function loadProjectCollaborationOverview(){
 if(!activeProject||!activeProjectRole)return;
 const calls=[db.rpc("list_writing_studio_activity",{p_project_id:activeProject.project_id,p_limit:30})];
 if(activeProjectRole==="owner")calls.push(db.rpc("list_writing_studio_collaborators",{p_project_id:activeProject.project_id}));
 const results=await Promise.all(calls);if(results[0].error)throw results[0].error;renderProjectActivity(results[0].data||{});
 if(activeProjectRole==="owner"){if(results[1].error)throw results[1].error;renderProjectCollaborators(Array.isArray(results[1].data)?results[1].data:[]);}
}
function activityDescription(item){
 const actor=item.actor_label||"A collaborator",doc=item.document_title?" · "+item.document_title:"";
 const labels={comment_added:"added a comment",suggestion_submitted:"submitted a tracked suggestion",suggestion_accepted:"accepted a tracked suggestion",suggestion_rejected:"rejected a tracked suggestion",invitation_created:"created an invitation",invitation_revoked:"revoked an invitation",member_role_changed:"changed a collaborator’s role",member_access_revoked:"revoked a collaborator’s access"};
 return {title:actor+" "+(labels[item.event_type]||"updated the project"),detail:doc,date:formatDate(item.created_at)};
}
function renderProjectActivity(data){
 const host=$("wsActivityList");host.replaceChildren();const items=Array.isArray(data.items)?data.items:[],unread=Number(data.unread_count||0);
 $("wsActivityUnread").hidden=unread===0;$("wsActivityUnread").textContent=unread+" UNREAD";$("wsMarkActivityRead").disabled=unread===0;
 if(!items.length){const p=document.createElement("p");p.className="muted";p.textContent="No shared activity yet. Comments and suggestions will appear here.";host.append(p);return;}
 items.forEach(item=>{const row=document.createElement("article");row.className="ws-activity-item";const marker=document.createElement("span");marker.className="ws-activity-marker";const content=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("small"),date=document.createElement("time");const copy=activityDescription(item);title.textContent=copy.title;detail.textContent=copy.detail||"Project activity";date.textContent=copy.date;content.append(title,detail);row.append(marker,content,date);host.append(row);});
}
function renderProjectCollaborators(items){
 const host=$("wsCollaboratorsList");host.replaceChildren();$("wsCollaboratorCount").textContent=items.length+" ACCESS GRANTS";
 if(!items.length){const p=document.createElement("p");p.className="muted";p.textContent="No one has redeemed an invitation for this project yet.";host.append(p);return;}
 items.forEach(item=>{
  const card=document.createElement("article");card.className="ws-collaborator-card";const info=document.createElement("div"),email=document.createElement("strong"),scope=document.createElement("small"),joined=document.createElement("small"),state=document.createElement("span");
  email.textContent=item.email||"Orlong account";scope.textContent=item.document_id?"Document access · "+(item.document_title||"Shared document"):"Entire project";joined.textContent="Joined "+formatDate(item.joined_at);
  const active=Boolean(item.is_active);state.className="ws-collaborator-status"+(active?"":" revoked");state.textContent=active?"ACTIVE":"REVOKED";info.append(email,scope,joined,state);card.append(info);
  if(active){
   const controls=document.createElement("div");controls.className="ws-collaborator-controls";const role=document.createElement("select");role.setAttribute("aria-label","Permission for "+(item.email||"collaborator"));
   ["reviewer","editor"].forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value==="editor"?"Editor":"Reviewer";role.append(option);});role.value=item.access_role;
   const save=document.createElement("button");save.type="button";save.className="secondary";save.textContent="SAVE ROLE";save.addEventListener("click",async()=>{save.disabled=true;try{const {data,error}=await db.rpc("set_writing_studio_member_role",{p_membership_id:item.membership_id,p_access_role:role.value});if(error)throw error;if(!data?.success)throw new Error(data?.message||"Role was not changed.");$("wsCollaboratorStatus").textContent="Permission updated for "+(item.email||"the collaborator")+".";await loadProjectCollaborationOverview();}catch(err){$("wsCollaboratorStatus").textContent=err.message||"Unable to update permission.";save.disabled=false;}});
   const revoke=document.createElement("button");revoke.type="button";revoke.className="secondary danger";revoke.textContent="REVOKE ACCESS";revoke.addEventListener("click",async()=>{if(!confirm("Revoke this person’s access grant? Other active invitations they hold will remain unchanged."))return;revoke.disabled=true;try{const {data,error}=await db.rpc("revoke_writing_studio_member",{p_membership_id:item.membership_id});if(error)throw error;if(!data?.success)throw new Error(data?.message||"Access was not revoked.");$("wsCollaboratorStatus").textContent="This access grant has been revoked.";await loadProjectCollaborationOverview();}catch(err){$("wsCollaboratorStatus").textContent=err.message||"Unable to revoke access.";revoke.disabled=false;}});
   controls.append(role,save,revoke);card.append(controls);
  }
  host.append(card);
 });
}
async function markProjectActivityRead(){
 if(!activeProject)return;const button=$("wsMarkActivityRead");button.disabled=true;
 try{const {error}=await db.rpc("mark_writing_studio_activity_read",{p_project_id:activeProject.project_id});if(error)throw error;await loadProjectCollaborationOverview();$("wsActivityStatus").textContent="Project activity marked as read.";}
 catch(err){$("wsActivityStatus").textContent=err.message||"Unable to update activity status.";button.disabled=false;}
}
async function createStudioInvite(event){
 event.preventDefault();if(!activeProject)return;
 const scope=$("wsInviteScope").value,docId=scope==="document"?$("wsInviteDocument").value:null;
 if(scope==="document"&&!docId){$("wsInviteStatus").textContent="Choose the document this invitation should cover.";return;}
 const uses=Number($("wsInviteUses").value);if(!Number.isInteger(uses)||uses<1||uses>500){$("wsInviteStatus").textContent="Choose a use limit between 1 and 500.";return;}
 let expiry=null;if($("wsInviteExpiry").value){const d=new Date($("wsInviteExpiry").value);if(Number.isNaN(d.getTime())||d<=new Date()){$("wsInviteStatus").textContent="Choose an expiry date and time in the future.";return;}expiry=d.toISOString();}
 const button=$("wsCreateInviteButton");button.disabled=true;button.textContent="GENERATING…";$("wsInviteStatus").textContent="";
 try{
  const {data,error}=await db.rpc("create_writing_studio_invite",{p_project_id:activeProject.project_id,p_document_id:docId,p_access_role:$("wsInviteRole").value,p_label:$("wsInviteLabel").value.trim(),p_expires_at:expiry,p_max_uses:uses});if(error)throw error;
  $("wsInviteCodeValue").textContent=data.code;$("wsInviteGenerated").hidden=false;$("wsInviteStatus").textContent="Code generated. It will not be displayed again after you leave this panel.";
  await loadProjectInvitations();
 }catch(err){$("wsInviteStatus").textContent=err.message||"Unable to create invitation.";}
 finally{button.disabled=false;button.textContent="GENERATE INVITATION CODE";}
}

function showError(err){console.error("Writing Studio:",err);status("WORKSPACE ERROR · "+(err.message||"Please try again."));const authMessage=$("wsAuthMessage");if(authMessage)authMessage.textContent=err.message||"Something went wrong."; }

let researchSources=[],researchNotes=[],researchClaims=[],researchClaimLinks=[];
function researchCanEdit(){return activeProjectRole==="owner"||activeProjectRole==="editor";}
function showResearchError(e){console.error("Research desk:",e);if($("wsResearchSourceStatus"))$("wsResearchSourceStatus").textContent=e?.message||"Research desk unavailable.";}
function researchAuthor(s){const a=String(s.authors||"").split(";").map(x=>x.trim()).filter(Boolean);return a[0]?.replace(/,.*$/,"")||"Unknown author";}
function researchInText(s){const a=researchAuthor(s),y=s.publication_year||"n.d.",p=s.pages?(researchStyle()==="apa7"?", p. "+s.pages:", "+s.pages):"";return researchStyle()==="mla9"?"("+a+(s.pages?" "+s.pages:"")+")":researchStyle()==="chicago17"?"("+a+" "+y+p+")":"("+a+", "+y+p+")";}
function researchStyle(){return $("wsResearchStyle").value||"apa7";}
function researchReference(s){const a=s.authors,y=s.publication_year||"n.d.",t=s.title,c=s.container_title,p=s.publisher,v=s.volume,i=s.issue,pg=s.pages,d=s.doi?(s.doi.startsWith("http")?s.doi:"https://doi.org/"+s.doi):s.source_url;
 if(researchStyle()==="mla9")return a+'. "'+t+'."'+(c?" "+c+".":"")+(v?" vol. "+v+".":"")+(i?" no. "+i+".":"")+" "+y+"."+(pg?" pp. "+pg+".":"")+(p?" "+p+".":"")+(d?" "+d:"");
 if(researchStyle()==="chicago17")return a+". "+y+'. "'+t+'."'+(c?" "+c:"")+(v?" "+v:"")+(i?", no. "+i:"")+(pg?": "+pg:"")+"."+(p?" "+p+".":"")+(d?" "+d:"");
 return a+" ("+y+"). "+t+"."+(c?" "+c+(v?", "+v:"")+(i?"("+i+")":"")+(pg?", "+pg:"")+".":"")+(p?" "+p+".":"")+(d?" "+d:"");
}
async function loadResearchDesk(){const panel=$("wsResearchHub");panel.hidden=!activeProject||!activeProjectRole;if(!activeProject||!activeProjectRole)return;try{$("wsResearchStyle").value=localStorage.getItem("orlong-research-style:"+activeProject.project_id)||"apa7"}catch{$("wsResearchStyle").value="apa7"}
 const pid=activeProject.project_id;const results=await Promise.all([db.from("writing_studio_research_sources").select("*").eq("project_id",pid).order("created_at",{ascending:false}),db.from("writing_studio_research_notes").select("*").eq("project_id",pid).order("created_at",{ascending:false}),db.from("writing_studio_research_claims").select("*").eq("project_id",pid).order("created_at",{ascending:false}),db.from("writing_studio_research_claim_sources").select("claim_id,source_id").eq("project_id",pid)]);results.forEach(r=>{if(r.error)throw r.error});[researchSources,researchNotes,researchClaims,researchClaimLinks]=results.map(r=>r.data||[]);renderResearchSources();renderResearchNotes();renderResearchClaims();const can=researchCanEdit();["wsResearchSourceForm","wsResearchNoteForm","wsResearchClaimForm"].forEach(id=>$(id).querySelectorAll("input,select,textarea,button").forEach(e=>e.disabled=!can));}
function renderResearchSources(){const host=$("wsResearchSources");host.replaceChildren();$("wsResearchSourceCount").textContent=researchSources.length+" SOURCES";[["wsResearchNoteSource","Choose a source…"],["wsResearchClaimSource","No source linked yet"]].forEach(([id,label])=>{const el=$(id),old=el.value;el.replaceChildren();const op=document.createElement("option");op.value="";op.textContent=label;el.append(op);researchSources.forEach(s=>{const o=document.createElement("option");o.value=s.source_id;o.textContent=s.authors+" · "+s.title;el.append(o)});if(researchSources.some(s=>s.source_id===old))el.value=old});
 if(!researchSources.length){host.innerHTML='<p class="muted">Your source library is empty. Add your first source above.</p>';return}
 researchSources.forEach(s=>{const card=document.createElement("article");card.className="ws-research-source-card";const type=document.createElement("small"),title=document.createElement("strong"),author=document.createElement("p"),ref=document.createElement("p"),actions=document.createElement("div");type.textContent=(s.source_type||"other").toUpperCase()+" · "+(s.publication_year||"DATE UNKNOWN");title.textContent=s.title;author.textContent=s.authors+(s.container_title?" · "+s.container_title:"");ref.className="ws-research-reference-preview";ref.textContent=researchReference(s);actions.className="ws-research-actions";const cite=document.createElement("button");cite.type="button";cite.className="secondary";cite.textContent="INSERT CITATION";cite.disabled=!activeDocument||!researchCanEdit();cite.addEventListener("click",()=>insertResearchCitation(s));const copy=document.createElement("button");copy.type="button";copy.className="quiet";copy.textContent="COPY REFERENCE";copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(researchReference(s));$("wsResearchBibliographyStatus").textContent="Reference copied."}catch{$("wsResearchBibliographyStatus").textContent="Clipboard unavailable; copy the reference preview manually."}});actions.append(cite,copy);if(researchCanEdit()){const del=document.createElement("button");del.type="button";del.className="quiet danger";del.textContent="REMOVE";del.addEventListener("click",async()=>{if(!confirm("Remove this source? Notes remain but lose their source link."))return;const {error}=await db.from("writing_studio_research_sources").delete().eq("source_id",s.source_id);if(error)showResearchError(error);else await loadResearchDesk()});actions.append(del)}card.append(type,title,author,ref);if(s.description){const d=document.createElement("p");d.className="muted";d.textContent=s.description;card.append(d)}card.append(actions);host.append(card)})}
async function createResearchSource(e){e.preventDefault();if(!researchCanEdit())return;const v=id=>$(id).value.trim(),year=v("wsResearchYear");const data={project_id:activeProject.project_id,created_by:user.id,source_type:v("wsResearchSourceType"),authors:v("wsResearchAuthors"),publication_year:year?Number(year):null,title:v("wsResearchTitle"),container_title:v("wsResearchContainer"),publisher:v("wsResearchPublisher"),volume:v("wsResearchVolume"),issue:v("wsResearchIssue"),pages:v("wsResearchPages"),doi:v("wsResearchDoi"),source_url:v("wsResearchUrl"),accessed_on:v("wsResearchAccessed")||null,description:v("wsResearchDescription")};const b=$("wsResearchAddSource");b.disabled=true;try{const {error}=await db.from("writing_studio_research_sources").insert(data);if(error)throw error;$("wsResearchSourceForm").reset();$("wsResearchSourceStatus").textContent="Source added to the private project library.";await loadResearchDesk()}catch(err){$("wsResearchSourceStatus").textContent=err.message||"Unable to add source."}finally{b.disabled=!researchCanEdit()}}
async function createResearchNote(e){e.preventDefault();if(!researchCanEdit())return;const {error}=await db.from("writing_studio_research_notes").insert({project_id:activeProject.project_id,source_id:$("wsResearchNoteSource").value,created_by:user.id,note_type:$("wsResearchNoteType").value,locator:$("wsResearchNoteLocator").value.trim(),body:$("wsResearchNoteBody").value.trim()});if(error){$("wsResearchNoteStatus").textContent=error.message;return}$("wsResearchNoteBody").value="";$("wsResearchNoteLocator").value="";$("wsResearchNoteStatus").textContent="Research note saved.";await loadResearchDesk()}
function renderResearchNotes(){const host=$("wsResearchNotes");host.replaceChildren();$("wsResearchNoteCount").textContent=researchNotes.length+" NOTES";if(!researchNotes.length){host.innerHTML='<p class="muted">No research notes yet.</p>';return}researchNotes.forEach(n=>{const card=document.createElement("article");card.className="ws-research-note-card";const head=document.createElement("strong"),loc=document.createElement("small"),body=document.createElement("p");head.textContent=n.note_type.toUpperCase();loc.textContent=(researchSources.find(s=>s.source_id===n.source_id)?.title||"Source unavailable")+(n.locator?" · "+n.locator:"");body.textContent=n.body;card.append(head,loc,body);if(researchCanEdit()){const remove=document.createElement("button");remove.type="button";remove.className="quiet danger";remove.textContent="REMOVE NOTE";remove.addEventListener("click",async()=>{if(!confirm("Remove this research note?"))return;const {error}=await db.from("writing_studio_research_notes").delete().eq("note_id",n.note_id);if(error)showResearchError(error);else await loadResearchDesk()});card.append(remove)}host.append(card)})}
async function createResearchClaim(e){e.preventDefault();if(!researchCanEdit())return;const {data,error}=await db.from("writing_studio_research_claims").insert({project_id:activeProject.project_id,created_by:user.id,claim_text:$("wsResearchClaimText").value.trim(),evidence_status:$("wsResearchClaimStatus").value}).select().single();if(error){$("wsResearchClaimMessage").textContent=error.message;return}const source=$("wsResearchClaimSource").value;if(source){const link=await db.from("writing_studio_research_claim_sources").insert({project_id:activeProject.project_id,claim_id:data.claim_id,source_id:source});if(link.error){await db.from("writing_studio_research_claims").delete().eq("claim_id",data.claim_id);$("wsResearchClaimMessage").textContent=link.error.message;return}}$("wsResearchClaimText").value="";$("wsResearchClaimMessage").textContent="Claim added.";await loadResearchDesk()}
function renderResearchClaims(){const host=$("wsResearchClaims");host.replaceChildren();$("wsResearchClaimCount").textContent=researchClaims.length+" CLAIMS";if(!researchClaims.length){host.innerHTML='<p class="muted">No claims recorded yet.</p>';return}const labels={unverified:"NEEDS EVIDENCE",partial:"PARTIALLY SUPPORTED",supported:"SUPPORTED",counterevidence:"COUNTEREVIDENCE FOUND"};researchClaims.forEach(c=>{const card=document.createElement("article");card.className="ws-research-claim-card";const p=document.createElement("p"),sources=document.createElement("small"),row=document.createElement("div");p.textContent=c.claim_text;const links=researchClaimLinks.filter(x=>x.claim_id===c.claim_id);sources.textContent=links.map(x=>researchSources.find(s=>s.source_id===x.source_id)?.title||"Source").join(" · ")||"No source linked";row.className="ws-research-claim-status";const select=document.createElement("select");Object.entries(labels).forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;select.append(o)});select.value=c.evidence_status;select.disabled=!researchCanEdit();select.addEventListener("change",async()=>{const {error}=await db.from("writing_studio_research_claims").update({evidence_status:select.value,updated_at:new Date().toISOString()}).eq("claim_id",c.claim_id);if(error)showResearchError(error);else await loadResearchDesk()});row.append(select);if(researchCanEdit()){const del=document.createElement("button");del.type="button";del.className="quiet danger";del.textContent="REMOVE";del.addEventListener("click",async()=>{if(confirm("Remove this claim?")){const {error}=await db.from("writing_studio_research_claims").delete().eq("claim_id",c.claim_id);if(error)showResearchError(error);else await loadResearchDesk()}});row.append(del)}card.append(p,sources,row);host.append(card)})}
function insertResearchCitation(s){if(!activeDocument||!researchCanEdit())return;const text=researchInText(s)+" ";if(quill){const r=quill.getSelection(true)||{index:quill.getLength()-1};quill.insertText(r.index,text,"user");quill.setSelection(r.index+text.length,0,"silent")}else{const el=$("wsEditorText");el.focus();el.setRangeText(text,el.selectionStart,el.selectionEnd,"end")}scheduleSave();updateEditorMetrics();$("wsResearchSourceStatus").textContent="Citation inserted. Check page details and style before submission."}
async function copyResearchBibliography(){if(!researchSources.length){$("wsResearchBibliographyStatus").textContent="Add sources first.";return}const text=[...researchSources].sort((a,b)=>researchReference(a).localeCompare(researchReference(b))).map(researchReference).join("\n\n");try{await navigator.clipboard.writeText(text);$("wsResearchBibliographyStatus").textContent=researchSources.length+" references copied. Verify each against its source."}catch{$("wsResearchBibliographyStatus").textContent="Clipboard unavailable."}}

async function loadProjects(){
 // Scoped RPC returns owned projects plus projects explicitly shared with this account.
 const {data,error}=await db.rpc("list_my_writing_studio_projects");if(error)throw error;projects=data||[];
 const resume=resumeState();
 renderProjects();
 if(resume.projectId){activeProject=projects.find(p=>p.project_id===resume.projectId)||null;}else{activeProject=null;}activeProjectRole=null;activeDocumentRole=null;
 documents=[];activeDocument=null;
 $("wsProjectView").hidden=true;$("wsEditor").hidden=true;$("wsPlanningView").hidden=true;$("wsWelcome").hidden=false;$("wsNewDocument").disabled=true;
 if(activeProject){
  const roleResult=await db.rpc("writing_studio_project_role",{p_project_id:activeProject.project_id,p_document_id:null});if(roleResult.error)throw roleResult.error;activeProjectRole=roleResult.data||null;
  const {data:docs,error:docError}=await db.from("writing_studio_documents").select("*").eq("project_id",activeProject.project_id).order("sequence_order",{ascending:true}).order("chapter_number",{ascending:true,nullsFirst:false}).order("created_at",{ascending:true});
  if(docError)throw docError;documents=docs||[];renderDocuments();renderProjects();
  $("wsProjectTitle").textContent=activeProject.title;$("wsProjectDescription").textContent=projectProfileText(activeProject);$("wsProjectTypeLabel").textContent=projectTypeLabel(activeProject)+" PROJECT";await applyProjectPermissions();await loadProjectInvitations();
  loadResearchDesk().catch(showResearchError);
  $("wsEditorialBrief").value=activeProject.editorial_brief||"";$("wsContinuityNotes").value=activeProject.continuity_notes||"";loadManuscriptIntelligence();await applyProjectPermissions();$("wsEmptyProject").hidden=documents.length>0;await applyProjectPermissions();$("wsExportProjectScrivener").disabled=false;
  if(resume.documentId&&documents.some(d=>d.document_id===resume.documentId)){await openDocument(resume.documentId);}
  else if(resume.view==="project"){await showProjectsHome();$("wsProjectsBrowser").hidden=true;$("wsProjectView").hidden=false;$("wsWelcome").hidden=true;studioView="project";}
 }
 if(!activeProject)renderDocuments();
 loadAdvancedManuscriptTools().catch(showError);
 updateHomeRecent();
 if(!activeProject&&projects.length===0){$("wsWelcomeNewProject").textContent="CREATE YOUR FIRST PROJECT";}
 if(resume.view==="planning")await showPlanningView();
 else if(resume.view==="projects")await showProjectsHome();
 else if(resume.view==="project"&&activeProject){$("wsProjectsBrowser").hidden=true;$("wsProjectView").hidden=false;$("wsWelcome").hidden=true;studioView="project";}
 else if(resume.view!=="document"&&resume.view!=="project"&&resume.view!=="planning"){await showStudioHome();}
 status("PRIVATE WORKSPACE · READY");
}
async function showProjectsHome(){if(hasPendingDocumentChanges())await saveDocument();studioView="projects";$("wsWelcome").hidden=true;$("wsPlanningView").hidden=true;$("wsEditor").hidden=true;$("wsProjectView").hidden=true;$("wsProjectsBrowser").hidden=false;$("wsNewDocument").disabled=true;renderProjects();renderProjectCards();rememberLocation(activeProject?.project_id||null,null,"projects");status("CHOOSE A PROJECT TO REVISE");}
async function showStudioHome(){if(hasPendingDocumentChanges())await saveDocument();studioView="home";activeDocument=null;$("wsEditor").hidden=true;$("wsProjectView").hidden=true;$("wsPlanningView").hidden=true;$("wsProjectsBrowser").hidden=true;$("wsWelcome").hidden=false;$("wsNewDocument").disabled=true;renderProjects();updateHomeRecent();rememberLocation(activeProject?.project_id||null,null,"home");status("WRITING STUDIO HOME");}
async function showPlanningView(){if(hasPendingDocumentChanges())await saveDocument();studioView="planning";$("wsWelcome").hidden=true;$("wsProjectView").hidden=true;$("wsEditor").hidden=true;$("wsProjectsBrowser").hidden=true;$("wsPlanningView").hidden=false;renderPlanningProjects();if(!$("wsPlanningNotes").value){try{$("wsPlanningNotes").value=localStorage.getItem("orlong-writing-planning:"+user.id)||"";}catch{}}rememberLocation(activeProject?.project_id||null,null,"planning");status("PLANNING & DEVELOPMENT");}
function updateHomeRecent(){const host=$("wsHomeRecent");if(!host)return;host.replaceChildren();if(!projects.length)return;const label=document.createElement("p");label.className="eyebrow";label.textContent="RECENT PROJECTS";host.append(label);projects.slice(0,4).forEach(p=>{const b=document.createElement("button");b.type="button";b.textContent=p.title;b.addEventListener("click",()=>selectProject(p.project_id).catch(showError));host.append(b);});}
function planningPrompt(kind){const map={scene:"SCENE DEVELOPMENT\nPurpose: What changes by the end?\nPoint of view: What does the viewpoint character want?\nConflict: What stands in the way?\nTurning point: What changes the direction?\nConsequence: What is different afterward?",character:"CHARACTER DEVELOPMENT\nObjective: What does this character want?\nNeed: What do they need but refuse to admit?\nContradiction: Where do their beliefs and actions conflict?\nArc: What pressure could change them?",dialogue:"DIALOGUE PLANNING\nSpeakers: What does each person want?\nSubtext: What are they avoiding saying?\nVoice: What distinguishes their rhythm and vocabulary?\nShift: What changes during the exchange?",world:"WORLD & SETTING\nSensory anchors: What can be seen, heard, felt, smelled or tasted?\nAtmosphere: What mood does the place create?\nRules: What constraints govern this place?\nContinuity: What details must remain consistent?",academic:"ACADEMIC WRITING PLAN\nResearch question: What precise question will this paper answer?\nWorking thesis: What is your current answer, and how will you qualify it?\nAbstract: What problem, method, central finding and contribution will you summarise?\nIntroduction: Establish context, significance, scope and the research question.\nLiterature review: Group existing scholarship by theme, debate and gap.\nConceptual framework: Which concepts or theories guide the analysis?\nMethodology: What data or material will you use, and why is the method appropriate?\nFindings: What does the evidence show? Separate results from interpretation where needed.\nDiscussion: Explain what the findings mean, how they relate to prior research and where counterarguments matter.\nLimitations: What can your evidence not establish?\nConclusion: Answer the research question and state the contribution without introducing unsupported claims.\nReferences: Check every in-text citation against the final reference list.",revision:"REVISION PLAN\nStructure: Does every section serve a purpose?\nClarity: Where might a reader become confused?\nPace: Which passages slow or rush the experience?\nConsistency: What details must be checked across the manuscript?"};return map[kind]||"";}
function insertPlanningPrompt(kind){const p=planningPrompt(kind),el=$("wsPlanningNotes");el.value+=(el.value.trim()?"\n\n":"")+p;el.focus();el.dispatchEvent(new Event("input",{bubbles:true}));$("wsPlanningStatus").textContent="Planning framework added to your notes. Save it into a project when ready."; }
function initRichEditor(){
 if(!window.Quill){$("wsRichEditor").hidden=true;$("wsEditorText").classList.remove("ws-legacy-buffer");$("wsEditorText").placeholder="Rich-text engine unavailable. You can still edit plain text; try refreshing to restore formatting tools.";return;}
 quill=new Quill("#wsRichEditor",{theme:"snow",placeholder:"Import or paste an existing draft here to begin revising. Your changes save automatically.",formats:["bold","italic","underline","strike","header","blockquote","list","link","align","indent","background"],modules:{toolbar:false,history:{delay:1000,maxStack:150,userOnly:true}}});
 const editable=$("wsRichEditor").querySelector(".ql-editor");if(editable){editable.setAttribute("role","textbox");editable.setAttribute("aria-label","Manuscript text");editable.setAttribute("aria-multiline","true");editable.setAttribute("spellcheck","true");editable.setAttribute("autocapitalize","sentences");}
 quill.root.addEventListener("click",()=>{window.setTimeout(()=>showIssuePopoverAtSelection(),0);});
 quill.root.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="f"){e.preventDefault();$("wsFindPanel").hidden=false;$("wsFindText").focus();}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();saveDocument().catch(showError);}
 });
 quill.on("text-change",()=>{syncEditorBuffer();if(activeDocument){updateEditorMetrics();scheduleSave();scheduleAnalysis();}});
 window.OrlongWritingStudio=window.OrlongWritingStudio||{};
 window.OrlongWritingStudio.editor=Object.freeze({
  getHTML:()=>editorHtml(),getText:()=>editorText(),setHTML:value=>loadRichContent(value),
  focus:()=>quill?.focus(),format:(name,value=true)=>quill?.format(name,value,"user"),
  getSelection:()=>quill?.getSelection()||null
 });
}
function editorHtml(){
 if(!quill)return plainTextToHtml($("wsEditorText").value);
 return quill.getSemanticHTML().replace(/background-color:\s*(?:rgb\([^)]*\)|#[\da-f]{3,8})\s*;?/gi,"");
}
function editorText(){return quill?quill.getText().replace(/\n$/,""):$("wsEditorText").value;}
function syncEditorBuffer(){$("wsEditorText").value=editorText();}
function escHtml(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function plainTextToHtml(text){
 const lines=String(text||"").replace(/\r/g,"").split("\n"),out=[];let para=[];
 const flush=()=>{if(para.length){out.push("<p>"+para.map(x=>escHtml(x).replace(/\\*\\*(.+?)\\*\\*/g,"<strong>$1</strong>").replace(/\\*(.+?)\\*/g,"<em>$1</em>")).join("<br>")+"</p>");para=[];}};
 for(const line of lines){if(!line.trim()){flush();continue;}let m;if((m=line.match(/^(#{1,3})\s+(.*)$/))){flush();const tag="h"+Math.min(3,m[1].length+1);out.push("<"+tag+">"+escHtml(m[2])+"</"+tag+">");}else if(/^>\s?/.test(line)){flush();out.push("<blockquote><p>"+escHtml(line.replace(/^>\s?/,""))+"</p></blockquote>");}else if(/^[-*+]\s+/.test(line)){flush();out.push("<ul><li>"+escHtml(line.replace(/^[-*+]\s+/,""))+"</li></ul>");}else para.push(line);}
 flush();return out.join("")||"<p><br></p>";
}
function cleanEditorHtml(raw){
 const parsed=new DOMParser().parseFromString(String(raw||""),"text/html"),allowed=new Set(["P","BR","H1","H2","H3","STRONG","B","EM","I","U","S","UL","OL","LI","BLOCKQUOTE","A","HR"]);
 const clean=node=>{[...node.childNodes].forEach(child=>{if(child.nodeType===Node.COMMENT_NODE){child.remove();return;}if(child.nodeType!==Node.ELEMENT_NODE)return;const tag=child.tagName;if(!allowed.has(tag)){const frag=document.createDocumentFragment();while(child.firstChild)frag.append(child.firstChild);child.replaceWith(frag);clean(node);return;}[...child.attributes].forEach(a=>{if(tag==="A"&&a.name==="href"&&/^(https?:|mailto:)/i.test(a.value))return;child.removeAttribute(a.name);});clean(child);if(tag==="A"){child.setAttribute("rel","noopener noreferrer");child.setAttribute("target","_blank");}});};clean(parsed.body);return parsed.body.innerHTML||"<p><br></p>";
}
function storedContentToHtml(content){const raw=String(content||"");if(!raw.trim())return "<p><br></p>";if(/<\/?(?:p|div|h[1-6]|ul|ol|li|blockquote|strong|em|u|br|a)\b/i.test(raw))return cleanEditorHtml(raw);return plainTextToHtml(raw);}
function loadRichContent(content){const html=storedContentToHtml(content);if(quill){const delta=quill.clipboard.convert({html,text:""});quill.setContents(delta,"silent");syncEditorBuffer();quill.history.clear();quill.setSelection(0,0,"silent");}else $("wsEditorText").value=htmlToPlainText(html);}
function htmlToPlainText(html){const parsed=new DOMParser().parseFromString(String(html||""),"text/html");parsed.querySelectorAll("p,div,h1,h2,h3,li,blockquote").forEach(el=>el.append(document.createTextNode("\n")));return (parsed.body.textContent||"").replace(/\n{3,}/g,"\n\n").trim();}
function docText(doc){return String(doc?.content||"").trim().startsWith("<")?htmlToPlainText(doc.content):String(doc?.content||"");}
function formatRichText(kind,button){
 if(!quill){const t=$("wsEditorText");if(kind==="bold")t.setRangeText("**"+t.value.slice(t.selectionStart,t.selectionEnd)+"**",t.selectionStart,t.selectionEnd,"select");else if(kind==="italic")t.setRangeText("*"+t.value.slice(t.selectionStart,t.selectionEnd)+"*",t.selectionStart,t.selectionEnd,"select");scheduleSave();return;}quill.focus();const f=quill.getFormat();
 if(["bold","italic","underline","strike"].includes(kind))quill.format(kind,!f[kind],"user");
 else if(kind==="heading")quill.format("header",f.header?false:2,"user");
 else if(kind==="quote")quill.format("blockquote",!f.blockquote,"user");
 else if(kind==="list")quill.format("list",f.list==="bullet"?false:"bullet","user");
 else if(kind==="ordered")quill.format("list",f.list==="ordered"?false:"ordered","user");
 else if(kind==="link"){const url=prompt("Enter a link URL (https:// or mailto:):",f.link||"https://");if(url&&/^(https?:\/\/|mailto:)/i.test(url))quill.format("link",url,"user");}
 button?.setAttribute("aria-pressed",String(Boolean(quill.getFormat()[kind])));
}

function renderProjectCards(){
 const host=$("wsProjectCards");host.replaceChildren();
 if(!projects.length){const empty=document.createElement("div");empty.className="ws-projects-empty";empty.innerHTML="<h3>YOUR WORKSPACE IS READY</h3><p>You haven't created a project yet. Start with a manuscript, academic or research project. Then add chapters and documents to revise.</p><button type='button' class='primary' id='wsProjectsEmptyNew'>＋ CREATE YOUR FIRST PROJECT</button>";host.append(empty);$("wsProjectsEmptyNew").addEventListener("click",()=>openProjectDialog());return;}
 projects.forEach(p=>{const b=document.createElement("button");b.type="button";b.className="ws-project-card";b.innerHTML="<span class='project-card-type'>"+esc(p.project_type||"fiction").toUpperCase()+" PROJECT</span><strong>"+esc(p.title)+"</strong><small>"+esc(projectProfileText(p)||"Set up this project’s reader, purpose and writing profile in Project Settings.")+"</small><small>Open project to view its documents</small><span class='workflow-cta'>OPEN PROJECT →</span>";b.addEventListener("click",()=>selectProject(p.project_id).catch(showError));host.append(b);});
}
function renderPlanningProjects(){const s=$("wsPlanningProjectSelect"),old=s.value;s.replaceChildren();const first=document.createElement("option");first.value="";first.textContent="Choose a project…";s.append(first);projects.forEach(p=>{const o=document.createElement("option");o.value=p.project_id;o.textContent=p.title;s.append(o);});s.value=activeProject?.project_id||old||"";}
async function savePlanningDocument(){
 const notes=$("wsPlanningNotes").value.trim(),projectId=$("wsPlanningProjectSelect").value;if(!notes){$("wsPlanningStatus").textContent="Add some planning notes first.";return;}if(!projectId){$("wsPlanningStatus").textContent="Choose a project before saving.";return;}
 const p=projects.find(x=>x.project_id===projectId);const {data,error}=await db.from("writing_studio_documents").insert({project_id:projectId,owner_user_id:p.owner_user_id,title:"Planning Notes — "+new Date().toLocaleDateString(),document_type:"notes",chapter_number:null,sequence_order:0,content:plainTextToHtml(notes),word_count:countWords(notes)}).select().single();if(error)throw error;
 $("wsPlanningStatus").textContent="Saved to "+p.title+". Opening your new project document…";await selectProject(projectId);await openDocument(data.document_id);
}
function renderProjects(){
 $("wsProjectCount").textContent=projects.length;$("wsProjectList").replaceChildren();
 if(!projects.length){const p=document.createElement("p");p.className="muted";p.textContent="No projects yet.";$("wsProjectList").append(p);return;}
 projects.forEach(p=>{const b=document.createElement("button");b.type="button";b.className="project-item"+(activeProject?.project_id===p.project_id?" active":"");b.innerHTML='<span class="project-icon">✧</span><span>'+esc(p.title)+'</span>';b.addEventListener("click",()=>selectProject(p.project_id).catch(showError));$("wsProjectList").append(b);});
}
function hasPendingDocumentChanges(){return Boolean(activeDocument&&( editorHtml()!==lastSavedContent||$("wsDocumentTitle").value.trim()!==activeDocument.title||$("wsDocumentType").value!==activeDocument.document_type||String($("wsChapterNumber").value||"")!==String(activeDocument.chapter_number??"")||Number($("wsSequenceOrder").value||0)!==Number(activeDocument.sequence_order||0)||JSON.stringify(quizValues())!==JSON.stringify(activeDocument.quiz_questions||[])));}
async function selectProject(id){
 if(hasPendingDocumentChanges())await saveDocument();
 const nextProject=projects.find(p=>p.project_id===id);if(!nextProject)return;
 if(activeProject?.project_id===id&&studioView==="project")return;
 status("OPENING PROJECT…");
 const roleResult=await db.rpc("writing_studio_project_role",{p_project_id:id,p_document_id:null});if(roleResult.error)throw roleResult.error;
 const {data,error}=await db.from("writing_studio_documents").select("*").eq("project_id",id).order("sequence_order",{ascending:true}).order("chapter_number",{ascending:true,nullsFirst:false}).order("created_at",{ascending:true});if(error)throw error;
 activeProject=nextProject;activeDocument=null;activeProjectRole=roleResult.data||null;documents=data||[];
 $("wsProjectTitle").textContent=activeProject.title;$("wsProjectDescription").textContent=projectProfileText(activeProject);$("wsProjectTypeLabel").textContent=(activeProject.project_type||"fiction").toUpperCase()+" PROJECT";await applyProjectPermissions();await loadProjectInvitations();
 $("wsEditorialBrief").value=activeProject.editorial_brief||"";$("wsContinuityNotes").value=activeProject.continuity_notes||"";loadManuscriptIntelligence();$("wsEmptyProject").hidden=documents.length>0;
 renderDocuments();renderProjects();populateIntelChapterOptions();
 $("wsWelcome").hidden=true;$("wsPlanningView").hidden=true;$("wsProjectsBrowser").hidden=true;$("wsProjectView").hidden=false;$("wsEditor").hidden=true;await applyProjectPermissions();$("wsExportProjectScrivener").disabled=false;
 studioView="project";rememberLocation(activeProject.project_id,null,"project");updateContextualReviewTarget();loadAdvancedManuscriptTools().catch(showError);status("PROJECT READY");
}
function renderDocuments(){
 $("wsDocumentCount").textContent=documents.length;$("wsDocumentList").replaceChildren();
 if(!documents.length){const p=document.createElement("p");p.className="muted";p.textContent="No documents in this project yet.";$("wsDocumentList").append(p);populateIntelChapterOptions();renderProjectStatistics();return;}
 documents.forEach(d=>{
  const row=document.createElement("div");row.className="document-row"+(activeDocument?.document_id===d.document_id?" active":"");
  const open=document.createElement("button");open.type="button";open.className="document-item";open.setAttribute("aria-label","Open "+d.title);
  const glyph=document.createElement("span");glyph.textContent="▤";const info=document.createElement("span");info.textContent=(d.document_type==="chapter"&&d.chapter_number?"CH. "+d.chapter_number+" · ":"")+d.title;
  const small=document.createElement("small");small.textContent=countWords(docText(d)).toLocaleString()+" WORDS";info.append(small);open.append(glyph,info);open.addEventListener("click",()=>openDocument(d.document_id).catch(showError));
  const del=document.createElement("button");del.type="button";del.className="document-delete";del.hidden=activeProject?.owner_user_id!==user?.id;del.textContent="×";del.title="Delete "+d.title;del.setAttribute("aria-label","Delete "+d.title);del.addEventListener("click",()=>deleteDocument(d.document_id).catch(showError));
  row.append(open,del);$("wsDocumentList").append(row);
 });
 populateIntelChapterOptions();renderProjectStatistics();
}
const PROFILE_PREFIX="ORLONG_PROFILE_V1:";
const PROFILE_FIELDS=["subject","genre","audience","age","purpose","tone","narrative"];
function projectProfile(project){const raw=String(project?.description||"");if(raw.startsWith(PROFILE_PREFIX)){try{return JSON.parse(raw.slice(PROFILE_PREFIX.length))||{};}catch{}}return {legacy:raw};}
function projectProfileText(project){const p=projectProfile(project);return [...PROFILE_FIELDS.map(k=>p[k]).filter(Boolean),p.legacy].filter(Boolean).join(" · ");}
function profileSelect(id,value){const el=$(id);if(el)el.value=value||"";}
function openProjectDialog(project=null){
 const profile=projectProfile(project);
 $("wsProjectId").value=project?.project_id||"";$("wsProjectName").value=project?.title||"";$("wsProjectKind").value=project?.project_type||"fiction";
 PROFILE_FIELDS.forEach(k=>profileSelect("wsProfile"+k.charAt(0).toUpperCase()+k.slice(1),profile[k]||""));$("wsProfileLegacy").value=profile.legacy||"";
 $("wsProjectDialogTitle").textContent=project?"PROJECT SETTINGS":"CREATE A PROJECT";$("wsProjectMessage").textContent="";$("wsProjectDialog").showModal();
}
async function saveProject(e){
 e.preventDefault();const id=$("wsProjectId").value;const profile=Object.fromEntries(PROFILE_FIELDS.map(k=>[k,$("wsProfile"+k.charAt(0).toUpperCase()+k.slice(1)).value]));profile.legacy=$("wsProfileLegacy").value||"";if(id){const existing=projects.find(p=>p.project_id===id);profile.intelligence=projectProfile(existing).intelligence||{};}const payload={owner_user_id:user.id,title:$("wsProjectName").value.trim(),project_type:$("wsProjectKind").value,description:PROFILE_PREFIX+JSON.stringify(profile),updated_at:new Date().toISOString()};
 if(!payload.title){$("wsProjectMessage").textContent="Give your project a name.";return;}
 const button=$("wsSaveProject");button.disabled=true;
 try{let q;if(id)q=await db.from("writing_studio_projects").update(payload).eq("project_id",id).select().single();else q=await db.from("writing_studio_projects").insert(payload).select().single();if(q.error)throw q.error;
 $("wsProjectDialog").close();await loadProjects();if(!id)await selectProject(q.data.project_id);status("PROJECT SAVED");}catch(err){$("wsProjectMessage").textContent=err.message;}finally{button.disabled=false;}
}
async function saveProjectContext(){
 if(!activeProject)return;const b=$("wsSaveContext");b.disabled=true;
 try{const {error}=await db.from("writing_studio_projects").update({editorial_brief:$("wsEditorialBrief").value,continuity_notes:$("wsContinuityNotes").value,updated_at:new Date().toISOString()}).eq("project_id",activeProject.project_id);if(error)throw error;activeProject.editorial_brief=$("wsEditorialBrief").value;activeProject.continuity_notes=$("wsContinuityNotes").value;$("wsContextStatus").textContent="Saved · applied to project analysis";status("PROJECT GUIDANCE SAVED");runContinuity(false);}finally{b.disabled=false;}
}

function buildAiManuscriptContext(passage){
 const data=manuscriptIntelValues();
 const text=String(passage||"").toLocaleLowerCase();
 const characters=intelRows(data.characters||"").filter(row=>row[0]&&text.includes(row[0].toLocaleLowerCase())).slice(0,5);
 const canon=intelRows(data.canon||"").filter(row=>row[0]&&row[0].split(/\\s+/).some(term=>term.length>4&&text.includes(term.toLocaleLowerCase()))).slice(0,8);
 const threads=intelRows(data.threads||"").slice(0,5);
 const timeline=intelRows(data.timeline||"").slice(0,6);
 return [
  characters.length?"RELEVANT CHARACTER DOSSIERS:\\n"+characters.map(x=>x.join(" | ")).join("\\n"):"",
  canon.length?"RELEVANT CANON FACTS:\\n"+canon.map(x=>x.join(" | ")).join("\\n"):"",
  timeline.length?"PROJECT EVENT ORDER:\\n"+timeline.map(x=>x.slice(0,2).join(" | ")).join("\\n"):"",
  threads.length?"OPEN PLOT THREADS (do not resolve or spoil these):\\n"+threads.map(x=>x.join(" | ")).join("\\n"):""
 ].filter(Boolean).join("\\n\\n").slice(0,6500);
}
const INTEL_FIELDS={
 characters:[["name","Character name"],["role","Role / story function"],["motivation","Motivation cues (comma / semicolon separated)"],["conflict","Fear / conflict cues (comma / semicolon separated)"],["development","Character development"],["voice","Voice markers (comma / semicolon separated)"],["aliases","Other names or spellings (comma separated)"],["appearance","Physical details to track (comma / semicolon separated)"],["relationships","Relationship details to track (comma / semicolon separated)"],["knowledge","Knowledge or secrets they must not know yet"],["knowledgeEvidence","Phrase marking when they learn it (optional)"]],
 canon:[["fact","Established fact or rule"],["evidence","Distinctive wording in manuscript (optional)"]],
 timeline:[["order","Order"],["event","Event"],["evidence","Distinctive wording in manuscript"]],
 threads:[["thread","Mystery / plot thread"],["begins","Where it begins"],["payoff","Intended payoff / current status"],["evidence","Distinctive wording in manuscript (optional)"],["setupEvidence","Distinctive wording from the setup (optional)"],["payoffEvidence","Distinctive wording from the payoff (optional)"]]
};
function renderIntelEntries(kind,rows=[]){
 const host=$("wsIntel"+kind[0].toUpperCase()+kind.slice(1));host.replaceChildren();
 rows.forEach(values=>{
  const card=document.createElement("div");card.className="ws-intel-entry";
  const top=document.createElement("div");top.className="ws-intel-entry-top";
  const title=document.createElement("strong");const titleIndex=kind==="timeline"?1:0;title.textContent=values[titleIndex]||"New entry";
  const remove=document.createElement("button");remove.type="button";remove.className="ws-intel-remove";remove.textContent="REMOVE";remove.addEventListener("click",()=>{card.remove();updateManuscriptIntelCounts();});
  top.append(title,remove);card.append(top);
  const fields=document.createElement("div");fields.className="ws-intel-entry-fields";
  INTEL_FIELDS[kind].forEach(([key,placeholder],index)=>{
   const input=document.createElement("input");input.type="text";input.dataset.intelField=key;input.placeholder=placeholder;input.value=values[index]||"";
   if(index===titleIndex)input.classList.add("primary-field");
   input.addEventListener("input",()=>{if(index===titleIndex)title.textContent=input.value||"New entry";updateManuscriptIntelCounts();});
   fields.append(input);
  });
  card.append(fields);host.append(card);
 });
 updateManuscriptIntelCounts();
}
function addIntelEntry(kind){
 const host=$("wsIntel"+kind[0].toUpperCase()+kind.slice(1));
 const rows=intelRowsFromUI(kind);rows.push([]);
 renderIntelEntries(kind,rows);
 host.lastElementChild?.querySelector("input")?.focus();
}
function intelRowsFromUI(kind){
 const host=$("wsIntel"+kind[0].toUpperCase()+kind.slice(1));
 return [...host.querySelectorAll(".ws-intel-entry")].map(card=>INTEL_FIELDS[kind].map(([key])=>card.querySelector('[data-intel-field="'+key+'"]')?.value.trim()||"")).filter(row=>row.some(Boolean));
}
function manuscriptIntelValues(){
 return Object.fromEntries(Object.keys(INTEL_FIELDS).map(kind=>[kind,intelRowsFromUI(kind).map(row=>row.join(" | ")).join("\n")]));
}
function setManuscriptIntelTab(name){
 document.querySelectorAll("[data-intel-tab]").forEach(button=>{const active=button.dataset.intelTab===name;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));});
 document.querySelectorAll("[data-intel-panel]").forEach(panel=>{const active=panel.dataset.intelPanel===name;panel.classList.toggle("active",active);panel.hidden=!active;});
}
function updateManuscriptIntelCounts(){
 const values=manuscriptIntelValues();
 [["characters","wsIntelCharacterCount"],["canon","wsIntelCanonCount"],["timeline","wsIntelTimelineCount"],["threads","wsIntelThreadCount"]].forEach(([key,id])=>{$(id).textContent=String(intelRows(values[key]).length);});
}
function loadManuscriptIntelligence(){
 const data=projectProfile(activeProject).intelligence||{};
 Object.keys(INTEL_FIELDS).forEach(kind=>renderIntelEntries(kind,intelRows(data[kind]||"")));
 $("wsIntelReport").hidden=true;$("wsIntelReport").replaceChildren();$("wsIntelArcReport").hidden=true;$("wsIntelArcReport").replaceChildren();$("wsIntelArcStatus").textContent="Select a character and load the free local model in a chapter editor.";$("wsIntelStatus").textContent="Your reference guide is saved with this project.";
 populateArcCharacterOptions();
 populateIntelChapterOptions();
 updateContextualReviewTarget();
 setManuscriptIntelTab("characters");
}
function populateIntelChapterOptions(){
 const select=$("wsIntelChapterSelect");if(!select)return;
 const previous=activeDocument?.document_id||select.value;
 select.replaceChildren();
 const first=document.createElement("option");first.value="";first.textContent=documents.length?"Choose a chapter…":"No documents in this project";select.append(first);
 [...documents].sort((a,b)=>(Number(a.sequence_order)||0)-(Number(b.sequence_order)||0)||(Number(a.chapter_number)||0)-(Number(b.chapter_number)||0)).forEach(doc=>{const option=document.createElement("option");option.value=doc.document_id;option.textContent=(doc.document_type==="chapter"&&doc.chapter_number?"Chapter "+doc.chapter_number+" · ":"")+(doc.title||"Untitled document");select.append(option);});
 if([...select.options].some(option=>option.value===previous))select.value=previous;
}
function selectIntelChapter(){
 const id=$("wsIntelChapterSelect").value;activeDocument=documents.find(doc=>doc.document_id===id)||null;
 renderDocuments();updateContextualReviewTarget();
 if(activeDocument){$("wsIntelStatus").textContent="Selected for contextual review: "+activeDocument.title+". Open it to load the local model if needed.";}else $("wsIntelStatus").textContent="Choose a chapter to review.";
}
function updateContextualReviewTarget(){
 const label=$("wsContextualTarget"),button=$("wsRunContextual");
 if(!label||!button)return;
 const selected=activeDocument&&documents.some(d=>d.document_id===activeDocument.document_id);
 const chapterSelect=$("wsIntelChapterSelect"),openChapterButton=$("wsIntelOpenChapter");
 if(chapterSelect&&activeDocument&&documents.some(d=>d.document_id===activeDocument.document_id))chapterSelect.value=activeDocument.document_id;
 label.textContent=selected?"Selected chapter: "+(activeDocument.title||"Untitled chapter"):"Choose a chapter in the selector below";
 if(openChapterButton)openChapterButton.disabled=!chapterSelect?.value;
 $("wsIntelModelStatus").textContent=localAiGenerator?"LOCAL MODEL READY · Select a chapter and click DEEP CONTEXT REVIEW.":"Choose a chapter, then click LOAD LOCAL MODEL HERE. You can run the review without leaving this panel.";
 const loadButton=$("wsIntelLoadModel");if(loadButton){loadButton.disabled=!!localAiGenerator;loadButton.textContent=localAiGenerator?"✓ LOCAL MODEL READY":"↓ LOAD LOCAL MODEL HERE";}
 button.disabled=!selected||!localAiGenerator;
 button.title=!selected?"Open a chapter from the Documents list, then return to this panel.":!localAiGenerator?"Load the free local model in the chapter editor first.":"Review the selected chapter with surrounding context.";
 const arcButton=$("wsRunCharacterArc"),arcSelect=$("wsIntelArcCharacter");
 if(arcButton&&arcSelect)arcButton.disabled=!localAiGenerator||!arcSelect.value||!documents.length;
}
async function saveManuscriptIntelligence(){
 if(!activeProject)return;
 const button=$("wsSaveIntelligence");button.disabled=true;
 try{
  const profile=projectProfile(activeProject);profile.intelligence=manuscriptIntelValues();
  const {error}=await db.from("writing_studio_projects").update({description:PROFILE_PREFIX+JSON.stringify(profile),updated_at:new Date().toISOString()}).eq("project_id",activeProject.project_id);
  if(error)throw error;
  activeProject.description=PROFILE_PREFIX+JSON.stringify(profile);
  populateArcCharacterOptions();populateIntelChapterOptions();updateContextualReviewTarget();
  $("wsIntelStatus").textContent="Saved privately with this project.";
  status("MANUSCRIPT REFERENCE GUIDE SAVED");
 }finally{button.disabled=false;}
}
function intelRows(value){return String(value||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>line.split("|").map(x=>x.trim()));}
function intelSnippet(body,term){
 const lower=body.toLocaleLowerCase(),needle=String(term||"").toLocaleLowerCase();if(!needle)return "";
 const at=lower.indexOf(needle);if(at<0)return "";
 return "…"+body.slice(Math.max(0,at-95),Math.min(body.length,at+needle.length+125)).replace(/\s+/g," ").trim()+"…";
}
function intelCard(title,tag,body,level="info",sourceDoc=null,searchPhrase=""){
 const card=document.createElement("article");card.className="ws-intel-card "+level;
 const head=document.createElement("div");head.className="ws-intel-card-head";
 const h=document.createElement("strong");h.textContent=title;
 const badge=document.createElement("span");badge.textContent=tag;
 head.append(h,badge);const p=document.createElement("p");p.textContent=body;card.append(head,p);
 if(sourceDoc){const action=document.createElement("button");action.type="button";action.className="ws-intel-evidence-link";action.textContent="OPEN IN MANUSCRIPT ↗";action.addEventListener("click",()=>openIntelEvidence(sourceDoc.document_id,searchPhrase).catch(showError));card.append(action);}
 return card;
}
async function openIntelEvidence(documentId,phrase){
 await openDocument(documentId);
 if(phrase){$("wsFindText").value=phrase;$("wsFindPanel").hidden=false;findNext();}
}
function runManuscriptIntelligence(){
 if(!activeProject)return;
 const report=$("wsIntelReport");report.replaceChildren();report.hidden=false;
 const docs=[...documents].sort((a,b)=>(Number(a.sequence_order)||0)-(Number(b.sequence_order)||0)||(Number(a.chapter_number)||0)-(Number(b.chapter_number)||0));
 if(!docs.length){report.append(intelCard("Add manuscript documents first","NO DOCUMENTS","Create or import chapters before running a cross-chapter analysis.","review"));$("wsIntelStatus").textContent="No documents to analyse.";return;}
 const bodies=docs.map((d,index)=>({doc:d,index,body:docText(d),lower:docText(d).toLocaleLowerCase()}));
 const intel=manuscriptIntelValues();
  const characters=intelRows(intel.characters),canon=intelRows(intel.canon),timeline=intelRows(intel.timeline),threads=intelRows(intel.threads);
 let checked=0,matched=0,review=0;
 const section=(name,description)=>{const el=document.createElement("section");el.className="ws-intel-section";const h=document.createElement("h3");h.textContent=name;const p=document.createElement("p");p.className="ws-intel-section-note";p.textContent=description;el.append(h,p);report.append(el);return el;};
 const overview=section("AT A GLANCE","A map of the manuscript currently included in this project.");
 const wordTotal=bodies.reduce((n,x)=>n+countWords(x.body),0);
 overview.append(intelCard(docs.length+" chapters / documents","INDEXED",wordTotal.toLocaleString()+" words analysed across "+docs.length+" documents."));
 const charSection=section("CHARACTER APPEARANCES","A chapter-by-chapter presence map using each character's name and optional aliases.");
 if(!characters.length)charSection.append(intelCard("Add your main characters","READY WHEN YOU ARE","Use the Characters tab to add a character dossier. Include aliases in the final field when names vary."));
 characters.forEach(row=>{
  const name=row[0];if(!name)return;
  const aliases=[name,...String(row[6]||"").split(",").map(x=>x.trim()).filter(Boolean)];
  const escaped=aliases.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  const pattern=new RegExp("(^|[^\\p{L}\\p{N}_])(?:"+escaped.join("|")+")(?![\\p{L}\\p{N}_])","iu");
  const hits=bodies.filter(x=>pattern.test(x.body));checked++;if(hits.length)matched++;else review++;
  const details=row.slice(1,6).filter(Boolean).join(" · ")||"No character guidance recorded.";
  charSection.append(intelCard(name,hits.length?hits.length+" DOCUMENTS":"NOT LOCATED",details+(hits.length?"\\nAppears in: "+hits.map(x=>x.doc.title).join(" · "):"\\nCheck spelling or add aliases if this character is present under another name."),hits.length?"info":"review"));
  if(hits.length){hits.slice(0,6).forEach(x=>{const matchedAlias=aliases.find(alias=>x.lower.includes(alias.toLocaleLowerCase()))||name;charSection.append(intelCard(x.doc.title,"CHARACTER EVIDENCE",intelSnippet(x.body,matchedAlias)||"Name / alias found","info",x.doc,matchedAlias));});}
 });
 const characterContinuity=section("CHARACTER CONTINUITY","Checks recorded details and highlights evidence gaps without pretending a keyword scan can judge a full character arc.");
 if(!characters.length)characterContinuity.append(intelCard("Character continuity is ready","ADD DOSSIERS","Add motivations, relationships, physical details, voice guidance and knowledge boundaries in Characters."));
 characters.forEach(row=>{
  const name=row[0];if(!name)return;
  const aliases=[name,...String(row[6]||"").split(",").map(x=>x.trim()).filter(Boolean)];
  const appearances=bodies.filter(x=>aliases.some(alias=>x.lower.includes(alias.toLocaleLowerCase())));
  [["Motivation",row[2]],["Conflict",row[3]],["Character development",row[4]],["Physical details",row[7]],["Relationships",row[8]],["Voice guidance",row[5]]].forEach(([label,value])=>{
   const terms=String(value||"").split(/[;,]/).map(x=>x.trim()).filter(x=>x.length>3);if(!terms.length)return;
   const absent=appearances.filter(doc=>!terms.some(term=>doc.lower.includes(term.toLocaleLowerCase())));
   if(absent.length){review++;characterContinuity.append(intelCard(name+" · "+label,"POSSIBLE CHANGE TO REVIEW","Recorded "+label.toLocaleLowerCase()+" wording was not found verbatim in "+absent.slice(0,5).map(x=>x.doc.title).join(", ")+". This is not proof of a contradiction. Possible fix: compare the relevant passages and update the guide if the change is intentional, or add a precise continuity anchor if it is not.","review"));}
  });
  appearances.forEach(entry=>{
   const quotes=[...entry.body.matchAll(/[“"]([^”"]{8,220})[”"]/g)];
   const attributed=quotes.filter(match=>{const before=entry.body.slice(Math.max(0,match.index-100),match.index).toLocaleLowerCase(),after=entry.body.slice(match.index+match[0].length,match.index+match[0].length+100).toLocaleLowerCase();return aliases.some(alias=>before.includes(alias.toLocaleLowerCase())||after.includes(alias.toLocaleLowerCase()));}).slice(0,2);
   attributed.forEach(match=>characterContinuity.append(intelCard(name+" · dialogue sample","VOICE EVIDENCE · "+entry.doc.title,"“"+match[1].trim()+"” Compare this line with the character's other dialogue to review vocabulary, rhythm and emotional register.","info",entry.doc,match[1].trim())));
  });
  const knowledge=String(row[9]||"").trim(),reveal=String(row[10]||"").trim();
  if(knowledge&&reveal){
   const terms=knowledge.split(/[;,]/).map(x=>x.trim()).filter(x=>x.length>3);
   const revealDoc=bodies.find(x=>x.lower.includes(reveal.toLocaleLowerCase()));
   const earlier=revealDoc?bodies.filter(x=>x.index<revealDoc.index&&terms.some(term=>x.lower.includes(term.toLocaleLowerCase()))):[];
   if(!revealDoc){review++;characterContinuity.append(intelCard(name+" · knowledge boundary","REVEAL ANCHOR NOT FOUND","Could not locate “"+reveal+"”. Possible fix: use a distinctive phrase from the reveal chapter.","review"));}
   else if(earlier.length){review++;characterContinuity.append(intelCard(name+" · possible early knowledge","CHECK BEFORE REVEAL","The tracked knowledge wording appears before the recorded reveal in "+earlier.map(x=>x.doc.title).join(", ")+". This may be narration, foreshadowing or an intentional clue. Possible fix: check whose perspective carries the information, or clarify when the character learns it.","review",earlier[0].doc,terms.find(term=>earlier[0].lower.includes(term.toLocaleLowerCase()))||""));}
   else characterContinuity.append(intelCard(name+" · knowledge boundary","NO EARLY MATCH FOUND","The tracked wording was not found before the reveal anchor. This phrase check cannot prove what the character knows.","info",revealDoc,reveal));
  }
 });
 const canonSection=section("CANON & CONTINUITY","Checks recorded facts against specific phrases, then shows where supporting evidence appears.");
 if(!canon.length)canonSection.append(intelCard("No canon facts recorded","OPTIONAL","Add established facts in the Canon tab. A distinctive evidence phrase improves accuracy."));
 canon.forEach(row=>{
  const fact=row[0];if(!fact)return;
  const anchor=row[1]||fact.split(/\\s+/).filter(x=>x.length>3).slice(0,4).join(" ");
  const hits=bodies.filter(x=>x.lower.includes(anchor.toLocaleLowerCase()));checked++;if(hits.length)matched++;else review++;
  canonSection.append(intelCard(fact,hits.length?"EVIDENCE LOCATED":"NEEDS REVIEW",hits.length?"Evidence phrase “"+anchor+"” appears in "+hits.map(x=>x.doc.title).join(", ")+".":"No exact match for “"+anchor+"”. The fact may be implied or phrased differently; refine the evidence phrase and check manually.",hits.length?"info":"review"));
  if(hits.length)hits.slice(0,4).forEach(x=>canonSection.append(intelCard(x.doc.title,"SUPPORTING TEXT",intelSnippet(x.body,anchor),"info",x.doc,anchor)));
 });
 const timelineSection=section("TIMELINE ORDER CHECK","Compares the manuscript position of each event's evidence phrase with the order you entered.");
 const locatedEvents=[];
 if(!timeline.length)timelineSection.append(intelCard("No timeline recorded","OPTIONAL","Add events in chronological order in the Timeline tab."));
 timeline.forEach((row,i)=>{
  const order=row[0]||String(i+1),event=row[1]||"Untitled event",anchor=row[2]||event;
  const hits=bodies.map(x=>({...x,position:x.lower.indexOf(anchor.toLocaleLowerCase())})).filter(x=>x.position>=0);
  checked++;if(hits.length)matched++;else review++;
  if(hits.length){const first=hits[0];locatedEvents.push({order:Number(order)||i+1,event,docIndex:first.index,position:first.position,doc:first.doc.title});}
  timelineSection.append(intelCard(order+". "+event,hits.length?"EVIDENCE LOCATED":"NOT LOCATED",hits.length?"First located in "+hits[0].doc.title+". Search phrase: “"+anchor+"”.":"Could not locate “"+anchor+"”. Try a phrase that appears verbatim in the relevant chapter.",hits.length?"info":"review",hits[0]?.doc||null,anchor));
 });
 const outOfOrder=[];
 locatedEvents.sort((a,b)=>a.order-b.order);
 for(let i=1;i<locatedEvents.length;i++){const prev=locatedEvents[i-1],cur=locatedEvents[i];if(cur.docIndex<prev.docIndex||(cur.docIndex===prev.docIndex&&cur.position<prev.position))outOfOrder.push({prev,cur});}
 if(outOfOrder.length){review+=outOfOrder.length;outOfOrder.forEach(x=>timelineSection.append(intelCard("Possible sequence conflict","CHECK ORDER",x.cur.event+" appears before the recorded earlier event (“"+x.prev.event+"”). This may be an intentional flashback or non-linear structure; inspect the passages before changing anything.","review")));}
 else if(locatedEvents.length>1)timelineSection.append(intelCard("No obvious order reversal","ORDER CHECKED","The located event anchors appear in the order recorded. This does not prove that every event is chronologically consistent."));
 const developmentSection=section("PLOT SETUP & PAYOFF","Checks whether recorded setup and payoff anchors can be found, and highlights gaps that may need clearer setup or deliberate explanation.");
 threads.forEach(row=>{
  const title=row[0];if(!title)return;
  const start=String(row[4]||"").trim(),payoff=String(row[5]||"").trim();
  const starts=start?bodies.filter(x=>x.lower.includes(start.toLocaleLowerCase())):[],ends=payoff?bodies.filter(x=>x.lower.includes(payoff.toLocaleLowerCase())):[];
  if(start&&!starts.length){review++;developmentSection.append(intelCard(title+" · setup anchor","SETUP NOT LOCATED","Could not find “"+start+"”. Possible fix: use a phrase from the chapter where the thread begins, or confirm the setup is intentionally implicit.","review"));}
  if(payoff&&!ends.length){review++;developmentSection.append(intelCard(title+" · payoff anchor","PAYOFF NOT LOCATED","Could not find “"+payoff+"”. This does not mean the thread is unresolved. Possible fix: update the anchor or confirm the intended status in the Plot Threads guide.","review"));}
  if(starts.length&&ends.length){
   if(ends[0].index<starts[0].index){review++;developmentSection.append(intelCard(title+" · possible payoff before setup","CHECK SEQUENCE","The payoff phrase appears in an earlier document than the setup phrase. This may be deliberate foreshadowing or non-linear storytelling. Possible fix: inspect both passages and confirm the intended reading order.","review",ends[0].doc,payoff));}
   else developmentSection.append(intelCard(title,"SETUP & PAYOFF LOCATED","Setup appears in "+starts[0].doc.title+"; payoff appears in "+ends[0].doc.title+". Check whether the payoff feels earned in context.","info",starts[0].doc,start));
  }
 });
 if(!threads.length)developmentSection.append(intelCard("No plot threads recorded","OPTIONAL","Add setup phrases and intended payoffs to track whether important developments have visible foundations."));
 const threadSection=section("PLOT THREAD TRACKER","Tracks whether a thread's evidence phrase appears; unresolved threads remain valid story choices.");
 if(!threads.length)threadSection.append(intelCard("No plot threads recorded","OPTIONAL","Add mysteries, promises and intended payoffs in the Plot Threads tab."));
 threads.forEach(row=>{
  const title=row[0];if(!title)return;
  const anchor=row[3]||title.split(/\\s+/).filter(x=>x.length>3).slice(0,3).join(" ");
  const hits=bodies.filter(x=>x.lower.includes(anchor.toLocaleLowerCase()));
  threadSection.append(intelCard(title,hits.length?hits.length+" REFERENCES":"NO CLEAR MATCH",(row[1]?"Begins: "+row[1]+". ":"")+(row[2]?"Intended payoff / status: "+row[2]+". ":"")+(hits.length?"Evidence phrase “"+anchor+"” appears in "+hits.map(x=>x.doc.title).join(", ")+".":"No exact match for “"+anchor+"”. This is not a warning that the thread is unresolved."),hits.length?"info":"review",hits[0]?.doc||null,anchor));
 });
 const summary=section("EDITORIAL REVIEW","Specific evidence gaps and possible continuity issues to inspect. These checks never change your manuscript.");
 summary.append(intelCard(checked+" reference checks · "+matched+" evidence matches · "+review+" items to review","REPORT SUMMARY",review?"Review flagged items against their full chapter context. Confirm whether each is a genuine inconsistency, an intentional narrative choice, or simply a phrase that needs a better evidence anchor.":"All current checks found matching evidence. This is a useful scan, not a guarantee that every continuity issue has been detected."));
 summary.append(intelCard("How to interpret this report","IMPORTANT","This analysis uses names, aliases, recorded guidance and exact evidence phrases. It cannot reliably infer thoughts or distinguish every deliberate reveal from an error. Treat each finding as a question to investigate. No manuscript text is changed automatically.","review"));
 $("wsIntelStatus").textContent="Analysis complete · "+docs.length+" documents · "+review+" items to review.";
 report.scrollIntoView({behavior:"smooth",block:"nearest"});
}

function splitContextReviewChunks(text,maxLength=2300){
 const paragraphs=String(text||"").split(/\n{2,}/),chunks=[];let current="";
 paragraphs.forEach(paragraph=>{
  const part=paragraph.trim();if(!part)return;
  if(part.length>maxLength){if(current){chunks.push(current);current="";}for(let i=0;i<part.length;i+=maxLength)chunks.push(part.slice(i,i+maxLength));}
  else if(!current)current=part;
  else if((current+"\n\n"+part).length<=maxLength)current+="\n\n"+part;
  else{chunks.push(current);current=part;}
 });
 if(current)chunks.push(current);return chunks;
}
function parseContextReview(raw){
 const text=String(raw||"").trim();
 const first=text.indexOf("{"),last=text.lastIndexOf("}");
 if(first<0||last<=first)throw new Error("The local model did not return structured findings. Try the review again.");
 const parsed=JSON.parse(text.slice(first,last+1));
 return Array.isArray(parsed.findings)?parsed.findings:[];
}
async function runContextualManuscriptReview(){
 if(!activeProject)throw new Error("Open a project first.");
 if(!activeDocument)throw new Error("Open a chapter from the Documents list first, then return to Manuscript Intelligence.");
 if(!localAiGenerator)throw new Error("Open the selected chapter, load the free local model in AI Editorial Assistant, then return to Manuscript Intelligence.");
 const ordered=[...documents].sort((a,b)=>(Number(a.sequence_order)||0)-(Number(b.sequence_order)||0)||(Number(a.chapter_number)||0)-(Number(b.chapter_number)||0));
 const currentIndex=ordered.findIndex(d=>d.document_id===activeDocument.document_id);
 if(currentIndex<0)throw new Error("The open document could not be found in this project.");
 const body=docText(activeDocument).trim();if(!body)throw new Error("The open chapter is empty.");
 const chunks=splitContextReviewChunks(body),maxChunks=6,selectedChunks=chunks.slice(0,maxChunks);
 const previous=currentIndex>0?docText(ordered[currentIndex-1]).slice(-850):"";
 const next=currentIndex<ordered.length-1?docText(ordered[currentIndex+1]).slice(0,850):"";
 const guide=manuscriptIntelValues();
 const rows={characters:intelRows(guide.characters).slice(0,8),canon:intelRows(guide.canon).slice(0,10),timeline:intelRows(guide.timeline).slice(0,10),threads:intelRows(guide.threads).slice(0,8)};
 const context=[
  rows.characters.length?"CHARACTER DOSSIERS:\n"+rows.characters.map(x=>x.join(" | ")).join("\n"):"",
  rows.canon.length?"ESTABLISHED CANON:\n"+rows.canon.map(x=>x.join(" | ")).join("\n"):"",
  rows.timeline.length?"INTENDED TIMELINE:\n"+rows.timeline.map(x=>x.join(" | ")).join("\n"):"",
  rows.threads.length?"PLOT THREADS:\n"+rows.threads.map(x=>x.join(" | ")).join("\n"):"",
  activeProject.editorial_brief?"EDITORIAL BRIEF:\n"+String(activeProject.editorial_brief).slice(0,900):"",
  activeProject.continuity_notes?"CONTINUITY WATCHLIST:\n"+String(activeProject.continuity_notes).slice(0,700):""
 ].filter(Boolean).join("\n\n").slice(0,4300);
 const report=$("wsIntelReport");report.hidden=false;
 let host=$("wsIntelContextReport");
 if(!host){host=document.createElement("section");host.id="wsIntelContextReport";host.className="ws-intel-section ws-intel-context-report";report.prepend(host);}
 host.replaceChildren();
 const heading=document.createElement("h3");heading.textContent="DEEP CONTEXT REVIEW";
 const intro=document.createElement("p");intro.className="ws-intel-section-note";intro.textContent="Local-model review of the open chapter, using its project guide and neighbouring chapter context. Findings are hypotheses, not verdicts.";
 const progress=document.createElement("p");progress.className="ws-intel-context-progress";progress.textContent="Preparing contextual review…";
 host.append(heading,intro,progress);
 const findings=[],seen=new Set(),button=$("wsRunContextual");let parsedChunks=0,failedChunks=0;
 button.disabled=true;button.textContent="REVIEWING LOCALLY…";
 try{
  for(let i=0;i<selectedChunks.length;i++){
   progress.textContent="Reviewing passage "+(i+1)+" of "+selectedChunks.length+" · "+findings.length+" possible findings so far…";
   const prompt=[
    "You are a cautious developmental editor reviewing a novel. Use only the supplied passage and project reference.",
    "Look only for meaningful contextual concerns: character motivation or behaviour that seems unsupported or inconsistent; relationship changes without a visible bridge; a character seeming to know something before learning it; canon or timeline conflicts; plot developments lacking setup; confusing viewpoint or unclear cause and effect.",
    "Do not flag mere stylistic preference, intentional mystery, foreshadowing, unreliable narration, flashbacks, deliberate ambiguity or unusual voice as errors. Do not invent missing scenes or assume the guide is complete.",
    "Return JSON only: {\"findings\":[{\"category\":\"character|relationship|knowledge|canon|timeline|plot-setup|viewpoint|cause-effect\",\"title\":\"short specific title\",\"evidence\":\"exact continuous quote copied from CURRENT PASSAGE\",\"concern\":\"what may not connect or remain consistent\",\"why\":\"brief contextual reason referring to supplied guide or adjacent context\",\"possible_fix\":\"one practical option preserving author intent\",\"confidence\":\"low|medium|high\"}]}",
    "Return at most 2 findings. If no defensible issue exists, return {\"findings\":[]}. Every evidence quote must be copied exactly from CURRENT PASSAGE. Never fabricate quotes.",
    "PROJECT REFERENCE:\n"+(context||"No reference guide supplied."),
    "PREVIOUS CHAPTER END (context only, not evidence):\n"+(previous||"No previous chapter supplied."),
    "NEXT CHAPTER OPENING (context only, not evidence):\n"+(next||"No next chapter supplied."),
    "CURRENT DOCUMENT: "+String(activeDocument.title||"Untitled chapter"),
    "CURRENT PASSAGE ("+(i+1)+"/"+selectedChunks.length+"):\n"+selectedChunks[i]
   ].join("\n\n");
   const messages=[{role:"system",content:"You are an evidence-led fiction continuity editor. Be conservative. Never treat an inference as fact. Output valid JSON only."},{role:"user",content:prompt}];
   const result=await localAiGenerator(messages,{max_new_tokens:620,do_sample:false,repetition_penalty:1.06});
   let parsed=[];try{parsed=parseContextReview(extractLocalAiText(result));parsedChunks++;}catch(error){failedChunks++;console.warn("Context review chunk could not be parsed",error);continue;}
   parsed.slice(0,2).forEach(item=>{
    const quote=String(item&&item.evidence||"").trim();
    if(!quote||!selectedChunks[i].includes(quote))return;
    const category=String(item.category||"context"),key=quote.toLocaleLowerCase()+"|"+category;
    if(seen.has(key))return;seen.add(key);
    findings.push({title:String(item.title||"Possible continuity issue"),category,evidence:quote,concern:String(item.concern||"Review this passage against the surrounding story."),why:String(item.why||""),possible_fix:String(item.possible_fix||"Compare the surrounding passages and adjust the transition if needed."),confidence:["low","medium","high"].includes(item.confidence)?item.confidence:"low"});
   });
  }
  progress.textContent="Review complete · "+selectedChunks.length+" passages examined.";
  if(chunks.length>maxChunks){const note=document.createElement("p");note.className="ws-intel-section-note";note.textContent="This chapter is longer than one review pass. The first "+maxChunks+" sections were examined; review the remaining text separately for complete coverage.";host.append(note);}
  if(failedChunks===selectedChunks.length)host.append(intelCard("The local model could not complete a reliable review","TRY AGAIN","The model did not return usable structured findings for this chapter. Try a shorter chapter section or run the review again. No manuscript text was changed.","review"));
  else if(!findings.length)host.append(intelCard("No defensible contextual concerns found","REVIEW COMPLETE","The local model did not identify a concern supported by an exact quotation in the passages it examined. This is not a guarantee that the chapter is error-free."));
  if(failedChunks>0&&parsedChunks>0){const note=document.createElement("p");note.className="ws-intel-section-note";note.textContent=failedChunks+" passage(s) could not be parsed by the small local model. Their results were excluded; consider reviewing those sections separately.";host.append(note);}
  findings.forEach(item=>{
   const detail="EVIDENCE: “"+item.evidence+"”\n\nPOSSIBLE CONCERN: "+item.concern+"\n\nCONTEXT: "+item.why+"\n\nPOSSIBLE FIX: "+item.possible_fix+"\n\nCONFIDENCE: "+item.confidence.toUpperCase()+" · Treat this as a question, not a verdict.";
   host.append(intelCard(item.title,item.category.toUpperCase(),detail,item.confidence==="high"?"review":"info",activeDocument,item.evidence));
  });
  $("wsIntelStatus").textContent="Deep review complete · "+findings.length+" possible findings · "+parsedChunks+"/"+selectedChunks.length+" usable passages.";
  host.scrollIntoView({behavior:"smooth",block:"nearest"});
 }finally{button.textContent="✧ DEEP CONTEXT REVIEW";updateContextualReviewTarget();}
}

function populateArcCharacterOptions(){
 const select=$("wsIntelArcCharacter");if(!select)return;
 const previous=select.value,rows=intelRows(manuscriptIntelValues().characters);
 select.replaceChildren();
 const first=document.createElement("option");first.value="";first.textContent="Choose a character dossier…";select.append(first);
 rows.forEach(row=>{if(!row[0])return;const option=document.createElement("option");option.value=row[0];option.textContent=row[0];select.append(option);});
 if([...select.options].some(option=>option.value===previous))select.value=previous;
}
function arcEvidenceForCharacter(body,aliases){
 const paragraphs=String(body||"").split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 const escaped=aliases.filter(Boolean).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,character=>"\\"+character));
 if(!escaped.length)return [];
 const pattern=new RegExp("(^|[^\\p{L}\\p{N}_])(?:"+escaped.join("|")+")(?![\\p{L}\\p{N}_])","iu");
 const matches=[];
 paragraphs.forEach((paragraph,index)=>{if(pattern.test(paragraph)){const excerpt=paragraph.replace(/\s+/g," ").slice(0,320);if(excerpt&&!matches.some(x=>x===excerpt))matches.push(excerpt);}});
 return matches.slice(0,1);
}
async function runCharacterArcReview(){
 if(!activeProject)throw new Error("Open a project first.");
 if(!localAiGenerator)throw new Error("Load the free local model in the AI Editorial Assistant, then return to Manuscript Intelligence.");
 const name=$("wsIntelArcCharacter").value;if(!name)throw new Error("Choose a character dossier first.");
 const row=intelRows(manuscriptIntelValues().characters).find(x=>x[0]===name);if(!row)throw new Error("That character dossier could not be found. Save or reload the guide and try again.");
 const aliases=[name,...String(row[6]||"").split(",").map(x=>x.trim()).filter(Boolean)];
 const ordered=[...documents].sort((a,b)=>(Number(a.sequence_order)||0)-(Number(b.sequence_order)||0)||(Number(a.chapter_number)||0)-(Number(b.chapter_number)||0));
 const evidence=ordered.map(doc=>({doc,passages:arcEvidenceForCharacter(docText(doc),aliases)})).filter(x=>x.passages.length);
 const report=$("wsIntelArcReport");report.hidden=false;report.replaceChildren();
 const heading=document.createElement("h3");heading.textContent="CHARACTER ARC · "+name.toUpperCase();
 const intro=document.createElement("p");intro.className="ws-intel-section-note";intro.textContent="A cross-chapter evidence map. The local model looks for development, pressure, relationship shifts and knowledge changes; it cannot know your intention unless you record it in the dossier.";
 const progress=document.createElement("p");progress.className="ws-intel-context-progress";progress.textContent="Preparing a concise evidence sample…";report.append(heading,intro,progress);
 if(!evidence.length){report.append(intelCard("No appearances located","CHECK ALIASES","The character name and listed aliases were not found in the current project documents. Add spelling variants to the dossier or check that the chapters are saved.","review"));$("wsIntelArcStatus").textContent="No matching appearances found.";return;}
 const dossier=[["Role",row[1]],["Motivation",row[2]],["Conflict",row[3]],["Intended development",row[4]],["Voice",row[5]],["Physical details",row[7]],["Relationships",row[8]],["Knowledge boundaries",row[9]],["Knowledge reveal anchor",row[10]]].filter(x=>x[1]).map(x=>x.join(": ")).join("\n");
 const arcSample=evidence.length<=6?evidence:Array.from({length:6},(_,i)=>evidence[Math.round(i*(evidence.length-1)/5)]);
 const source=arcSample.map(item=>({title:item.doc.title,document_id:item.doc.document_id,passages:item.passages.slice(0,1).map(p=>p.slice(0,320))}));
 const prompt=[
  "You are a cautious developmental editor tracing one fictional character's arc across a manuscript.",
  "Use only the dossier and supplied chapter evidence. Distinguish a deliberate transformation from an inconsistency. Do not assume a character must change in every chapter. Do not treat absence from a chapter as a problem.",
  "Identify the starting state, pressures, meaningful shifts, relationship changes, knowledge/revelation changes, turning points, and current state only where evidence supports them. Note gaps as questions, not verdicts.",
  "Return valid JSON only in this shape: {\"summary\":\"concise overall arc reading\",\"starting_state\":\"...\",\"key_pressure\":\"...\",\"turning_point\":\"...\",\"latest_state\":\"...\",\"unresolved\":\"...\",\"milestones\":[{\"chapter\":\"exact supplied chapter title\",\"kind\":\"starting-state|pressure|relationship|knowledge|turning-point|change|current-state|possible-gap\",\"observation\":\"specific change or evidence-led observation\",\"evidence\":\"exact continuous quote copied from that chapter's supplied passages\",\"possible_fix\":\"one practical option, or say no change needed\",\"confidence\":\"low|medium|high\"}]}",
  "Return at most 5 milestones. Every evidence quote must be copied exactly from the corresponding chapter passage. If no suitable quote exists, omit that milestone. Do not invent chapter titles or quotations.",
  "CHARACTER DOSSIER:\n"+(dossier||"No additional guidance recorded."),
  "CHAPTER EVIDENCE IN MANUSCRIPT ORDER:\n"+source.map(x=>"CHAPTER: "+x.title+"\n"+x.passages.join("\n")).join("\n\n")
 ].join("\n\n");
 const button=$("wsRunCharacterArc");button.disabled=true;button.textContent="TRACING ARC…";
 try{
  progress.textContent="Tracing "+name+" across "+source.length+" representative chapter(s)…";
  const result=await localAiGenerator([{role:"system",content:"You are an evidence-led developmental editor. Be conservative and output valid JSON only."},{role:"user",content:prompt}],{max_new_tokens:650,do_sample:false,repetition_penalty:1.06});
  const raw=extractLocalAiText(result),first=raw.indexOf("{"),last=raw.lastIndexOf("}");
  if(first<0||last<=first)throw new Error("The local model did not return a structured character arc. Try again with fewer chapters.");
  const parsed=JSON.parse(raw.slice(first,last+1));
  progress.textContent="Arc trace complete · "+source.length+" representative chapter(s) containing a name or alias were examined.";
  const summary=document.createElement("section");summary.className="ws-intel-section";
  summary.append(intelCard("Overall arc","SUMMARY",String(parsed.summary||"The model did not provide an overall summary.")));
  [["Starting state",parsed.starting_state],["Key pressure",parsed.key_pressure],["Turning point",parsed.turning_point],["Latest state",parsed.latest_state],["Still unresolved",parsed.unresolved]].forEach(([label,value])=>{if(value)summary.append(intelCard(label.toUpperCase(),"ARC MAP",String(value)));});
  report.append(summary);
  const milestones=Array.isArray(parsed.milestones)?parsed.milestones.slice(0,5):[];
  let accepted=0;
  milestones.forEach(item=>{
   const chapter=source.find(x=>x.title===String(item.chapter||""));
   const quote=String(item.evidence||"").trim();
   const passage=chapter?.passages.find(p=>p.includes(quote));
   if(!chapter||!quote||!passage)return;
   accepted++;
   const body="OBSERVATION: "+String(item.observation||"")+"\n\nEVIDENCE: “"+quote+"”\n\nPOSSIBLE FIX: "+String(item.possible_fix||"No change recommended from this evidence alone.")+"\n\nCONFIDENCE: "+String(item.confidence||"low").toUpperCase();
   report.append(intelCard(item.kind||"ARC MILESTONE",chapter.title,body,item.kind==="possible-gap"?"review":"info",ordered.find(d=>d.document_id===chapter.document_id),quote));
  });
  if(!accepted)report.append(intelCard("No verified milestones returned","EVIDENCE CHECK","The local model did not provide milestone quotations that could be matched exactly to the supplied passages. The summary above may still help orient a manual review."));
  $("wsIntelArcStatus").textContent="Arc trace complete · "+accepted+" evidence-verified milestone(s) · "+source.length+" chapter(s) scanned.";
  report.scrollIntoView({behavior:"smooth",block:"nearest"});
 }finally{button.textContent="✧ TRACE CHARACTER ARC";updateContextualReviewTarget();}
}

function isAcademicProject(project){return ["academic","research"].includes(String(project?.project_type||"").toLowerCase());}
function projectTypeLabel(project){const labels={fiction:"FICTION / MANUSCRIPT",nonfiction:"NON-FICTION / MEMOIR",academic:"ACADEMIC WRITING",research:"RESEARCH PROJECT",poetry:"POETRY",screenplay:"SCREENPLAY / SCRIPT",business:"BUSINESS / PROFESSIONAL",general:"GENERAL WRITING"};return labels[String(project?.project_type||"fiction").toLowerCase()]||"GENERAL WRITING";}
function createDocument(){
 if(!activeProject)return;
 const kind=String(activeProject.project_type||"fiction").toLowerCase(),academic=isAcademicProject(activeProject),chapter=kind==="fiction";
 const defaults={fiction:{title:"Chapter "+(Math.max(0,...documents.map(d=>Number(d.chapter_number)||0))+1),type:"chapter"},nonfiction:{title:"New section",type:"other"},academic:{title:"New essay",type:"essay"},research:{title:"New research document",type:"research"},poetry:{title:"New poem",type:"other"},screenplay:{title:"New scene",type:"other"},business:{title:"New document",type:"other"},general:{title:"New document",type:"other"}};
 const preset=defaults[kind]||defaults.general;
 $("wsNewDocumentTitle").value=preset.title;
 $("wsNewDocumentType").value=preset.type;
 $("wsNewChapterNumber").value=chapter?String(Math.max(0,...documents.map(d=>Number(d.chapter_number)||0))+1):"";
 $("wsNewChapterNumberLabel").hidden=!chapter;
 $("wsNewDocumentMessage").textContent="";
 $("wsCreateDocumentDialog").showModal();
 $("wsNewDocumentTitle").focus();$("wsNewDocumentTitle").select();
}
async function createDocumentNow(){
 if(!activeProject)return;
 const title=$("wsNewDocumentTitle").value.trim();if(!title){$("wsNewDocumentMessage").textContent="Enter a title to continue.";return;}
 const type=$("wsNewDocumentType").value;
 const chapter=type==="chapter"?Number($("wsNewChapterNumber").value)||Math.max(0,...documents.map(d=>Number(d.chapter_number)||0))+1:null;
 const button=$("wsConfirmNewDocument");button.disabled=true;button.textContent="CREATING…";
 try{
  const {data,error}=await db.from("writing_studio_documents").insert({project_id:activeProject.project_id,owner_user_id:activeProject.owner_user_id,title,document_type:type,chapter_number:chapter,sequence_order:documents.length+1,content:"",word_count:0}).select().single();if(error)throw error;
  $("wsCreateDocumentDialog").close();documents.push(data);documents.sort((a,b)=>(a.sequence_order||0)-(b.sequence_order||0)||(a.chapter_number||0)-(b.chapter_number||0));renderDocuments();$("wsEmptyProject").hidden=true;await openDocument(data.document_id);if(quill)quill.focus();else $("wsEditorText").focus();
 }catch(err){$("wsNewDocumentMessage").textContent=err.message;throw err;}
 finally{button.disabled=false;button.textContent="CREATE & OPEN DOCUMENT";}
}
async function deleteDocument(id){
 const target=documents.find(d=>d.document_id===id);if(!target)return;
 if(!confirm("Permanently delete “"+target.title+"” and its saved version history? This cannot be undone."))return;
 if(activeDocument?.document_id===id){await saveDocument();clearTimeout(saveTimer);}
 const {error:historyError}=await db.from("writing_studio_document_versions").delete().eq("document_id",id).eq("owner_user_id",user.id);if(historyError)throw historyError;
 const {data,error}=await db.from("writing_studio_documents").delete().eq("document_id",id).eq("owner_user_id",user.id).select("document_id").single();if(error)throw error;
 documents=documents.filter(d=>d.document_id!==id);
 if(activeDocument?.document_id===id){activeDocument=null;lastSavedContent="";$("wsEditor").hidden=true;await showProject();}
 renderDocuments();$("wsEmptyProject").hidden=documents.length>0;status("DOCUMENT DELETED");
}
async function openDocument(id){
 if(activeDocument?.document_id===id&&studioView==="document")return;
 if(activeDocument&&activeDocument.document_id!==id&&hasPendingDocumentChanges())await saveDocument();
 const target=documents.find(d=>d.document_id===id);if(!target)return;
 activeDocument=target;loadDismissedIssues();studioView="document";renderResearchSources();
 $("wsProjectView").hidden=true;$("wsWelcome").hidden=true;$("wsPlanningView").hidden=true;$("wsProjectsBrowser").hidden=true;$("wsEditor").hidden=false;$("wsNewDocument").disabled=false;
 $("wsDocumentTitle").value=target.title;$("wsDocumentType").value=target.document_type;$("wsChapterNumber").value=target.chapter_number??"";$("wsSequenceOrder").value=target.sequence_order??0;
 loadRichContent(target.content||"");lastSavedContent=editorHtml();
 $("wsEditorDocType").textContent=target.document_type.toUpperCase();renderQuiz(target.quiz_questions);await applyDocumentPermissions();await loadDocumentCollaboration().catch(err=>{ $("wsCommentStatus").textContent="Collaboration setup is awaiting the 8I.8 database migration."; $("wsSuggestionStatus").textContent=err.message||"Collaboration is not configured yet."; });rememberLocation(activeProject.project_id,target.document_id,"document");$("wsExportProjectScrivener").disabled=false;updateEditorMetrics();applyEditorPreferences();renderDocuments();runAnalysis(false);runContinuity(false);status(activeDocumentRole==="reviewer"?"REVIEWER ACCESS · READ ONLY":activeDocumentRole==="editor"?"EDITOR ACCESS · CHANGES SAVED":"DOCUMENT OPEN · SAVED");showInsight("analysis");
}
async function showProject(){if(hasPendingDocumentChanges())await saveDocument();await loadProjectInvitations();studioView="project";rememberLocation(activeProject?.project_id,activeDocument?.document_id||null,"project");$("wsEditor").hidden=true;$("wsPlanningView").hidden=true;$("wsWelcome").hidden=true;$("wsProjectsBrowser").hidden=true;$("wsProjectView").hidden=false;renderDocuments();updateContextualReviewTarget();status("PROJECT VIEW");}
function scheduleSave(){if(!activeDocument)return;status("UNSAVED CHANGES");clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveDocument().catch(showError),900);}
function saveDocument(){
 const documentId=activeDocument?.document_id;if(!documentId)return Promise.resolve();
 const task=documentSaveQueue.catch(()=>{}).then(()=>saveDocumentNow(documentId));
 documentSaveQueue=task;return task;
}
async function saveDocumentNow(expectedDocumentId){
 if(!activeDocument||activeDocument.document_id!==expectedDocumentId)return;
 clearTimeout(saveTimer);
 const documentRef=activeDocument,content=editorHtml(),plain=editorText(),title=$("wsDocumentTitle").value.trim()||"Untitled document";
 const quiz_questions=quizValues(),quizChanged=JSON.stringify(quiz_questions)!==JSON.stringify(documentRef.quiz_questions||[]);
 if(content===lastSavedContent&&title===documentRef.title&&$("wsDocumentType").value===documentRef.document_type&&String($("wsChapterNumber").value||"")===String(documentRef.chapter_number??"")&&Number($("wsSequenceOrder").value||0)===Number(documentRef.sequence_order||0)&&!quizChanged)return;
 status("SAVING…");const previous=lastSavedContent;
 if(previous!==content&&previous.trim()){
  const {error:versionError}=await db.from("writing_studio_document_versions").insert({document_id:expectedDocumentId,owner_user_id:documentRef.owner_user_id,title:documentRef.title,content:previous,word_count:countWords(htmlToPlainText(previous))});if(versionError)throw versionError;
 }
 const payload={title,document_type:$("wsDocumentType").value,chapter_number:$("wsChapterNumber").value?Number($("wsChapterNumber").value):null,sequence_order:Number($("wsSequenceOrder").value||0),content,word_count:countWords(plain),quiz_questions,updated_at:new Date().toISOString()};
 const {data,error}=await db.from("writing_studio_documents").update(payload).eq("document_id",expectedDocumentId).eq("updated_at",documentRef.updated_at).select().maybeSingle();if(error)throw error;if(!data)throw new Error("This document was updated by another collaborator while you were editing. Your unsaved text has been kept on screen. Copy it before refreshing, then reopen the latest version to merge the changes safely.");
 Object.assign(documentRef,data);lastSavedContent=content;
 if(activeDocument?.document_id===expectedDocumentId){
  rememberLocation(activeProject?.project_id,expectedDocumentId);$("wsQuizStatus").textContent="Quiz saved with this chapter.";documents=documents.map(d=>d.document_id===data.document_id?data:d);renderDocuments();renderProjectStatistics();updateEditorMetrics();status("ALL CHANGES SAVED");$("wsLastSaved").textContent="Saved "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
 }
}
function updateEditorMetrics(){const text=editorText(),n=countWords(text);$("wsWordCount").textContent=n.toLocaleString()+" words";$("wsReadingTime").textContent=Math.max(1,Math.ceil(n/220))+" min read";}
function scheduleAnalysis(){clearTimeout(analysisTimer);analysisTimer=setTimeout(()=>runAnalysis(false),1200);}
const dismissedIssueKeys=new Set();let activeEditorialIssues=[];
function issueKey(it){return [it.type,it.category,it.excerpt,it.replacement??"",it.start===null?"":String(it.start)].join("|");}
function dismissedStorageKey(){return "orlong-editorial-dismissed:"+String(user?.id||"guest")+":"+String(activeDocument?.document_id||"none");}
function loadDismissedIssues(){dismissedIssueKeys.clear();try{const saved=JSON.parse(localStorage.getItem(dismissedStorageKey())||"[]");if(Array.isArray(saved))saved.forEach(x=>dismissedIssueKeys.add(x));}catch{}}
function saveDismissedIssues(){try{localStorage.setItem(dismissedStorageKey(),JSON.stringify([...dismissedIssueKeys]));}catch{}}

function readerGuidanceForIssue(it){
 const profile=[projectProfileText(activeProject),String(activeProject?.editorial_brief||""),String(activeProject?.project_type||"")].join(" ").toLowerCase();
 if(/academic|thesis|dissertation|scholarly|research/.test(profile))return "For an academic reader, make the claim-evidence-reasoning link explicit and prefer precise, supportable wording over emphasis.";
 if(/children|middle grade|middle-grade|ages? (?:[6-9]|1[0-2])|young readers/.test(profile))return "For younger readers, keep the action and emotional stakes vivid while making references, sentence relationships and unfamiliar terms easy to follow.";
 if(/young adult|\bya\b|teen|adolescent|ages? 13|ages? 14|ages? 15|ages? 16|ages? 17|ages? 18/.test(profile))return "For a YA audience, balance clear momentum and emotional immediacy with complexity; do not flatten the characters or over-explain the world.";
 if(/technical|manual|instruction|documentation/.test(profile))return "For a practical or technical reader, prioritise unambiguous terms, logical sequence and wording that can be acted on without guesswork.";
 if(/mystery|thriller|suspense/.test(profile))return "For a suspense-focused reader, preserve intentional uncertainty while ensuring the sentence itself is clear about what the viewpoint character can perceive and know.";
 if(/fantasy|science fiction|sci-fi|speculative/.test(profile))return "For speculative-fiction readers, keep invented terminology consistent and anchor unfamiliar concepts in concrete context without pausing the scene to over-explain.";
 if(/romance/.test(profile))return "For romance readers, preserve emotional specificity, character chemistry and the meaning beneath the dialogue rather than polishing away distinctive voice.";
 return "Judge this change against the intended reader, purpose and voice in your project profile; clarity is useful, but not at the cost of the effect you want.";
}
function improvementForIssue(it){
 const proposal=buildSpecificProposal(it,editorText());
 if(proposal?.preview)return proposal.preview;
 return "No reliable wording change can be recommended from this check alone; keep the original unless the full sentence gives you a clear reason to revise it.";
}
function issue(type,severity,detail,excerpt,start,length,replacement,category){
 const item={type,severity,detail,excerpt,start:Number.isInteger(start)?start:null,length:Number.isInteger(length)?length:0,replacement:typeof replacement==="string"?replacement:null,category:category||"style"};
 item.improvement=improvementForIssue(item);return item;
}

function countSyllables(word){const s=String(word||"").toLowerCase().replace(/[^a-z]/g,"");if(!s)return 1;if(s.length<=3)return 1;const cleaned=s.replace(/(?:e|es|ed)$/,"").replace(/^y/,"");return Math.max(1,(cleaned.match(/[aeiouy]+/g)||[]).length);}

let lastAiRequest=null,localAiGenerator=null,localAiWorker=null,localAiLoadPromise=null,localAiRuntime="",localAiWorkerRequestId=0,localAiWorkerRequests=new Map();
function showAiError(err){console.error("Writing Studio local editor:",err);$("wsAiStatus").textContent="LOCAL EDITOR ERROR";$("wsAiScopeHint").textContent=err?.message||"The on-device model could not complete this request. Try reloading the model or use the local proofreading tools.";status("LOCAL EDITOR REQUEST FAILED");}
function clearAiResults(){lastAiRequest=null;$("wsAiResults").innerHTML='<p class="ws-ai-empty">Your proposals will appear here with the original wording, specific reasons, editable alternatives and individual Apply buttons.</p>';$("wsAiStatus").textContent=localAiGenerator?"LOCAL MODEL READY · "+localAiRuntime:"MODEL NOT LOADED";}
function localAiWorkerRequest(type,payload={}){
 return new Promise((resolve,reject)=>{
  if(!localAiWorker)return reject(new Error("The local AI worker is not running. Refresh the page and load the model again."));
  const id=++localAiWorkerRequestId;
  const request={resolve,reject,type,timer:null};
  if(type==="generate"){
   request.timer=setTimeout(()=>{
    localAiWorkerRequests.delete(id);
    if(localAiWorker){localAiWorker.terminate();localAiWorker=null;}
    localAiGenerator=null;localAiRuntime="";
    localAiWorkerRequests.forEach(item=>{if(item.timer)clearTimeout(item.timer);item.reject(new Error("The local model took longer than 2 minutes without finishing. It has been stopped to prevent an endless wait. Reload the model and try a shorter passage."));});
    localAiWorkerRequests.clear();
    reject(new Error("The local model took longer than 2 minutes without finishing. It has been stopped to prevent an endless wait. Reload the model and try a shorter passage."));
    $("wsAiStatus").textContent="LOCAL MODEL TIMED OUT";
    $("wsAiScopeHint").textContent="Try a shorter passage. Your manuscript has not been changed.";
    $("wsAiLoadModel").disabled=false;
    $("wsAiLoadModel").textContent="↓ LOAD FREE LOCAL MODEL";
    $("wsAiGenerate").disabled=true;
   },120000);
  }
  localAiWorkerRequests.set(id,request);localAiWorker.postMessage({id,type,...payload});
 });
}
function handleLocalAiWorkerMessage(event){
 const data=event.data||{},pending=localAiWorkerRequests.get(data.id);
 if(data.type==="progress"){if(data.progress!==undefined){$("wsAiStatus").textContent="DOWNLOADING MODEL · "+data.progress+"%";$("wsAiScopeHint").textContent="Downloading model files in the background. You can continue using the rest of the website.";}else $("wsAiScopeHint").textContent=data.status||"Preparing the local model…";return;}
 if(data.type==="generation-start"){$("wsAiStatus").textContent="READING PASSAGE · PREPARING EDIT";$("wsAiScopeHint").textContent="The model is reading your instructions and passage. The first generated words may take a little longer.";return;}
 if(data.type==="generation-progress"){$("wsAiStatus").textContent="GENERATING · "+data.updates+" TEXT UPDATES";$("wsAiScopeHint").textContent="The model is actively generating your edit ("+data.updates+" text updates, "+data.elapsedSeconds+" seconds).";return;}
 if(!pending)return;localAiWorkerRequests.delete(data.id);if(pending.timer)clearTimeout(pending.timer);
 if(data.type==="ready")pending.resolve(data);else if(data.type==="result")pending.resolve(data);else pending.reject(new Error(data.message||"The background AI worker failed."));
}
async function loadLocalAiModel(){
 if(localAiGenerator){$("wsAiStatus").textContent="LOCAL MODEL READY · "+localAiRuntime;$("wsAiScopeHint").textContent="The model is loaded in a background worker. You can continue using the website while it generates edits.";updateContextualReviewTarget();return localAiGenerator;}
 if(localAiLoadPromise)return localAiLoadPromise;
 const button=$("wsAiLoadModel"),generate=$("wsAiGenerate");button.disabled=true;button.textContent="LOADING MODEL…";$("wsAiStatus").textContent="PREPARING BACKGROUND CPU MODEL";$("wsAiScopeHint").textContent="Loading the free model in a separate background thread so the rest of the website remains responsive.";
 localAiLoadPromise=(async()=>{
  if(!("Worker" in window))throw new Error("This browser does not support background workers, which are needed to keep the website responsive during local AI generation.");
  localAiWorker=new Worker("/writing-studio/local-ai-worker.js?v=local-worker-2",{type:"module"});
  localAiWorker.addEventListener("message",handleLocalAiWorkerMessage);
  localAiWorker.addEventListener("error",event=>{const error=new Error("The background AI worker stopped unexpectedly. "+(event.message||"Check that the browser can load the model files."));localAiWorkerRequests.forEach(request=>{if(request.timer)clearTimeout(request.timer);request.reject(error);});localAiWorkerRequests.clear();localAiGenerator=null;localAiRuntime="";$("wsAiGenerate").disabled=true;$("wsAiLoadModel").disabled=false;$("wsAiLoadModel").textContent="↓ LOAD FREE LOCAL MODEL";$("wsAiStatus").textContent="LOCAL EDITOR ERROR";$("wsAiScopeHint").textContent=error.message;});
  const loaded=await localAiWorkerRequest("load");
  localAiRuntime=(loaded.runtime||"CPU / WASM")+" · BACKGROUND";localAiGenerator=async(messages,options)=>{const response=await localAiWorkerRequest("generate",{messages,options});return response.result;};
  $("wsAiStatus").textContent="LOCAL MODEL READY · "+localAiRuntime;$("wsAiScopeHint").textContent="Ready. AI generation runs in a separate background thread, so the rest of the website remains usable. Manuscript text is processed locally.";generate.disabled=false;updateContextualReviewTarget();return localAiGenerator;
 })();
 try{return await localAiLoadPromise;}catch(error){if(localAiWorker){localAiWorker.terminate();localAiWorker=null;}throw error;}finally{localAiLoadPromise=null;button.disabled=false;button.textContent=localAiGenerator?"✓ LOCAL MODEL LOADED":"↓ LOAD FREE LOCAL MODEL";}
}
function aiEditorRange(scope){
 const value=editorText();if(!value.trim())throw new Error("Add manuscript text before requesting an edit.");
 let start=0,end=value.length,selected="";
 if(quill){
  const range=quill.getSelection(true);
  if(range&&range.length){start=range.index;end=range.index+range.length;selected=value.slice(start,end);}
  else if(scope!=="chapter"){
   const pos=range?.index??0;
   if(scope==="paragraph"){start=value.lastIndexOf("\n",Math.max(0,pos-1))+1;const n=value.indexOf("\n",pos);end=n<0?value.length:n;}
   else {const left=Math.max(value.lastIndexOf(".",pos-1),value.lastIndexOf("!",pos-1),value.lastIndexOf("?",pos-1),value.lastIndexOf("\n",pos-1))+1;let right=value.length;for(const ch of [".","!","?","\n"]){const n=value.indexOf(ch,pos);if(n>=0)right=Math.min(right,n+(ch==="\n"?0:1));}start=left;end=right;while(start<end&&/\s/.test(value[start]))start++;while(end>start&&/\s/.test(value[end-1]))end--;}
   selected=value.slice(start,end);
  }
 }else{
  const el=$("wsEditorText");if(el.selectionEnd>el.selectionStart){start=el.selectionStart;end=el.selectionEnd;selected=value.slice(start,end);}else if(scope!=="chapter"){const pos=el.selectionStart;if(scope==="paragraph"){start=value.lastIndexOf("\n",Math.max(0,pos-1))+1;const n=value.indexOf("\n",pos);end=n<0?value.length:n;}else{start=Math.max(value.lastIndexOf(".",pos-1),value.lastIndexOf("!",pos-1),value.lastIndexOf("?",pos-1),value.lastIndexOf("\n",pos-1))+1;let right=value.length;for(const ch of [".","!","?","\n"]){const n=value.indexOf(ch,pos);if(n>=0)right=Math.min(right,n+(ch==="\n"?0:1));}end=right;}while(start<end&&/\s/.test(value[start]))start++;while(end>start&&/\s/.test(value[end-1]))end--;selected=value.slice(start,end);}
 }
 if(scope==="chapter"){start=0;end=value.length;selected=value;}
 else if(scope==="selection"&&!selected.trim())throw new Error("Select the exact text you want the editor to change first.");
 if(!selected.trim())throw new Error("Place your cursor inside a sentence or paragraph, or select text first.");
 if(selected.length>6000)throw new Error("This local model works best on passages of 6,000 characters or fewer. Select a smaller section and work through the chapter in parts.");
 return {start,end,selected,whole:value};
}
function extractLocalAiText(result){
 const generated=result?.[0]?.generated_text??result?.generated_text??"";
 if(Array.isArray(generated)){const last=[...generated].reverse().find(x=>x?.role==="assistant")||generated[generated.length-1];return String(last?.content||"");}
 return String(generated||"");
}
function parseLocalAiProposals(raw,scope){
 let text=String(raw||"").trim().replace(/^\s*```(?:json)?/i,"").replace(/```\s*$/,"").trim();
 const first=text.indexOf("{"),last=text.lastIndexOf("}");
 if(first>=0&&last>first){try{const parsed=JSON.parse(text.slice(first,last+1));const proposals=Array.isArray(parsed.proposals)?parsed.proposals.filter(p=>typeof p?.text==="string"&&p.text.trim()).slice(0,scope==="chapter"?1:3):[];if(proposals.length)return {proposals,note:String(parsed.note||"Compare the alternatives. Check every change before applying it.")};}catch(e){console.warn("Local model did not return valid proposal JSON.",e);}}
 const cleaned=text.replace(/^(?:Here is|Here are|Edited version:|Revised passage:)/i,"").trim();
 if(cleaned.length>0)return {proposals:[{label:"LOCAL MODEL DRAFT",focus:"REVIEW CAREFULLY",reason:"The compact local model returned an unstructured edit. Review it closely and adjust it before applying.",text:cleaned}],note:"One draft was returned. The model did not format multiple alternatives correctly."};
 throw new Error("The local model did not return a usable edit. Try a shorter passage or a simpler instruction.");
}
async function runAiEdits(){
 if(!activeDocument)throw new Error("Open a document before using the local editor.");
 if(!localAiGenerator)throw new Error("First click LOAD FREE LOCAL MODEL. You only need to do this after the model is not already loaded.");
 const scope=$("wsAiScope").value,range=aiEditorRange(scope),task=$("wsAiTask").value;
 const brief=$("wsAiUseBrief").checked?String(activeProject?.editorial_brief||""):"";
 const continuity=$("wsAiProtectTerms").checked?String(activeProject?.continuity_notes||$("wsContinuityNotes").value||""):"";
 const manuscriptContext=buildAiManuscriptContext(range.selected);

 const tasks={balanced:"Improve the writing while preserving meaning and voice.",readability:"Improve readability with clear, natural sentences and familiar words where appropriate.",clarity:"Improve clarity, references and logical flow without changing meaning.",concise:"Remove genuine wordiness without removing meaningful detail.",voice:"Strengthen the distinctive narrator or character voice; do not make it generic.",dialogue:"Improve dialogue naturalness, subtext and character distinction.",description:"Improve sensory specificity and atmosphere without inventing story facts.",pacing:"Improve pacing, transitions and sentence rhythm.",grammar:"Correct grammar, spelling and punctuation with the smallest necessary changes.",custom:"Follow the writer's specific instructions."};
 const intensity=$("wsAiIntensity").value,target=Number($("wsAiTarget").value);
 const chapter=scope==="chapter";
 const outputInstruction=chapter?'Return one complete replacement for the entire supplied passage.':'Return exactly three genuinely different complete replacement alternatives for the entire supplied passage.';
 const systemPrompt="You are a careful literary and academic editor. Follow the user's task precisely. "+outputInstruction+" Return JSON only in this exact shape: {\"proposals\":[{\"label\":\"short label\",\"focus\":\"short focus tag\",\"reason\":\"one specific concise reason\",\"text\":\"complete replacement text\"}],\"note\":\"brief note\"}. Use the supplied manuscript intelligence as project canon where relevant. Preserve character motivation, established relationships, timeline, unresolved plot threads and voice notes. If the reference guide is ambiguous, preserve the original rather than guessing. Never invent plot events, character thoughts, motives, relationships, world rules, evidence or citations. Preserve proper nouns, invented terms, chronology, point of view, tense, paragraph breaks and meaningful style. Preserve the author's voice; avoid generic phrasing, stock metaphors, filler and over-polishing. Do not flatten deliberate fragments, repetition, dialect or unusual syntax. Readability goal "+target+"/100 is a guide, not a command to make prose childish or monotonous. Editing intensity: "+intensity+".";
 const userPrompt=["PROJECT: "+String(activeProject?.title||"Untitled project"),"DOCUMENT: "+String($("wsDocumentTitle").value||"Untitled document"),"GENRE: "+String(projectProfile(activeProject).genre||"Not specified"),"AUDIENCE: "+String(projectProfile(activeProject).audience||"Not specified"),"EDITORIAL BRIEF: "+(brief||"None supplied"),"PROTECTED TERMS / CONTINUITY: "+(continuity||"None supplied"),"MANUSCRIPT INTELLIGENCE (use as reference, do not invent beyond it): "+(manuscriptContext||"No structured character/canon context supplied"),"TASK: "+(tasks[task]||tasks.balanced),"ADDITIONAL INSTRUCTIONS: "+String($("wsAiInstructions").value.trim()||"None supplied"),"PASSAGE TO EDIT — replace this entire passage in each proposal:",range.selected].join("\n\n");
 const button=$("wsAiGenerate");button.disabled=true;button.textContent="✧ WORKING LOCALLY…";$("wsAiStatus").textContent="GENERATING ON THIS DEVICE";$("wsAiScopeHint").textContent="The local model is reading "+range.selected.length.toLocaleString()+" characters. Live token progress will appear here. You can continue using the rest of the website; no manuscript text is sent to an AI provider.";
 try{
  const messages=[{role:"system",content:systemPrompt},{role:"user",content:userPrompt}];
  const result=await localAiGenerator(messages,{max_new_tokens:chapter?1500:1200,do_sample:false,repetition_penalty:1.08});
  const parsed=parseLocalAiProposals(extractLocalAiText(result),scope);
  lastAiRequest={...range,proposals:parsed.proposals,createdAt:Date.now()};
  renderAiProposals(lastAiRequest);
  $("wsAiStatus").textContent="LOCAL EDITS READY · "+localAiRuntime;
  $("wsAiScopeHint").textContent=parsed.note||"Compare the alternatives and apply only a version you prefer.";
 }finally{button.disabled=!localAiGenerator;button.textContent="✧ GENERATE EDITS";}
}
function renderAiProposals(request){
 const host=$("wsAiResults");host.replaceChildren();
 request.proposals.slice(0,3).forEach((p,index)=>{
  const card=document.createElement("article");card.className="ws-ai-proposal";
  const top=document.createElement("div");top.className="ws-ai-proposal-top";
  const title=document.createElement("strong");title.textContent=p.label||("OPTION "+(index+1));
  const tag=document.createElement("span");tag.textContent=p.focus||"LOCAL EDIT";top.append(title,tag);
  const reason=document.createElement("p");reason.className="ws-ai-reason";reason.textContent=p.reason||"A possible alternative. Check it against the original.";
  const before=document.createElement("div");before.className="ws-ai-version";const beforeLabel=document.createElement("strong");beforeLabel.textContent="ORIGINAL";const beforeText=document.createElement("p");beforeText.textContent=request.selected;before.append(beforeLabel,beforeText);
  const after=document.createElement("div");after.className="ws-ai-version proposed";const afterLabel=document.createElement("strong");afterLabel.textContent="EDIT THIS PROPOSAL BEFORE APPLYING";const afterText=document.createElement("textarea");afterText.className="ws-ai-proposal-text";afterText.value=String(p.text||"");afterText.rows=Math.min(12,Math.max(4,afterText.value.split("\n").length));after.append(afterLabel,afterText);
  const score=document.createElement("p");score.className="ws-ai-projected-score";
  const controls=document.createElement("div");controls.className="ws-ai-proposal-actions";
  const apply=document.createElement("button");apply.type="button";apply.className="issue-apply";apply.textContent="APPLY THIS VERSION";apply.disabled=!p.text?.trim();apply.addEventListener("click",()=>applyAiProposal(request,p,apply).catch(err=>{apply.disabled=false;showAiError(err);}));
  const copy=document.createElement("button");copy.type="button";copy.className="secondary";copy.textContent="COPY";copy.addEventListener("click",()=>navigator.clipboard?.writeText(p.text||"").then(()=>$("wsAiScopeHint").textContent="Proposal copied.").catch(()=>$("wsAiScopeHint").textContent="Clipboard unavailable."));
  const updateScore=()=>{p.text=afterText.value;const projected=readabilityAnalysis(request.whole.slice(0,request.start)+p.text+request.whole.slice(request.end)).score;const baseline=readabilityAnalysis(request.whole).score;score.textContent="PROJECTED DOCUMENT READABILITY · "+(projected===null?"—":projected+"/100")+(baseline===null?"":" · "+(projected-baseline>=0?"+":"")+(projected-baseline)+" POINTS")+(projected!==null&&projected>=Number($("wsAiTarget").value)?" · GOAL REACHED":"");apply.disabled=!p.text.trim();};
  afterText.addEventListener("input",updateScore);controls.append(apply,copy);card.append(top,reason,before,after,score,controls);updateScore();host.append(card);
 });
}
async function applyAiProposal(request,proposal,button){
 const current=editorText();
 if(current!==request.whole){$("wsAiScopeHint").textContent="The manuscript changed after these proposals were generated. Generate fresh proposals before applying an edit.";button.disabled=true;return;}
 if(!proposal.text?.trim())return;
 const formattingWarning=request.start===0&&request.end===request.whole.length?"\n\nBecause this replaces the entire document, mixed bold/italic formatting inside the passage may be simplified. Paragraph breaks and your saved original will remain.":"";
 if(!confirm("Replace the selected manuscript text with this local-model proposal? The Studio will save the current draft to Version History first."+formattingWarning))return;
 button.disabled=true;button.textContent="SAVING CURRENT VERSION…";await saveDocument();
 if(editorText()!==request.whole){$("wsAiScopeHint").textContent="The manuscript changed while saving. Generate fresh proposals before applying an edit.";button.disabled=true;return;}
 const replacement=String(proposal.text).replace(/\r\n/g,"\n");
 if(quill){const formatLength=Math.max(1,request.end-request.start),formats=quill.getFormat(request.start,formatLength);quill.deleteText(request.start,request.end-request.start,"user");quill.insertText(request.start,replacement,formats,"user");quill.setSelection(request.start+replacement.length,0,"silent");}
 else $("wsEditorText").setRangeText(replacement,request.start,request.end,"end");
 updateEditorMetrics();scheduleAnalysis();await saveDocument();runAnalysis(false);
 const score=readabilityAnalysis(editorText()).score;
 $("wsAiScopeHint").textContent="Applied. Current document readability: "+(score===null?"—":score+"/100")+". You can undo in the editor or restore a previous version.";
 $("wsAiStatus").textContent="EDIT APPLIED · SCORE "+(score??"—");button.disabled=false;button.textContent="APPLIED";
 lastAiRequest=null;
}

function readabilityAnalysis(text){
 const tokens=words(text),sentences=[...String(text||"").matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)].map(x=>({text:x[0].trim(),start:x.index+x[0].indexOf(x[0].trim())})).filter(x=>x.text);
 if(!tokens.length||!sentences.length)return {score:null,grade:null,avgSentence:0,complex:0,band:"NO TEXT",summary:"Add manuscript text to calculate readability.",actions:[],target:""};
 const syllables=tokens.reduce((n,w)=>n+countSyllables(w),0),avgSentence=tokens.length/sentences.length,avgSyllables=syllables/tokens.length;
 const score=Math.max(0,Math.min(100,Math.round(206.835-1.015*avgSentence-84.6*avgSyllables))),grade=Math.max(0,Math.round(.39*avgSentence+11.8*avgSyllables-15.59));
 const band=score>=90?"VERY EASY":score>=80?"EASY":score>=70?"FAIRLY EASY":score>=60?"STANDARD":score>=50?"FAIRLY DIFFICULT":score>=30?"DIFFICULT":"VERY DIFFICULT";
 const simple={utilize:"use",commence:"begin",demonstrate:"show",approximately:"about",additional:"extra",numerous:"many",sufficient:"enough",assistance:"help",purchase:"buy",endeavour:"try",endeavor:"try",terminate:"end",inquire:"ask",reside:"live",attempt:"try"};
 const protectedWords=new Set([...(String($("wsContinuityNotes")?.value||"").match(/[\p{L}][\p{L}'’\-]*/gu)||[]),...(String(activeProject?.title||"").match(/[\p{L}][\p{L}'’\-]*/gu)||[]),...documents.map(d=>d.title||"").join(" ").match(/[\p{L}][\p{L}'’\-]*/gu)||[]].map(x=>x.toLowerCase()));
 const actions=[];
 const finite="was|were|is|are|has|have|had|will|would|can|could|did|does|do|went|said|left|ran|looked|opened|closed|started|began|knew|thought|felt|saw|heard|asked|replied|stood|sat|walked|turned|smiled|shouted|whispered|moved|stepped|reached|held|took|made|seemed|waited|watched|followed|entered|returned|stopped|paused|nodded|realized|realised|discovered|noticed|understood|remembered|decided|wondered|believed|explained|answered|continued|appeared|vanished|escaped|crossed|studied|realised";
 const boundary=new RegExp(",\\s+(and|but|so|yet)\\s+(I|you|he|she|it|we|they|[A-Z][\\p{L}'’\\-]+)\\s+(?:"+finite+")\\b","i");
 sentences.forEach(({text:sentence,start})=>{
  const n=words(sentence).length;if(n<28)return;
  const m=boundary.exec(sentence);if(!m)return;
  const left=sentence.slice(0,m.index).replace(/[,\s;:]+$/,"").trim(),right=sentence.slice(m.index).replace(/^,\s*/,"").replace(/^(and|but|so|yet)\s+/i,"").trim();
  if(words(left).length<7||words(right).length<5)return;
  const second=right.charAt(0).toUpperCase()+right.slice(1);
  actions.push({kind:"sentence",title:"Split this sentence for a clearer sequence",reason:"This sentence contains two substantial actions joined at this exact point. Separating them lets the reader process the first action before moving to the second.",before:sentence,after:left.replace(/[.!?]+$/,"")+". "+second,start,length:sentence.length});
 });
 const counts=new Map();tokens.forEach((word,index)=>{const key=word.toLowerCase();if(simple[key]&&!protectedWords.has(key)&&!/^([A-Z]|[A-Z][a-z])/.test(word)){if(!counts.has(key))counts.set(key,[]);}});
 for(const [word] of counts){const re=new RegExp("\\b"+word+"\\b","gi");let m;while((m=re.exec(text))){const original=m[0],before=text.slice(Math.max(0,m.index-75),Math.min(text.length,m.index+original.length+75));actions.push({kind:"word",title:"Use a more direct word",reason:"“"+word+"” can often be expressed more simply here without changing the basic meaning. Check that the alternative still fits the character, narrator and context.",before:before,after:simple[word],word,match:original,start:m.index,length:original.length});}}
 const audience=String(projectProfile(activeProject).audience||"").toLowerCase(),target=audience.includes("middle")||audience.includes("children")?"80+":audience.includes("young adult")?"60–80":audience.includes("academic")||audience.includes("research")?"30–50":"60–80";
 const summary=score>=80?"This passage is already easy to read by this measure. Review only the specific edits below; there is no benefit in simplifying sentences that are already clear.":score>=60?"This passage is within a broadly accessible range. The suggestions below identify specific places where the reading flow may improve.":"This passage has a higher reading difficulty by this measure. Start with the exact sentence edits below; keep necessary terminology and deliberate voice.";
 return {score,grade,avgSentence:Math.round(avgSentence*10)/10,complex:counts.size,band,summary,actions:actions.slice(0,12),target};
}
function applyReadabilityEdit(item,button){
 const current=editorText(),start=item.start,length=item.length;
 if(!Number.isInteger(start)||!Number.isInteger(length)||current.slice(start,start+length)!==(item.kind==="word"?item.match: item.before)){status("TEXT CHANGED · RUN ANALYSIS AGAIN");return;}
 const replacement=item.kind==="word"?( /^[A-Z]/.test(item.match)?item.after.charAt(0).toUpperCase()+item.after.slice(1):item.after):item.after;
 if(quill){quill.deleteText(start,length,"user");quill.insertText(start,replacement,"user");quill.setSelection(start+replacement.length,0,"silent");}
 else $("wsEditorText").setRangeText(replacement,start,start+length,"end");
 updateEditorMetrics();scheduleSave();runAnalysis(false);status("EDIT APPLIED · READABILITY RECALCULATED");
}
function renderReadabilityCoach(data){
 const host=$("wsReadabilityActions");if(!host)return;
 $("wsMetricReadability").textContent=data.score===null?"—":String(data.score);
 $("wsReadabilityBand").textContent=data.band+(data.target?" · GUIDE "+data.target:"");
 $("wsReadabilitySummary").textContent=data.summary;
 $("wsReadabilityGrade").textContent="Estimated US grade: "+(data.grade===null?"—":data.grade);
 $("wsReadabilitySentence").textContent="Average sentence: "+data.avgSentence+" words";
 $("wsReadabilityComplex").textContent="Specific edits available: "+data.actions.length;
 host.replaceChildren();
 if(!data.actions.length){const p=document.createElement("p");p.className="ws-readability-clear";p.textContent="No high-confidence automatic readability edits were found. Nothing needs changing solely to raise this score. Use the AI Editorial Assistant above for contextual sentence-level alternatives and apply only the revision you prefer.";host.append(p);return;}
 data.actions.forEach((item,index)=>{
  const card=document.createElement("article");card.className="ws-readability-action";
  const title=document.createElement("strong");title.textContent=(index+1)+". "+item.title;
  const detail=document.createElement("p");detail.textContent=item.reason;
  const before=document.createElement("div");before.className="ws-readability-before";before.textContent=item.kind==="word"?"IN YOUR MANUSCRIPT: “"+item.match+"”":"YOUR SENTENCE: "+item.before;
  const after=document.createElement("div");after.className="ws-readability-after";after.textContent=item.kind==="word"?"POSSIBLE WORD: "+item.after:"SUGGESTED REVISION: "+item.after;
  const b=document.createElement("button");b.type="button";b.className="issue-apply";b.textContent=item.kind==="word"?"APPLY WORD CHANGE":"APPLY SENTENCE REVISION";b.addEventListener("click",()=>applyReadabilityEdit(item,b));
  card.append(title,detail,before,after,b);host.append(card);
 });
}
function runAnalysis(show=true){
 closeIssuePopover();if(!activeDocument)return;
 const text=editorText(),allWords=words(text),sentences=[...text.matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)].filter(x=>x[0].trim()),issues=[];let m;
 const protectedTerms=[activeProject?.title,activeDocument?.title,...documents.map(d=>d.title),$("wsContinuityNotes")?.value||""].filter(Boolean).join(" ").split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>2);
 const protectedTermSet=new Set(protectedTerms.map(x=>x.toLocaleLowerCase()));
 const repeated=/\b([\p{L}]+)\s+\1\b/giu;
 while((m=repeated.exec(text))){const token=m[1].toLocaleLowerCase();if(!protectedTermSet.has(token))issues.push(issue("Repeated word","warning","The same word appears twice in succession. Remove the second instance if the duplication is accidental.",m[0],m.index,m[0].length,m[1],"grammar"));}
 const doubleSpace=/ {2,}/g;while((m=doubleSpace.exec(text)))issues.push(issue("Double spacing","suggestion","Multiple spaces appear together. Replace them with a single space if this is not intentional formatting.",m[0],m.index,m[0].length," ","formatting"));
 const punct=/([,;:!?])(?=\S)/g;while((m=punct.exec(text)))issues.push(issue("Punctuation spacing","warning","A space may be missing after this punctuation mark.",m[0]+text.slice(m.index+1,m.index+2),m.index,m[0].length,m[0]+" ","grammar"));
 const emph=/[!?]{3,}|\.{4,}/g;while((m=emph.exec(text))){const fix=m[0].includes("?")?"?":m[0].includes("!")?"!":"…";issues.push(issue("Punctuation emphasis","suggestion","This punctuation cluster may overstate the pause or emphasis. The proposed edit reduces it to one clear mark.",m[0],m.index,m[0].length,fix,"style"));}
 const advanced=window.OrlongEditorialEngine?.analyse(text,{protectedTerms});if(advanced?.issues?.length)issues.push(...advanced.issues);
 const actionable=issues.filter(it=>{const p=buildSpecificProposal(it,text);return !!p?.preview&&!/No safe, context-independent replacement|Review the listed examples|Try splitting after the first complete action|Name the person or thing doing the action|more precise verb or noun that describes/i.test(p.preview);});issues.splice(0,issues.length,...actionable);issues.forEach(it=>{it.improvement=improvementForIssue(it);});
 const priority={warning:0,review:1,suggestion:2,info:3};
 issues.sort((a,b)=>(priority[a.severity]??2)-(priority[b.severity]??2)||(a.start??Number.MAX_SAFE_INTEGER)-(b.start??Number.MAX_SAFE_INTEGER));

 const readabilityData=readabilityAnalysis(text),readability=readabilityData.score;
 $("wsMetricWords").textContent=allWords.length.toLocaleString();$("wsMetricSentences").textContent=sentences.length.toLocaleString();renderReadabilityCoach(readabilityData);
 $("wsAnalysisEmpty").hidden=true;$("wsAnalysisResults").hidden=false;
 activeEditorialIssues=issues;
 const dismissed=issues.filter(x=>dismissedIssueKeys.has(issueKey(x))),visible=issues.filter(x=>!dismissedIssueKeys.has(issueKey(x)));
 $("wsIssueSummary").textContent=visible.length?visible.length+" suggestions to review · "+dismissed.length+" dismissed":"No active suggestions"+(dismissed.length?" · "+dismissed.length+" dismissed":"");
 const counts={grammar:0,usage:0,punctuation:0,formatting:0,clarity:0,style:0,fiction:0,diction:0,structure:0};
 visible.forEach(x=>{const key=counts.hasOwnProperty(x.category)?x.category:"style";counts[key]++;});
 const overview=$("wsAnalysisOverview");
 if(overview){
  const total=visible.length,groups=Object.entries(counts).filter(([,n])=>n>0).length;
  overview.textContent=total?total+" suggestions across "+groups+" categories · "+issues.length+" total findings · "+dismissed.length+" dismissed":"No current proofreading suggestions. This means the local checks found no patterns they can confidently flag; it is not a guarantee of error-free writing.";
 }
 const summaryCount=$("wsAnalysisCount");if(summaryCount)summaryCount.textContent=visible.length+" TO REVIEW";
 const activeCategories=$("wsAnalysisCategorySummary");if(activeCategories){
  activeCategories.replaceChildren();
  const labels={grammar:"Grammar",usage:"Word use",punctuation:"Punctuation",formatting:"Formatting",clarity:"Clarity",style:"Style",fiction:"Fiction craft",diction:"Diction",structure:"Structure"};
  Object.entries(counts).filter(([,n])=>n>0).forEach(([key,n])=>{const b=document.createElement("button");b.type="button";b.className="ws-analysis-category-chip";b.textContent=labels[key]+" · "+n;b.addEventListener("click",()=>{$("wsIssueFilter").value=key;runAnalysis(false);$("wsIssueList").scrollIntoView({behavior:"smooth",block:"start"});});activeCategories.append(b);});
 }

 const list=$("wsIssueList"),filter=$("wsIssueFilter")?.value||"all";list.replaceChildren();
 const filtered=visible.filter(x=>filter==="all"||x.category===filter);
 if(!filtered.length){const p=document.createElement("p");p.className="muted";p.textContent=visible.length?"No suggestions in this category. Choose another category or show all.":dismissed.length?"All current suggestions have been dismissed. You can restore them if you want to review them again.":"Nothing flagged by the current checks. This is not a guarantee that the document is error-free.";list.append(p);}
 filtered.forEach(it=>{
  const key=issueKey(it),row=document.createElement("article");row.className="issue-item category-"+(it.category||"style");row.dataset.issueKey=key;
  const head=document.createElement("div");head.className="issue-item-heading";
  const title=document.createElement("strong");title.textContent=it.type;
  const tag=document.createElement("span");tag.className="issue-category";tag.textContent=(it.category||"style").toUpperCase();head.append(title,tag);
  const context=getIssueContext(editorText(),it);
  if(context){const ex=document.createElement("div");ex.className="issue-context";const cap=document.createElement("strong");cap.textContent="FULL SENTENCE IN YOUR MANUSCRIPT";const line=document.createElement("p");line.append(document.createTextNode(context.before));if(context.target){const mark=document.createElement("mark");mark.className="issue-context-mark";mark.textContent=context.target;line.append(mark);}line.append(document.createTextNode(context.after));ex.append(cap,line);row.append(ex);}
  const coach=document.createElement("div");coach.className="issue-coaching";
  const ct=document.createElement("strong");ct.textContent="SPECIFIC WAY TO IMPROVE IT";
  const cp=document.createElement("p");cp.textContent=it.improvement||improvementForIssue(it);coach.append(ct,cp);const lens=document.createElement("p");lens.className="issue-reader-lens";lens.textContent="AUDIENCE-SPECIFIC CHECK: "+readerGuidanceForIssue(it);coach.append(lens);
  const proposalText=buildSpecificProposal(it,editorText());
  const proposal=document.createElement("div");proposal.className="issue-proposed";const label=document.createElement("strong");label.textContent="POSSIBLE CHANGE";const value=document.createElement("span");value.textContent=proposalText.preview;proposal.append(label,value);coach.append(proposal);
  row.append(coach);
  const actions=document.createElement("div");actions.className="issue-actions";
  if(it.start!==null){const review=document.createElement("button");review.type="button";review.className="issue-review";review.textContent="SHOW FULL SENTENCE";review.addEventListener("click",()=>reviewIssue(it,row));actions.append(review);}
  if(proposalText.replacement!==null){const apply=document.createElement("button");apply.type="button";apply.className="issue-apply";apply.textContent="APPLY THIS CHANGE";apply.addEventListener("click",()=>applyIssueSuggestion({...it,start:proposalText.start??it.start,length:proposalText.length??it.length,replacement:proposalText.replacement},row));actions.append(apply);}
  const dismiss=document.createElement("button");dismiss.type="button";dismiss.className="issue-dismiss";dismiss.textContent="DISMISS";dismiss.addEventListener("click",()=>{dismissedIssueKeys.add(key);saveDismissedIssues();runAnalysis(false);status("SUGGESTION DISMISSED");});actions.append(dismiss);
  row.append(actions);list.append(row);
 });
 const restore=$("wsRestoreDismissed");if(restore){restore.hidden=!dismissed.length;restore.textContent=dismissed.length?"RESTORE "+dismissed.length+" DISMISSED":"";}
 const context=$("wsAnalysisContext");if(context){const subject=String(projectProfileText(activeProject)||"").trim(),brief=String(activeProject?.editorial_brief||"").trim();context.hidden=!(subject||brief);context.replaceChildren();if(subject||brief){const label=document.createElement("strong");label.textContent="YOUR READER & PURPOSE PROFILE";const copy=document.createElement("p");copy.textContent=[subject,brief].filter(Boolean).join(" · ");context.append(label,copy);}}
 applyEditorialHighlights(filtered,text);
 if(show)status("ANALYSIS COMPLETE · "+visible.length+" SUGGESTIONS");return {issues,wordCount:allWords.length,sentences:sentences.length,readability};
}
let editorialHighlightRanges=[],issuePopover=null;
function closeIssuePopover(){if(issuePopover){issuePopover.remove();issuePopover=null;}}
function showIssuePopoverAtSelection(){
 if(!quill)return;const selection=quill.getSelection();if(!selection)return;
 const hits=editorialHighlightRanges.filter(r=>selection.index>=r.start&&selection.index<r.start+r.length);
 if(!hits.length){closeIssuePopover();return;}
 const unique=[...new Map(hits.map(r=>[issueKey(r.issue),r.issue])).values()];
 showIssuePopover(unique,selection.index);
}
function showIssuePopover(issues,index){
 closeIssuePopover();const bounds=quill.getBounds(index),root=quill.root.getBoundingClientRect();
 const pop=document.createElement("section");pop.className="ws-highlight-popover";pop.setAttribute("role","dialog");pop.setAttribute("aria-label","Editorial suggestion");
 const top=document.createElement("div");top.className="ws-highlight-popover-top";const title=document.createElement("strong");title.textContent="EDITORIAL SUGGESTION";const close=document.createElement("button");close.type="button";close.setAttribute("aria-label","Close suggestion");close.textContent="×";close.addEventListener("click",closeIssuePopover);top.append(title,close);pop.append(top);
 issues.forEach(it=>{
  const item=document.createElement("article");item.className="ws-highlight-popover-item";
  const heading=document.createElement("h4");heading.textContent=it.type+" · "+String(it.category||"style").toUpperCase();item.append(heading);
  const detail=document.createElement("p");detail.textContent=it.detail||it.improvement||"Review this highlighted passage.";item.append(detail);
  const improvement=document.createElement("p");improvement.className="ws-highlight-popover-fix";improvement.textContent="HOW TO IMPROVE IT: "+(it.improvement||improvementForIssue(it));item.append(improvement);
  const lens=document.createElement("p");lens.className="ws-highlight-popover-lens";lens.textContent="FOR YOUR PROJECT: "+readerGuidanceForIssue(it);item.append(lens);
  const proposal=buildSpecificProposal(it,editorText());const proposed=document.createElement("div");proposed.className="ws-highlight-popover-proposal";const label=document.createElement("strong");label.textContent="POSSIBLE CHANGE";const value=document.createElement("p");value.textContent=proposal.preview;proposed.append(label,value);item.append(proposed);
  if(proposal.replacement!==null){const apply=document.createElement("button");apply.type="button";apply.className="issue-apply";apply.textContent="APPLY THIS CHANGE";apply.addEventListener("click",()=>{closeIssuePopover();applyIssueSuggestion({...it,start:proposal.start??it.start,length:proposal.length??it.length,replacement:proposal.replacement},document.querySelector('.issue-item[data-issue-key="'+CSS.escape(issueKey(it))+'"]'));});item.append(apply);}
  pop.append(item);
 });
 const analysis=document.createElement("button");analysis.type="button";analysis.className="ws-highlight-open-analysis";analysis.textContent="VIEW IN WRITING ANALYSIS";analysis.addEventListener("click",()=>{closeIssuePopover();const row=document.querySelector('.issue-item[data-issue-key="'+CSS.escape(issueKey(issues[0]))+'"]');row?.scrollIntoView({behavior:"smooth",block:"center"});row?.classList.add("is-active");});pop.append(analysis);
 document.body.append(pop);issuePopover=pop;
 const width=Math.min(390,window.innerWidth-28),left=Math.max(14,Math.min(window.innerWidth-width-14,root.left+bounds.left));
 const topPosition=root.top+bounds.top+bounds.height+10;pop.style.left=left+"px";pop.style.top=Math.max(12,Math.min(window.innerHeight-pop.offsetHeight-12,topPosition))+"px";
}
document.addEventListener("pointerdown",e=>{if(issuePopover&&!issuePopover.contains(e.target)&&!quill?.root.contains(e.target))closeIssuePopover();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeIssuePopover();});
function clearEditorialHighlights(){if(!quill)return;quill.formatText(0,Math.max(0,quill.getLength()-1),"background",false,"silent");editorialHighlightRanges=[];}
function applyEditorialHighlights(issues,sourceText=editorText()){
 if(!quill)return;clearEditorialHighlights();
 const palette={grammar:"#ffd5d5",usage:"#d8f3df",punctuation:"#ffedc2",formatting:"#d3f3f6",clarity:"#d8e8ff",style:"#eadfff",fiction:"#ffe2ca",diction:"#f9dcec",structure:"#d5f1e9"};
 const max=quill.getLength()-1,ranges=[];
 issues.forEach(it=>{
  if(/adverb density/i.test(it.type)){for(const m of sourceText.matchAll(/\b[\p{L}]{5,}ly\b/giu))ranges.push({start:m.index,length:m[0].length,category:it.category||"style",issue:it});return;}
  if(Number.isInteger(it.start)&&it.start>=0&&it.length>0){ranges.push({start:it.start,length:it.length,category:it.category||"style",issue:it});return;}
  if(/short paragraphs/i.test(it.type)){for(const m of sourceText.matchAll(/[^\n]+/g)){const value=m[0].trim();if(value&&words(value).length<4)ranges.push({start:m.index+m[0].indexOf(value),length:value.length,category:it.category||"structure",issue:it});}return;}
  /* Fallback: if an issue has no offsets, locate its exact excerpt in the editor text. */
  const excerpt=String(it.excerpt||"").trim();
  if(excerpt.length>=2){let from=0,at;while((at=sourceText.indexOf(excerpt,from))!==-1){ranges.push({start:at,length:excerpt.length,category:it.category||"style",issue:it});from=at+excerpt.length;}}
 });
 ranges.sort((a,b)=>a.start-b.start||a.length-b.length);
 ranges.forEach(r=>{const start=Math.max(0,Math.min(r.start,max)),length=Math.min(r.length,max-start);if(!length)return;quill.formatText(start,length,"background",palette[r.category]||palette.style,"silent");editorialHighlightRanges.push({...r,start,length});});
}
function getIssueContext(text,it){
 if(it.start===null||it.start<0||it.start>text.length)return null;
 const start=it.start,end=Math.min(text.length,start+Math.max(1,it.length));
 const left=text.slice(0,start),right=text.slice(end);
 const leftBoundary=Math.max(left.lastIndexOf("."),left.lastIndexOf("!"),left.lastIndexOf("?"),left.lastIndexOf("\n"));
 const candidates=[".","!","?","\n"].map(ch=>right.indexOf(ch)).filter(n=>n>=0);
 const rightBoundary=candidates.length?Math.min(...candidates):-1;
 const contextStart=leftBoundary+1,contextEnd=rightBoundary>=0?end+rightBoundary+1:text.length;
 const sentence=text.slice(contextStart,contextEnd).trim();
 const trimOffset=text.slice(contextStart,contextEnd).indexOf(sentence);
 const actualStart=contextStart+Math.max(0,trimOffset),actualEnd=actualStart+sentence.length;
 const targetStart=Math.max(0,start-actualStart),targetEnd=Math.min(sentence.length,end-actualStart);
 return {start:actualStart,length:Math.max(1,actualEnd-actualStart),before:sentence.slice(0,targetStart),target:sentence.slice(targetStart,targetEnd),after:sentence.slice(targetEnd)};
}
function buildSpecificProposal(it,text){
 const type=String(it.type||"").toLowerCase(),current=text.slice(it.start??0,(it.start??0)+(it.length||0));
 if(/comma splice/i.test(type)){
  const context=getIssueContext(text,it);
  if(!context)return {replacement:null,preview:"Review the full sentence manually; the editor could not safely isolate both clauses."};
  const relative=it.start-context.start;
  const sentence=text.slice(context.start,context.start+context.length);
  if(sentence[relative]!==",")return {replacement:null,preview:"The original comma has changed. Run Writing Analysis again before applying a correction."};
  const rewritten=sentence.slice(0,relative)+";"+sentence.slice(relative+1);
  return {replacement:";",start:it.start,length:1,preview:"Replace the comma between the two independent clauses with a semicolon: “"+rewritten+"”"};
 }
 if(it.replacement!==null){
  const replacement=it.replacement;
  if(/passive construction/.test(type))return {replacement,preview:"Use this active-voice version: “"+replacement+"”"};
  if(/very long|multi-clause/.test(type))return {replacement,preview:"Split the sentence into these two sentences: “"+replacement+"”"};
  if(/familiar phrase/.test(type))return {replacement,preview:replacement?"Replace “"+current+"” with “"+replacement+"” to express the same idea more directly.":"Remove “"+current+"”; the sentence makes its point without this introductory phrase."};
  if(/indirect verb/.test(type))return {replacement,preview:"Replace “"+current+"” with “"+replacement+"” to state the action directly."};
  if(replacement==="")return {replacement,preview:"Remove “"+current+"” from this sentence."};
  return {replacement,preview:"Change “"+current+"” to “"+replacement+"”."};
 }
 if(/comma splice/.test(type)){const context=getIssueContext(text,it),sentence=context?text.slice(context.start,context.start+context.length):text.slice(Math.max(0,it.start-80),Math.min(text.length,it.start+120));const rewritten=sentence.replace(/,\s+(?=(?:I|you|he|she|it|we|they|[A-Z][\p{L}'’\-]+|the|a|an|this|that|these|those)\s+(?:was|were|is|are|has|have|had|will|would|can|could|did|does|do|went|said|left|ran|looked|opened|closed|started|began|knew|thought|felt|saw|heard|asked|replied|stood|sat|walked|turned|smiled|shouted|whispered)\b)/,"; ");return {replacement:";",start:it.start,length:1,preview:"Replace the clause-joining comma with a semicolon: “"+rewritten+"”"};}
 if(/adverbial dialogue tag/.test(type)){
  const replacement=current.replace(/\s+(?:softly|quietly|angrily|sadly|nervously|happily|coldly|quickly|slowly)\b/i,"");
  if(replacement!==current){const tag=current.replace(/^[”"]\s*/,""),shortTag=tag.replace(/\s+(?:softly|quietly|angrily|sadly|nervously|happily|coldly|quickly|slowly)\b/i,"");return {replacement,start:it.start,length:it.length,preview:"Change the tag “"+tag+"” to “"+shortTag+"”. Keep the adverb only if it adds a distinct nuance."};}
 }
 return {replacement:null,preview:"No safe, context-independent replacement is available for this pattern."};
}
function reviewIssue(it,row){
 if(!quill||it.start===null)return;const context=getIssueContext(editorText(),it);if(!context)return;
 quill.focus();quill.setSelection(context.start,context.length,"silent");if(typeof quill.scrollSelectionIntoView==="function")quill.scrollSelectionIntoView();
 document.querySelectorAll(".issue-item.is-active").forEach(x=>x.classList.remove("is-active"));row?.classList.add("is-active");
}
function applyIssueSuggestion(it,row){
 if(!quill||it.start===null||it.replacement===null)return;
 clearEditorialHighlights();
 const current=quill.getText(it.start,it.length);
 if(current!==editorText().slice(it.start,it.start+it.length)){status("TEXT CHANGED · RUN ANALYSIS AGAIN");return;}
 const formats=it.length?quill.getFormat(it.start,it.length):{};
 quill.deleteText(it.start,it.length,"user");
 if(it.replacement)quill.insertText(it.start,it.replacement,formats,"user");
 quill.setSelection(it.start+it.replacement.length,0,"silent");
 updateEditorMetrics();scheduleSave();scheduleAnalysis();status("SUGGESTION APPLIED · REVIEW THE RESULT");
 if(row){row.classList.add("issue-applied");const actions=row.querySelector(".issue-actions");if(actions){actions.replaceChildren();const done=document.createElement("span");done.className="issue-applied-label";done.textContent="APPLIED · CHECK THE TEXT";actions.append(done);}}
}
function normalise(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase();}
function runContinuity(show=true){
 if(!activeProject)return [];
 const docs=[...documents].sort((a,b)=>(Number(a.sequence_order)||0)-(Number(b.sequence_order)||0)||(Number(a.chapter_number)||0)-(Number(b.chapter_number)||0));
 const findings=[],add=(kind,title,detail,docIds=[],level="info")=>findings.push({kind,title,detail,docIds,level});
 const groups=String($("wsContinuityNotes").value||"").split(/\n/).map(line=>line.split("|").map(x=>x.trim()).filter(Boolean)).filter(group=>group.length>1);
 groups.forEach(group=>{
  const used=group.map(term=>({term,found:docs.map(d=>{const body=String(docText(d)).toLocaleLowerCase(),needle=String(term).toLocaleLowerCase();let count=0,pos=0;if(needle)while((pos=body.indexOf(needle,pos))>=0){const shadowed=group.some(other=>other.length>term.length&&other.toLocaleLowerCase().startsWith(needle)&&body.slice(pos,pos+other.length)===other.toLocaleLowerCase());if(!shadowed)count++;pos+=needle.length;}return {doc:d,count};}).filter(x=>x.count>0)})).filter(x=>x.found.length);
  if(used.length>1)add("variant","Watchlist variants appear across the manuscript",used.map(x=>"“"+x.term+"” in "+x.found.map(y=>y.doc.title+" ("+y.count+")").join(", ")).join("; "),used.flatMap(x=>x.found.map(y=>y.doc.document_id)),"warning");
  else if(used.length===1)add("watch","Tracked term found","“"+used[0].term+"” appears in "+used[0].found.map(y=>y.doc.title+" ("+y.count+")").join(", ")+". Other accepted forms were not found in this project.",used[0].found.map(y=>y.doc.document_id),"info");
  else add("watch","Tracked term not found","None of these accepted forms were found: "+group.map(x=>"“"+x+"”").join(", ")+". Check whether this is expected.",[],"info");
 });
 const entityMap=new Map();
 docs.forEach(d=>{const body=docText(d),names=[...body.matchAll(/\b[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){1,2}\b/gu)].map(x=>x[0]).filter(name=>!(/^(?:The|A|An|He|She|It|They|We|I|You|This|That|His|Her|Their|My|Our|When|After|Before|Then|But|And|If|Because)\b/.test(name))&&normalise(name)!==normalise(activeProject?.title||""));[...new Set(names)].forEach(name=>{const key=normalise(name);if(!entityMap.has(key))entityMap.set(key,{name,docs:[]});entityMap.get(key).docs.push(d);});});
 const recurring=[...entityMap.values()].filter(x=>new Set(x.docs.map(d=>d.document_id)).size>1).sort((a,b)=>b.docs.length-a.docs.length).slice(0,18);
 if(recurring.length)add("entities","Recurring named entities",recurring.map(x=>x.name+" — "+[...new Map(x.docs.map(d=>[d.document_id,d])).values()].map(d=>d.title).join(", ")).join(" · "),recurring.flatMap(x=>x.docs.map(d=>d.document_id)),"info");
 const sentenceMap=new Map();
 docs.forEach(d=>{const sentences=[...docText(d).matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)];sentences.forEach(m=>{const raw=m[0].trim();if(words(raw).length<9)return;const key=normalise(raw).replace(/[^\p{L}\p{N}]+/gu," ").trim();if(!sentenceMap.has(key))sentenceMap.set(key,{sentence:raw,docs:[]});sentenceMap.get(key).docs.push(d);});});
 const duplicates=[...sentenceMap.values()].filter(x=>new Set(x.docs.map(d=>d.document_id)).size>1);
 if(duplicates.length)add("duplicate","Repeated full sentences across documents",duplicates.slice(0,8).map(x=>"“"+x.sentence.slice(0,160)+(x.sentence.length>160?"…":"")+"” — "+[...new Map(x.docs.map(d=>[d.document_id,d])).values()].map(d=>d.title).join(", ")).join(" · "),duplicates.flatMap(x=>x.docs.map(d=>d.document_id)),"warning");

 const titleMap=new Map();
 docs.filter(d=>d.document_type==="chapter").forEach(d=>{const key=normalise(String(d.title||"").trim());if(!key)return;if(!titleMap.has(key))titleMap.set(key,[]);titleMap.get(key).push(d);});
 [...titleMap.entries()].filter(([,list])=>list.length>1).forEach(([,list])=>add("structure","Duplicate chapter titles","These chapters share the same title: "+list.map(d=>d.title).join(" · ")+". Confirm whether this is intentional.",list.map(d=>d.document_id),"warning"));
 const paragraphMap=new Map();
 docs.forEach(d=>{const paragraphs=docText(d).split(/\n\s*\n/);paragraphs.forEach(paragraph=>{const raw=paragraph.trim();if(words(raw).length<40)return;const key=normalise(raw).replace(/[^\p{L}\p{N}]+/gu," ").trim();if(!paragraphMap.has(key))paragraphMap.set(key,{text:raw,docs:[]});paragraphMap.get(key).docs.push(d);});});
 const repeatedParagraphs=[...paragraphMap.values()].filter(x=>new Set(x.docs.map(d=>d.document_id)).size>1);
 if(repeatedParagraphs.length)add("duplicate","Repeated paragraphs across documents",repeatedParagraphs.slice(0,6).map(x=>"“"+x.text.slice(0,180)+(x.text.length>180?"…":"")+"” — "+[...new Map(x.docs.map(d=>[d.document_id,d])).values()].map(d=>d.title).join(", ")).join(" · "),repeatedParagraphs.flatMap(x=>x.docs.map(d=>d.document_id)),"warning");
 const chapters=docs.filter(d=>d.document_type==="chapter"&&Number(d.chapter_number)>0),byNumber=new Map();
 chapters.forEach(d=>{const n=Number(d.chapter_number);if(!byNumber.has(n))byNumber.set(n,[]);byNumber.get(n).push(d);});
 [...byNumber.entries()].filter(([,list])=>list.length>1).forEach(([n,list])=>add("structure","Duplicate chapter number","Chapter "+n+" is assigned to "+list.map(d=>d.title).join(" and ")+". Give each chapter a unique number.",list.map(d=>d.document_id),"warning"));
 if(byNumber.size){const nums=[...byNumber.keys()],max=Math.max(...nums),missing=[];for(let n=1;n<=max;n++)if(!byNumber.has(n))missing.push(n);if(missing.length)add("structure","Gaps in chapter numbering","Missing chapter number"+(missing.length>1?"s":"")+": "+missing.join(", ")+". Confirm whether these are intentional placeholders.",[],"info");}
 if(!findings.length)add("clear","No continuity findings","No watchlist variants, repeated full sentences or chapter-number conflicts were detected. This focused check cannot verify every plot fact or character detail.",[],"success");
 const host=$("wsContinuityResults");
 if(host){host.replaceChildren();findings.forEach(item=>{const card=document.createElement("article");card.className="ws-continuity-item level-"+item.level;const heading=document.createElement("strong");heading.textContent=item.title;const p=document.createElement("p");p.textContent=item.detail;card.append(heading,p);const ids=[...new Set(item.docIds)].filter(Boolean);if(ids.length){const actions=document.createElement("div");actions.className="ws-continuity-docs";ids.slice(0,6).forEach(id=>{const d=docs.find(x=>x.document_id===id);if(!d)return;const b=document.createElement("button");b.type="button";b.textContent="OPEN · "+d.title;b.addEventListener("click",()=>openDocument(id).catch(showError));actions.append(b);});card.append(actions);}host.append(card);});}
 $("wsCrossChapterText").textContent=docs.length+" documents checked · "+findings.length+" findings · checked "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+".";
 if(show)status("MANUSCRIPT INTELLIGENCE CHECK COMPLETE");return findings;
}
async function loadVersions(){
 if(!activeDocument)return;const {data,error}=await db.from("writing_studio_document_versions").select("*").eq("document_id",activeDocument.document_id).order("created_at",{ascending:false}).limit(30);if(error)throw error;
 const host=$("wsHistoryDialogList");host.replaceChildren();if(!data?.length)host.textContent="No previous versions yet. A version is created whenever you save changes over an earlier draft.";
 (data||[]).forEach(v=>{const row=document.createElement("div");row.className="version-row";const h=document.createElement("strong");h.textContent=v.title;const small=document.createElement("small");small.textContent=formatDate(v.created_at)+" · "+countWords(htmlToPlainText(v.content))+" words";const compare=document.createElement("button");compare.type="button";compare.className="secondary";compare.textContent="COMPARE WITH CURRENT";compare.addEventListener("click",()=>compareVersionWithCurrent(v));const b=document.createElement("button");b.type="button";b.textContent="RESTORE THIS VERSION";b.disabled=!(activeDocumentRole==="owner"||activeDocumentRole==="editor");b.addEventListener("click",()=>restoreVersion(v).catch(showError));row.append(h,small,compare,b);host.append(row);});
 $("wsHistoryDialog").showModal();
}
async function restoreVersion(v){
 if(!confirm("Restore this earlier draft? Your current saved draft will be kept in version history."))return;
 await saveDocument();const current=editorHtml();if(editorText().trim()){const {error}=await db.from("writing_studio_document_versions").insert({document_id:activeDocument.document_id,owner_user_id:activeDocument.owner_user_id,title:activeDocument.title,content:current,word_count:countWords(editorText())});if(error)throw error;}
 loadRichContent(v.content);$("wsDocumentTitle").value=v.title;lastSavedContent="";await saveDocument();$("wsHistoryDialog").close();runAnalysis(false);status("PREVIOUS VERSION RESTORED");
}
function exportText(){if(!activeDocument)return;const blob=new Blob([editorText()],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=(($("wsDocumentTitle").value||"document").replace(/[^a-z0-9-_ ]/gi,"").trim()||"document")+".txt";a.click();URL.revokeObjectURL(url);}


function wrapSelection(before,after=before){
 const el=$("wsEditorText"),start=el.selectionStart,end=el.selectionEnd,value=el.value,selected=value.slice(start,end);
 const replacement=before+selected+after;el.setRangeText(replacement,start,end,"select");el.focus();scheduleSave();updateEditorMetrics();scheduleAnalysis();
}
function insertLinePrefix(prefix){
 const el=$("wsEditorText"),start=el.selectionStart,end=el.selectionEnd,value=el.value,lineStart=value.lastIndexOf("\n",start-1)+1;
 const selected=value.slice(lineStart,end);const lines=selected.split("\n").map(line=>prefix+line.replace(/^\s*(?:[-*+]\s+|>\s+|#{1,3}\s+)/,""));
 el.setRangeText(lines.join("\n"),lineStart,end,"select");el.focus();scheduleSave();updateEditorMetrics();scheduleAnalysis();
}
function editorUndo(){if(quill){quill.focus();quill.history.undo();}}
function editorRedo(){if(quill){quill.focus();quill.history.redo();}}
function findNext(){
 const needle=$("wsFindText").value;if(!needle){$("wsFindStatus").textContent="Enter text to find.";return;}
 const value=editorText(),range=quill.getSelection(),from=range?range.index+range.length:0;let at=value.toLocaleLowerCase().indexOf(needle.toLocaleLowerCase(),from);
 if(at<0)at=value.toLocaleLowerCase().indexOf(needle.toLocaleLowerCase(),0);
 if(at<0){$("wsFindStatus").textContent="No match found.";return;}
 quill.focus();quill.setSelection(at,needle.length,"user");$("wsFindStatus").textContent="Match selected · "+(at+1)+" of "+value.length+" characters";
}
function replaceOne(){
 const needle=$("wsFindText").value,replacement=$("wsReplaceText").value;if(!needle){$("wsFindStatus").textContent="Enter text to find.";return;}
 let range=quill.getSelection();if(!range||!range.length){findNext();range=quill.getSelection();}
 if(range&&range.length){const fmt=quill.getFormat(range.index,range.length);quill.deleteText(range.index,range.length,"user");quill.insertText(range.index,replacement,fmt,"user");quill.setSelection(range.index+replacement.length,0,"silent");}
}
function replaceAll(){
 const needle=$("wsFindText").value,replacement=$("wsReplaceText").value;if(!needle){$("wsFindStatus").textContent="Enter text to find.";return;}
 const text=editorText(),escaped=needle.replace(/[.*+?^|()[\]\\]/g,"\\$&"),matches=[...text.matchAll(new RegExp(escaped,"gi"))];
 if(!matches.length){$("wsFindStatus").textContent="No matches found.";return;}
 matches.reverse().forEach(m=>{const fmt=quill.getFormat(m.index,m[0].length);quill.deleteText(m.index,m[0].length,"user");quill.insertText(m.index,replacement,fmt,"user");});
 $("wsFindStatus").textContent=matches.length+" replacement(s) made.";
}
function applyEditorPreferences(){
 const el=document.querySelector("#wsRichEditor .ql-editor")||$("wsEditorText");if(!el)return;
 el.style.fontFamily=$("wsFontFamily").value==="sans"?"Inter,Arial,sans-serif":$("wsFontFamily").value==="mono"?"ui-monospace,Consolas,monospace":'"Source Serif 4",Georgia,serif';
 el.style.fontSize=$("wsFontSize").value+"px";el.style.lineHeight=$("wsLineSpacing").value;
}
async function importDocument(file){
 if(!file||!activeDocument)return;let content="";
 if(/\.docx$/i.test(file.name)){
  if(!window.mammoth)throw new Error("The Word import component did not load. Check your connection and try again.");
  const result=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});content=cleanEditorHtml(result.value||"");
 }else {const raw=await file.text();content=/\.(md|markdown)$/i.test(file.name)?markdownToHtml(raw):plainTextToHtml(raw);}
 if(!content.trim())throw new Error("No readable text was found in that file.");
 if(editorText().trim()&&!confirm("Replace the current document with the imported text? The existing draft will be preserved in version history."))return;
 if(editorText().trim()){await saveDocument();const {error:historyError}=await db.from("writing_studio_document_versions").insert({document_id:activeDocument.document_id,owner_user_id:user.id,title:activeDocument.title,content:editorHtml(),word_count:countWords(editorText())});if(historyError)throw historyError;}
 loadRichContent(content);$("wsDocumentTitle").value=$("wsDocumentTitle").value||file.name.replace(/\.[^.]+$/,"");
 lastSavedContent="";updateEditorMetrics();await saveDocument();runAnalysis(false);status("DOCUMENT IMPORTED AND SAVED");
}
async function exportDocx(){
 if(!activeDocument)return;if(!window.docx)throw new Error("The Word export component did not load. Check your connection and try again.");
 const {Document,Paragraph,TextRun,Packer,HeadingLevel}=window.docx;
 const parsed=new DOMParser().parseFromString(cleanEditorHtml(editorHtml()),"text/html");
 const makeRuns=(node,style={})=>{
  if(node.nodeType===Node.TEXT_NODE)return node.nodeValue?[new TextRun({text:node.nodeValue,...style})]:[];
  if(node.nodeType!==Node.ELEMENT_NODE)return [];
  const t=node.tagName,next={...style};
  if(["B","STRONG"].includes(t))next.bold=true;if(["I","EM"].includes(t))next.italics=true;if(t==="U")next.underline={};if(t==="S")next.strike=true;
  return [...node.childNodes].flatMap(n=>makeRuns(n,next));
 };
 const children=[];
 [...parsed.body.children].forEach(block=>{
  const tag=block.tagName;let heading;
  if(tag==="H1")heading=HeadingLevel.HEADING_1;else if(tag==="H2")heading=HeadingLevel.HEADING_2;else if(tag==="H3")heading=HeadingLevel.HEADING_3;
  if(tag==="UL"||tag==="OL"){[...block.children].forEach((li,i)=>children.push(new Paragraph({children:[new TextRun({text:tag==="UL"?"• ":""+(i+1)+". "}),...makeRuns(li)],spacing:{after:110,line:360}})));return;}
  const runs=makeRuns(block);if(tag==="BLOCKQUOTE")children.push(new Paragraph({children:runs,indent:{left:500},border:{left:{style:"single",size:12,color:"7CA8D8",space:8}},spacing:{after:150}}));
  else children.push(new Paragraph({children:runs.length?runs:[new TextRun("")],...(heading?{heading}:{}),spacing:{after:110,line:360}}));
 });
 const doc=new Document({sections:[{properties:{page:{margin:{top:1440,right:1440,bottom:1440,left:1440}}},children:[new Paragraph({text:$("wsDocumentTitle").value||"Untitled document",heading:HeadingLevel.TITLE,spacing:{after:360}}),...children]}]});
 const blob=await Packer.toBlob(doc);downloadBlob(blob,safeFilename()+".docx");
}
function safeFilename(){return ($("wsDocumentTitle").value||"document").replace(/[^a-z0-9-_ ]/gi,"").trim().replace(/\s+/g,"-")||"document";}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function expEscapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function expName(s){return String(s||"document").replace(/[^a-z0-9-_ ]/gi,"").trim().replace(/\s+/g,"-")||"document";}
function expChapterBody(content){return cleanEditorHtml(storedContentToHtml(content));}
function makeChapterHtml(doc){const num=doc.chapter_number?String(doc.chapter_number).padStart(2,"0"):"";const quizData=quizForExport(doc.quiz_questions||[]).filter(q=>q.question?.trim()&&q.options.some(o=>o.text?.trim()));const keys=JSON.stringify(quizData.map(q=>q.options.map((o,k)=>o.correct&&o.text?.trim()?k:null).filter(v=>v!==null)));const questions=quizData.map((q,i)=>'<article class="question" data-question="'+(i+1)+'"><h3>'+(i+1)+'. '+expEscapeHtml(q.question)+'</h3><div class="choices">'+q.options.map((o,k)=>o.text?.trim()?'<label><input type="checkbox" value="'+k+'"><span>'+expEscapeHtml(o.text)+'</span></label>':"").join("")+'</div><p class="question-feedback" aria-live="polite"></p></article>').join("");const quiz=questions?'<section class="quiz"><p class="eyebrow">TEST YOUR MEMORY</p><h2>CHAPTER QUESTIONS</h2>'+questions+'<button type="button" class="check-quiz" onclick="checkChapterQuiz()">CHECK ANSWERS</button><p id="quiz-result" aria-live="polite"></p></section>':"";const script='<script>function checkChapterQuiz(){const keys='+keys+';let score=0,total=0;document.querySelectorAll(".question").forEach(q=>{const correct=keys[Number(q.dataset.question)-1]||[];const selected=[...q.querySelectorAll("input:checked")].map(x=>Number(x.value));const ok=correct.length>0&&correct.length===selected.length&&correct.every(x=>selected.includes(x));q.querySelector(".question-feedback").textContent=ok?"Correct.":"Not quite — review the chapter and try again.";if(ok)score++;total++;});document.getElementById("quiz-result").textContent="You got "+score+" of "+total+" questions correct.";}</script>';return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+expEscapeHtml(doc.title)+' · '+expEscapeHtml(activeProject?.title||"Orlong")+'</title><style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 0,#142744,#080d16 58%);color:#e9edf5;font:17px/1.85 Georgia,serif}.page{max-width:820px;margin:auto;padding:70px 28px 100px}.brand{text-align:center;color:#8bbdff;font:11px Georgia,serif;letter-spacing:5px}.rule{width:70px;height:1px;background:#c9aa72;margin:25px auto 45px}.chapter-no{text-align:center;color:#c9aa72;font:10px Arial,sans-serif;letter-spacing:3px}.title{text-align:center;font:clamp(30px,6vw,48px)/1.2 Georgia,serif;margin:12px 0 48px}.prose{font-size:19px;line-height:1.9}.prose p{margin:0 0 1.35em}.prose h2,.prose h3{line-height:1.3;margin:2em 0 .7em}.prose blockquote{margin:1.5em 0;padding:5px 22px;border-left:2px solid #c9aa72;color:#c8d5e7;font-style:italic}.quiz{margin-top:75px;padding:30px;background:#111d2e;border:1px solid #ffffff20}.eyebrow{font:9px Arial,sans-serif;letter-spacing:3px;color:#8bbdff}.quiz h2{font:22px Georgia,serif}.question{padding:16px 0;border-top:1px solid #ffffff18}.question h3{font:16px/1.5 Arial,sans-serif}.choices{display:grid;gap:9px;margin:14px 0}.choices label{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:#0b1626;border:1px solid #ffffff20;border-radius:4px;font:13px/1.5 Arial,sans-serif;cursor:pointer}.choices input{margin-top:3px;accent-color:#398cff}.question-feedback{min-height:18px;color:#8bbdff;font:11px Arial,sans-serif}.check-quiz{padding:11px 16px;color:#fff;background:#174f91;border:1px solid #398cff;cursor:pointer;font:10px Arial,sans-serif;letter-spacing:1px}#quiz-result{color:#c9aa72;font:12px Arial,sans-serif}.footer{text-align:center;margin-top:65px;color:#65758d;font:9px Arial,sans-serif;letter-spacing:2px}@media print{body{background:#fff;color:#111}.page{padding:0}}</style></head><body><main class="page"><div class="brand">ORLONG</div><div class="rule"></div><p class="chapter-no">'+(num?"CHAPTER "+num:"")+'</p><h1 class="title">'+expEscapeHtml(doc.title)+'</h1><article class="prose">'+expChapterBody(doc.content)+'</article>'+quiz+'<footer class="footer">'+expEscapeHtml(activeProject?.title||"ORLONG")+' · '+expEscapeHtml(doc.title)+'</footer></main>'+script+'</body></html>';}
function exportChapterHtml(){if(!activeDocument)return;downloadBlob(new Blob([makeChapterHtml({...activeDocument,title:$("wsDocumentTitle").value,content:editorHtml(),quiz_questions:quizValues()})],{type:"text/html;charset=utf-8"}),expName($("wsDocumentTitle").value)+".html");}
function expRtf(text){let out="";for(const ch of String(text||"")){const cp=ch.codePointAt(0);if(ch==="\\")out+="\\\\";else if(ch==="{"||ch==="}")out+="\\"+ch;else if(ch==="\n")out+="\\par\n";else if(cp>127){const units=ch.length===2?[ch.charCodeAt(0),ch.charCodeAt(1)]:[cp];for(const u of units)out+="\\u"+(u>32767?u-65536:u)+"?";}else out+=ch;}return "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Georgia;}}\\viewkind4\\uc1\\f0\\fs24\\sa180 "+out+"}";}
function richHtmlToRtf(html){const parsed=new DOMParser().parseFromString(cleanEditorHtml(storedContentToHtml(html)),"text/html");let out="";const walk=n=>{if(n.nodeType===Node.TEXT_NODE){out+=expRtf(n.nodeValue);return;}if(n.nodeType!==Node.ELEMENT_NODE)return;const t=n.tagName;if(t==="BR"){out+="\\line ";return;}if(t==="P"||/^H[1-3]$/.test(t)||t==="BLOCKQUOTE"||t==="LI")out+="\\par ";if(t==="BLOCKQUOTE")out+="\\li360 ";if(/^H[1-3]$/.test(t))out+="\\b\\fs"+(t==="H1"?32:t==="H2"?28:24)+" ";if(t==="LI")out+="\\bullet\\tab ";if(["B","STRONG"].includes(t))out+="\\b ";if(["I","EM"].includes(t))out+="\\i ";if(t==="U")out+="\\ul ";if(t==="S")out+="\\strike ";[...n.childNodes].forEach(walk);if(["B","STRONG"].includes(t))out+="\\b0 ";if(["I","EM"].includes(t))out+="\\i0 ";if(t==="U")out+="\\ul0 ";if(t==="S")out+="\\strike0 ";if(t==="BLOCKQUOTE")out+="\\li0 ";};[...parsed.body.childNodes].forEach(walk);return "{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Georgia;}}\\viewkind4\\uc1\\f0\\fs24\\sa180 "+out+"}";}
function expDownloadRtf(doc){downloadBlob(new Blob([expRtf((doc.title||"Untitled")+"\n\n")+richHtmlToRtf(doc.content||"")],{type:"application/rtf"}),expName(doc.title)+".rtf");}
async function exportScrivenerRtf(){if(!activeDocument)return;await saveDocument();expDownloadRtf({...activeDocument,title:$("wsDocumentTitle").value,content:editorHtml()});}
async function exportProjectScrivener(){if(!activeProject||!window.JSZip)throw new Error("ZIP export library did not load. Check your connection.");if(activeDocument)await saveDocument();const zip=new JSZip(),root=zip.folder("Scrivener Import - "+expName(activeProject.title)),manuscript=root.folder("Manuscript"),research=root.folder("Research and Notes"),docs=[...documents].sort((a,b)=>(a.sequence_order||0)-(b.sequence_order||0)||(a.chapter_number||0)-(b.chapter_number||0));docs.forEach(d=>{const folder=["chapter","essay"].includes(d.document_type)?manuscript:research;const prefix=d.document_type==="chapter"&&d.chapter_number?"Chapter "+String(d.chapter_number).padStart(3,"0")+" - ":"";folder.file(prefix+expName(d.title)+".rtf",expRtf(d.title+"\n\n")+richHtmlToRtf(d.content||""));folder.file(prefix+expName(d.title)+".txt",docText(d));});root.file("Chapter Quizzes.json",JSON.stringify(docs.filter(d=>(d.quiz_questions||[]).some(q=>q.question?.trim())).map(d=>({chapter:d.chapter_number,title:d.title,questions:d.quiz_questions})),null,2));root.file("READ ME - Scrivener Import.txt","Import the RTF files into Scrivener using File > Import > Files, or drag the folders into the Binder. RTF files preserve Unicode text and paragraph breaks. TXT backups and quiz metadata are also included. This interchange pack is not a native .scriv project.\n\nProject: "+activeProject.title);downloadBlob(await zip.generateAsync({type:"blob"}),expName(activeProject.title)+"-Scrivener-Import.zip");}
async function exportProjectHtml(){if(!activeProject||!window.JSZip)throw new Error("ZIP export library did not load. Check your connection.");if(activeDocument)await saveDocument();const zip=new JSZip(),root=zip.folder(expName(activeProject.title)+"-HTML-Chapters"),docs=[...documents].sort((a,b)=>(a.sequence_order||0)-(b.sequence_order||0)||(a.chapter_number||0)-(b.chapter_number||0));docs.forEach(d=>root.file((d.chapter_number?"Chapter-"+String(d.chapter_number).padStart(3,"0")+"-":"")+expName(d.title)+".html",makeChapterHtml(d)));root.file("README.txt","Self-contained Orlong chapter HTML files with embedded styling and any saved three-question quiz. Open a file in a browser or adapt the template for the Reading Room.");downloadBlob(await zip.generateAsync({type:"blob"}),expName(activeProject.title)+"-HTML-Chapters.zip");}

function htmlToMarkdown(html){const parsed=new DOMParser().parseFromString(cleanEditorHtml(storedContentToHtml(html)),"text/html");const render=n=>{if(n.nodeType===Node.TEXT_NODE)return n.nodeValue;if(n.nodeType!==Node.ELEMENT_NODE)return "";const inner=[...n.childNodes].map(render).join("");switch(n.tagName){case "H1":case "H2":case "H3":return "#".repeat(Number(n.tagName[1]))+" "+inner+"\n\n";case "P":return inner+"\n\n";case "BR":return "\n";case "STRONG":case "B":return "**"+inner+"**";case "EM":case "I":return "*"+inner+"*";case "U":return "<u>"+inner+"</u>";case "BLOCKQUOTE":return inner.split("\n").map(x=>"> "+x).join("\n")+"\n\n";case "LI":return "- "+inner+"\n";default:return inner;}};return [...parsed.body.childNodes].map(render).join("").trim()+"\n";}
function markdownToHtml(md){let html=plainTextToHtml(String(md||""));html=html.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>");return cleanEditorHtml(html);}
function exportMarkdown(){if(!activeDocument)return;downloadBlob(new Blob([htmlToMarkdown(editorHtml())],{type:"text/markdown;charset=utf-8"}),safeFilename()+".md");}
function exportPdf(){if(!activeDocument)return;window.print();}

function showInsight(name){document.querySelectorAll("[data-insight]").forEach(b=>b.classList.toggle("active",b.dataset.insight===name));$("wsAnalysisPanel").hidden=name!=="analysis";$("wsHistoryPanel").hidden=name!=="history";}

let globalReferences=[],documentGroups=[],documentGroupLinks=[];
async function loadAdvancedManuscriptTools(){if(!activeProject||!activeProjectRole){$("wsAdvancedTools").hidden=true;return}$("wsAdvancedTools").hidden=false;const p=activeProject.project_id;const rs=await Promise.all([db.from("writing_studio_global_references").select("*").eq("project_id",p).order("name"),db.from("writing_studio_document_groups").select("*").eq("project_id",p).order("sort_order"),db.from("writing_studio_document_group_links").select("*").eq("project_id",p)]);rs.forEach(x=>{if(x.error)throw x.error});globalReferences=rs[0].data||[];documentGroups=rs[1].data||[];documentGroupLinks=rs[2].data||[];renderGlobalReferences();renderDocumentGroups();renderProjectStatistics();const can=["owner","editor"].includes(activeProjectRole);$("wsReferenceForm").querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=!can);$("wsGroupForm").querySelectorAll("input,select,button").forEach(x=>x.disabled=!can);$("wsBulkImportButton").disabled=!can;if($("wsExportFullBackup"))$("wsExportFullBackup").disabled=!can;}
function renderGlobalReferences(){const host=$("wsReferenceList");host.replaceChildren();const q=$("wsReferenceFilter").value.toLowerCase(),type=$("wsReferenceFilterType").value,rows=globalReferences.filter(x=>(type==="all"||x.reference_type===type)&&(!q||[x.name,(x.aliases||[]).join(" "),x.description].join(" ").toLowerCase().includes(q)));if(!rows.length){host.textContent="No matching references.";return}rows.forEach(x=>{const card=document.createElement("article"),head=document.createElement("div"),name=document.createElement("strong"),tag=document.createElement("small"),desc=document.createElement("p"),alias=document.createElement("p"),actions=document.createElement("div"),find=document.createElement("button");card.className="ws-reference-card";head.className="ws-reference-head";name.textContent=x.name;tag.textContent=x.reference_type.toUpperCase();head.append(name,tag);desc.textContent=x.description||"No details recorded.";alias.textContent="Aliases: "+(x.aliases||[]).join(", ");find.type="button";find.className="secondary";find.textContent="FIND IN MANUSCRIPT";find.addEventListener("click",()=>{$("wsGlobalSearchText").value=x.name;runGlobalSearch()});actions.append(find);if(["owner","editor"].includes(activeProjectRole)){const edit=document.createElement("button"),del=document.createElement("button");edit.type=del.type="button";edit.textContent="EDIT";del.textContent="REMOVE";edit.className=del.className="quiet";edit.addEventListener("click",()=>editGlobalReference(x));del.addEventListener("click",async()=>{if(confirm("Remove this reference? Manuscript text is unchanged.")){const {error}=await db.from("writing_studio_global_references").delete().eq("reference_id",x.reference_id);if(error)showError(error);else await loadAdvancedManuscriptTools()}});actions.append(edit,del)}card.append(head,desc,alias,actions);host.append(card)})}
async function createGlobalReference(e){e.preventDefault();if(!["owner","editor"].includes(activeProjectRole))return;const {error}=await db.from("writing_studio_global_references").insert({project_id:activeProject.project_id,created_by:user.id,reference_type:$("wsReferenceType").value,name:$("wsReferenceName").value.trim(),aliases:$("wsReferenceAliases").value.split(",").map(x=>x.trim()).filter(Boolean),description:$("wsReferenceDescription").value.trim()});if(error){$("wsReferenceStatus").textContent=error.message;return}$("wsReferenceForm").reset();$("wsReferenceStatus").textContent="Reference saved.";await loadAdvancedManuscriptTools()}
async function editGlobalReference(x){const name=prompt("Canonical name:",x.name);if(name===null||!name.trim())return;const aliases=prompt("Aliases separated by commas:",(x.aliases||[]).join(", "));if(aliases===null)return;const description=prompt("Canon details:",x.description||"");if(description===null)return;const {error}=await db.from("writing_studio_global_references").update({name:name.trim(),aliases:aliases.split(",").map(s=>s.trim()).filter(Boolean),description,updated_at:new Date().toISOString()}).eq("reference_id",x.reference_id);if(error)showError(error);else await loadAdvancedManuscriptTools()}
function renderDocumentGroups(){const host=$("wsDocumentGroups");host.replaceChildren();if(!documentGroups.length){host.textContent="No groups created yet.";return}documentGroups.forEach(g=>{const card=document.createElement("article"),head=document.createElement("div"),name=document.createElement("strong"),type=document.createElement("small"),select=document.createElement("select"),add=document.createElement("button"),list=document.createElement("div"),tools=document.createElement("div");card.className="ws-document-group";head.className="ws-reference-head";name.textContent=g.title;type.textContent=g.group_type.toUpperCase();head.append(name,type);const opt=document.createElement("option");opt.value="";opt.textContent="Add document…";select.append(opt);documents.forEach(d=>{const o=document.createElement("option");o.value=d.document_id;o.textContent=d.title;select.append(o)});add.type="button";add.className="secondary";add.textContent="ADD";add.disabled=!["owner","editor"].includes(activeProjectRole);add.addEventListener("click",async()=>{if(!select.value)return;const {error}=await db.from("writing_studio_document_group_links").upsert({project_id:activeProject.project_id,group_id:g.group_id,document_id:select.value,sort_order:0},{onConflict:"group_id,document_id"});if(error)showError(error);else await loadAdvancedManuscriptTools()});tools.className="ws-group-add";tools.append(select,add);list.className="ws-group-documents";documentGroupLinks.filter(x=>x.group_id===g.group_id).forEach(l=>{const d=documents.find(x=>x.document_id===l.document_id);if(!d)return;const row=document.createElement("div"),open=document.createElement("button"),remove=document.createElement("button");row.className="ws-group-document";open.type=remove.type="button";open.className="quiet";open.textContent=d.title;open.addEventListener("click",()=>openDocument(d.document_id).catch(showError));remove.className="quiet";remove.textContent="REMOVE";remove.disabled=!["owner","editor"].includes(activeProjectRole);remove.addEventListener("click",async()=>{const {error}=await db.from("writing_studio_document_group_links").delete().eq("group_id",g.group_id).eq("document_id",d.document_id);if(error)showError(error);else await loadAdvancedManuscriptTools()});row.append(open,remove);list.append(row)});card.append(head,tools,list);if(["owner","editor"].includes(activeProjectRole)){const del=document.createElement("button");del.type="button";del.className="quiet";del.textContent="DELETE GROUP";del.addEventListener("click",async()=>{if(confirm("Delete this group? Documents remain unchanged.")){const {error}=await db.from("writing_studio_document_groups").delete().eq("group_id",g.group_id);if(error)showError(error);else await loadAdvancedManuscriptTools()}});card.append(del)}host.append(card)})}
async function createDocumentGroup(e){e.preventDefault();if(!["owner","editor"].includes(activeProjectRole))return;const {error}=await db.from("writing_studio_document_groups").insert({project_id:activeProject.project_id,created_by:user.id,title:$("wsGroupName").value.trim(),group_type:$("wsGroupType").value,sort_order:documentGroups.length});if(error){$("wsGroupStatus").textContent=error.message;return}$("wsGroupForm").reset();await loadAdvancedManuscriptTools()}
function renderProjectStatistics(){const host=$("wsProjectStats");host.replaceChildren();const total=documents.reduce((n,d)=>n+countWords(docText(d)),0),mins=Math.ceil(total/220),longest=[...documents].sort((a,b)=>countWords(docText(b))-countWords(docText(a)))[0],items=[["TOTAL WORDS",total.toLocaleString()],["DOCUMENTS",documents.length],["CHAPTERS",documents.filter(d=>d.document_type==="chapter").length],["AVERAGE LENGTH",documents.length?Math.round(total/documents.length).toLocaleString()+" words":"0"],["READING TIME",mins<60?mins+" min":Math.floor(mins/60)+" hr "+mins%60+" min"],["LONGEST DOCUMENT",longest?longest.title+" · "+countWords(docText(longest)).toLocaleString():"—"]];items.forEach(([k,v])=>{const card=document.createElement("div"),a=document.createElement("strong"),b=document.createElement("small");card.className="ws-stat-card";a.textContent=v;b.textContent=k;card.append(a,b);host.append(card)})}
function runGlobalSearch(){const q=$("wsGlobalSearchText").value.trim(),type=$("wsGlobalSearchType").value,cs=$("wsGlobalSearchCase").checked,host=$("wsGlobalSearchResults");host.replaceChildren();if(!q){$("wsGlobalSearchCount").textContent="Enter a search term";return}const needle=cs?q:q.toLowerCase(),hits=[];documents.filter(d=>type==="all"||d.document_type===type).forEach(d=>{const body=docText(d),text=cs?body:body.toLowerCase();let at=0;while((at=text.indexOf(needle,at))!==-1&&hits.length<250){hits.push({d,at,s:body.slice(Math.max(0,at-85),Math.min(body.length,at+q.length+100)).replace(/\s+/g," ")});at+=Math.max(1,needle.length)}});$("wsGlobalSearchCount").textContent=hits.length+" matches";if(!hits.length){host.textContent="No matches found.";return}hits.slice(0,100).forEach(hit=>{const card=document.createElement("article"),title=document.createElement("strong"),snippet=document.createElement("p"),open=document.createElement("button");card.className="ws-search-result";title.textContent=hit.d.title;snippet.textContent="…"+hit.s+"…";open.type="button";open.className="quiet";open.textContent="OPEN MATCH →";open.addEventListener("click",async()=>{await openDocument(hit.d.document_id);if(quill){quill.focus();quill.setSelection(hit.at,q.length,"user")}else{$("wsEditorText").focus();$("wsEditorText").setSelectionRange(hit.at,hit.at+q.length)}});card.append(title,snippet,open);host.append(card)})}
async function bulkImportDocuments(){const files=[...$("wsBulkImportFiles").files];if(!files.length){$("wsBulkImportStatus").textContent="Choose files first.";return}if(!["owner","editor"].includes(activeProjectRole))throw Error("You cannot import into this project.");const b=$("wsBulkImportButton");b.disabled=true;let done=0,failed=[];try{for(const file of files){try{let content;if(/\.docx$/i.test(file.name)){if(!window.mammoth)throw Error("DOCX importer unavailable");content=cleanEditorHtml((await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()})).value||"")}else{const raw=await file.text();content=/\.(md|markdown)$/i.test(file.name)?markdownToHtml(raw):plainTextToHtml(raw)}const title=file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim(),order=Math.max(0,...documents.map(d=>Number(d.sequence_order)||0))+1,{data,error}=await db.from("writing_studio_documents").insert({project_id:activeProject.project_id,owner_user_id:activeProject.owner_user_id,title,document_type:"other",chapter_number:null,sequence_order:order,content,word_count:countWords(htmlToPlainText(content))}).select().single();if(error)throw error;documents.push(data);done++}catch(e){failed.push(file.name+": "+e.message)}}documents.sort((a,b)=>(a.sequence_order||0)-(b.sequence_order||0));renderDocuments();renderProjectStatistics();$("wsEmptyProject").hidden=!documents.length;$("wsBulkImportFiles").value="";$("wsBulkImportStatus").textContent=done+" imported. "+failed.join(" | ")}finally{b.disabled=!["owner","editor"].includes(activeProjectRole)}}
function compareVersionWithCurrent(v){const old=htmlToPlainText(v.content||"").split(/\r?\n/),now=editorText().split(/\r?\n/),current=new Set(now),previous=new Set(old),host=$("wsVersionCompare");host.hidden=false;host.replaceChildren();const heading=document.createElement("h3"),diff=document.createElement("div");heading.textContent="CURRENT DRAFT vs "+formatDate(v.created_at);diff.className="ws-diff-list";const removed=old.filter(x=>x.trim()&&!current.has(x)),added=now.filter(x=>x.trim()&&!previous.has(x));if(!removed.length&&!added.length)diff.textContent="No line-level differences found.";removed.slice(0,250).forEach(x=>{const el=document.createElement("div");el.className="ws-diff-line removed";el.textContent="− "+x;diff.append(el)});added.slice(0,250).forEach(x=>{const el=document.createElement("div");el.className="ws-diff-line added";el.textContent="+ "+x;diff.append(el)});host.append(heading,diff)}

async function exportAdvancedProjectBackup(){
 if(!activeProject||!window.JSZip)throw new Error("Open a project and make sure the ZIP export component has loaded.");if(!["owner","editor"].includes(activeProjectRole))throw new Error("Only project owners and Editors can create a full project backup.");
 if(activeDocument)await saveDocument();
 const b=$("wsExportFullBackup");b.disabled=true;b.textContent="PREPARING BACKUP…";
 try{
  const pid=activeProject.project_id,ids=documents.map(d=>d.document_id);
  const queries=await Promise.all([
   db.from("writing_studio_global_references").select("*").eq("project_id",pid),
   db.from("writing_studio_document_groups").select("*").eq("project_id",pid),
   db.from("writing_studio_document_group_links").select("*").eq("project_id",pid),
   db.from("writing_studio_research_sources").select("*").eq("project_id",pid),
   db.from("writing_studio_research_notes").select("*").eq("project_id",pid),
   db.from("writing_studio_research_claims").select("*").eq("project_id",pid),
   db.from("writing_studio_research_claim_sources").select("*").eq("project_id",pid),
   ids.length?db.from("writing_studio_document_versions").select("*").in("document_id",ids):Promise.resolve({data:[],error:null})
  ]);
  queries.forEach(x=>{if(x.error)throw x.error});
  const zip=new JSZip(),root=zip.folder(expName(activeProject.title)+"-Full-Backup");
  root.file("project-backup.json",JSON.stringify({format:"orlong-writing-studio-backup-v1",exported_at:new Date().toISOString(),project:{project_id:activeProject.project_id,title:activeProject.title,project_type:activeProject.project_type,description:activeProject.description,editorial_brief:activeProject.editorial_brief,continuity_notes:activeProject.continuity_notes},documents,versions:queries[7].data||[],references:queries[0].data||[],groups:queries[1].data||[],group_links:queries[2].data||[],research:{sources:queries[3].data||[],notes:queries[4].data||[],claims:queries[5].data||[],claim_sources:queries[6].data||[]}},null,2));
  const docs=root.folder("Documents");documents.forEach(d=>{const base=expName(d.title);docs.file(base+".html",storedContentToHtml(d.content||""));docs.file(base+".txt",docText(d));});
  root.file("README.txt","Orlong Writing Studio full project backup. project-backup.json contains project metadata, documents, saved versions, global references, document groups and research records. Documents are also supplied as HTML and plain-text copies. This is an export archive, not a one-click restore file.");
  downloadBlob(await zip.generateAsync({type:"blob"}),expName(activeProject.title)+"-Full-Backup.zip");
 }finally{b.disabled=false;b.textContent="↓ EXPORT FULL PROJECT BACKUP (.ZIP)";}
}
document.addEventListener("DOMContentLoaded",()=>init().catch(showError));
})();