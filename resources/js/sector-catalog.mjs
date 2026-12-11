// Declarative sector briefs, layout concepts and visual treatments.
// Stable IDs are part of the public template catalog; do not rename them.
import {ALL_MOTIONS,EFFECTS,TRANSITIONS,BACKGROUND_EFFECTS,TEXT_DESIGNS,applyTextDesign,motionPhase} from './engine.mjs';
export const SECTORS=[
 ['luxury','Luxury & Perfume','NOIR',['perfume','bag','jewelry','gift'],'Discover the collection',['A signature of distinction','The art of presence','Leave an impression','A ritual of refinement','Made for rare moments','Beyond the ordinary'],'#bda06c'],
 ['technology','Technology','FUTURE',['phone','headphones','book','car'],'Explore the innovation',['Meet the next generation','Precision in every detail','Designed for tomorrow','Power without compromise','Make more possible','A smarter everyday'],'#80c8fa'],
 ['restaurant','Restaurants & Food','SAVOR',['dish','burger','coffee','gift'],'Explore the menu',['Freshly made for you','A taste to remember','Good food. Great moments.','Your next favorite','Made with care','Come hungry. Leave happy.'],'#f4ad61'],
 ['cafe','Coffee & Café','BREW',['coffee','dish','burger','gift'],'Find your cup',['Slow down. Sip better.','A little morning magic','Freshly brewed moments','Your daily pause','Good mornings start here','A cup worth sharing'],'#cc9d77'],
 ['fashion','Fashion & Apparel','ATELIER',['bag','shoe','jewelry','perfume'],'Shop the edit',['Quietly iconic','Find your signature','Meet the new edit','Style without limits','Designed for every day','Make it your own'],'#dfa4c9'],
 ['property','Real Estate','VISTA',['house','landscape','house','book'],'Book a viewing',['A place to belong','Space to live beautifully','A new perspective on home','Discover your next address','Room for your dreams','Come home to more'],'#a8c4ac'],
 ['beauty','Beauty & Skincare','RITUAL',['skincare','perfume','gift','bag'],'Discover the ritual',['Everyday radiance','A moment just for you','Make time for yourself','Your daily glow','Beauty in the details','Find your new ritual'],'#e9a9c1'],
 ['jewelry','Jewellery & Accessories','AUREA',['jewelry','rings','bag','gift'],'Explore the pieces',['A touch of brilliance','Timeless by design','Shine your own way','Made for the moment','Little details. Lasting beauty.','Find your forever piece'],'#dfbc72'],
 ['fitness','Fitness & Sports','FORGE',['shoe','headphones','shoe','gift'],'Find your stride',['Make every move count','Built to go further','Move with purpose','Raise your game','Train for tomorrow','Go beyond'],'#c4e773'],
 ['travel','Travel & Tourism','ESCAPE',['landscape','house','bag','ticket'],'Plan your escape',['Somewhere new awaits','Leave the ordinary behind','Go beyond the familiar','A journey worth taking','Make memories everywhere','The world is waiting'],'#83d5cf'],
 ['retail','Retail & E-commerce','THE EDIT',['gift','bag','phone','shoe'],'Shop the collection',['Find your next favorite','The new season starts here','Discover the latest edit','A little something for you','Made for your wishlist','Bring home something special'],'#f3a6a0'],
 ['events','Events & Entertainment','AFTER DARK',['ticket','headphones','gift','coffee'],'Reserve your spot',['The night is calling','One night. All yours.','An experience worth sharing','Make it a moment','Be part of the experience','See you there'],'#c0a1fa'],
 ['wedding','Wedding & Celebrations','FOREVER',['rings','gift','jewelry','perfume'],'Celebrate together',['The beginning of always','A story worth telling','Make the moment yours','Love in every detail','A lifetime of memories','Celebrate your beautiful day'],'#e4b7b2'],
 ['automotive','Automotive','MOTION',['car','car','headphones','landscape'],'Explore the drive',['Designed to move','A new perspective','Every detail has a purpose','Discover the open road','Crafted for the journey','The road is yours'],'#a8c9e2'],
 ['education','Education & Learning','NEXT',['book','phone','book','headphones'],'Start learning',['Your next chapter','Make room for possibility','The future starts here','Learn at your pace','Discover something new','Write your next story'],'#83d2db'],
 ['audio','Audio & Electronics','WAVE',['headphones','phone','headphones','gift'],'Discover the sound',['Sound without limits','Hear every detail','A new way to listen','Made to be heard','Find your frequency','Hear more. Feel more.'],'#bca7ff'],
 ['seasonal','Seasonal & Gifting','MOMENTS',['gift','rings','coffee','bag'],'Explore the gifts',['Make the season special','Give a little joy','A gift worth remembering','Celebrate the little things','Share the magic','Made for happy moments'],'#ffc88c']
].map(([id,name,brand,artworks,cta,hooks,accent])=>({id,name,brand,artworks,cta,hooks,accent}));
export const CONCEPTS=[
 {id:'hero',name:'Signature Hero',layout:'center',story:'reveal',enter:'fade-up',media:'fly-from-left',exit:'fade-out'},
 {id:'launch',name:'Launch Reveal',layout:'split',story:'reveal',enter:'tracking-reveal',media:'fly-from-right',exit:'blur-out'},
 {id:'lookbook',name:'Editorial Lookbook',layout:'editorial',story:'sequence',enter:'line-stagger',media:'diagonal-rise',exit:'wipe-out'},
 {id:'showcase',name:'Product Showcase',layout:'poster',story:'sequence',enter:'scale-in',media:'fly-from-bottom',exit:'zoom-out'},
 {id:'collection',name:'Collection Drop',layout:'grid',story:'stagger',enter:'word-stagger',media:'zoom-snap',exit:'fade-out'},
 {id:'feature',name:'Feature Focus',layout:'split',story:'stagger',enter:'mask-left',media:'fly-from-top',exit:'fly-to-right'},
 {id:'spotlight',name:'Spotlight Story',layout:'center',story:'sequence',enter:'blur-in',media:'swing-in',exit:'iris-out'},
 {id:'offer',name:'Offer Spotlight',layout:'poster',story:'impact',enter:'pop-in',media:'spring-in',exit:'bounce-out'},
 {id:'story',name:'Brand Story',layout:'editorial',story:'reveal',enter:'typewriter',media:'fade-in',exit:'slide-out'},
 {id:'trio',name:'Signature Trio',layout:'trio',story:'stagger',enter:'bounce-in',media:'diagonal-drop',exit:'fly-to-left'},
 {id:'detail',name:'Detail Gallery',layout:'grid',story:'sequence',enter:'wipe-right',media:'flip-in',exit:'wipe-out'},
 {id:'finale',name:'Grand Finale',layout:'trio',story:'impact',enter:'spin-in',media:'zoom-out-in',exit:'fade-out'}
];
export const VISUAL_STYLES=[
 {id:'glass',name:'Glassmorphism',surface:'glass',bg:'#17223b',ink:'#f2f6ff',backdrop:'studio',design:'glass'},
 {id:'neu-light',name:'Neumorphism Light',surface:'neu-light',bg:'#e4e8ef',ink:'#263247',backdrop:'paper',design:'classic',light:true},
 {id:'neu-dark',name:'Neumorphism Dark',surface:'neu-dark',bg:'#252a35',ink:'#f0f2ff',backdrop:'studio',design:'chrome'},
 {id:'editorial',name:'Editorial Luxe',surface:'editorial',bg:'#29201d',ink:'#f8eee2',backdrop:'editorial',design:'minimal'},
 {id:'brutalist',name:'Bold Brutalism',surface:'brutalist',bg:'#17181d',ink:'#ffffff',backdrop:'kinetic',design:'comic'},
 {id:'cinematic',name:'Cinematic Noir',surface:'cinematic',bg:'#11141b',ink:'#f8f1e9',backdrop:'horizon',design:'gold'},
 {id:'neon',name:'Neon Cyber',surface:'neon',bg:'#16142f',ink:'#f5edff',backdrop:'kinetic',design:'neon'},
 {id:'metallic',name:'Metallic Luxury',surface:'metallic',bg:'#201b19',ink:'#fff1d6',backdrop:'architectural',design:'shimmer'},
 {id:'minimal',name:'Minimal Studio',surface:'minimal',bg:'#f1eee8',ink:'#292d35',backdrop:'paper',design:'classic',light:true},
 {id:'aurora',name:'Aurora Gradient',surface:'aurora',bg:'#1e193c',ink:'#fff4ff',backdrop:'studio',design:'rainbow'}
];
export const sectorTemplates=SECTORS.flatMap((sector,si)=>['campaign','multi'].flatMap((format,fi)=>CONCEPTS.flatMap((concept,ci)=>VISUAL_STYLES.map((style,vi)=>{
 const index=(si*120+ci*10+vi+fi*13);
 const design=style.light?'classic':style.id==='glass'||style.id==='neon'||style.id==='metallic'||style.id==='aurora'?style.design:TEXT_DESIGNS[index%TEXT_DESIGNS.length].id;
 return {id:'sector-'+sector.id+'-'+format+'-'+concept.id+'-'+style.id,title:sector.name+' / '+concept.name+' / '+style.name,tag:sector.name,sector:sector.id,styleId:style.id,conceptId:concept.id,kind:'sector-'+format,format,head:sector.hooks[(ci+fi)%sector.hooks.length],sub:sector.cta,bg:style.bg,accent:sector.accent,design,transition:TRANSITIONS[index%TRANSITIONS.length],effect:EFFECTS[index%EFFECTS.length],atmosphere:BACKGROUND_EFFECTS[(ci+vi+si+fi)%BACKGROUND_EFFECTS.length],index};
}))));
const sectors=new Map(SECTORS.map(x=>[x.id,x])),concepts=new Map(CONCEPTS.map(x=>[x.id,x])),styles=new Map(VISUAL_STYLES.map(x=>[x.id,x]));
export function buildSectorComposition(c,t,helpers){
 const {makeClip,track,transform,atmosphereClip}=helpers,{width:w,height:h}=c.canvas,d=c.durationFrames,m=Math.min(w,h),wide=w/h>1.35;
 const sector=sectors.get(t.sector),concept=concepts.get(t.conceptId),style=styles.get(t.styleId),multi=t.format==='multi';
 const add=(name,clips)=>{const lane={...track(clips[0]),name,clips};c.tracks.push(lane);return lane;};
 const clip=(type,name,x,y,ww,hh,st,extra={})=>makeClip(type,w,h,d,{name,transform:transform(x,y,ww,hh),style:st,...extra});
 const shape=(name,x,y,ww,hh,st,extra={})=>clip('shape',name,x,y,ww,hh,st,extra);
 const motion=(id,len,phase=motionPhase(id),distance)=>({presetId:'text.'+id+'@1',phase,durationFrames:Math.max(1,Math.min(24,Math.floor(len*.32))),...(distance?{params:{distance}}:{})});
 const easeLoop=ALL_MOTIONS.filter(x=>motionPhase(x)==='emphasis');
 const loop=easeLoop[t.index%easeLoop.length],travel=Math.max(w,h)*1.15;
 const surface={shape:'surface-panel',surface:style.surface,fill:style.bg,endFill:sector.accent};
 const base=shape('01 · Art direction',w/2,h/2,w,h,{shape:'surface-backdrop',surface:style.surface,fill:style.bg,endFill:sector.accent});
 add('01 · Art direction',[base]);
 const fx=atmosphereClip(c,t.atmosphere);fx.style.intensity=style.light?.15:.28;fx.style.speed=.65;add('02 · Animated atmosphere',[fx]);
 // Layout families reserve distinct copy and product regions, adapt to all four ratios.
 const layout=concept.layout,split=wide&&(layout==='split'||layout==='editorial'||layout==='center'),side=layout==='editorial'?-1:1;
 const textX=split?w*(side<0?.735:.265):w*.5,textW=split?w*.43:w*(layout==='grid'?.78:.84);
 const headY=split?h*.37:layout==='poster'?h*.72:layout==='editorial'?h*.23:layout==='grid'?h*.16:layout==='trio'?h*.21:h*.19;
 const artY=split?h*.51:layout==='poster'?h*.35:layout==='editorial'?h*.56:layout==='grid'?h*.47:layout==='trio'?h*.55:h*.51;
 const artX=split?w*(side<0?.265:.735):w*.5,areaW=split?w*.43:w*(layout==='center'?.73:layout==='editorial'?.78:layout==='trio'?.94:.88),areaH=split?h*.74:layout==='poster'?h*.44:layout==='grid'?h*.49:layout==='trio'?h*.37:h*.45;
 const panel=shape('03 · '+style.name+' panel',artX,artY,areaW,areaH,surface);
 add('03 · Styled surface',[panel]);
 const count=multi?(layout==='grid'?4:3):2;
 const product=(i,x,y,size,start,len)=>clip('shape','Product '+(i+1)+' · Replace with photo',x,y,size,size,{shape:'artwork',artwork:sector.artworks[(i+CONCEPTS.indexOf(concept))%sector.artworks.length],fill:sector.accent,endFill:style.light?'#394356':style.bg},{startFrame:start,durationFrames:len,motions:[motion(i===0?concept.media:['fly-from-right','fly-from-bottom','diagonal-rise'][i-1],len,'enter',travel),...(len>30?[motion(loop,len,'emphasis',Math.min(100,m*.08))]:[])],effects:i===0?[{presetId:'effect.'+t.effect+'@1'}]:[]});
 if(!multi||concept.story==='sequence'){
  // Actual overlap on a single lane, with a separate third/fourth scene in multi-image mode.
  const segment=Math.floor(d/count),overlap=Math.max(2,Math.min(18,Math.floor(segment*.20))),size=Math.min(areaW*.93,areaH*.95);
  const a=product(0,artX,artY,size,0,segment+overlap),b=product(1,artX,artY,size,segment,Math.min(d-segment,segment));
  // Incoming clip is already in its final position during the transition, avoiding a double reveal.
  b.motions=b.motions.filter(x=>x.phase!=='enter');
  const lane=add('04 · Product sequence',[a,b]);c.transitions.push({id:crypto.randomUUID(),trackId:lane.id,fromClipId:a.id,toClipId:b.id,presetId:'transition.'+t.transition+'@1',durationFrames:overlap,params:{}});
  if(count===2)b.durationFrames=d-segment;
  for(let i=2;i<count;i++){const start=i*segment,len=(i===count-1?d:(i+1)*segment)-start;lane.clips.push(product(i,artX,artY,size,start,len));}
 }else{
  const cols=layout==='grid'?2:3,rows=Math.ceil(count/cols),size=Math.min(areaW*.94/cols,areaH*.88/rows)*(layout==='trio'?1.08:1);
  for(let i=0;i<count;i++){const row=Math.floor(i/cols),col=i%cols,n=Math.min(cols,count-row*cols),start=Math.floor(d*(concept.story==='impact'?.035:.075)*i);
   const x=artX+(col-(n-1)/2)*areaW*.9/cols,y=artY+(row-(rows-1)/2)*areaH*.86/rows+(layout==='trio'&&i===1?areaH*.075:0);
   add('04 · Independent image '+(i+1),[product(i,x,y,size,start,d-start)]);}
 }
 const text=(name,value,x,y,ww,hh,size,st,extra={})=>clip('text',name,x,y,ww,hh,{fill:style.ink,fontFamily:style.id==='editorial'||style.id==='cinematic'?'serif':'sans',bold:style.id!=='editorial',align:split?'left':'center',fontSize:Math.max(8,Math.min(400,Math.round(size))),lineHeight:1.08,...st},{text:value,...extra});
 add('05 · Brand',[text('Brand name',sector.brand,textX,h*.075,textW,h*.045,m*.023,{bold:true,fill:style.ink})]);
 const cut=Math.max(1,Math.floor(d*(concept.story==='impact'?.48:.68))),headH=split?h*.24:h*.115;const enterOptions=ALL_MOTIONS.filter(x=>motionPhase(x)==='enter');const exitOptions=ALL_MOTIONS.filter(x=>motionPhase(x)==='exit');const intro=style.id==='glass'||style.id==='editorial'?concept.enter:enterOptions[t.index%enterOptions.length],outro=exitOptions[t.index%exitOptions.length];const blend=multi&&concept.story!=='sequence'?Math.max(2,Math.min(12,Math.floor(Math.min(cut,d-cut)*.18))):0;
 const headline=text('Opening headline',t.head,textX,headY,textW,headH,Math.min(m*.068,headH*.42),{}, {durationFrames:cut+blend,motions:[motion(intro,cut,'enter'),...(blend?[]:[motion(outro,cut,'exit',m*.18)])]});
 if(!style.light){applyTextDesign(headline,t.design);if(t.design==='outline')headline.style.strokeWidth=3;}
 else headline.style.designId='classic';
 const closing=text('Closing headline',sector.hooks[(CONCEPTS.indexOf(concept)+3)%sector.hooks.length],textX,headY,textW,headH,Math.min(m*.065,headH*.42),{},{startFrame:cut,durationFrames:d-cut,motions:blend?[]:[motion('fade-up',d-cut)]});
 if(!style.light)applyTextDesign(closing,t.design);
 const heads=add('06 · Animated headlines',[headline,closing]);if(blend)c.transitions.push({id:crypto.randomUUID(),trackId:heads.id,fromClipId:headline.id,toClipId:closing.id,presetId:'transition.'+t.transition+'@1',durationFrames:blend,params:{}});
 const subY=split?h*.57:layout==='poster'?h*.80:h*.79;
 add('07 · Supporting copy',[text('Supporting copy',sector.hooks[(CONCEPTS.indexOf(concept)+1)%sector.hooks.length],textX,subY,textW,h*.075,m*.025,{bold:false},{motions:[motion('fade-in',d)]})]);
 const ctaStart=Math.floor(d*.56),ctaY=split?h*.79:h*.91,ctaW=split?w*.34:w*.67,ctaH=h*.065;
 add('08 · CTA surface',[shape('CTA background',textX,ctaY,ctaW,ctaH,{...surface,role:'button'},{startFrame:ctaStart,durationFrames:d-ctaStart,motions:[motion('scale-in',d-ctaStart)]})]);
 add('09 · CTA text',[text('Call to action',sector.cta.toUpperCase(),textX,ctaY,ctaW*.92,ctaH*.85,m*.021,{align:'center',fill:style.light?'#263247':style.ink},{startFrame:ctaStart,durationFrames:d-ctaStart,motions:[motion('fade-in',d-ctaStart)]})]);
 return c;
}
