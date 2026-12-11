// Authoring downloads are generated from the installed renderer's actual preset exports.
import {FPS,ALL_MOTIONS,IMAGE_MOTIONS,motionPhase,TEXT_DESIGNS,EFFECTS,TRANSITIONS,ARTWORKS,BACKDROPS,BACKGROUND_EFFECTS,SURFACE_STYLES,applyTextDesign} from './engine.mjs';
import {SIZE_PRESETS,ELEMENTS} from './design-tools.mjs';
import {templates,createComposition,makeClip,track,transform,atmosphereClip,SECTORS,VISUAL_STYLES,IT_SERVICES,IT_OBJECTIVES,IT_STYLES} from './templates.mjs';
import {JSON_LIMIT,templateRecipe,projectJSON,stringifyJSON} from './json-project.mjs';

const range=(min,max,extra={})=>({type:'number',min,max,...extra});
const choice=values=>({type:'enum',values});
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$',example:'#80caff'};
const bool={type:'boolean'};
const easing=['linear','hold','easeInCubic','easeOutCubic','easeInOutCubic'];
const transformRules={x:range(-10000,10000),y:range(-10000,10000),width:range(1,5000),height:range(1,5000),rotation:range(-3600,3600),opacity:range(0,1),scaleX:range(.01,10),scaleY:range(.01,10),anchorX:range(0,1),anchorY:range(0,1)};
const shapes=[...new Set([...ELEMENTS.map(x=>x.id),'artwork','backdrop','atmosphere','surface-backdrop'])];
const styleRules={
 fill:color,endFill:color,shape:choice(shapes),artwork:choice(ARTWORKS),backdrop:choice(BACKDROPS),atmosphere:choice(BACKGROUND_EFFECTS),surface:choice(SURFACE_STYLES),role:choice(['button']),intensity:range(0,1),speed:range(.1,3),
 fontSize:range(8,400),fontFamily:choice(['sans','serif','mono']),align:choice(['left','center','right']),bold:bool,italic:bool,lineHeight:range(.8,3),strokeWidth:range(0,20),strokeColor:color,designId:choice(TEXT_DESIGNS.map(x=>x.id)),gradient:{type:'array',minItems:2,maxItems:5,items:color},animatedGradient:bool,depth:range(0,12,{integer:true}),depthColor:color,glow:range(0,30),glowColor:color,outlineOnly:bool,
 fit:choice(['contain','cover','stretch']),cropLeft:range(0,.45),cropRight:range(0,.45),cropTop:range(0,.45),cropBottom:range(0,.45),flipX:bool,flipY:bool,brightness:range(0,2),contrast:range(0,2),saturation:range(0,2),hue:range(-180,180),
 includeAudio:bool,gainDb:range(-60,12),fadeInFrames:range(0,1800,{integer:true}),fadeOutFrames:range(0,1800,{integer:true})
};
const transitionParams={ease:choice(easing.filter(x=>x!=='hold')),midpoint:range(.1,.9),scale:range(1,1.5),radius:range(0,24),bars:range(2,12,{integer:true}),direction:choice(['reverse','left','right','up','down','vertical','horizontal']),centerX:range(0,1),centerY:range(0,1),angle:range(-180,180),color,intensity:range(0,.4),distance:range(.25,1)};
const transitionFields=id=>({ease:true,...(['dip-black','dip-white'].includes(id)?{midpoint:true}:{}),...(['push-zoom','zoom-out'].includes(id)?{scale:true}:{}),...(['slide-left','slide-right','slide-up','slide-down','whip-pan'].includes(id)?{direction:true,distance:true}:{}),...(['wipe-horizontal','wipe-vertical','split-vertical','split-horizontal','shutter-bars'].includes(id)?{direction:true}:{}),...(id==='wipe-diagonal'?{angle:true}:{}),...(['circle-reveal','iris-close-open'].includes(id)?{centerX:true,centerY:true}:{}),...(id==='iris-close-open'?{color:true}:{}),...(id==='blur-dissolve'?{radius:true}:{}),...(id==='light-sweep'?{color:true,intensity:true}:{}),...(id==='shutter-bars'?{bars:true}:{})});
const distanceMotions=['fade-up','fade-down','slide-left-in','slide-right-in','slide-out','drift-left','drift-right','fly-from-left','fly-from-right','fly-from-top','fly-from-bottom','diagonal-rise','diagonal-drop','swing-in','pan-sweep','fly-to-left','fly-to-right'];
export function componentLibrary(){
 const visualExamples=[
  ...ELEMENTS.map(x=>({id:x.id,label:x.label,type:'shape',style:{shape:x.id,fill:'#a991ff',...(x.id==='gradient'?{endFill:'#101218'}:{}),...(x.id==='surface-panel'?{surface:'glass',endFill:'#a991ff'}:{})}})),
  ...ARTWORKS.map(id=>({id:'artwork-'+id,type:'shape',style:{shape:'artwork',artwork:id,fill:'#a991ff',endFill:'#101218'}})),
  ...BACKDROPS.map(id=>({id:'backdrop-'+id,type:'shape',style:{shape:'backdrop',backdrop:id,fill:'#101218',endFill:'#a991ff'}})),
  ...BACKGROUND_EFFECTS.map(id=>({id:'atmosphere-'+id,type:'shape',style:{shape:'atmosphere',atmosphere:id,fill:'#a991ff',intensity:.4,speed:1}})),
  ...SURFACE_STYLES.flatMap(id=>['surface-panel','surface-backdrop'].map(shape=>({id:shape+'-'+id,type:'shape',style:{shape,surface:id,fill:'#202633',endFill:'#a991ff'}})))
 ];
 return {format:'ms-studio-component-library',version:1,engineVersion:'1.0.0',purpose:'Authoring reference, not an importable project. Use examples inside a valid ms-studio-project or ms-studio-template document.',
 counts:{templates:templates.length,motions:ALL_MOTIONS.length,textDesigns:TEXT_DESIGNS.length,effects:EFFECTS.length,transitions:TRANSITIONS.length,backgroundEffects:BACKGROUND_EFFECTS.length,artworks:ARTWORKS.length,backdrops:BACKDROPS.length,surfaces:SURFACE_STYLES.length,elements:ELEMENTS.length,sizes:SIZE_PRESETS.length},
 formats:['ms-studio-project','ms-studio-template'],limits:{fps:FPS,minDurationFrames:30,maxDurationFrames:1800,maxTracks:20,maxClipsPerTrack:30,maxClips:80,maxTransitions:60,maxMotionsPerClip:5,maxEffectsPerClip:5,maxKeyframeProperties:8,maxKeyframePoints:120,maxTextLength:1000,maxNameLength:100,maxJsonBytes:JSON_LIMIT,maxCompositionBytes:500000,canvas:{min:320,max:2560,evenDimensions:true,maxPixels:4194304}},
 sizes:SIZE_PRESETS,customSizeExample:'custom:1000x1000',clipTypes:['text','shape','image','video','audio'],trackTypes:['visual','audio'],
 composition:{schemaVersion:1,engineVersion:'1.0.0',fps:30,durationFrames:300,seed:42,canvas:{width:1080,height:1920,background:'#101218'},tracks:[],transitions:[],masterAudio:{gainDb:0,muted:false}},
 track:{required:['id','kind','clips'],example:{id:'11111111-1111-4111-8111-111111111111',kind:'visual',name:'Headline',hidden:false,muted:false,locked:false,clips:[]},fields:{id:'UUID unique across tracks, clips and transitions',name:'string',kind:choice(['visual','audio']),hidden:bool,muted:bool,locked:bool,gainDb:range(-60,12)}},
 clip:{required:['id','type','startFrame','durationFrames','transform'],fields:{id:'UUID',name:'string',type:choice(['text','shape','image','video','audio']),text:'string, at most 1000 characters for text clips',startFrame:range(0,1799,{integer:true}),durationFrames:range(1,1800,{integer:true}),sourceStartFrame:range(0,18000,{integer:true}),assetSlot:'1–80 letters, digits, underscores or hyphens; use instead of assetId/localAsset for portable required media',assetId:'Existing owner-scoped media UUID',localAsset:'true only for media stored on the original browser/device',style:styleRules,transform:transformRules,motions:'Array of full motion objects (max 5)',effects:'Array of full effect objects (max 5)',keyframes:'Array of property/points objects (max 8)'},transformDefaults:transform(540,960,800,200)},
 styleProperties:styleRules,transformProperties:transformRules,
 shapes:visualExamples,textDesigns:TEXT_DESIGNS.map(x=>({...x,usage:{design:x.id},note:'In full JSON apply the style object, not only designId.'})),
 animations:ALL_MOTIONS.map(id=>({id,phase:motionPhase(id),...(distanceMotions.includes(id)?{parameters:{distance:range(0,4000,{default:IMAGE_MOTIONS.includes(id)?1200:70})}}:{}),quick:{preset:id,phase:motionPhase(id),seconds:.8},full:{presetId:'text.'+id+'@1',phase:motionPhase(id),durationFrames:24},...(['typewriter','word-stagger','line-stagger','tracking-reveal'].includes(id)?{note:'Text-specific; on non-text layers becomes a reveal mask.'}:{})})),
 effects:EFFECTS.map(id=>({id,full:{presetId:'effect.'+id+'@1'}})),transitionParameters:transitionParams,transitions:TRANSITIONS.map(id=>({id,presetId:'transition.'+id+'@1',durationFrames:{min:2,max:60},parameters:Object.keys(transitionFields(id)),note:'Both clips must be adjacent on the same visual track and overlap by exactly durationFrames.'})),
 keyframes:{properties:Object.keys(transformRules).filter(k=>!k.startsWith('anchor')),easing,example:{property:'transform.x',points:[{frame:0,value:540,easeToNext:'easeOutCubic'},{frame:30,value:720}]}},
 media:{acceptedTypes:['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/webm'],manualAttachment:true,fit:choice(['contain','cover','stretch']),slotExample:{type:'image',assetSlot:'product-photo'},maxFileMiB:50,note:'Do not embed files, URLs or account IDs in portable JSON. Attach media in the editor.'},
 audio:{masterAudio:{gainDb:range(-60,12),muted:bool},note:'Fades in frames; fadeInFrames + fadeOutFrames must not exceed clip duration. Video audio is opt-in via includeAudio.'},
 editor:{resizeModes:['fit','reflow'],alignment:['left','center','right','top','middle','bottom'],layerOrder:['front','back'],multiImageLayouts:['converge','sequence','collage','cascade'],note:'Editor actions, not standalone JSON presets. Persist their resulting tracks, clips and transforms.'},
 sectors:SECTORS.map(({id,name})=>({id,name})),sectorStyles:VISUAL_STYLES.map(({id,name})=>({id,name})),itServices:IT_SERVICES.map(({id,name})=>({id,name})),itObjectives:IT_OBJECTIVES.map(({id,name})=>({id,name})),itStyles:IT_STYLES.map(({id,name})=>({id,name})),renderModes:['server','browser','both']};
}
export function originalProject(size='9:16',seconds=10){
 const c=createComposition(size,seconds),{width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h),wide=w/h>1.35;const add=(type,name,x,y,ww,hh,style,extra={})=>{const clip=makeClip(type,w,h,d,{name,transform:transform(x,y,ww,hh),style,...extra});c.tracks.push(track(clip));return clip;};
 c.canvas.background='#10192c';add('shape','Aurora background',w/2,h/2,w,h,{shape:'surface-backdrop',surface:'aurora',fill:'#10192c',endFill:'#66b9ee'});
 c.tracks.push(track(atmosphereClip(c,'gold-dust')));
 const artX=wide?w*.73:w*.5,artY=wide?h*.50:h*.46,artW=wide?w*.42:w*.82,artH=wide?h*.74:h*.36;
 add('shape','Glass product panel',artX,artY,artW,artH,{shape:'surface-panel',surface:'glass',fill:'#202633',endFill:'#66b9ee'});
 add('image','Your product photo',artX,artY,artW*.85,artH*.85,{fit:'contain'},{assetSlot:'product-photo',motions:[{presetId:'text.fly-from-left@1',phase:'enter',durationFrames:Math.min(24,d),params:{distance:Math.min(4000,w)}}]});
 const tx=wide?w*.255:w*.5,tw=wide?w*.43:w*.86;
 add('text','Brand name',tx,h*.075,tw,h*.05,{fill:'#ffffff',fontSize:Math.round(m*.025),bold:true,align:'center'},{text:'YOUR COMPANY'});
 const headline=add('text','Headline',tx,wide?h*.33:h*.19,tw,wide?h*.22:h*.13,{fill:'#ffffff',fontSize:Math.round(m*.059),bold:true,align:'center'},{text:'Make your next idea stand out.',motions:[{presetId:'text.fade-up@1',phase:'enter',durationFrames:Math.min(24,d)}]});applyTextDesign(headline,'glass');
 const start=Math.floor(d*.55);add('text','Call to action',tx,wide?h*.76:h*.88,tw,h*.08,{fill:'#ffffff',fontSize:Math.round(m*.027),bold:true,align:'center'},{text:'DISCOVER MORE',startFrame:start,durationFrames:d-start,motions:[{presetId:'text.scale-in@1',phase:'enter',durationFrames:Math.min(12,d-start)}]});
 return projectJSON('Original advertisement',c);
}
export const catalogEntries=()=>templates.map(t=>({id:t.id,title:t.title,category:t.tag,kind:t.kind||(t.premium?'campaign':'classic'),...(t.sector?{sector:t.sector}:{}),...(t.styleId?{styleId:t.styleId}:{}),...(t.format?{format:t.format}:{}),...(t.it?{serviceId:t.serviceId,objectiveId:t.objectiveId}:{}),...(t.conceptId?{conceptId:t.conceptId}:{})}));
const cell=x=>String(x??'').replaceAll('|','\\|').replace(/\r?\n/g,' ');
export function catalogMarkdown(){const rows=catalogEntries();return ['# Existing template catalog','',rows.length+' templates in the installed library. Use the exact ID in a quick recipe. Choose a template in JSON Studio to download its actual quick or full JSON and individual layer guide.','', '| Template ID | Title | Category | Kind | Style |','|---|---|---|---|---|',...rows.map(t=>'| '+[t.id,t.title,t.category,t.kind,t.styleId].map(cell).join(' | ')+' |')].join('\n');}
export function existingTemplateGuide(id,size,seconds){
 const t=templates.find(x=>x.id===id);if(!t)throw Error('Unknown template.');const c=createComposition(size,seconds,id),recipe=templateRecipe(id,size,seconds);
 return ['# '+t.title,'','Template ID: `'+id+'`  ','Canvas: '+c.canvas.width+' × '+c.canvas.height+' pixels  ','Duration: '+(c.durationFrames/30)+' seconds, 30 FPS','', '## Editable layers','', '| Reference | Track | Clip name | Type | Start (s) | Duration (s) | Current text / media |','|---|---|---|---|---:|---:|---|',...c.tracks.flatMap((track,ti)=>track.clips.map((x,ci)=>'| '+[(ti+1)+'.'+(ci+1),track.name,x.name,x.type,(x.startFrame/30).toFixed(2),(x.durationFrames/30).toFixed(2),x.text||x.style?.artwork||x.assetSlot||''].map(cell).join(' | ')+' |')),'','## Quick recipe JSON','','Edit the text, design, colors and animations on the listed layers. Unlisted properties inherit the template defaults. For structural changes download Full project JSON. Attach images/audio/video in the editor after import.','','```json',stringifyJSON(recipe),'```',''].join('\n');
}
