(function(){
"use strict";
function words(s){return String(s||"").match(/\b[\p{L}\p{N}'’\-]+\b/gu)||[];}
function make(type,severity,detail,excerpt,start,length,replacement,category){return {type,severity,detail,excerpt,start:Number.isInteger(start)?start:null,length:Number.isInteger(length)?length:0,replacement:typeof replacement==="string"?replacement:null,category:category||"grammar"};}
function analyse(text,options={}){
 const out=[];let m;const add=(...a)=>out.push(make(...a));
 const phrases=[
 [/\bcould of\b/gi,"could have","Commonly confused phrase","The standard construction is 'could have'."],
 [/\bwould of\b/gi,"would have","Commonly confused phrase","The standard construction is 'would have'."],
 [/\bshould of\b/gi,"should have","Commonly confused phrase","The standard construction is 'should have'."],
 [/\bdue to the fact that\b/gi,"because","Wordy phrase","'Because' is usually more direct."],
 [/\bin order to\b/gi,"to","Wordy phrase","'To' is usually more concise."],
 [/\bat this point in time\b/gi,"now","Wordy phrase","'Now' is usually more direct."],
 [/\bin the event that\b/gi,"if","Wordy phrase","'If' is usually more concise."],
 [/\bfor the purpose of\b/gi,"to","Wordy phrase","A direct infinitive is usually clearer."],
 [/\bhas the ability to\b/gi,"can","Wordy phrase","'Can' is more concise."],
 [/\bmake a decision\b/gi,"decide","Hidden verb / nominalisation","A direct verb can make the sentence more energetic."],
 [/\bgive consideration to\b/gi,"consider","Hidden verb / nominalisation","A direct verb is usually clearer."],
 [/\bin close proximity to\b/gi,"near","Wordy phrase","'Near' is shorter and clearer."],
 [/\bthe reason why\b/gi,"the reason","Wordy phrase","Check whether 'why' is needed after 'reason'."]
 ];
 for(const [re,fix,type,detail] of phrases)while((m=re.exec(text)))add(type,"suggestion",detail,m[0],m.index,m[0].length,fix,"clarity");
 const confusions=[
 [/\btheir\s+(?:is|are|was|were|has|have|had)\b/gi,"there","Their / there / they're","This sentence structure may require 'there' rather than the possessive 'their'."],
 [/\bthere\s+(?:book|car|house|idea|mother|father|friend|name|eyes|hands|voice)\b/gi,"their","Their / there / they're","Before a noun showing ownership, 'their' may be intended."],
 [/\bthey're\s+(?:book|car|house|idea|mother|father|friend|name|eyes|hands|voice)\b/gi,"their","Their / there / they're","Before a noun showing ownership, 'their' may be intended."],
 [/\byour\s+(?:welcome|right|wrong|the best|the one)\b/gi,"you're","Your / you're","This context may need 'you are' (you're), not the possessive 'your'."],
 [/\bthen\s+(?:more|less|better|worse|greater|faster|stronger|rather)\b/gi,"than","Then / than","A comparison may require 'than', rather than the time word 'then'."],

 ];
 for(const [re,fix,type,detail] of confusions)while((m=re.exec(text))){const rest=m[0].replace(/^\S+\s*/,"");const replacement=fix+" "+rest;add(type,"review",detail,m[0],m.index,m[0].length,replacement,"usage");}
 // Broad filler-word flags are omitted: words such as "just", "really" and "perhaps" can carry deliberate meaning, emphasis or voice. No context-free deletion is recommended.
 const directVerbs={walk:"walked",run:"ran",speak:"spoke",cry:"cried",laugh:"laughed",smile:"smiled",turn:"turned",look:"looked",nod:"nodded",shout:"shouted",whisper:"whispered",open:"opened",close:"closed",move:"moved",step:"stepped",reach:"reached",rise:"rose",stand:"stood",sit:"sat",fall:"fell",jump:"jumped",pause:"paused",stop:"stopped"};
 const weak=/\b(?:began|started) to ([a-z][a-z'-]*)/gi;
 while((m=weak.exec(text))){const direct=directVerbs[m[1].toLowerCase()];if(direct){const replacement=/^[A-Z]/.test(m[1])?direct.charAt(0).toUpperCase()+direct.slice(1):direct;add("Indirect verb construction","suggestion","The sentence uses a two-word onset phrase for an action with a clear direct past-tense verb. The proposed edit preserves the action while tightening the sentence.",m[0],m.index,m[0].length,replacement,"style");}}
 const cliches=[[/\bat the end of the day\b/gi,"ultimately"],[/\bonce in a blue moon\b/gi,"rarely"],[/\btime stood still\b/gi,"the seconds seemed to stretch"],[/\bneedless to say\b/gi,""]];
 for(const [re,fix] of cliches)while((m=re.exec(text))){const replacement=fix&&/^[A-Z]/.test(m[0])?fix.charAt(0).toUpperCase()+fix.slice(1):fix;add("Familiar phrase","suggestion",fix?"This familiar expression may be less distinctive than the surrounding prose. The suggested alternative keeps its basic meaning while using more direct wording.":"This introductory phrase announces a point the sentence should make directly.",m[0],m.index,m[0].length,replacement,"diction");}
 const sentenceMatches=[...text.matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)].filter(x=>x[0].trim());
 // Repeated sentence openings and nearby word echoes are intentionally not auto-flagged. Without semantic context they often identify names, titles, motifs, deliberate emphasis or ordinary narrative vocabulary.
 for(const s of sentenceMatches){const raw=s[0].trim(),offset=s.index+s[0].indexOf(raw),n=words(raw).length;if(n>42){const p=raw.search(/,\s+(?:and|but|so|yet)\s+[A-Z0-9“"']/i);if(p>25){const tail=raw.slice(p).replace(/^,\s*(?:and|but|so|yet)\s+/i,"");const rewritten=raw.slice(0,p).replace(/[,\s]+$/,"")+". "+tail.charAt(0).toUpperCase()+tail.slice(1);add("Very long / multi-clause sentence","review","This sentence exceeds 42 words and contains a coordinating clause boundary. The proposed split preserves both clauses while giving each a clearer focus.",raw,offset,raw.length,rewritten,"clarity");}}
 }
 const passive=/\b((?:(?:the|a|an|this|that|these|those|my|his|her|their|our|your)\s+)?[A-Za-z][\p{L}\p{N}'’\-]*)\s+(was|were)\s+([\p{L}]+ed)\s+by\s+((?:(?:the|a|an|this|that|these|those|my|his|her|their|our|your)\s+)?[A-Za-z][\p{L}\p{N}'’\-]*)\b/giu;
 while((m=passive.exec(text))){const sentence=sentenceMatches.find(s=>m.index>=s.index&&m.index<s.index+s[0].length);if(!sentence)continue;const raw=sentence[0].trim(),offset=sentence.index+sentence[0].indexOf(raw),actor=m[4],participle=m[3],subject=m[1],loweredSubject=/^(?:the|a|an|this|that|these|those|my|his|her|their|our|your)\b/i.test(subject)?subject.charAt(0).toLowerCase()+subject.slice(1):subject,sentenceActor=actor.charAt(0).toUpperCase()+actor.slice(1),active=raw.replace(m[0],sentenceActor+" "+participle+" "+loweredSubject);add("Passive construction with named actor","suggestion","The sentence names the person performing the action. Putting that actor first makes the action more direct; retain the passive form if you deliberately want to foreground the receiver.",raw,offset,raw.length,active,"style");}
 const finiteVerbs="am is are was were be been being have has had do does did can could will would shall should may might must went gone go goes going arrived arrives arrive left leaves leave ran runs run said says say asked asks ask replied replies reply felt feels feel saw sees see heard hears hear knew knows know thought thinks think looked looks look opened opens open closed closes close started starts start began begins begin stood stands stand sat sits sit walked walks walk turned turns turn smiled smiles smile shouted shouts shout whispered whispers whisper moved moves move reached reaches reach held holds hold took takes take made makes make became becomes become seemed seems seem appeared appears appear disappeared disappears disappear waited waits wait watched watches watch followed follows follow entered enters enter returned returns return stopped stops stop paused pauses pause nodded nods nod".split(" ");
 const subjectVerb=new RegExp("^(?:(?:I|you|he|she|it|we|they|[A-Z][\\p{L}'’\\-]*|(?:the|a|an|this|that|these|those|my|his|her|their|our|your)\\s+[\\p{L}][\\p{L}'’\\-]*(?:\\s+[\\p{L}][\\p{L}'’\\-]*){0,2})\\s+)(?:(?:not|never|always|often|already|still|just|really|quietly|suddenly|quickly|slowly)\\s+)*("+finiteVerbs.join("|")+")\\b","iu");
 const subordinateLead=/^(?:although|because|before|even though|even if|if|once|since|though|unless|until|when|whenever|whereas|while|after|as soon as|provided that)\\b/i;
 function independentClause(fragment){const value=fragment.trim().replace(/^[“"']|[”"']$/g,"").trim();return !!value&&!subordinateLead.test(value)&&subjectVerb.test(value);}
 const sentenceRanges=[...text.matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)];
 for(const sentenceMatch of sentenceRanges){
  const sentence=sentenceMatch[0],base=sentenceMatch.index;
  for(const comma of sentence.matchAll(/,/g)){
   const at=comma.index,left=sentence.slice(0,at),right=sentence.slice(at+1);
   if(!independentClause(left)||!independentClause(right))continue;
   const absolute=base+at;
   add("Possible comma splice","review","Both sides of this comma appear to contain a subject and a finite verb, so they may be independent clauses joined only by a comma. Check the relationship: if both clauses can stand alone, use a semicolon or split them into two sentences.",",",absolute,1,";","punctuation");
  }
 }
 const adverbTags=/[”"]\s*,?\s*(?:he|she|they|I|[A-Z][a-z]+)\s+(?:said|asked|replied|whispered|shouted|muttered|answered)\s+[\w'-]+ly\b/gi;
 while((m=adverbTags.exec(text)))add("Adverbial dialogue tag","review","The adverb may explain an emotion that the dialogue or action could convey. Keep it if it adds a distinct nuance.",m[0],m.index,m[0].length,null,"fiction");
 let tc=0;
 const sensory={sight:/\b(?:saw|watched|glanced|stared|looked|noticed|gazed|bright|dark|shimmer|glow)\b/gi,sound:/\b(?:heard|listened|whisper|shout|roar|crack|clang|silence|echo)\w*\b/gi,smell:/\b(?:smell|scent|stench|fragrant|musty|aroma)\w*\b/gi,taste:/\b(?:taste|tasted|bitter|sweet|sour|salty|flavour|flavor)\w*\b/gi,touch:/\b(?:felt|touch|rough|smooth|cold|warm|hot|soft|sharp|tingle)\w*\b/gi};
 const sensoryCounts={};for(const [k,re] of Object.entries(sensory))sensoryCounts[k]=(text.match(re)||[]).length;
 const dialogue=[...text.matchAll(/[“"][^”"\n]{2,}[”"]/g)],dialogueWords=dialogue.reduce((n,x)=>n+words(x[0]).length,0),total=words(text).length;
 return {issues:out,stats:{dialogueWords,totalWords:total,dialogueRatio:total?Math.round(dialogueWords/total*100):0,sensoryCounts,tellingCount:tc}};
}
window.OrlongEditorialEngine={analyse};
})();