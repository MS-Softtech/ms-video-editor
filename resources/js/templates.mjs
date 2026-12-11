import {resolveSize,nearestRatio,resizeComposition} from './design-tools.mjs';
import {itTemplates,buildITComposition,IT_SERVICES,IT_OBJECTIVES,IT_STYLES} from './it-catalog.mjs';
export {itTemplates,IT_SERVICES,IT_OBJECTIVES,IT_STYLES};
import {sectorTemplates,buildSectorComposition,SECTORS,VISUAL_STYLES} from './sector-catalog.mjs';
export {SECTORS,VISUAL_STYLES,sectorTemplates};
import {FPS,TEXT_DESIGNS,ALL_MOTIONS,EFFECTS,TRANSITIONS,BACKGROUND_EFFECTS,IMAGE_MOTIONS,applyTextDesign,motionPhase,linkTransition} from './engine.mjs';
export const ratios={'9:16':[1080,1920],'1:1':[1080,1080],'4:5':[1080,1350],'16:9':[1920,1080]};
const classicTemplates=[{id:'luxury',title:'Noir / Luxury',tag:'Luxury',bg:'#100d0a',accent:'#d8b779',head:'Beyond Ordinary.',sub:'Crafted for the unforgettable.'},{id:'tech',title:'Future / Tech',tag:'Technology',bg:'#071323',accent:'#74d9ff',head:'Engineered for tomorrow.',sub:'Performance meets precision.'},{id:'food',title:'Fresh / Food',tag:'Food',bg:'#29170e',accent:'#ffb54b',head:'Made to crave.',sub:'Fresh. Bold. Delicious.'},{id:'fashion',title:'Studio / Fashion',tag:'Fashion',bg:'#19181f',accent:'#f5a9c7',head:'Define your style.',sub:'A new statement.'},{id:'property',title:'Vista / Property',tag:'Real estate',bg:'#11241e',accent:'#d4c9a3',head:'A place to belong.',sub:'Discover exceptional living.'}];
const campaigns=[{"id":"beauty","title":"Glow Ritual","tag":"Beauty","bg":"#301b2d","accent":"#f8a7c5","head":"Glow your way.","sub":"Discover your daily ritual.","design":"rose","motion":"float","effect":"soft-glow","layout":"portrait","kind":"campaign"},{"id":"jewelry","title":"Golden Hour","tag":"Luxury","bg":"#170f0a","accent":"#d5aa58","head":"Made to shine.","sub":"A moment worth keeping.","design":"gold","motion":"shimmer","effect":"reflection-sweep","layout":"center","kind":"campaign"},{"id":"fitness","title":"Unstoppable","tag":"Fitness","bg":"#101c14","accent":"#d0fa68","head":"PUSH YOUR LIMITS","sub":"Train. Rise. Repeat.","design":"sports","motion":"spring-in","effect":"grade-basic","layout":"split","kind":"campaign"},{"id":"travel","title":"Escape More","tag":"Travel","bg":"#122c39","accent":"#82dceb","head":"Beyond the horizon.","sub":"Your next adventure awaits.","design":"ocean","motion":"ken-burns","effect":"light-leak","layout":"poster","kind":"campaign"},{"id":"sale","title":"Flash Sale","tag":"Retail","bg":"#301229","accent":"#ff77aa","head":"50% OFF","sub":"Limited-time offer.","design":"comic","motion":"bounce-in","effect":"particles","layout":"split","kind":"campaign"},{"id":"cafe","title":"Fresh Brew","tag":"Food","bg":"#36211a","accent":"#eac49b","head":"A better morning.","sub":"Freshly brewed for you.","design":"minimal","motion":"fade-up","effect":"vignette","layout":"center","kind":"campaign"},{"id":"launch","title":"Next Level","tag":"Technology","bg":"#141326","accent":"#ad9dff","head":"THE NEXT BIG THING","sub":"Meet the future today.","design":"chrome","motion":"spin-in","effect":"reflection-sweep","layout":"portrait","kind":"campaign"},{"id":"event","title":"After Dark","tag":"Events","bg":"#1d1234","accent":"#e395ff","head":"ONE NIGHT ONLY","sub":"Book your spot now.","design":"electric","motion":"pulse","effect":"particles","layout":"poster","kind":"campaign"},{"id":"wedding","title":"Forever Begins","tag":"Events","bg":"#372630","accent":"#f4cdbd","head":"Forever starts here.","sub":"Celebrate your love.","design":"pearl","motion":"fade-in","effect":"soft-focus","layout":"center","kind":"campaign"},{"id":"auto","title":"Drive Beyond","tag":"Automotive","bg":"#131b23","accent":"#a5c9df","head":"BEYOND EXPECTATIONS","sub":"Power in every detail.","design":"chrome","motion":"wipe-right","effect":"grade-basic","layout":"split","kind":"campaign"},{"id":"education","title":"Start Today","tag":"Education","bg":"#142333","accent":"#9adef9","head":"BUILD YOUR FUTURE","sub":"Learn something new.","design":"ocean","motion":"word-stagger","effect":"color-tint","layout":"portrait","kind":"campaign"},{"id":"restaurant","title":"Taste the Moment","tag":"Food","bg":"#301612","accent":"#ffb16c","head":"Fresh. Every day.","sub":"Order your favorites.","design":"fire","motion":"pop-in","effect":"light-leak","layout":"poster","kind":"campaign"}];
const artDirection=[{"id":"luxury","artwork":"perfume","backdrop":"studio","title":"Noir / Luxury","brand":"N O I R","head":"Beyond\nordinary.","sub":"The art of presence.","cta":"DISCOVER THE COLLECTION","bg":"#11100f","accent":"#bd9454","ink":"#f6e8cf","layout":"center","font":"serif"},{"id":"tech","artwork":"phone","backdrop":"kinetic","title":"Future / Tech","brand":"F U T U R E","head":"Beyond\nthe expected.","sub":"Precision in every detail.","cta":"EXPLORE THE NEW","bg":"#10192e","accent":"#74c8ef","ink":"#e8f5ff","layout":"split","font":"sans"},{"id":"food","artwork":"dish","backdrop":"paper","title":"Fresh / Food","brand":"F R E S H","head":"A taste worth\nremembering.","sub":"Made with care. Served fresh.","cta":"EXPLORE THE MENU","bg":"#302119","accent":"#d4a76c","ink":"#fff1d8","layout":"poster","font":"serif"},{"id":"fashion","artwork":"bag","backdrop":"editorial","title":"Atelier / Fashion","brand":"A T E L I E R","head":"Quietly\niconic.","sub":"An expression of you.","cta":"SHOP THE EDIT","bg":"#221d24","accent":"#c9a9b7","ink":"#fff0e9","layout":"editorial","font":"serif"},{"id":"property","artwork":"house","backdrop":"architectural","title":"Vista / Property","brand":"V I S T A","head":"Space to\nlive beautifully.","sub":"A new perspective on home.","cta":"BOOK A VIEWING","bg":"#17282b","accent":"#a1b6a4","ink":"#eaf1de","layout":"poster","font":"serif"},{"id":"beauty","artwork":"skincare","backdrop":"studio","title":"Glow Ritual","brand":"R I T U A L","head":"Everyday\nradiance.","sub":"A moment just for you.","cta":"DISCOVER THE RITUAL","bg":"#3b2637","accent":"#e2afc2","ink":"#fff0e8","layout":"editorial","font":"serif"},{"id":"jewelry","artwork":"jewelry","backdrop":"architectural","title":"Golden Hour","brand":"A U R E A","head":"Timeless\nby design.","sub":"A little brilliance, every day.","cta":"EXPLORE THE PIECES","bg":"#1c1512","accent":"#cca75e","ink":"#fff0c9","layout":"center","font":"serif"},{"id":"fitness","artwork":"shoe","backdrop":"kinetic","title":"Unstoppable","brand":"F O R G E","head":"BUILT TO\nGO FURTHER.","sub":"Move with purpose.","cta":"FIND YOUR STRIDE","bg":"#172218","accent":"#c8e769","ink":"#f5ffe5","layout":"split","font":"sans"},{"id":"travel","artwork":"landscape","backdrop":"horizon","title":"Escape More","brand":"E S C A P E","head":"Somewhere\nnew awaits.","sub":"Leave the ordinary behind.","cta":"PLAN YOUR ESCAPE","bg":"#142b38","accent":"#8ad7d9","ink":"#eff9f0","layout":"poster","font":"serif"},{"id":"sale","artwork":"gift","backdrop":"kinetic","title":"Flash Sale","brand":"T H E  E D I T","head":"50% OFF","sub":"Selected styles. Limited time.","cta":"SHOP THE SALE","bg":"#341c32","accent":"#f0a4b9","ink":"#fff5e9","layout":"split","font":"sans"},{"id":"cafe","artwork":"coffee","backdrop":"paper","title":"Fresh Brew","brand":"B R E W","head":"Slow down.\nSip better.","sub":"Freshly brewed for you.","cta":"FIND YOUR CUP","bg":"#38251b","accent":"#d7ac7c","ink":"#fff0d8","layout":"editorial","font":"serif"},{"id":"launch","artwork":"headphones","backdrop":"studio","title":"Next Level","brand":"W A V E","head":"Sound without\nlimits.","sub":"Designed to be heard.","cta":"DISCOVER THE DROP","bg":"#191d35","accent":"#b8a1f6","ink":"#f2edff","layout":"split","font":"sans"},{"id":"event","artwork":"ticket","backdrop":"kinetic","title":"After Dark","brand":"A F T E R  D A R K","head":"ONE NIGHT.\nALL YOURS.","sub":"An experience worth sharing.","cta":"RESERVE YOUR SPOT","bg":"#241634","accent":"#c49fe8","ink":"#fff0ff","layout":"poster","font":"sans"},{"id":"wedding","artwork":"rings","backdrop":"editorial","title":"Forever Begins","brand":"F O R E V E R","head":"The beginning\nof always.","sub":"Make the moment yours.","cta":"CELEBRATE TOGETHER","bg":"#3d2e35","accent":"#dab8a5","ink":"#fff1e7","layout":"center","font":"serif"},{"id":"auto","artwork":"car","backdrop":"horizon","title":"Drive Beyond","brand":"M O T I O N","head":"Designed\nto move.","sub":"Every detail has a purpose.","cta":"EXPLORE THE DRIVE","bg":"#18242e","accent":"#a4c7dc","ink":"#edf5ff","layout":"poster","font":"sans"},{"id":"education","artwork":"book","backdrop":"architectural","title":"Start Today","brand":"N E X T","head":"Your next\nchapter.","sub":"Make room for possibility.","cta":"START LEARNING","bg":"#182c37","accent":"#9cd7d3","ink":"#f0fcf5","layout":"editorial","font":"serif"},{"id":"restaurant","artwork":"burger","backdrop":"paper","title":"Taste the Moment","brand":"S A V O R","head":"Good food.\nGreat moments.","sub":"Made fresh, made for you.","cta":"ORDER YOUR FAVORITE","bg":"#3b2018","accent":"#ebaa62","ink":"#fff0d5","layout":"poster","font":"sans"}];
const premiumById=new Map(artDirection.map(x=>[x.id,x]));
const pretty=s=>s.replace(/-/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
const sample=(kind,id,title,extra={})=>({id:kind+'-'+id,title,tag:kind==='design'?'Text designs':kind==='motion'?'Animations':kind==='effect'?'Effects':'Transitions',kind,bg:'#151823',accent:'#a991ff',head:title,sub:'Customize this editable example',...extra});
export const motionPacks=[{"id":"motionpack-starlight","title":"Starlight Collection","tag":"Luxury","atmosphere":"starfield","artworks":["perfume","jewelry","headphones"],"bg":"#100f23","accent":"#cfb3ff","design":"gold","head":"YOUR MOMENT TO SHINE","sub":"Discover the collection","kind":"motionpack"},{"id":"motionpack-love","title":"Love in Motion","tag":"Celebration","atmosphere":"hearts","artworks":["rings","gift","skincare"],"bg":"#321627","accent":"#ff8cb3","design":"candy","head":"MADE WITH LOVE","sub":"Make it unforgettable","kind":"motionpack"},{"id":"motionpack-ignite","title":"Ignite the Energy","tag":"Sports","atmosphere":"fire","artworks":["shoe","car","headphones"],"bg":"#22100d","accent":"#ff9d43","design":"fire","head":"UNLEASH THE ENERGY","sub":"Go beyond","kind":"motionpack"},{"id":"motionpack-celebrate","title":"Celebrate Big","tag":"Events","atmosphere":"confetti","artworks":["gift","ticket","burger"],"bg":"#23173e","accent":"#ffe592","design":"comic","head":"MAKE IT A MOMENT","sub":"Celebrate with us","kind":"motionpack"},{"id":"motionpack-winter","title":"Winter Collection","tag":"Seasonal","atmosphere":"snow","artworks":["bag","coffee","gift"],"bg":"#132539","accent":"#b9e9ff","design":"ice","head":"A LITTLE WINTER MAGIC","sub":"Discover the edit","kind":"motionpack"},{"id":"motionpack-bubbles","title":"Fresh & Bright","tag":"Beauty","atmosphere":"bubbles","artworks":["skincare","perfume","coffee"],"bg":"#12302e","accent":"#8af6d8","design":"ocean","head":"FRESH START","sub":"Find your glow","kind":"motionpack"},{"id":"motionpack-golden","title":"Golden Showcase","tag":"Luxury","atmosphere":"gold-dust","artworks":["jewelry","perfume","bag"],"bg":"#241b10","accent":"#e9c77c","design":"gold","head":"BEYOND THE ORDINARY","sub":"Explore the pieces","kind":"motionpack"},{"id":"motionpack-neon","title":"Neon Launch","tag":"Technology","atmosphere":"neon-grid","artworks":["phone","headphones","car"],"bg":"#17132d","accent":"#9e8aff","design":"electric","head":"THE FUTURE IS NOW","sub":"Meet the collection","kind":"motionpack"},{"id":"motionpack-festival","title":"Festival Lights","tag":"Events","atmosphere":"fireworks","artworks":["ticket","gift","jewelry"],"bg":"#16152e","accent":"#ffc38e","design":"rainbow","head":"LET THE NIGHT SHINE","sub":"Join the celebration","kind":"motionpack"},{"id":"motionpack-spotlight","title":"In the Spotlight","tag":"Fashion","atmosphere":"light-rays","artworks":["bag","shoe","perfume"],"bg":"#251928","accent":"#e9b9d7","design":"rose","head":"THE NEW EDIT","sub":"Find your signature","kind":"motionpack"}];
export const templates=[...classicTemplates,...campaigns].map(t=>({...t,...premiumById.get(t.id),kind:'campaign',premium:true})).concat([...TEXT_DESIGNS.map(d=>sample('design',d.id,d.name,{design:d.id})),...ALL_MOTIONS.map(m=>sample('motion',m,pretty(m),{motion:m})),...EFFECTS.map(e=>sample('effect',e,pretty(e),{effect:e})),...TRANSITIONS.map(p=>sample('transition',p,pretty(p),{transition:p})),...BACKGROUND_EFFECTS.map(e=>({...sample('background',e,pretty(e)),tag:'Backgrounds',atmosphere:e})),...motionPacks,...sectorTemplates,...itTemplates]);
const templateById=new Map(templates.map(t=>[t.id,t]));
const uid=()=>crypto.randomUUID();
export const transform=(x,y,width,height)=>({x,y,width,height,anchorX:.5,anchorY:.5,scaleX:1,scaleY:1,rotation:0,opacity:1});
export function makeClip(type,w,h,duration,extra={}){return {id:uid(),type,name:type[0].toUpperCase()+type.slice(1),startFrame:0,durationFrames:duration,transform:transform(w/2,h/2,w*.75,h*.3),style:{fill:'#ffffff',fontSize:Math.round(w*.065),align:'center',fit:'contain'},keyframes:[],motions:[],effects:[],...(type==='text'?{text:'Your headline'}:{}),...extra};}
export function track(clip){return {id:uid(),kind:clip.type==='audio'?'audio':'visual',name:clip.name,hidden:false,muted:false,locked:false,clips:[clip]};}
function baseComposition(ratio='9:16',seconds=10,templateId=null){const [w,h]=ratios[ratio]||ratios['9:16'];const durationFrames=Math.round(seconds*FPS);const tpl=templateById.get(templateId);const c={schemaVersion:1,engineVersion:'1.0.0',fps:FPS,durationFrames,seed:42,canvas:{width:w,height:h,background:tpl?.bg||'#101218'},tracks:[],transitions:[],masterAudio:{gainDb:0,muted:false}};if(!tpl)return c;if(tpl.it)return buildITComposition(c,tpl,{makeClip,track,transform,atmosphereClip});if(tpl.sector)return buildSectorComposition(c,tpl,{makeClip,track,transform,atmosphereClip});if(tpl.premium)return premiumComposition(c,tpl);if(tpl.kind==='motionpack')return motionPackComposition(c,tpl);if(tpl.kind==='background'){c.tracks.push(track(atmosphereClip(c,tpl.atmosphere,0,c.durationFrames)));return c;}return creativeComposition(c,tpl);}


export function createComposition(ratio='9:16',seconds=10,templateId=null){const size=resolveSize(ratio);const base=ratios[ratio]?ratio:nearestRatio(size,ratios);const c=baseComposition(base,seconds,templateId);return c.canvas.width===size.width&&c.canvas.height===size.height?c:resizeComposition(c,size,'fit');}
function creativeComposition(c,tpl){
 const {width:w,height:h}=c.canvas,d=c.durationFrames,add=(type,props)=>{const x=makeClip(type,w,h,d,props);c.tracks.push(track(x));return x;};
 const motion=(id,phase=motionPhase(id))=>({presetId:'text.'+id+'@1',phase,durationFrames:Math.min(24,d)});
 const full=transform(w/2,h/2,w,h);
 if(tpl.kind==='transition'){
  const len=Math.floor(d*.6),overlap=2*len-d;
  const a=add('shape',{name:'Scene A — replace with media',durationFrames:len,transform:full,style:{shape:'gradient',fill:'#7856c8',endFill:'#17142a'}});
  const b=add('shape',{name:'Scene B — replace with media',durationFrames:len,transform:full,style:{shape:'gradient',fill:'#1cb59c',endFill:'#0d2932'}});
  // For long projects cap transition duration; adjust the two scene lengths to fill the project.
  const n=Math.max(2,Math.min(60,overlap));a.durationFrames=Math.floor((d+n)/2);b.durationFrames=d-a.durationFrames+n;
  linkTransition(c,a.id,b.id,tpl.transition,n,uid());
  add('text',{name:'Editable title',text:tpl.title,transform:transform(w/2,h*.82,w*.86,h*.15),style:{fontSize:Math.min(w*.075,h*.08),fill:'#ffffff',bold:true,align:'center'}});return c;
 }
 if(tpl.kind==='motion'&&IMAGE_MOTIONS.includes(tpl.motion)){
  add('shape',{name:'Backdrop',transform:full,style:{shape:'backdrop',backdrop:'studio',fill:'#151823',endFill:'#8570c3'}});
  const size=Math.min(w*.8,h*.65);add('shape',{name:'Replaceable product image',transform:transform(w/2,h*.47,size,size),style:{shape:'artwork',artwork:'phone',fill:'#a991ff',endFill:'#151823'},motions:[{...motion(tpl.motion),params:{distance:Math.max(w,h)*1.15}}]});
  add('text',{name:'Motion title',text:tpl.title,transform:transform(w/2,h*.85,w*.88,h*.12),style:{fill:'#ffffff',fontSize:Math.min(w*.065,h*.07),bold:true,align:'center'}});return c;
 }
 const heroY=tpl.layout==='poster'?.38:tpl.layout==='split'?.59:.43;
 const titleY=tpl.layout==='split'?.20:tpl.layout==='poster'?.72:.73;
 add('shape',{name:'Background',transform:full,style:{shape:'gradient',fill:tpl.accent,endFill:tpl.bg},effects:[{presetId:'effect.vignette@1'}]});
 if(tpl.kind==='campaign'||tpl.kind==='effect'){
  add('shape',{name:'Product image — replace with media',transform:transform(w/2,h*heroY,w*.65,h*.35),style:{shape:tpl.layout==='portrait'?'rectangle':'ellipse',fill:tpl.bg},motions:tpl.kind==='campaign'?[motion(tpl.motion)]:[],effects:tpl.effect?[{presetId:'effect.'+tpl.effect+'@1'}]:[]});
 }
 const text=add('text',{name:'Headline',text:tpl.head,transform:transform(w/2,h*(tpl.kind==='design'||tpl.kind==='motion'?.48:titleY),w*.90,h*.20),style:{fontSize:Math.min(w*.085,h*.105),fill:'#ffffff',bold:true,align:'center'},motions:tpl.motion?[motion(tpl.motion)]:[]});
 if(tpl.design)applyTextDesign(text,tpl.design);
 if(tpl.kind==='motion'&&motionPhase(tpl.motion)==='exit')text.motions[0].durationFrames=Math.min(24,d);
 add('text',{name:'Supporting copy',text:tpl.sub,transform:transform(w/2,h*.88,w*.85,h*.10),style:{fontSize:Math.min(w*.035,h*.055),fill:'#ffffff',align:'center'}});
 if(tpl.kind==='campaign')add('text',{name:'Brand',text:'YOUR BRAND',transform:transform(w/2,h*.07,w*.8,h*.07),style:{fontSize:Math.min(w*.026,h*.04),fill:tpl.accent,bold:true,align:'center'}});
 return c;
}

/** Real, editable 3-beat campaigns. Product artwork is a replaceable shape layer.
 *  Existing project JSON is untouched; only newly instantiated templates change.
 */
function premiumComposition(c,t){
 const {width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h),wide=w/h>1.35;
 const cuts=[0,Math.max(1,Math.round(d*.27)),Math.max(2,Math.round(d*.74)),d];
 const textX=wide?w*.265:w*.5,artX=wide?w*.735:w*.5;
 const textW=wide?w*.45:w*.86;
 const editorial=t.layout==='editorial',poster=t.layout==='poster',split=t.layout==='split';
 const headY=wide?h*.39:editorial?h*.245:split?h*.22:poster?h*.69:h*.72;
 const heroY=wide?h*.50:editorial?h*.585:split?h*.59:poster?h*.34:h*.39;
 const heroSize=wide?Math.min(w*.48,h*.92):Math.min(w*.96,h*((editorial||split)?.50:poster?.58:.59));
 const align=wide||editorial?'left':'center';
 const pos= (x,y,width,height)=>transform(x,y,width,height);
 const addTrack=(name,clips)=>{c.tracks.push({...track(clips[0]),name,clips});return clips;};
 const base=(type,name,geom,style,extra={})=>makeClip(type,w,h,d,{name,transform:geom,style,...extra});
 const motion=(preset,phase,len)=>({presetId:'text.'+preset+'@1',phase,durationFrames:Math.max(1,Math.min(18,len))});
 const entrance=(duration,preset='fade-up',exit=false)=>{const n=Math.max(1,Math.min(18,Math.floor(duration*.32)));return [motion(preset,'enter',n),...(exit?[motion('fade-out','exit',n)]:[])];};
 const shape=(name,x,y,ww,hh,fill,extra={})=>base('shape',name,pos(x,y,ww,hh),{shape:'rectangle',fill,...extra});
 const text=(name,value,x,y,ww,hh,size,options={},extra={})=>base('text',name,pos(x,y,ww,hh),{fontFamily:t.font,fill:t.ink,align,fontSize:Math.max(8,Math.min(400,Math.round(size))),lineHeight:1.02,...options},{text:value,...extra});
 const back=base('shape','01 · Cinematic background',pos(w/2,h/2,w,h),{shape:'backdrop',backdrop:t.backdrop,fill:t.bg,endFill:t.accent});
 addTrack('01 · Background',[back]);
 const border=shape('02 · Fine accent rule',wide?w*.265:w*.5,wide?h*.13:h*.14,wide?w*.35:w*.83,Math.max(2,m*.0025),t.accent);
 addTrack('02 · Accent rule',[border]);
 const hero=base('shape','03 · Product artwork — replace with photo',pos(artX,heroY,heroSize,heroSize),{shape:'artwork',artwork:t.artwork,fill:t.accent,endFill:t.bg},{motions:[motion('fade-in','enter',Math.round(d*.12)),{presetId:'text.breathing@1',phase:'emphasis',durationFrames:30}]});
 addTrack('03 · Replaceable product',[hero]);
 const brand=text('04 · Brand name',t.brand,wide?textX:w*.5,h*.075,textW,h*.062,m*.024,{fontFamily:'sans',bold:true,fill:t.accent,align:wide?'left':'center'});
 addTrack('04 · Brand',[brand]);
 const topLabel=text('05 · Collection label','S I G N A T U R E   /   0 1',wide?textX:w*.5,wide?h*.205:(editorial||split?h*.17:h*.58),textW,h*.04,m*.016,{fontFamily:'sans',fill:t.accent,bold:true,align});
 addTrack('05 · Collection label',[topLabel]);
 const openings={"luxury":"A signature\nof distinction.","tech":"Meet the\nnext generation.","food":"Made for\nthe moment.","fashion":"Introducing\nthe new edit.","property":"A place to\nbelong.","beauty":"Your daily\nmoment.","jewelry":"A touch of\nbrilliance.","fitness":"MAKE EVERY\nMOVE COUNT.","travel":"Go beyond\nthe familiar.","sale":"THE SEASON\nSTARTS HERE.","cafe":"A moment\nof warmth.","launch":"A new way\nto listen.","event":"THE NIGHT\nIS CALLING.","wedding":"A story\nworth telling.","auto":"A new\nperspective.","education":"The future\nstarts here.","restaurant":"Something\nworth savoring."},closings={"luxury":"Leave an\nimpression.","tech":"Make it\nyours.","food":"Come taste\nthe difference.","fashion":"Find your\nsignature.","property":"Come home\nto more.","beauty":"Make time\nfor yourself.","jewelry":"Shine in\nyour own way.","fitness":"GO BEYOND.","travel":"The world\nis waiting.","sale":"MAKE IT\nYOURS.","cafe":"Take a\nmoment.","launch":"Hear more.\nFeel more.","event":"DON'T MISS\nTHE MOMENT.","wedding":"A lifetime\nof moments.","auto":"The road\nis yours.","education":"Write your\nnext chapter.","restaurant":"Make today\ndelicious."};const headings=[openings[t.id],t.head,closings[t.id]];
 const headClips=headings.map((v,i)=>{
  const duration=cuts[i+1]-cuts[i],last=i===2;
  return text('06 · '+['Opening headline','Hero headline','Final headline'][i],v,textX,headY,textW,wide?h*.31:h*.155,Math.min(m*(last?.073:wide?.094:.091),(wide?h*.31:h*.155)*.43),{bold:t.font==='sans',fontFamily:last?'sans':t.font,align,fill:t.ink,lineHeight:1.04},{startFrame:cuts[i],durationFrames:duration,motions:entrance(duration,i===0?'fade-up':i===1?'fade-in':'mask-up',i<2)});
 });
 addTrack('06 · Headlines',[...headClips]);
 const subY=wide?h*.61:editorial||split?h*.315:poster?h*.80:h*.81;
 const subs=[t.sub,t.sub,t.id==='sale'?'Selected styles. Limited time.':'Make it yours.'];
 addTrack('07 · Supporting copy',subs.map((v,i)=>{const duration=cuts[i+1]-cuts[i];return text('07 · '+['Intro copy','Benefit copy','Final copy'][i],v,textX,subY,textW,wide?h*.10:h*.07,m*.027,{fontFamily:'sans',lineHeight:1.22,align,fill:t.ink},{startFrame:cuts[i],durationFrames:duration,motions:entrance(duration,'fade-in',i<2)});}));
 const ctaY=wide?h*.77:h*.917,ctaW=wide?w*.30:w*.65,ctaH=wide?h*.077:h*.050;
 const btn=shape('08 · CTA background',wide?w*.20:w*.5,ctaY,ctaW,ctaH,t.accent,{shape:'roundrect'});
 btn.startFrame=cuts[1];btn.durationFrames=d-cuts[1];btn.motions=entrance(btn.durationFrames,'scale-in');
 addTrack('08 · CTA button',[btn]);
 const cta=text('09 · CTA label',t.cta,wide?w*.20:w*.5,ctaY,ctaW*.94,ctaH*.88,m*.023,{fontFamily:'sans',bold:true,fill:t.bg,align:'center'},{startFrame:cuts[1],durationFrames:d-cuts[1],motions:entrance(d-cuts[1],'fade-in')});
 addTrack('09 · CTA label',[cta]);
 const footer=text('10 · Footer','C O L L E C T I O N   /   0 1',wide?w*.265:w*.5,wide?h*.93:h*.972,textW,h*.035,m*.013,{fontFamily:'sans',bold:true,fill:t.accent,align:wide?'left':'center'});
 addTrack('10 · Footer',[footer]);
 return c;
}

export function atmosphereClip(c,id,start=0,duration=c.durationFrames-start){
 if(!BACKGROUND_EFFECTS.includes(id))throw Error('Unknown background effect');
 const {width:w,height:h}=c.canvas;const colors={starfield:'#f6dda3',fire:'#ff943e',hearts:'#ff85b3',confetti:'#ffe87e',snow:'#e5f8ff',bubbles:'#a8f6ff','gold-dust':'#e8c677',fireworks:'#ffc9a3','light-rays':'#f9d4a6','neon-grid':'#ab8bff'};
 return makeClip('shape',w,h,duration,{name:pretty(id)+' · background FX',startFrame:start,transform:transform(w/2,h/2,w,h),style:{shape:'atmosphere',atmosphere:id,fill:colors[id],intensity:.7,speed:1}});
}
// User-selected images are independent, editable layers. All timing is frame-based.
export function multiImageTracks(c,assets,mode='converge',start=0,stagger=12){
 if(!['converge','sequence','collage','cascade'].includes(mode))throw Error('Invalid image layout');
 if(assets.length<2||assets.length>6||assets.some(a=>!a.mime?.startsWith('image/')||!a.id))throw Error('Choose 2–6 images');
 const {width:w,height:h}=c.canvas,d=c.durationFrames-start,n=assets.length,m=Math.min(w,h);
 if(d<n*3)throw Error('Not enough timeline space. Move the playhead earlier.');
 const delay=Math.max(1,Math.min(Math.round(stagger),Math.floor((d-3)/(n-1))));
 const directions=['fly-from-left','fly-from-right','fly-from-bottom','fly-from-top','diagonal-rise','diagonal-drop'];
 return assets.map((a,i)=>{
  const seq=mode==='sequence',cols=mode==='collage'?Math.min(2,n):Math.min(3,n),rows=Math.ceil(n/cols),row=Math.floor(i/cols),col=i%cols,rowCount=Math.min(cols,n-row*cols);
  const x=seq?w/2:w*(.5+(col-(rowCount-1)/2)*(.8/cols)),y=seq?h*.5:h*(.5+(row-(rows-1)/2)*(.62/rows)+(mode==='cascade'?(i%2===0?-.04:.04):0));
  const size=seq?m*.86:Math.min(w*.82/cols,h*.64/rows),begin=seq?start+Math.floor(i*d/n):start+i*delay,end=seq?start+Math.floor((i+1)*d/n):c.durationFrames,len=end-begin;
  const motion={presetId:'text.'+(mode==='collage'?'zoom-snap':directions[i])+'@1',phase:'enter',durationFrames:Math.max(1,Math.min(24,Math.floor(len*.45))),params:{distance:Math.max(w,h)*1.15}};
  const clip=makeClip('image',w,h,len,{name:a.name||'Image '+(i+1),assetId:a.id,...(a.local?{localAsset:true}:{}),startFrame:begin,transform:transform(x,y,size,size),style:{fit:mode==='collage'?'cover':'contain'},motions:[motion,...(mode==='cascade'?[{presetId:'text.breathing@1',phase:'emphasis',durationFrames:30}]:[]),...(seq?[{presetId:'text.fade-out@1',phase:'exit',durationFrames:Math.max(1,Math.min(12,Math.floor(len*.2)))}]:[])]});
  return track(clip);
 });
}
function motionPackComposition(c,t){
 const {width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h),wide=w/h>1.35;
 const add=x=>c.tracks.push(track(x)),shape=(name,x,y,ww,hh,style,extra={})=>makeClip('shape',w,h,d,{name,transform:transform(x,y,ww,hh),style,...extra});
 add(shape('01 · Cinematic background',w/2,h/2,w,h,{shape:'backdrop',backdrop:t.atmosphere==='neon-grid'?'kinetic':'studio',fill:t.bg,endFill:t.accent}));
 add(atmosphereClip(c,t.atmosphere));
 const timing=[0,Math.floor(d*.11),Math.floor(d*.22)],directions=['fly-from-left','fly-from-right','fly-from-bottom'];
 // Three product layers converge as a coordinated arrangement; each can be replaced separately.
 const size=Math.min(w*(wide?.30:.46),h*(wide?.55:.31)),cy=h*(wide?.48:.47);
 t.artworks.forEach((a,i)=>{const start=timing[i],len=d-start,x=w*[.25,.75,.50][i],y=cy+(i===2?h*.12:-h*.04);
 add(shape('0'+(i+3)+' · Replaceable product '+(i+1),x,y,size*(i===2?1.17:1),size*(i===2?1.17:1),{shape:'artwork',artwork:a,fill:t.accent,endFill:t.bg},{startFrame:start,durationFrames:len,motions:[{presetId:'text.'+directions[i]+'@1',phase:'enter',durationFrames:Math.max(1,Math.min(24,Math.floor(len*.35))),params:{distance:Math.max(w,h)*1.15}},{presetId:'text.breathing@1',phase:'emphasis',durationFrames:30}]}));});
 const text=(name,value,y,size,style,start=0,motion='fade-up')=>{const len=d-start,x=makeClip('text',w,h,len,{name,text:value,startFrame:start,transform:transform(w/2,y,w*.88,h*.13),style:{fill:t.accent,fontSize:Math.min(400,Math.round(size)),align:'center',bold:true,lineHeight:1.05,...style},motions:[{presetId:'text.'+motion+'@1',phase:'enter',durationFrames:Math.max(1,Math.min(24,Math.floor(len*.35)))}]});return x;};
 add(text('06 · Brand','S I G N A T U R E   /   S T U D I O',h*.085,m*.024,{fill:'#ffffff'},0,'tracking-reveal'));
 const headline=text('07 · Animated headline',t.head,h*(wide?.19:.20),m*(wide?.065:.084),{},Math.floor(d*.07),'zoom-snap');applyTextDesign(headline,t.design);add(headline);
 const start=Math.floor(d*.66),len=d-start;
 add(shape('08 · CTA pill',w/2,h*.86,w*.58,h*.073,{shape:'roundrect',fill:t.accent},{startFrame:start,durationFrames:len,motions:[{presetId:'text.scale-in@1',phase:'enter',durationFrames:Math.max(1,Math.min(15,len))}]}));
 const cta=text('09 · Call to action',t.sub,h*.86,m*.027,{fill:t.bg},start,'fade-in');cta.transform.height=h*.068;add(cta);
 return c;
}
