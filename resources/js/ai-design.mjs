// Small declarative plans are compiled by the installed engine, never executed as code.
import {ALL_MOTIONS,motionPhase,TEXT_DESIGNS,EFFECTS,ARTWORKS,BACKDROPS,BACKGROUND_EFFECTS,SURFACE_STYLES,applyTextDesign} from './engine.mjs';
import {templates,createComposition,makeClip,track,transform,atmosphereClip} from './templates.mjs';
import {ELEMENTS,resolveSize} from './design-tools.mjs';
import {projectJSON,importProjectJSON} from './json-project.mjs';
const list=x=>Array.isArray(x)?x:[], object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), own=(x,k)=>Object.hasOwn(x,k);
const fail=(m)=>{throw Error(m);};
const hex=(x,label)=>{if(typeof x!=='string'||!/^#[0-9a-f]{6}$/i.test(x))fail(label+' must be #RRGGBB');return x;};
const num=(x,min,max,label)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail(label+' must be between '+min+' and '+max);return x;};
const string=(x,max,label)=>{if(typeof x!=='string'||x.length>max)fail('Invalid '+label);return x;};
const one=(x,values,label)=>{if(!values.includes(x))fail('Unknown '+label+': '+String(x));return x;};
const keys=(x,allowed)=>{if(!object(x))fail('Expected a layer object');for(const k of Object.keys(x))if(!allowed.includes(k))fail('Unsupported plan property: '+k);};
const shapes=[...new Set([...ELEMENTS.map(x=>x.id),'backdrop','surface-backdrop'])];
const designIds=TEXT_DESIGNS.map(x=>x.id);
const motionIds=phase=>ALL_MOTIONS.filter(id=>motionPhase(id)===phase);
const editKeys=['ref','text','color','design','enter','loop','exit','effect','surface','atmosphere','x','y','w','h','fontScale'];
const originalKeys=['kind','label','text','color','accent','shape','surface','backdrop','atmosphere','artwork','x','y','w','h','start','end','fontScale','design','enter','loop','exit','effect','align'];
const motionFields=[['enter','enter'],['loop','emphasis'],['exit','exit']];
const round=x=>Math.round(x*1000)/1000;
export const designVocabulary=()=>({enter:motionIds('enter'),loop:motionIds('emphasis'),exit:motionIds('exit'),textDesign:designIds,effect:EFFECTS,shape:shapes,surface:SURFACE_STYLES,artwork:ARTWORKS,backdrop:BACKDROPS,atmosphere:BACKGROUND_EFFECTS});
function tokens(s){return String(s).toLowerCase().replace(/glassmorphism/g,'glass').replace(/neumorphism/g,'neu').replace(/software development/g,'software').replace(/multi[\s-]*image/g,'multi').match(/[a-z0-9]+/g)||[];}
const synonyms={software:['technology','it','code','custom'],website:['web'],application:['mobile','software'],apps:['mobile'],security:['cybersecurity'],restaurant:['food','dish'],realty:['property'],house:['property'],luxury:['perfume','jewelry'],reels:['campaign'],consultation:['lead'],leads:['lead'],business:['enterprise','software']};
function rankTemplates(prompt){
 const query=new Set(tokens(prompt).filter(t=>t.length>1));for(const t of [...query])for(const alias of synonyms[t]||[])query.add(alias);
 const ranked=templates.map((t,i)=>{const ids=tokens(t.id),meta=tokens([t.title,t.tag,t.head,t.sub,t.sector,t.styleId,t.serviceId,t.objectiveId,t.kind].join(' '));let score=0;for(const word of query){if(ids.includes(word))score+=4;if(meta.includes(word))score+=2;}if(t.it&&([...query].some(w=>['software','it','cloud','web','cybersecurity','devops','data','mobile'].includes(w))))score+=5;if(t.format==='multi'&&query.has('multi'))score+=5;if(t.styleId==='glass'&&query.has('glass'))score+=6;return {t,score,i};}).sort((a,b)=>b.score-a.score||a.i-b.i);
 return ranked;
}
export function chooseDesignMode(brief){
 const generic=new Set(['technology','business','company','brand','service','services','design','creative','advertisement','ad','video','premium','modern','professional','glass','neu','neon','blue','gold','white','black','green','red','campaign','multi','image','text','logo','website','contact','product','create','make','new','launch','offer','social','media','marketing','digital','solutions','solution','for','with','and','the','www','com','https','http','your','our','from','this','about','style','animation','animated','layout','original','in','of','to']);
 const terms=new Set(tokens(brief).filter(t=>t.length>2&&!generic.has(t)));for(const t of [...terms])for(const alias of synonyms[t]||[])terms.add(alias);
 const relevant=templates.some(t=>tokens([t.tag,t.sector,t.serviceId].join(' ')).some(word=>word.length>2&&!generic.has(word)&&terms.has(word)));
 return relevant?'template':'original';
}
export function shortlistTemplates(prompt,size,seconds){
 const ranked=rankTemplates(prompt);
 const chosen=[],used=new Set();for(const {t} of ranked){const group=[t.sector||t.tag,t.serviceId||'',t.conceptId||t.objectiveId||t.id,t.format||''].join('|');if(used.has(group))continue;used.add(group);chosen.push(t);if(chosen.length===2)break;}
 return chosen.map(t=>({id:t.id,title:t.title.slice(0,100),layers:describeLayers(createComposition(size,seconds,t.id)).slice(0,18)}));
}
export function describeLayers(c){
 const out=[];for(const [ti,t] of c.tracks.entries())for(const [ci,x] of t.clips.entries()){if(t.locked||t.hidden||x.type==='audio')continue;out.push({ref:(ti+1)+'.'+(ci+1),type:x.type,label:String(x.name||t.name||x.type).slice(0,55),...(x.type==='text'?{text:String(x.text||'').slice(0,140)}:{}),...(x.style?.shape?{shape:x.style.shape}:{}),...(x.style?.surface?{surface:x.style.surface}:{}),...(x.style?.atmosphere?{atmosphere:x.style.atmosphere}:{})});}return [...out.filter(x=>x.type==='text'),...out.filter(x=>x.type!=='text')].slice(0,24);
}
const editVocabulary=()=>{const {artwork,backdrop,shape,...v}=designVocabulary();return v;};
export function designContext(prompt,mode,size,seconds,base){resolveSize(size);num(seconds,1,60,'Duration');const vocabulary=mode==='original'?designVocabulary():editVocabulary();return mode==='template'?{vocabulary,candidates:shortlistTemplates(prompt,size,seconds)}:mode==='modify'?{vocabulary,layers:describeLayers(base.composition)}:{vocabulary};}
function applyMotion(clip,entry,canvas){
 for(const [field,phase] of motionFields){
  if(!own(entry,field))continue;
  const id=entry[field];clip.motions=list(clip.motions).filter(m=>(m.phase||motionPhase(m.presetId.replace(/^text\./,'').replace(/@1$/,'')))!==phase);
  if(id==='none')continue;one(id,motionIds(phase),field+' motion');
  const durationFrames=Math.max(1,Math.min(24,Math.floor(clip.durationFrames*.33)));
  clip.motions.push({presetId:'text.'+id+'@1',phase,durationFrames,...(/^fly-|^diagonal-/.test(id)?{params:{distance:Math.min(4000,Math.max(canvas.width,canvas.height)*1.15)}}:{})});
 }if(list(clip.motions).length>5)fail('Too many animations on one layer');
 if(own(entry,'effect')){clip.effects=entry.effect==='none'?[]:[{presetId:'effect.'+one(entry.effect,EFFECTS,'effect')+'@1'}];}
}
function position(clip,entry,canvas,complete=false){
 const p=clip.transform,w=canvas.width,h=canvas.height;
 for(const [key,prop,axis] of [['x','x',w],['y','y',h],['w','width',w],['h','height',h]]){if(complete||own(entry,key))p[prop]=round(num(entry[key],key==='w'||key==='h'?1:0,1000,key)*axis/1000);}
 if(p.width<1||p.height<1)fail('Layer size is less than one pixel');
 if(complete||['x','y','w','h'].some(k=>own(entry,k))){if(p.x-p.width/2<-.01||p.x+p.width/2>w+.01||p.y-p.height/2<-.01||p.y+p.height/2>h+.01)fail('Layer '+(clip.name||'')+' exceeds canvas bounds. Use center coordinates and reduce width/height.');}
}
function textStyle(clip,e,baseSize){
 if(own(e,'text')){if(clip.type!=='text')fail('Text edit requires a text layer');clip.text=string(e.text,1000,'text');}
 if(own(e,'design')){if(clip.type!=='text')fail('Text design requires a text layer');applyTextDesign(clip,one(e.design,designIds,'text design'));}
 if(own(e,'color')){clip.style.fill=hex(e.color,'Color');if(clip.type==='text'){delete clip.style.gradient;delete clip.style.animatedGradient;}}
 if(own(e,'fontScale')){if(clip.type!=='text')fail('Font scale requires a text layer');clip.style.fontSize=Math.round(Math.max(8,Math.min(400,baseSize*num(e.fontScale,.5,1.5,'Font scale'))));}
}
function applyEdit(c,x,e){
 x.style??={};textStyle(x,e,x.style.fontSize||48);
 if(own(e,'surface')){if(!['surface-panel','surface-backdrop'].includes(x.style.shape))fail('Surface requires a surface layer');x.style.surface=one(e.surface,SURFACE_STYLES,'surface');}
 if(own(e,'atmosphere')){if(x.style.shape!=='atmosphere')fail('Atmosphere requires a background effect layer');x.style.atmosphere=one(e.atmosphere,BACKGROUND_EFFECTS,'atmosphere');}
 if(x.keyframes?.length&&['x','y','w','h'].some(k=>own(e,k)))fail('Edit keyframed geometry in the full editor.');
 position(x,e,c.canvas);applyMotion(x,e,c.canvas);
}
function edits(c,plan,allowed){
 const seen=new Set(),skipped=[];let applied=0;if(!Array.isArray(plan.edits)||plan.edits.length>24)fail('Invalid edits');
 // AI output is checked field by field on a copy of the layer. Unknown refs, fields that do not suit the layer
 // type (e.g. text on a shape) and out-of-range values are dropped, so one bad field never discards the whole design.
 for(const e of plan.edits){
  if(!object(e)){skipped.push('invalid edit');continue;}
  const ref=e.ref;
  if(typeof ref!=='string'||!/^\d+\.\d+$/.test(ref)||seen.has(ref)||!allowed.has(ref)){skipped.push(String(ref)+' (unknown or duplicate layer)');continue;}
  seen.add(ref);
  const [ti,ci]=ref.split('.').map(Number),t=c.tracks[ti-1],x=t?.clips[ci-1];
  if(!x||t.locked||x.type==='audio'){skipped.push(ref+' (layer cannot be modified)');continue;}
  const clean={};
  for(const [k,v] of Object.entries(e)){
   if(k==='ref')continue;
   if(!editKeys.includes(k)){skipped.push(ref+'.'+k+' (unsupported field)');continue;}
   try{applyEdit(c,structuredClone(x),{[k]:v});clean[k]=v;}catch(err){skipped.push(ref+'.'+k+' ('+err.message+')');}
  }
  // Fields can be valid alone but not together (e.g. x plus w past the canvas edge): drop the geometry then.
  try{applyEdit(c,structuredClone(x),clean);}catch{for(const k of ['x','y','w','h'])if(own(clean,k)){delete clean[k];skipped.push(ref+'.'+k+' (geometry out of bounds)');}}
  if(!Object.keys(clean).length)continue;
  const next=structuredClone(x);
  try{applyEdit(c,next,clean);t.clips[ci-1]=next;applied++;}catch(err){skipped.push(ref+' ('+err.message+')');}
 }
 if(plan.edits.length&&!applied)fail('The AI response had no usable layer edits ('+skipped.slice(0,4).join('; ')+'). Try again or rephrase the prompt.');
 if(skipped.length)console.warn('AI plan: skipped invalid edits',skipped);
 return c;
}
function original(plan,size,seconds){
 const c=createComposition(size,seconds),{width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h);
 c.canvas.background=own(plan,'background')?hex(plan.background,'Background'):'#10192c';
 if(!Array.isArray(plan.layers)||!plan.layers.length||plan.layers.length>14)fail('Original plans require 1–14 layers');
 for(const [i,e] of plan.layers.entries()){
  keys(e,originalKeys);const kind=one(e.kind,['text','shape','artwork','atmosphere','image','video','audio'],'layer kind'),label=string(e.label||kind,100,'layer name'),start=own(e,'start')?num(e.start,0,1,'Start'):0,end=own(e,'end')?num(e.end,0,1,'End'):1;
  if(end<=start)fail('End must be later than start');const startFrame=Math.min(d-1,Math.round(start*d)),endFrame=Math.min(d,Math.max(startFrame+1,Math.round(end*d))),len=endFrame-startFrame;
  const color=own(e,'color')?hex(e.color,'Color'):'#ffffff',accent=own(e,'accent')?hex(e.accent,'Accent'):'#66b9ee';
  let clip;
  if(kind==='atmosphere'){clip=atmosphereClip(c,one(e.atmosphere,BACKGROUND_EFFECTS,'atmosphere'));clip.name=label;clip.style.fill=color;clip.style.intensity=.24;clip.startFrame=startFrame;clip.durationFrames=len;}
  else {
   const type=kind==='artwork'?'shape':kind;
   const style=type==='text'?{fill:color,fontFamily:'sans',fontSize:Math.max(8,Math.min(400,Math.round(m*.06))),bold:true,lineHeight:1.1,align:own(e,'align')?one(e.align,['left','center','right'],'alignment'):'center'}:type==='shape'?{fill:color,endFill:accent,shape:kind==='artwork'?'artwork':one(e.shape||'rectangle',shapes,'shape')}:type==='audio'?{gainDb:-6,fadeInFrames:0,fadeOutFrames:0}:{fit:'contain',includeAudio:false};
   if(kind==='artwork')style.artwork=one(e.artwork,ARTWORKS,'artwork');
   if(['surface-panel','surface-backdrop'].includes(style.shape))style.surface=one(e.surface||'glass',SURFACE_STYLES,'surface');
   if(style.shape==='backdrop')style.backdrop=one(e.backdrop||'studio',BACKDROPS,'backdrop');
   clip=makeClip(type,w,h,d,{name:label,style,transform:transform(w/2,h/2,w,h),startFrame,durationFrames:len,...(['image','video','audio'].includes(type)?{assetSlot:'ai-media-'+(i+1)}:{})});
   if(type==='text'){clip.text=string(e.text??'',1000,'text');}
   if(type!=='audio')position(clip,e,c.canvas,true);
   if(type==='text'){
    const base=Math.max(8,Math.min(400,m*.066,clip.transform.height*.50,clip.transform.width/(Math.min(28,Math.max(8,clip.text.length))*.48)));
    clip.style.fontSize=Math.round(base);textStyle(clip,e,base);
   }
  }
  if(kind!=='audio')applyMotion(clip,e,c.canvas);c.tracks.push(track(clip));
 }return c;
}
export function compileDesignPlan(plan,{mode,size,seconds,context,base}){
 if(!object(plan)||plan.version!==1||plan.mode!==mode)fail('Unsupported design plan');const name=string(plan.name,100,'project name').trim();if(!name)fail('AI plan requires a project name');
 let c;
 if(mode==='original'){keys(plan,['version','mode','name','background','layers']);c=original(plan,size,seconds);}
 else if(mode==='template'){keys(plan,['version','mode','name','templateId','edits']);const chosen=context.candidates.find(t=>t.id===plan.templateId);if(!chosen)fail('AI selected a template outside the shortlist');c=createComposition(size,seconds,chosen.id);edits(c,plan,new Set(chosen.layers.map(x=>x.ref)));}
 else if(mode==='modify'){keys(plan,['version','mode','name','edits']);if(!base?.composition)fail('Select a project first');c=structuredClone(base.composition);edits(c,plan,new Set(context.layers.map(x=>x.ref)));}
 else fail('Unknown generation mode');
 return importProjectJSON(JSON.stringify(projectJSON(name,c,{portable:false})),{portable:false});
}

// Check the actual compiled text, not just presence of an edits array. Partial edits
// remain supported by the existing compiler for revision mode and direct callers.
export function auditGeneratedCopy(compiled,plan,context,prompt=''){
 if(plan.mode==='modify')return [];
 const issues=[],textLayers=compiled.composition.tracks.flatMap((t,ti)=>t.hidden?[]:t.clips.flatMap((x,ci)=>x.type==='text'?[{ref:(ti+1)+'.'+(ci+1),label:x.name||'Text layer',text:x.text||''}]:[]));
 const edits=new Map((plan.edits||[]).filter(e=>e&&typeof e.ref==='string'&&typeof e.text==='string').map(e=>[e.ref,e.text]));
 for(const x of textLayers){
  if(plan.mode==='template'&&(!edits.has(x.ref)||edits.get(x.ref)!==x.text)){issues.push(x.label+' ('+x.ref+'): missing or unapplied copy');continue;}
  const value=x.text.trim(),placeholder=/\b(?:your (?:company(?: name)?|brand(?: name)?|website|logo|phone(?: number)?|email(?: address)?|headline|text|slogan|tagline|business name|product name)|company name here|insert (?:text|name) here|lorem ipsum|example\.com)\b/i.test(value);
  if(!value||(placeholder&&!prompt.toLowerCase().includes(value.toLowerCase())))issues.push(x.label+' ('+x.ref+'): empty or sample text');
 }
 return issues;
}
