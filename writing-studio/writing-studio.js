(()=>{"use strict";
const SUPABASE_URL="https://kqfwtzrfqsfampqfzoal.supabase.co",SUPABASE_KEY="sb_publishable_grlK63Et17pEcH5MtwazYA_awTbcfes";
const $=id=>document.getElementById(id);let db,user,projects=[],documents=[],activeProject=null,activeDocument=null,saveTimer=null,lastSavedContent="",analysisTimer=null;
const status=message=>{$("wsSaveState").textContent=message};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const words=s=>(String(s||"").match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]);
const countWords=s=>words(s).length;
const formatDate=s=>new Date(s).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
async function init(){
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
 const {data,error}=await db.auth.getSession();if(error)throw error;
 if(data.session){user=data.session.user;await enterStudio();}else{$("wsAccess").hidden=false;}
 db.auth.onAuthStateChange((_event,session)=>{setTimeout(async()=>{if(session?.user){user=session.user;await enterStudio().catch(showError);}else{user=null;$("wsApp").hidden=true;$("wsDenied").hidden=true;$("wsAccess").hidden=false;}},0);});
 bind();
}
function bind(){
 $("wsLoginForm").addEventListener("submit",async e=>{e.preventDefault();const b=$("wsLoginButton");b.disabled=true;b.textContent="SIGNING IN…";$("wsAuthMessage").textContent="";try{const {error}=await db.auth.signInWithPassword({email:$("wsEmail").value.trim(),password:$("wsPassword").value});if(error)throw error;}catch(err){$("wsAuthMessage").textContent=err.message||"Sign-in failed.";}finally{b.disabled=false;b.textContent="SIGN IN TO THE STUDIO";}});
 $("wsSignOut").addEventListener("click",()=>db.auth.signOut());$("wsSignOutDenied").addEventListener("click",()=>db.auth.signOut());
 ["wsNewProject","wsWelcomeNewProject"].forEach(id=>$(id).addEventListener("click",()=>openProjectDialog()));
 $("wsNewDocument").addEventListener("click",()=>createDocument().catch(showError));$("wsFirstDocument").addEventListener("click",()=>createDocument().catch(showError));
 $("wsCancelProject").addEventListener("click",()=>$("wsProjectDialog").close());
 $("wsProjectForm").addEventListener("submit",saveProject);
 $("wsEditProject").addEventListener("click",()=>openProjectDialog(activeProject));
 $("wsSaveContext").addEventListener("click",()=>saveProjectContext().catch(showError));
 $("wsBackToProject").addEventListener("click",()=>showProject().catch(showError));
 $("wsDocumentTitle").addEventListener("input",scheduleSave);$("wsDocumentType").addEventListener("change",scheduleSave);$("wsChapterNumber").addEventListener("input",scheduleSave);$("wsSequenceOrder").addEventListener("input",scheduleSave);
 $("wsEditorText").addEventListener("input",()=>{updateEditorMetrics();scheduleSave();scheduleAnalysis();});
 $("wsRunAnalysis").addEventListener("click",()=>runAnalysis(true));$("wsRunContinuity").addEventListener("click",()=>runContinuity(true));
 $("wsHistoryButton").addEventListener("click",()=>loadVersions().catch(showError));$("wsCloseHistory").addEventListener("click",()=>$("wsHistoryDialog").close());
 $("wsExportText").addEventListener("click",exportText);
 document.querySelectorAll("[data-insight]").forEach(button=>button.addEventListener("click",()=>showInsight(button.dataset.insight)));
 window.addEventListener("beforeunload",e=>{if(hasPendingDocumentChanges()){e.preventDefault();e.returnValue="";}});
}
async function enterStudio(){
 $("wsAccess").hidden=true;$("wsDenied").hidden=true;
 const {data:allowed,error}=await db.rpc("has_writing_studio_access");if(error)throw error;
 if(!allowed){$("wsDenied").hidden=false;$("wsApp").hidden=true;return;}
 $("wsApp").hidden=false;status("PRIVATE WORKSPACE · CONNECTED");await loadProjects();
}
function showError(err){console.error("Writing Studio:",err);status("ERROR");$("wsAuthMessage").textContent=err.message||"Something went wrong.";}
async function loadProjects(){
 const {data,error}=await db.from("writing_studio_projects").select("*").order("updated_at",{ascending:false});if(error)throw error;projects=data||[];
 if(activeProject)activeProject=projects.find(p=>p.project_id===activeProject.project_id)||null;
 if(!activeProject&&projects.length)activeProject=projects[0];
 renderProjects();
 if(activeProject)await selectProject(activeProject.project_id);else{documents=[];activeDocument=null;$("wsProjectView").hidden=true;$("wsEditor").hidden=true;$("wsWelcome").hidden=false;$("wsNewDocument").disabled=true;renderDocuments();}
}
function renderProjects(){
 $("wsProjectCount").textContent=projects.length;$("wsProjectList").replaceChildren();
 if(!projects.length){const p=document.createElement("p");p.className="muted";p.textContent="No projects yet.";$("wsProjectList").append(p);return;}
 projects.forEach(p=>{const b=document.createElement("button");b.type="button";b.className="project-item"+(activeProject?.project_id===p.project_id?" active":"");b.innerHTML='<span class="project-icon">✧</span><span>'+esc(p.title)+'</span>';b.addEventListener("click",()=>selectProject(p.project_id).catch(showError));$("wsProjectList").append(b);});
}
function hasPendingDocumentChanges(){return Boolean(activeDocument&&( $("wsEditorText").value!==lastSavedContent||$("wsDocumentTitle").value.trim()!==activeDocument.title||$("wsDocumentType").value!==activeDocument.document_type||String($("wsChapterNumber").value||"")!==String(activeDocument.chapter_number??"")||Number($("wsSequenceOrder").value||0)!==Number(activeDocument.sequence_order||0)));}
async function selectProject(id){
 if(hasPendingDocumentChanges())await saveDocument();
 activeDocument=null;activeProject=projects.find(p=>p.project_id===id);if(!activeProject)return;
 const {data,error}=await db.from("writing_studio_documents").select("*").eq("project_id",id).order("sequence_order",{ascending:true}).order("chapter_number",{ascending:true,nullsFirst:false}).order("created_at",{ascending:true});if(error)throw error;documents=data||[];
 renderProjects();renderDocuments();$("wsWelcome").hidden=true;$("wsProjectView").hidden=false;$("wsEditor").hidden=true;$("wsNewDocument").disabled=false;
 $("wsProjectTitle").textContent=activeProject.title;$("wsProjectDescription").textContent=activeProject.description||"";$("wsProjectTypeLabel").textContent=(activeProject.project_type||"fiction").toUpperCase()+" PROJECT";
 $("wsEditorialBrief").value=activeProject.editorial_brief||"";$("wsContinuityNotes").value=activeProject.continuity_notes||"";
 $("wsEmptyProject").hidden=documents.length>0;status("PROJECT LOADED · SAVED PRIVATELY");
}
function renderDocuments(){
 $("wsDocumentCount").textContent=documents.length;$("wsDocumentList").replaceChildren();
 if(!documents.length){const p=document.createElement("p");p.className="muted";p.textContent="No documents in this project yet.";$("wsDocumentList").append(p);return;}
 documents.forEach(d=>{const b=document.createElement("button");b.type="button";b.className="document-item"+(activeDocument?.document_id===d.document_id?" active":"");const label=(d.document_type==="chapter"&&d.chapter_number?"CH. "+d.chapter_number+" · ":"")+d.title;b.innerHTML='<span>▤</span><span>'+esc(label)+'<small>'+countWords(d.content).toLocaleString()+' WORDS</small></span>';b.addEventListener("click",()=>openDocument(d.document_id).catch(showError));$("wsDocumentList").append(b);});
}
function openProjectDialog(project=null){
 $("wsProjectId").value=project?.project_id||"";$("wsProjectName").value=project?.title||"";$("wsProjectKind").value=project?.project_type||"fiction";$("wsProjectDesc").value=project?.description||"";
 $("wsProjectDialogTitle").textContent=project?"PROJECT SETTINGS":"CREATE A PROJECT";$("wsProjectMessage").textContent="";$("wsProjectDialog").showModal();
}
async function saveProject(e){
 e.preventDefault();const id=$("wsProjectId").value;const payload={owner_user_id:user.id,title:$("wsProjectName").value.trim(),project_type:$("wsProjectKind").value,description:$("wsProjectDesc").value.trim(),updated_at:new Date().toISOString()};
 if(!payload.title){$("wsProjectMessage").textContent="Give your project a name.";return;}
 const button=$("wsSaveProject");button.disabled=true;
 try{let q;if(id)q=await db.from("writing_studio_projects").update(payload).eq("project_id",id).select().single();else q=await db.from("writing_studio_projects").insert(payload).select().single();if(q.error)throw q.error;
 $("wsProjectDialog").close();await loadProjects();if(!id)await selectProject(q.data.project_id);status("PROJECT SAVED");}catch(err){$("wsProjectMessage").textContent=err.message;}finally{button.disabled=false;}
}
async function saveProjectContext(){
 if(!activeProject)return;const b=$("wsSaveContext");b.disabled=true;
 try{const {error}=await db.from("writing_studio_projects").update({editorial_brief:$("wsEditorialBrief").value,continuity_notes:$("wsContinuityNotes").value,updated_at:new Date().toISOString()}).eq("project_id",activeProject.project_id);if(error)throw error;activeProject.editorial_brief=$("wsEditorialBrief").value;activeProject.continuity_notes=$("wsContinuityNotes").value;$("wsContextStatus").textContent="Saved · applied to project analysis";status("PROJECT GUIDANCE SAVED");runContinuity(false);}finally{b.disabled=false;}
}
async function createDocument(){
 if(!activeProject)return;const title=prompt(activeProject.project_type==="academic"?"Name this essay or research document:":"Name this chapter or document:",activeProject.project_type==="academic"?"New essay":"New chapter");if(title===null)return;
 const type=activeProject.project_type==="academic"?"essay":"chapter";const chapter=type==="chapter"?Math.max(0,...documents.map(d=>Number(d.chapter_number)||0))+1:null;
 const {data,error}=await db.from("writing_studio_documents").insert({project_id:activeProject.project_id,owner_user_id:user.id,title:title.trim()||"Untitled document",document_type:type,chapter_number:chapter,sequence_order:documents.length+1,content:"",word_count:0}).select().single();if(error)throw error;
 await selectProject(activeProject.project_id);await openDocument(data.document_id);$("wsEditorText").focus();
}
async function openDocument(id){
 if(hasPendingDocumentChanges())await saveDocument();
 activeDocument=documents.find(d=>d.document_id===id);if(!activeDocument)return;
 $("wsProjectView").hidden=true;$("wsWelcome").hidden=true;$("wsEditor").hidden=false;$("wsNewDocument").disabled=false;
 $("wsDocumentTitle").value=activeDocument.title;$("wsDocumentType").value=activeDocument.document_type;$("wsChapterNumber").value=activeDocument.chapter_number??"";$("wsSequenceOrder").value=activeDocument.sequence_order??0;$("wsEditorText").value=activeDocument.content||"";lastSavedContent=$("wsEditorText").value;
 $("wsEditorDocType").textContent=activeDocument.document_type.toUpperCase();updateEditorMetrics();renderDocuments();runAnalysis(false);runContinuity(false);status("DOCUMENT OPEN · SAVED");showInsight("analysis");
}
async function showProject(){if(hasPendingDocumentChanges())await saveDocument();activeDocument=null;$("wsEditor").hidden=true;$("wsProjectView").hidden=false;renderDocuments();status("PROJECT VIEW");}
function scheduleSave(){if(!activeDocument)return;status("UNSAVED CHANGES");clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveDocument().catch(showError),900);}
async function saveDocument(){
 if(!activeDocument)return;clearTimeout(saveTimer);
 const content=$("wsEditorText").value,title=$("wsDocumentTitle").value.trim()||"Untitled document";
 if(content===lastSavedContent&&title===activeDocument.title&&$("wsDocumentType").value===activeDocument.document_type&&String($("wsChapterNumber").value||"")===String(activeDocument.chapter_number??"")&&Number($("wsSequenceOrder").value||0)===Number(activeDocument.sequence_order||0))return;
 status("SAVING…");const previous=lastSavedContent;
 if(previous!==content&&previous.trim()){
  const {error:versionError}=await db.from("writing_studio_document_versions").insert({document_id:activeDocument.document_id,owner_user_id:user.id,title:activeDocument.title,content:previous,word_count:countWords(previous)});if(versionError)throw versionError;
 }
 const payload={title,document_type:$("wsDocumentType").value,chapter_number:$("wsChapterNumber").value?Number($("wsChapterNumber").value):null,sequence_order:Number($("wsSequenceOrder").value||0),content,word_count:countWords(content),updated_at:new Date().toISOString()};
 const {data,error}=await db.from("writing_studio_documents").update(payload).eq("document_id",activeDocument.document_id).select().single();if(error)throw error;
 Object.assign(activeDocument,data);lastSavedContent=content;documents=documents.map(d=>d.document_id===data.document_id?data:d);renderDocuments();updateEditorMetrics();status("ALL CHANGES SAVED");$("wsLastSaved").textContent="Saved "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
}
function updateEditorMetrics(){const text=$("wsEditorText").value,n=countWords(text);$("wsWordCount").textContent=n.toLocaleString()+" words";$("wsReadingTime").textContent=Math.max(1,Math.ceil(n/220))+" min read";}
function scheduleAnalysis(){clearTimeout(analysisTimer);analysisTimer=setTimeout(()=>runAnalysis(false),1200);}
function issue(type,severity,detail,excerpt){return {type,severity,detail,excerpt};}
function runAnalysis(show=true){
 if(!activeDocument)return;const text=$("wsEditorText").value,allWords=words(text),sentences=text.split(/[.!?]+(?:["'”’)]*)\s+/).filter(x=>x.trim()),issues=[];let m;
 const repeated=/\b([\p{L}]+)\s+\1\b/giu;while((m=repeated.exec(text)))issues.push(issue("Repeated word","warning","The same word appears twice in succession.",m[0]));
 if(/ {2,}/.test(text))issues.push(issue("Double spacing","suggestion","Multiple spaces appear together. Check whether one is accidental.","Multiple consecutive spaces"));
 const punct=text.match(/([,;:!?])[^\s\n]/);if(punct)issues.push(issue("Punctuation spacing","warning","A punctuation mark may be missing a following space.",punct[0]));
 const emph=text.match(/[!?]{3,}|\.{4,}/);if(emph)issues.push(issue("Punctuation emphasis","suggestion","Repeated punctuation may be intentional, but check that it suits the tone.",emph[0]));
 sentences.filter(s=>words(s).length>35).slice(0,12).forEach(s=>issues.push(issue("Long sentence","review","This sentence contains "+words(s).length+" words. Consider whether it would be clearer split into shorter units.",s.trim().slice(0,180))));
 const adverbs=allWords.filter(w=>/ly$/i.test(w)&&w.length>4);if(adverbs.length>=5)issues.push(issue("Adverb density","review",adverbs.length+" possible -ly adverbs found. Check whether stronger verbs would make the prose more direct.",[...new Set(adverbs)].slice(0,8).join(", ")));
 const passive=[...text.matchAll(/\b(?:was|were|is|are|been|be)\s+\w{3,}ed\b/gi)];passive.slice(0,10).forEach(x=>issues.push(issue("Possible passive voice","review","This construction may be passive. Passive voice is valid when the receiver of the action should be emphasised.",x[0])));
 const paras=text.split(/\n\s*\n/).filter(p=>p.trim()),shortParas=paras.filter(p=>words(p).length<4);if(shortParas.length)issues.push(issue("Very short paragraphs","note",shortParas.length+" very short paragraph(s). Check whether these are deliberate dramatic beats or accidental breaks.",shortParas.slice(0,2).join(" / ").slice(0,130)));
 const syllables=allWords.reduce((sum,w)=>sum+Math.max(1,(w.toLowerCase().match(/[aeiouy]+/g)||[]).length),0),readability=sentences.length&&allWords.length?Math.round(206.835-1.015*(allWords.length/sentences.length)-84.6*(syllables/allWords.length)):null;
 $("wsMetricWords").textContent=allWords.length.toLocaleString();$("wsMetricSentences").textContent=sentences.length.toLocaleString();$("wsMetricReadability").textContent=readability===null?"—":String(Math.max(0,Math.min(100,readability)));
 $("wsAnalysisEmpty").hidden=true;$("wsAnalysisResults").hidden=false;
 const counts={warning:issues.filter(x=>x.severity==="warning").length,review:issues.filter(x=>x.severity==="review").length,suggestion:issues.filter(x=>x.severity==="suggestion").length};
 $("wsIssueSummary").textContent=issues.length?issues.length+" review points · "+counts.warning+" checks · "+counts.review+" style reviews · "+counts.suggestion+" suggestions":"No issues detected by the current local checks.";
 const list=$("wsIssueList");list.replaceChildren();if(!issues.length){const p=document.createElement("p");p.className="muted";p.textContent="Nothing flagged by the current checks. This is not a guarantee that the document is error-free.";list.append(p);}
 issues.forEach(it=>{const row=document.createElement("article");row.className="issue-item";row.innerHTML="<strong>"+esc(it.type)+"</strong><p>"+esc(it.detail)+"</p>"+(it.excerpt?"<small>"+esc(it.excerpt)+"</small>":"");list.append(row);});
 if(show)status("ANALYSIS COMPLETE · "+issues.length+" REVIEW POINTS");return {issues,wordCount:allWords.length,sentences:sentences.length,readability};
}
function normalise(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase();}
function runContinuity(show=true){
 if(!activeProject)return;const groups=$("wsContinuityNotes").value.split(/\n/).map(x=>x.split("|").map(y=>y.trim()).filter(Boolean)).filter(x=>x.length>1),reports=[];
 groups.forEach(group=>{const found=group.map(term=>({term,docs:documents.filter(d=>normalise(d.content).includes(normalise(term)))})).filter(x=>x.docs.length);if(found.length>1)reports.push("Variant forms detected: "+found.map(x=>x.term+" ("+x.docs.map(d=>d.title).join(", ")+")").join(" · "));});
 const current=$("wsEditorText").value,currentNames=[...current.matchAll(/\b[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+){1,2}\b/gu)].map(x=>x[0]),others=documents.filter(d=>d.document_id!==activeDocument?.document_id);
 const recurring=currentNames.filter(name=>others.some(d=>normalise(d.content).includes(normalise(name)))),unique=[...new Set(recurring)].slice(0,12);
 if(unique.length)reports.push("Names/entities also appearing in other project documents: "+unique.join(", ")+". Check spelling and details for consistency.");
 const phraseMap=new Map();documents.forEach(d=>{const tokens=words(d.content).map(normalise),seen=new Set();for(let i=0;i<tokens.length-4;i++){const phrase=tokens.slice(i,i+5).join(" ");if(phrase.length<20||seen.has(phrase))continue;seen.add(phrase);if(!phraseMap.has(phrase))phraseMap.set(phrase,[]);phraseMap.get(phrase).push(d.title);}});
 const repeated=[...phraseMap.entries()].filter(([,titles])=>new Set(titles).size>1).slice(0,5);if(repeated.length)reports.push("Potential repeated five-word phrases across documents: "+repeated.map(([phrase,titles])=>'"'+phrase+'" ('+[...new Set(titles)].join(", ")+")").join(" · "));
 $("wsCrossChapterText").textContent=reports.length?reports.join(" "):"No matches found in your current watchlist or simple cross-document checks. Add character names, place names and accepted spellings to the Continuity Watchlist for more targeted checks.";
 if(show)status("CROSS-DOCUMENT CHECK COMPLETE");return reports;
}
async function loadVersions(){
 if(!activeDocument)return;const {data,error}=await db.from("writing_studio_document_versions").select("*").eq("document_id",activeDocument.document_id).order("created_at",{ascending:false}).limit(30);if(error)throw error;
 const host=$("wsHistoryDialogList");host.replaceChildren();if(!data?.length)host.textContent="No previous versions yet. A version is created whenever you save changes over an earlier draft.";
 (data||[]).forEach(v=>{const row=document.createElement("div");row.className="version-row";const h=document.createElement("strong");h.textContent=v.title;const small=document.createElement("small");small.textContent=formatDate(v.created_at)+" · "+countWords(v.content)+" words";const b=document.createElement("button");b.type="button";b.textContent="RESTORE THIS VERSION";b.addEventListener("click",()=>restoreVersion(v).catch(showError));row.append(h,small,b);host.append(row);});
 $("wsHistoryDialog").showModal();
}
async function restoreVersion(v){
 if(!confirm("Restore this earlier draft? Your current saved draft will be kept in version history."))return;
 await saveDocument();const current=$("wsEditorText").value;if(current.trim()){const {error}=await db.from("writing_studio_document_versions").insert({document_id:activeDocument.document_id,owner_user_id:user.id,title:activeDocument.title,content:current,word_count:countWords(current)});if(error)throw error;}
 $("wsEditorText").value=v.content;$("wsDocumentTitle").value=v.title;lastSavedContent="";await saveDocument();$("wsHistoryDialog").close();runAnalysis(false);status("PREVIOUS VERSION RESTORED");
}
function exportText(){if(!activeDocument)return;const blob=new Blob([$("wsEditorText").value],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=(($("wsDocumentTitle").value||"document").replace(/[^a-z0-9-_ ]/gi,"").trim()||"document")+".txt";a.click();URL.revokeObjectURL(url);}
function showInsight(name){document.querySelectorAll("[data-insight]").forEach(b=>b.classList.toggle("active",b.dataset.insight===name));$("wsAnalysisPanel").hidden=name!=="analysis";$("wsHistoryPanel").hidden=name!=="history";}
document.addEventListener("DOMContentLoaded",()=>init().catch(showError));
})();