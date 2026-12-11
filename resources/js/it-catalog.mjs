import {TRANSITIONS,applyTextDesign,motionPhase} from './engine.mjs';
// Original B2B briefs: no copied brand claims, screenshots or unlicensed stock assets.
export const IT_SERVICES=[
 ['software','Custom Software','it-code','it-enterprise','it-test','#58d4e9','Build software around your business','Turn complex workflows into clear digital products','Custom platforms|API integration|Scalable architecture','Discuss your project'],
 ['web','Web Development','it-web','it-design','it-code','#73b9ff','Make your website work harder','Create fast, responsive digital experiences','Business websites|Web applications|E-commerce','Plan your website'],
 ['mobile','Mobile Apps','it-mobile','it-design','it-test','#b6a0ff','Bring your ideas to every screen','Build mobile experiences people want to use','iOS & Android|Mobile UX|API integration','Discuss your app'],
 ['cloud','Cloud & Infrastructure','it-cloud','it-network','it-devops','#68d9f3','Modernize your cloud journey','Design infrastructure for changing business needs','Cloud migration|Architecture|Monitoring','Plan your cloud roadmap'],
 ['security','Cybersecurity','it-security','it-network','it-support','#9b9dff','Make security part of every decision','Identify risks and strengthen your digital environment','Risk assessment|Identity controls|Security monitoring','Discuss your security needs'],
 ['data','Data & Analytics','it-data','it-enterprise','it-cloud','#64dfb8','Turn data into clear decisions','Connect information to the teams that need it','Data pipelines|Dashboards|Business reporting','Explore your data roadmap'],
 ['devops','DevOps & Platform','it-devops','it-code','it-cloud','#72c8ff','Make delivery a repeatable process','Connect development and operations with automation','CI/CD|Infrastructure as code|Observability','Review your delivery workflow'],
 ['enterprise','ERP & CRM','it-enterprise','it-data','it-web','#e0ac77','Connect your business workflows','Bring teams, customers and information together','ERP integration|CRM workflows|Business automation','Map your business needs'],
 ['managed','Managed IT Services','it-support','it-network','it-security','#67dfc4','Keep technology working for your team','Make IT operations easier to manage','IT helpdesk|Network management|Proactive maintenance','Discuss your IT support'],
 ['quality','QA & Testing','it-test','it-code','it-mobile','#9cdf8b','Build confidence into every release','Find defects earlier and improve delivery readiness','API testing|Test automation|Regression testing','Plan your testing strategy'],
 ['transformation','Digital Transformation','it-network','it-enterprise','it-cloud','#8dd8ea','Move from legacy to what comes next','Rethink technology around business priorities','Modernization|Process design|Systems integration','Start your transformation'],
 ['design','UI/UX & Product Design','it-design','it-web','it-mobile','#e9a6d8','Design around real user needs','Make digital experiences clearer and more useful','Product discovery|Interface design|Prototyping','Discuss your design brief']
].map(([id,name,artwork,secondary,third,accent,headline,benefit,features,cta])=>({id,name,artwork,secondary,third,accent,headline,benefit,features:features.split('|'),cta}));
export const IT_OBJECTIVES=[
 {id:'awareness',name:'Brand Awareness',label:'TECHNOLOGY / BUSINESS',hook:'headline',cta:'Learn more',enter:'tracking-reveal',media:'fly-from-right',exit:'fade-out'},
 {id:'consideration',name:'Service Showcase',label:'SOLUTIONS / CAPABILITIES',hook:'benefit',cta:'Explore our services',enter:'fade-up',media:'diagonal-rise',exit:'blur-out'},
 {id:'lead',name:'Lead Generation',label:'LET’S BUILD / TOGETHER',hook:'headline',cta:null,enter:'word-stagger',media:'fly-from-bottom',exit:'wipe-out'}
];
export const IT_STYLES=[
 {id:'glass',name:'Glass Dashboard',bg:'#102139',ink:'#f1f7ff',surface:'glass',design:'glass',light:false},
 {id:'minimal',name:'Clean Enterprise',bg:'#f1eee8',ink:'#233447',surface:'minimal',design:'classic',light:true},
 {id:'neon',name:'Cyber Signal',bg:'#17152f',ink:'#f4efff',surface:'neon',design:'electric',light:false},
 {id:'neu-dark',name:'Soft UI Studio',bg:'#252a35',ink:'#f0f4ff',surface:'neu-dark',design:'chrome',light:false}
];
export const itTemplates=IT_SERVICES.flatMap((s,si)=>IT_OBJECTIVES.flatMap((o,oi)=>IT_STYLES.flatMap((v,vi)=>['campaign','multi'].map((format,fi)=>({id:'it-'+s.id+'-'+o.id+'-'+v.id+'-'+format,title:s.name+' / '+o.name+' / '+v.name+(fi?' / Multi':''),tag:'IT & Software Services',sector:'technology',it:true,serviceId:s.id,objectiveId:o.id,styleId:v.id,format,kind:'sector-'+format,head:s[o.hook],sub:s.cta,bg:v.bg,accent:s.accent,transition:TRANSITIONS[(si*7+oi*3+vi+fi)%TRANSITIONS.length],index:si*24+oi*8+vi*2+fi})))));
const services=new Map(IT_SERVICES.map(x=>[x.id,x])),objectives=new Map(IT_OBJECTIVES.map(x=>[x.id,x])),styles=new Map(IT_STYLES.map(x=>[x.id,x]));
export function buildITComposition(c,t,{makeClip,track,transform,atmosphereClip}){
 const s=services.get(t.serviceId),o=objectives.get(t.objectiveId),v=styles.get(t.styleId),{width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h),wide=w/h>1.35,multi=t.format==='multi';
 const add=(name,clips)=>{const lane={...track(clips[0]),name,clips};c.tracks.push(lane);return lane;};
 const item=(type,name,x,y,ww,hh,style,extra={})=>makeClip(type,w,h,d,{name,transform:transform(x,y,ww,hh),style,...extra});
 const motion=(id,len,phase=motionPhase(id),distance)=>({presetId:'text.'+id+'@1',phase,durationFrames:Math.max(1,Math.min(24,Math.floor(len*.30))),...(distance?{params:{distance}}:{})});
 const surface={shape:'surface-panel',surface:v.surface,fill:v.bg,endFill:s.accent};
 const shape=(name,x,y,ww,hh,style,extra={})=>item('shape',name,x,y,ww,hh,style,extra);
 const text=(name,copy,x,y,ww,hh,size,st={},extra={})=>item('text',name,x,y,ww,hh,{fontFamily:'sans',bold:true,fill:v.ink,fontSize:Math.max(8,Math.min(400,Math.round(size))),align:'center',lineHeight:1.1,...st},{text:copy,...extra});
 add('01 · Brand background',[shape('Editable background',w/2,h/2,w,h,{shape:'surface-backdrop',surface:v.surface,fill:v.bg,endFill:s.accent})]);
 const atmosphere=atmosphereClip(c,v.id==='neon'?'neon-grid':v.id==='glass'?'light-rays':v.light?'bubbles':'gold-dust');atmosphere.style.fill=s.accent;atmosphere.style.intensity=v.light?.12:.23;atmosphere.style.speed=.6;add('02 · Ambient motion',[atmosphere]);
 // Brand remains an editable text layer; no fictitious company endorsements.
 add('03 · Company identity',[text('Company name','YOUR COMPANY',wide?w*.255:w*.5,h*.065,wide?w*.43:w*.84,h*.05,m*.025,{align:wide?'left':'center',fill:v.ink})]);
 const left=wide?w*.26:w*.5,copyW=wide?w*.43:w*.88,artX=wide?w*.745:w*.5;
 const artY=wide?h*.51:o.id==='consideration'?h*.40:h*.44,areaW=wide?w*.45:w*.90,areaH=wide?h*.74:h*.38;
 add('04 · Service visual surface',[shape('Visual stage',artX,artY,areaW,areaH,surface)]);
 const artwork=(i,x,y,size,start,len)=>item('shape','Replaceable service visual '+(i+1),x,y,size,size,{shape:'artwork',artwork:[s.artwork,s.secondary,s.third][i],fill:s.accent,endFill:v.light?'#243955':v.bg},{startFrame:start,durationFrames:len,motions:[motion(i===0?o.media:i===1?'fly-from-left':'fly-from-bottom',len,'enter',Math.max(w,h)*1.1)]});
 if(!multi||o.id==='consideration'){
  const count=multi?3:2,segment=Math.floor(d/count),overlap=Math.max(2,Math.min(14,Math.floor(segment*.2))),size=Math.min(areaW*.96,areaH*1.0);
  const a=artwork(0,artX,artY,size,0,segment+overlap),b=artwork(1,artX,artY,size,segment,count===2?d-segment:segment);b.motions=[];
  const lane=add('05 · Service visual sequence',[a,b]);c.transitions.push({id:crypto.randomUUID(),trackId:lane.id,fromClipId:a.id,toClipId:b.id,presetId:'transition.'+t.transition+'@1',durationFrames:overlap,params:{}});
  if(count===3)lane.clips.push(artwork(2,artX,artY,size,segment*2,d-segment*2));
 }else{
  const size=Math.min(areaW*.48,areaH*.60),positions=[[artX-areaW*.22,artY-areaH*.12],[artX+areaW*.22,artY-areaH*.12],[artX,artY+areaH*.17]];
  positions.forEach(([x,y],i)=>{const start=Math.floor(d*.08*i);add('05 · Independent visual '+(i+1),[artwork(i,x,y,size*(i===2?1.12:1),start,d-start)]);});
 }
 const align=wide?'left':'center',headY=wide?h*.255:h*.145,headH=wide?h*.21:h*.13,cut=Math.floor(d*.65),overlap=multi&&o.id!=='consideration'?Math.max(2,Math.min(12,Math.floor(d*.10))):0;
 const head=text('Opening headline',s[o.hook],left,headY,copyW,headH,Math.min(m*.065,headH*.32),{align},{durationFrames:cut+overlap,motions:[motion(o.enter,cut,'enter'),...(overlap?[]:[motion(o.exit,cut,'exit')])]});
 const end=text('Closing headline',o.id==='lead'?'Let’s discuss your next project':s.benefit===s[o.hook]?s.headline:s.benefit,left,headY,copyW,headH,Math.min(m*.057,headH*.30),{align},{startFrame:cut,durationFrames:d-cut,motions:overlap?[]:[motion('fade-up',d-cut)]});
 if(!v.light){applyTextDesign(head,v.design);applyTextDesign(end,v.design);}else{head.style.designId='classic';end.style.designId='classic';}
 const heads=add('06 · Animated headlines',[head,end]);if(overlap)c.transitions.push({id:crypto.randomUUID(),trackId:heads.id,fromClipId:head.id,toClipId:end.id,presetId:'transition.'+t.transition+'@1',durationFrames:overlap,params:{}});
 const labelY=wide?h*.40:h*.667;
 add('07 · Service label',[text('Service name',s.name.toUpperCase(),left,labelY,copyW,h*.045,m*.024,{align,fill:v.light?v.ink:s.accent})]);
 // Three concrete capabilities, no invented metrics or customer testimonials.
 const start=Math.floor(d*.20);
 s.features.forEach((feature,i)=>{const y=(wide?h*.48:h*.72)+i*h*.050,len=d-start,delay=Math.floor(i*d*.035);
  add('08 · Capability '+(i+1),[text('Capability '+(i+1),'✓  '+feature,left,y,copyW,h*.044,m*.022,{align,bold:false},{startFrame:start+delay,durationFrames:len-delay,motions:[motion('fade-up',len-delay,'enter')]})]);});
 const ctaY=wide?h*.78:h*.915,ctaW=wide?w*.37:w*.78,ctaH=h*.068,ctaStart=Math.floor(d*(o.id==='lead'?.25:.50)),ctaLen=d-ctaStart;
 add('09 · CTA surface',[shape('CTA background',left,ctaY,ctaW,ctaH,{...surface,role:'button'},{startFrame:ctaStart,durationFrames:ctaLen,motions:[motion('scale-in',ctaLen)]})]);
 add('10 · Call to action',[text('Call to action',(o.cta||s.cta).toUpperCase(),left,ctaY,ctaW*.92,ctaH*.88,m*.022,{fill:v.ink},{startFrame:ctaStart,durationFrames:ctaLen,motions:[motion('fade-in',ctaLen)]})]);
 add('11 · Contact',[text('Website / contact','YOUR WEBSITE  •  CONTACT US',left,wide?h*.90:h*.974,copyW,h*.035,m*.014,{fill:v.ink,bold:false})]);
 return c;
}
