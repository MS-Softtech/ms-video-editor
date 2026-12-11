// Portable, data-only JSON. No eval, URLs, executable code or embedded media.
import {createComposition,templates} from './templates.mjs';
import {resolveSize,validSize} from './design-tools.mjs';
import {ALL_MOTIONS,TEXT_DESIGNS,EFFECTS,motionPhase,applyTextDesign,validateTimeline} from './engine.mjs';
export const JSON_LIMIT=600000;
const own=(o,k)=>Object.hasOwn(o,k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const media=x=>['image','video','audio'].includes(x.type);
const clone=x=>structuredClone(x);
const fail=(path,message)=>{throw Error(path+': '+message);};
const number=(v,min,max,path,integer=false)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||integer&&!Number.isInteger(v))fail(path,'Expected '+(integer?'an integer':'a number')+' from '+min+' to '+max);};
const checkTree=(x,depth=0)=>{if(depth>40)throw Error('JSON nesting is too deep.');if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Unsupported JSON property: '+k);checkTree(v,depth+1);}else if(typeof x==='number'&&!Number.isFinite(x))throw Error('Invalid number.');};
const parse=text=>{if(typeof text!=='string'||new TextEncoder().encode(text).length>JSON_LIMIT)throw Error('JSON must be under 600 KB.');let value;try{value=JSON.parse(text);}catch(e){throw Error('Invalid JSON: '+e.message);}checkTree(value);if(!obj(value))throw Error('Expected a JSON object.');return value;};
const cleanName=name=>{if(typeof name!=='string'||!name.trim()||name.length>100)throw Error('Project name must contain 1–100 characters.');return name.trim();};
const key=(ti,ci)=>(ti+1)+'.'+(ci+1);
export function portableComposition(source){
 const c=clone(source),slots=new Map();let next=1;
 // Preserve references shared by multiple clips, without exporting account asset IDs.
 const reserved=new Set(c.tracks.flatMap(t=>t.clips).map(x=>x.assetSlot).filter(Boolean));
 for(const t of c.tracks)for(const x of t.clips){if(!media(x))continue;
  if(!x.assetSlot){const id=x.type+':'+(x.assetId||x.id);if(!slots.has(id)){let slot;do{slot='media-'+next++;}while(reserved.has(slot));slots.set(id,slot);reserved.add(slot);}x.assetSlot=slots.get(id);}
  delete x.assetId;delete x.localAsset;
 }
 return c;
}
export function projectJSON(name,composition,{portable=true}={}){return {format:'ms-studio-project',version:1,name:cleanName(name),composition:portable?portableComposition(composition):clone(composition)};}
export function templateRecipe(templateId,size='9:16',durationSeconds=10){
 const t=templates.find(x=>x.id===templateId);if(!t)throw Error('Unknown template ID: '+templateId);
 const c=createComposition(size,durationSeconds,templateId);
 return {format:'ms-studio-template',version:1,name:t.title.slice(0,100),templateId,size,durationSeconds,background:c.canvas.background,layers:c.tracks.flatMap((t,ti)=>t.clips.map((x,ci)=>({x,layer:key(ti,ci)}))).filter(({x})=>x.type==='text'||x.style?.shape==='artwork'||x.motions?.length).map(({x,layer})=>({layer,name:x.name,...(x.type==='text'?{text:x.text,color:x.style?.fill||'#ffffff',fontSize:x.style?.fontSize||72,design:x.style?.designId||null}:{}),animations:(x.motions||[]).map(m=>({preset:m.presetId.replace(/^text\./,'').replace(/@1$/,''),phase:m.phase||motionPhase(m.presetId.replace(/^text\./,'').replace(/@1$/,'')),seconds:Number((m.durationFrames/30).toFixed(4)),...(m.params?{params:clone(m.params)}:{})}))}))};
}
function validateCompositionData(c){
 if(!obj(c)||c.schemaVersion!==1||c.engineVersion!=='1.0.0'||c.fps!==30)throw Error('Unsupported composition version or FPS (use schema 1, engine 1.0.0, 30 FPS).');
 if(!obj(c.canvas)||!validSize(c.canvas.width,c.canvas.height)||!hex(c.canvas.background))throw Error('Invalid canvas size or background color.');
 number(c.durationFrames,30,1800,'durationFrames',true);
 if(!Array.isArray(c.tracks)||c.tracks.length>20||!Array.isArray(c.transitions||[]))throw Error('Invalid tracks or transitions.');
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 for(const [ti,t] of c.tracks.entries()){
  const p='tracks['+ti+']';if(!obj(t)||!uuid.test(t.id)||!['visual','audio'].includes(t.kind)||!Array.isArray(t.clips))fail(p,'Invalid track.');
  for(const [ci,x] of t.clips.entries()){
   const q=p+'.clips['+ci+']';if(!obj(x)||!uuid.test(x.id)||!['image','video','text','shape','audio'].includes(x.type)||(x.type==='audio')!==(t.kind==='audio'))fail(q,'Invalid clip or track type.');
   if(!obj(x.transform))fail(q+'.transform','Expected an object.');
   for(const [k,a,b] of [['x',-10000,10000],['y',-10000,10000],['width',1,5000],['height',1,5000],['rotation',-3600,3600],['opacity',0,1]])number(x.transform[k],a,b,q+'.transform.'+k);
   for(const k of ['scaleX','scaleY'])if(own(x.transform,k))number(x.transform[k],.01,10,q+'.transform.'+k);
   for(const k of ['anchorX','anchorY'])if(own(x.transform,k))number(x.transform[k],0,1,q+'.transform.'+k);
   if(x.type==='text'&&(typeof x.text!=='string'||x.text.length>1000))fail(q+'.text','Text must be at most 1000 characters.');
   if(x.style!=null&&!obj(x.style))fail(q+'.style','Expected an object.');
   for(const k of ['motions','effects','keyframes'])if(x[k]!=null&&(!Array.isArray(x[k])||x[k].length>(k==='keyframes'?8:5)))fail(q+'.'+k,'Invalid array or too many entries.');
   for(const m of x.motions||[]){if(!obj(m)||typeof m.presetId!=='string'||!/^text\.[a-z0-9-]+@1$/.test(m.presetId))fail(q+'.motions','Invalid animation preset ID.');number(m.durationFrames,1,1800,q+'.motions.durationFrames',true);if(m.phase&&!['enter','emphasis','exit'].includes(m.phase))fail(q+'.motions.phase','Unknown phase.');}
   if(x.assetSlot!=null&&(!media(x)||typeof x.assetSlot!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(x.assetSlot)||x.assetId||x.localAsset))fail(q+'.assetSlot','Invalid pending media slot.');
   if(media(x)&&!x.assetSlot&&!uuid.test(x.assetId||''))fail(q+'.assetId','Use an asset UUID or assetSlot.');
  }
 }
 validateTimeline(c);return c;
}
function recipeComposition(v){
 const t=templates.find(x=>x.id===v.templateId);if(!t)throw Error('Unknown template ID: '+v.templateId);
 resolveSize(v.size);number(v.durationSeconds,1,60,'durationSeconds');
 const c=createComposition(v.size,v.durationSeconds,v.templateId);
 if(v.background!==undefined){if(!hex(v.background))fail('background','Use #RRGGBB.');c.canvas.background=v.background;}
 if(!Array.isArray(v.layers)||v.layers.length>80)throw Error('layers must be an array of up to 80 edits.');
 const seen=new Set();
 for(const [i,l] of v.layers.entries()){
  const p='layers['+i+']';if(!obj(l)||typeof l.layer!=='string'||!/^\d+\.\d+$/.test(l.layer)||seen.has(l.layer))fail(p,'Invalid or duplicate layer reference.');
  seen.add(l.layer);const [ti,ci]=l.layer.split('.').map(Number),x=c.tracks[ti-1]?.clips[ci-1];if(!x)fail(p+'.layer','Layer not found in this template.');
  if(own(l,'text')){if(x.type!=='text'||typeof l.text!=='string'||l.text.length>1000)fail(p+'.text','Select a text layer and use up to 1000 characters.');x.text=l.text;}
  if(own(l,'design')&&l.design!==null){if(x.type!=='text'||!TEXT_DESIGNS.some(d=>d.id===l.design))fail(p+'.design','Unknown text design.');if(x.style.designId!==l.design)applyTextDesign(x,l.design);}
  if(own(l,'color')){if(!hex(l.color))fail(p+'.color','Use #RRGGBB.');if(x.style.fill!==l.color){x.style.fill=l.color;delete x.style.gradient;delete x.style.animatedGradient;}}
  if(own(l,'fontSize')){number(l.fontSize,8,400,p+'.fontSize');x.style.fontSize=l.fontSize;}
  if(own(l,'style')){if(!obj(l.style))fail(p+'.style','Expected an object.');Object.assign(x.style,clone(l.style));}
  if(own(l,'transform')){if(!obj(l.transform))fail(p+'.transform','Expected an object.');Object.assign(x.transform,clone(l.transform));}
  if(own(l,'animations')){
   if(!Array.isArray(l.animations)||l.animations.length>5)fail(p+'.animations','Use up to five animations.');
   x.motions=l.animations.map((a,j)=>{const q=p+'.animations['+j+']';if(!obj(a)||!ALL_MOTIONS.includes(a.preset))fail(q+'.preset','Unknown motion preset.');number(a.seconds,1/31,60,q+'.seconds');const phase=a.phase||motionPhase(a.preset);if(!['enter','emphasis','exit'].includes(phase))fail(q+'.phase','Use enter, emphasis or exit.');if(a.params!=null&&!obj(a.params))fail(q+'.params','Expected an object.');return {presetId:'text.'+a.preset+'@1',phase,durationFrames:Math.max(1,Math.round(a.seconds*30)),...(a.params?{params:clone(a.params)}:{})};});
  }
  if(own(l,'effects')){if(!Array.isArray(l.effects)||l.effects.length>5||l.effects.some(e=>!EFFECTS.includes(e)))fail(p+'.effects','Use known effect names (maximum five).');x.effects=l.effects.map(e=>({presetId:'effect.'+e+'@1'}));}
 }
 return c;
}
export function importProjectJSON(text,{portable=true}={}){
 const v=parse(text);let c,name;
 if(v.format==='ms-studio-template'){if(v.version!==1)throw Error('Unsupported template recipe version.');name=cleanName(v.name);c=recipeComposition(v);}
 else if(v.format==='ms-studio-project'){if(v.version!==1)throw Error('Unsupported project JSON version.');name=cleanName(v.name);c=v.composition;}
 else if(v.schemaVersion===1){name='Imported project';c=v;}
 else if(obj(v.composition)&&v.composition.schemaVersion===1){name=cleanName(v.name||'Imported project');c=v.composition;}
 else throw Error('Choose a Studio template recipe, project JSON, or raw composition.');
 validateCompositionData(c);if(portable)c=portableComposition(c);validateCompositionData(c);mediaSlots(c);
 if(new TextEncoder().encode(JSON.stringify(c)).length>500000)throw Error('Composition exceeds 500 KB.');
 return {name,composition:c};
}
export function mediaSlots(c){
 const map=new Map(),out=[];
 for(const t of c.tracks)for(const x of t.clips){
  if(x.assetSlot){let a=map.get(x.assetSlot);if(!a){a={id:x.assetSlot,label:x.name||x.assetSlot,type:x.type,required:true,clipIds:[],minFrames:0,locked:false};map.set(x.assetSlot,a);out.push(a);}if(a.type!==x.type)throw Error('Media slot mixes incompatible media types: '+x.assetSlot);a.clipIds.push(x.id);a.minFrames=Math.max(a.minFrames,(x.sourceStartFrame||0)+x.durationFrames);a.locked||=!!t.locked;}
  else if(x.type==='shape'&&x.style?.shape==='artwork')out.push({id:x.id,label:x.name||'Product artwork',type:'visual',required:false,clipIds:[x.id],minFrames:x.durationFrames,locked:!!t.locked});
 }
 return out;
}
export function attachMediaSlot(c,slotId,asset){
 const slot=mediaSlots(c).find(x=>x.id===slotId);if(!slot)throw Error('Media slot no longer exists.');if(slot.locked)throw Error('Unlock the track before attaching media.');
 const type=asset.mime?.split('/')[0];if(slot.type==='visual'?!['image','video'].includes(type):type!==slot.type)throw Error('Choose '+slot.type+' media.');
 if(type!=='image'&&(!Number.isFinite(asset.duration_frames)||asset.duration_frames<slot.minFrames))throw Error('Source must be at least '+(slot.minFrames/30).toFixed(2)+' seconds to preserve existing timing.');
 for(const t of c.tracks)for(const x of t.clips)if(slot.clipIds.includes(x.id)){
  x.type=type;x.assetId=asset.id;if(asset.local)x.localAsset=true;else delete x.localAsset;delete x.assetSlot;
  if(!slot.required){x.sourceStartFrame=0;x.style={...x.style,fit:'contain',includeAudio:false};}
 }
 validateTimeline(c);return c;
}
export const stringifyJSON=v=>JSON.stringify(v,null,2);
