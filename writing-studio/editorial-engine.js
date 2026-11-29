(function(){
"use strict";
function words(s){return String(s||"").match(/\b[\p{L}\p{N}'’\-]+\b/gu)||[];}
function make(type,severity,detail,excerpt,start,length,replacement,category){return {type,severity,detail,excerpt,start:Number.isInteger(start)?start:null,length:Number.isInteger(length)?length:0,replacement:typeof replacement==="string"?replacement:null,category:category||"grammar"};}
function analyse(text){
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
 [/\b(and|but)\s+however\b/gi,"","Conjunction + however","This can be redundant. Keep the conjunction or use 'however'."]
 ];
 for(const [re,fix,type,detail] of confusions)while((m=re.exec(text)))add(type,"review",detail,m[0],m.index,m[0].length,fix,"usage");
 const fillers=/\b(?:very|really|quite|rather|just|actually|basically|literally|simply|obviously|clearly|somewhat|perhaps|maybe)\b/gi;
 while((m=fillers.exec(text)))add("Possible filler word","review","Check whether this word adds meaning, emphasis or character voice. Remove it only if the sentence is stronger without it.",m[0],m.index,m[0].length,"","style");
 const weak=/\b(?:began to|started to|seemed to|appeared to|managed to|attempted to)\s+([a-z][a-z'-]*)/gi;
 while((m=weak.exec(text)))add("Indirect verb construction","suggestion","A direct verb may create a cleaner, more immediate sentence. Keep the longer construction if it conveys hesitation or effort.",m[0],m.index,m[0].length,m[1],"style");
 const cliches=[/\bat the end of the day\b/gi,/\bonce in a blue moon\b/gi,/\btime stood still\b/gi,/\ba heart of gold\b/gi,/\bthe calm before the storm\b/gi,/\blight at the end of the tunnel\b/gi,/\bbutterflies in (?:his|her|their|my) stomach\b/gi,/\bneedless to say\b/gi];
 for(const re of cliches)while((m=re.exec(text)))add("Familiar phrase / possible cliché","review","This is a familiar expression. Consider whether a more specific image would better serve your voice; familiar phrasing may be intentional.",m[0],m.index,m[0].length,null,"diction");
 const sentenceMatches=[...text.matchAll(/[^.!?]+[.!?]+(?:["'”’)]*)|[^.!?]+$/g)].filter(x=>x[0].trim());
 const starts=sentenceMatches.map(x=>({word:(words(x[0])[0]||"").toLowerCase(),start:x.index,raw:x[0].trim()})).filter(x=>x.word.length>2);
 for(let i=2;i<starts.length;i++)if(starts[i].word===starts[i-1].word&&starts[i].word===starts[i-2].word)add("Repeated sentence opening","review","Three consecutive sentences begin with the same word. Vary the opening if the repetition is not deliberate.",starts[i-2].raw.slice(0,180),starts[i-2].start,starts[i-2].raw.length,null,"style");
 const tokens=[...text.matchAll(/\b[\p{L}]{5,}\b/gu)],seen=new Map();
 for(const t of tokens){const key=t[0].toLocaleLowerCase(),prev=seen.get(key);if(prev&&t.index-prev.index<220&&t.index-prev.index>t[0].length+8)add("Nearby word echo","review","This word appears again nearby. Repetition can create rhythm or emphasis, but consider a more precise alternative if it feels accidental.",text.slice(Math.max(0,t.index-35),Math.min(text.length,t.index+t[0].length+35)),t.index,t[0].length,null,"style");seen.set(key,{index:t.index});}
 for(const s of sentenceMatches){const raw=s[0].trim(),offset=s.index+s[0].indexOf(raw),n=words(raw).length;if(n>42){const p=raw.search(/,\s+(?:and|but|so|yet|which|while|because|although)\s+/i);if(p>25)add("Very long / multi-clause sentence","review","This sentence is long and contains a possible clause boundary. Consider splitting it to improve clarity and rhythm.",raw.slice(0,240),offset,raw.length,raw.slice(0,p).replace(/[,\s]+$/,"")+". "+raw.slice(p).replace(/^,\s*/,"").replace(/^./,c=>c.toUpperCase()),"clarity");}}
 const splice=/,\s+([A-Z][\p{L}'’\-]+)\s+(?:he|she|they|we|I|it|the|this|that|there)\b/gu;
 while((m=splice.exec(text)))add("Possible comma splice","review","Two independent clauses may be joined with only a comma. Consider a full stop, semicolon or coordinating conjunction.",m[0],m.index,m[0].length,null,"punctuation");
 const adverbTags=/[”"]\s*,?\s*(?:he|she|they|I|[A-Z][a-z]+)\s+(?:said|asked|replied|whispered|shouted|muttered|answered)\s+[\w'-]+ly\b/gi;
 while((m=adverbTags.exec(text)))add("Adverbial dialogue tag","review","The adverb may explain an emotion that the dialogue or action could convey. Keep it if it adds a distinct nuance.",m[0],m.index,m[0].length,null,"fiction");
 const telling=/\b(?:felt|saw|heard|noticed|realized|realised|knew|thought|wondered|decided|remembered|seemed)\b/gi;let tc=0;
 while((m=telling.exec(text))){tc++;if(tc<=12)add("Potential filter / telling verb","review","This verb may place distance between the reader and the experience. Consider whether the moment would be stronger shown directly; these verbs are not automatically wrong.",m[0],m.index,m[0].length,null,"fiction");}
 const sensory={sight:/\b(?:saw|watched|glanced|stared|looked|noticed|gazed|bright|dark|shimmer|glow)\b/gi,sound:/\b(?:heard|listened|whisper|shout|roar|crack|clang|silence|echo)\w*\b/gi,smell:/\b(?:smell|scent|stench|fragrant|musty|aroma)\w*\b/gi,taste:/\b(?:taste|tasted|bitter|sweet|sour|salty|flavour|flavor)\w*\b/gi,touch:/\b(?:felt|touch|rough|smooth|cold|warm|hot|soft|sharp|tingle)\w*\b/gi};
 const sensoryCounts={};for(const [k,re] of Object.entries(sensory))sensoryCounts[k]=(text.match(re)||[]).length;
 const dialogue=[...text.matchAll(/[“"][^”"\n]{2,}[”"]/g)],dialogueWords=dialogue.reduce((n,x)=>n+words(x[0]).length,0),total=words(text).length;
 return {issues:out,stats:{dialogueWords,totalWords:total,dialogueRatio:total?Math.round(dialogueWords/total*100):0,sensoryCounts,tellingCount:tc}};
}
window.OrlongEditorialEngine={analyse};
})();