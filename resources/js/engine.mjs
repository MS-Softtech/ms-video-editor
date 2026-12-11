// Shared deterministic Canvas 2D engine: browser preview and server export.
export const FPS=30;
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
export const ease=(x,name='easeOutCubic')=>{x=clamp(x);return name==='linear'?x:name==='hold'?(x===1?1:0):name==='easeInCubic'?x**3:name==='easeInOutCubic'?(x<.5?4*x**3:1-(-2*x+2)**3/2):1-(1-x)**3;};
export function interpolate(points,frame,base){const p=(points||[]).filter(k=>Number.isFinite(k.frame)&&Number.isFinite(k.value)).sort((a,b)=>a.frame-b.frame);if(!p.length)return base;if(frame<=p[0].frame)return p[0].value;for(let i=1;i<p.length;i++)if(frame<=p[i].frame){const a=p[i-1],b=p[i];return a.value+(b.value-a.value)*ease((frame-a.frame)/Math.max(1,b.frame-a.frame),a.easeToNext||'linear');}return p.at(-1).value;}
export const TEXT_DESIGNS=[{"id":"classic","name":"Classic","style":{"fill":"#ffffff","bold":true}},{"id":"gold","name":"Metallic gold","style":{"fill":"#f2ca72","bold":true,"gradient":["#fff7c8","#b87d29","#fff0a0"],"depth":4,"depthColor":"#70451e","fontFamily":"serif"}},{"id":"chrome","name":"Chrome 3D","style":{"fill":"#eaf1ff","bold":true,"gradient":["#ffffff","#7285a6","#eaf7ff"],"depth":6,"depthColor":"#354258"}},{"id":"neon","name":"Neon glow","style":{"fill":"#82fff2","bold":true,"glow":18,"glowColor":"#00f5d4","strokeWidth":2,"strokeColor":"#ffffff"}},{"id":"sunset","name":"Sunset","style":{"fill":"#ff7849","bold":true,"gradient":["#fff29a","#ff654d","#c648fa"]}},{"id":"ocean","name":"Ocean","style":{"fill":"#7be9ff","bold":true,"gradient":["#a7ffeb","#369aff","#5963ed"]}},{"id":"candy","name":"Candy 3D","style":{"fill":"#ff8cbd","bold":true,"gradient":["#ffe5f1","#ff82b9"],"depth":7,"depthColor":"#a73778"}},{"id":"electric","name":"Electric purple","style":{"fill":"#c4a4ff","bold":true,"gradient":["#f0c5ff","#8857ff"],"glow":16,"glowColor":"#8857ff"}},{"id":"outline","name":"Outline","style":{"fill":"#ffffff","bold":true,"outlineOnly":true,"strokeWidth":3,"strokeColor":"#ffffff"}},{"id":"retro","name":"Retro shadow","style":{"fill":"#ffdc83","bold":true,"depth":5,"depthColor":"#bd563a","strokeWidth":2,"strokeColor":"#562633"}},{"id":"ice","name":"Ice blue","style":{"fill":"#a8eaff","bold":true,"gradient":["#ffffff","#61b9e9"],"strokeWidth":2,"strokeColor":"#d7f6ff"}},{"id":"emerald","name":"Emerald","style":{"fill":"#89ffc2","bold":true,"gradient":["#d4ffdc","#28a76c","#c8ffe0"],"depth":4,"depthColor":"#145038"}},{"id":"fire","name":"Fire","style":{"fill":"#ff872b","bold":true,"gradient":["#ffffbc","#ffab35","#dc3223"],"glow":10,"glowColor":"#ff5026"}},{"id":"rose","name":"Rose gold","style":{"fill":"#fbc5b4","bold":true,"gradient":["#ffede3","#d18478","#ffded0"],"fontFamily":"serif"}},{"id":"minimal","name":"Editorial","style":{"fill":"#f7f4ed","bold":false,"fontFamily":"serif","italic":true}},{"id":"comic","name":"Comic pop","style":{"fill":"#fff36c","bold":true,"strokeWidth":8,"strokeColor":"#302047","depth":7,"depthColor":"#f065ad"}},{"id":"glass","name":"Glass","style":{"fill":"#d9f2ff","bold":true,"gradient":["#ffffff","#82b1d9"],"strokeWidth":2,"strokeColor":"#d7f5ff","glow":8,"glowColor":"#8bd3ff"}},{"id":"rainbow","name":"Animated spectrum","style":{"fill":"#f9b8ff","bold":true,"gradient":["#ff75ae","#fee77f","#6df4dd","#9695ff"],"animatedGradient":true}},{"id":"shimmer","name":"Moving foil","style":{"fill":"#eacb86","bold":true,"gradient":["#83572a","#fff4c4","#ad7534"],"animatedGradient":true,"depth":3,"depthColor":"#735124"}},{"id":"mono","name":"Terminal","style":{"fill":"#80ffaf","bold":true,"fontFamily":"mono","glow":7,"glowColor":"#1aa451"}},{"id":"ink","name":"Ink shadow","style":{"fill":"#ffffff","bold":true,"depth":8,"depthColor":"#141421","strokeWidth":2,"strokeColor":"#808393"}},{"id":"pearl","name":"Pearl","style":{"fill":"#ffeafa","bold":true,"gradient":["#ffffff","#c6b2fa","#ffdacd"]}},{"id":"sports","name":"Sport impact","style":{"fill":"#e4ff66","bold":true,"italic":true,"depth":5,"depthColor":"#557329","strokeWidth":2,"strokeColor":"#1c2518"}},{"id":"ruby","name":"Ruby","style":{"fill":"#ff7c91","bold":true,"gradient":["#ffe4e9","#ed4060","#8f1736"],"depth":4,"depthColor":"#59112a"}}];
export const DESIGN_KEYS=['gradient','depth','depthColor','glow','glowColor','outlineOnly','animatedGradient','strokeWidth','strokeColor','fontFamily','bold','italic','fill'];
export function applyTextDesign(clip,id){const d=TEXT_DESIGNS.find(x=>x.id===id);if(!d||clip.type!=='text')throw Error('Choose a text design');clip.style??={};for(const k of DESIGN_KEYS)delete clip.style[k];Object.assign(clip.style,structuredClone(d.style),{designId:id});return clip;}
export const EXTRA_MOTIONS=['bounce-in','spring-in','flip-in','zoom-out-in','spin-in','wipe-right','wipe-down','iris-in','swing','shake','breathing','orbit','ken-burns','drift-left','drift-right','zoom-out','iris-out','wipe-out','blur-out','bounce-out'];
export const MOTIONS=['fade-in','fade-up','fade-down','slide-left-in','slide-right-in','scale-in','pop-in','rotate-in','mask-up','mask-left','typewriter','word-stagger','line-stagger','blur-in','tracking-reveal','pulse','shimmer','float','fade-out','slide-out'];
export const IMAGE_MOTIONS=['fly-from-left','fly-from-right','fly-from-top','fly-from-bottom','diagonal-rise','diagonal-drop','swing-in','zoom-snap','pan-sweep','rock','fly-to-left','fly-to-right'];
export const ALL_MOTIONS=[...MOTIONS,...EXTRA_MOTIONS,...IMAGE_MOTIONS];
export const BACKGROUND_EFFECTS=['starfield','fire','hearts','confetti','snow','bubbles','gold-dust','fireworks','light-rays','neon-grid'];
export const motionPhase=id=>['fade-out','slide-out','zoom-out','iris-out','wipe-out','blur-out','bounce-out','fly-to-left','fly-to-right'].includes(id)?'exit':['pulse','shimmer','float','swing','shake','breathing','orbit','ken-burns','drift-left','drift-right','pan-sweep','rock'].includes(id)?'emphasis':'enter';
export const EFFECTS=['soft-glow','vignette','film-grain','color-tint','monochrome','grade-basic','soft-focus','light-leak','particles','reflection-sweep'];
export function motionState(clip,frame){const k=frame-clip.startFrame,t={...clip.transform},d=clip.durationFrames;let alpha=1,dx=0,dy=0,scale=1,rot=0,reveal=1,mask=null,blur=0,shine=0,scaleHorizontal=1,characterMode=null,characterProgress=1;
 for(const key of clip.keyframes||[]){const prop=key.property?.replace('transform.','');if(['x','y','width','height','rotation','opacity','scaleX','scaleY'].includes(prop))t[prop]=interpolate(key.points,k,t[prop]);}
 for(const m of clip.motions||[]){const name=String(m.presetId).replace(/^text\./,'').replace(/@1$/,'');const n=Math.max(1,Math.min(d,finite(m.durationFrames,18)));const exit=m.phase==='exit'||name.endsWith('-out');const p=n===1?(exit?(k===d-1?0:1):1):ease(exit?(d-1-k)/(n-1):k/(n-1));const a=1-p,dist=clamp(finite(m.params?.distance,IMAGE_MOTIONS.includes(name)?1200:70),0,4000);switch(name){case'fade-in':case'fade-out':alpha*=p;break;case'fade-up':dy+=dist*a;alpha*=p;break;case'fade-down':dy-=dist*a;alpha*=p;break;case'slide-left-in':dx+=dist*a;alpha*=p;break;case'slide-right-in':dx-=dist*a;alpha*=p;break;case'slide-out':dx+=dist*a;alpha*=p;break;case'scale-in':scale*=.8+.2*p;alpha*=p;break;case'pop-in':scale*=.8+.2*p+.12*Math.sin(p*Math.PI);alpha*=p;break;case'rotate-in':rot+=12*a;alpha*=p;break;case'mask-up':case'mask-left':mask=name;reveal*=p;break;case'typewriter':case'word-stagger':case'line-stagger':case'tracking-reveal':if(clip.type==='text'){characterMode=name;characterProgress=p;}else{mask='mask-left';reveal*=p;}break;case'blur-in':blur+=12*a;alpha*=p;break;case'pulse':scale*=1+.06*Math.sin(k/30*Math.PI*2);break;case'shimmer':shine=(k%90)/90;break;case'float':dy+=12*Math.sin(k/30*Math.PI);break;case'bounce-in':scale*=.65+.35*p+.18*Math.sin(p*Math.PI*3)*(1-p);alpha*=p;break;case'spring-in':scale*=1-(1-p)*Math.cos(p*Math.PI*3);scale=Math.max(.05,scale);alpha*=p;break;case'flip-in':scaleHorizontal*=.02+.98*p;alpha*=p;break;case'zoom-out-in':scale*=1+.5*a;alpha*=p;break;case'spin-in':rot+=180*a;alpha*=p;break;case'wipe-right':mask='mask-right';reveal*=p;break;case'wipe-down':mask='mask-down';reveal*=p;break;case'iris-in':case'iris-out':mask='iris';reveal*=p;break;case'swing':rot+=5*Math.sin(k/30*Math.PI*2);break;case'shake':dx+=8*Math.sin(k/30*Math.PI*6);break;case'breathing':scale*=1+.045*Math.sin(k/30*Math.PI);break;case'orbit':dx+=18*Math.sin(k/30*Math.PI);dy+=18*(Math.cos(k/30*Math.PI)-1);break;case'ken-burns':scale*=1+.15*k/Math.max(1,d-1);break;case'drift-left':dx-=dist*k/Math.max(1,d-1);break;case'drift-right':dx+=dist*k/Math.max(1,d-1);break;case'zoom-out':scale*=1+.3*a;alpha*=p;break;case'wipe-out':mask='mask-right';reveal*=p;break;case'blur-out':blur+=18*a;alpha*=p;break;case'bounce-out':scale*=.7+.3*p+.12*Math.sin(p*Math.PI);alpha*=p;break;
 case'fly-from-left':dx-=dist*a;break;case'fly-from-right':dx+=dist*a;break;case'fly-from-top':dy-=dist*a;break;case'fly-from-bottom':dy+=dist*a;break;
 case'diagonal-rise':dx-=dist*a;dy+=dist*a;alpha*=p;break;case'diagonal-drop':dx+=dist*a;dy-=dist*a;alpha*=p;break;
 case'swing-in':dx-=dist*a;rot+=-28*a+8*Math.sin(p*Math.PI*2)*a;break;
 case'zoom-snap':scale*=.25+.75*p+.12*Math.sin(p*Math.PI);alpha*=p;break;
 case'pan-sweep':dx+=dist*.12*Math.sin(k/30*Math.PI*.5);break;case'rock':rot+=8*Math.sin(k/30*Math.PI*2);break;
 case'fly-to-left':dx-=dist*a;break;case'fly-to-right':dx+=dist*a;break;}}
 return {...t,x:finite(t.x)+dx,y:finite(t.y)+dy,rotation:finite(t.rotation)+rot,scaleX:clamp(finite(t.scaleX,1),.01,10)*scale*scaleHorizontal,scaleY:clamp(finite(t.scaleY,1),.01,10)*scale,opacity:clamp(finite(t.opacity,1)*alpha),reveal,mask,blur,shine,characterMode,characterProgress};}
export function activeClips(c,frame){return c.tracks.filter(t=>t.kind==='visual'&&!t.hidden).flatMap(t=>t.clips.filter(x=>frame>=x.startFrame&&frame<x.startFrame+x.durationFrames));}
const color=(v,f='#ffffff')=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
function fitImage(ctx,img,w,h,fit,style={}){const iw=img.videoWidth||img.naturalWidth||img.width,ih=img.videoHeight||img.naturalHeight||img.height;if(!iw||!ih)return;const l=clamp(finite(style.cropLeft),0,.45),r=clamp(finite(style.cropRight),0,.45),t=clamp(finite(style.cropTop),0,.45),b=clamp(finite(style.cropBottom),0,.45),sw=iw*(1-l-r),sh=ih*(1-t-b);const s=fit==='cover'?Math.max(w/sw,h/sh):Math.min(w/sw,h/sh);ctx.save();ctx.translate(style.flipX?w:0,style.flipY?h:0);ctx.scale(style.flipX?-1:1,style.flipY?-1:1);if(fit==='stretch')ctx.drawImage(img,iw*l,ih*t,sw,sh,0,0,w,h);else ctx.drawImage(img,iw*l,ih*t,sw,sh,(w-sw*s)/2,(h-sh*s)/2,sw*s,sh*s);ctx.restore();}
function wrap(ctx,text,width){const lines=[];for(const paragraph of String(text).split('\n')){let line='';for(const word of paragraph.split(/\s+/)){const s=line?line+' '+word:word;if(line&&ctx.measureText(s).width>width){lines.push(line);line=word;}else line=s;}lines.push(line);}return lines;}
const effectNames=c=>(c.effects||[]).slice(0,5).map(e=>String(e.presetId).replace(/^effect\./,'').replace(/@1$/,''));
// Transition IDs are versioned in persisted compositions. All masks operate in output space.
export const TRANSITIONS=['cross-dissolve','dip-black','dip-white','slide-left','slide-right','slide-up','slide-down','push-zoom','zoom-out','wipe-horizontal','wipe-vertical','wipe-diagonal','circle-reveal','iris-close-open','split-vertical','split-horizontal','blur-dissolve','whip-pan','light-sweep','shutter-bars'];
const transitionName=t=>String(t.presetId).replace(/^transition\./,'').replace(/@1$/,'');
export const transitionProgress=(t,from,frame)=>ease((frame-(from.startFrame+from.durationFrames-t.durationFrames))/Math.max(1,t.durationFrames-1),t.params?.ease||'easeInOutCubic');
// This validator is mirrored by the server. It also prevents editing commands from creating
// hidden overlaps or leaving a dangling transition. Each linked pair has exactly one overlap.
export function validateTimeline(c){
 if(c.tracks.length>20||(c.transitions||[]).length>60||c.tracks.reduce((sum,t)=>sum+t.clips.length,0)>80||c.tracks.some(t=>t.clips.length>30))throw Error('Composition exceeds track or clip limits');
 const ids=new Set(),tracks=new Map(),pairs=new Map();
 for(const t of c.tracks){if(ids.has(t.id))throw Error('Duplicate track ID');ids.add(t.id);tracks.set(t.id,t);for(const x of t.clips){if(ids.has(x.id))throw Error('Duplicate clip ID');ids.add(x.id);if(!Number.isInteger(x.startFrame)||!Number.isInteger(x.durationFrames)||x.startFrame<0||x.durationFrames<1||x.startFrame+x.durationFrames>c.durationFrames)throw Error('Clip outside composition');const props=new Set(),ranges={x:[-10000,10000],y:[-10000,10000],width:[1,5000],height:[1,5000],rotation:[-3600,3600],opacity:[0,1],scaleX:[.01,10],scaleY:[.01,10]};for(const k of x.keyframes||[]){const p=k.property?.replace(/^transform\./,'');if(!Object.hasOwn(ranges,p)||props.has(p)||!Array.isArray(k.points)||!k.points.length||k.points.length>120)throw Error('Invalid keyframe property');props.add(p);let last=-1;for(const q of k.points){if(!Number.isInteger(q.frame)||q.frame<=last||q.frame>=x.durationFrames||!Number.isFinite(q.value)||q.value<ranges[p][0]||q.value>ranges[p][1])throw Error('Invalid keyframe time or value');last=q.frame;}}}}
 for(const tr of c.transitions||[]){if(ids.has(tr.id))throw Error('Duplicate transition ID');ids.add(tr.id);const t=tracks.get(tr.trackId),a=t?.clips.find(x=>x.id===tr.fromClipId),b=t?.clips.find(x=>x.id===tr.toClipId);if(!t||t.kind!=='visual'||!a||!b||a===b||!TRANSITIONS.includes(transitionName(tr))||tr.presetId!=='transition.'+transitionName(tr)+'@1')throw Error('Invalid transition endpoints or preset');const n=tr.durationFrames;if(!Number.isInteger(n)||n<2||n>60||n>=a.durationFrames||n>=b.durationFrames||b.startFrame!==a.startFrame+a.durationFrames-n)throw Error('Invalid transition overlap');const k=a.id+'>'+b.id;if(pairs.has(k))throw Error('Duplicate transition');pairs.set(k,tr);}
 for(const t of c.tracks){const ordered=[...t.clips].sort((a,b)=>a.startFrame-b.startFrame);for(let i=0;i<ordered.length;i++){const a=ordered[i];for(let j=i+1;j<ordered.length;j++){const b=ordered[j];if(b.startFrame>=a.startFrame+a.durationFrames)break;const k=a.id+'>'+b.id;if(j!==i+1||!pairs.has(k))throw Error('Unlinked or three-way clip overlap');pairs.delete(k);}}}
 if(pairs.size)throw Error('Transition endpoints are not adjacent');return true;
}
// Reposition a right-hand clip into the outgoing clip's lane. Never shift unrelated tracks.
export function linkTransition(c,fromId,toId,preset,n,id){
 const aTrack=c.tracks.find(t=>t.clips.some(x=>x.id===fromId)),bTrack=c.tracks.find(t=>t.clips.some(x=>x.id===toId));const a=aTrack?.clips.find(x=>x.id===fromId),b=bTrack?.clips.find(x=>x.id===toId);
 if(!a||!b||a===b||aTrack.kind!=='visual'||bTrack.kind!=='visual'||aTrack.locked||bTrack.locked)throw Error('Choose two unlocked visual clips');
 if((c.transitions||[]).some(t=>[t.fromClipId,t.toClipId].some(x=>x===fromId||x===toId)))throw Error('Remove existing linked transitions first');
 if(aTrack!==bTrack&&bTrack.clips.length!==1)throw Error('Incoming clip must be on its own track, or adjacent on the same track');
 if(aTrack===bTrack&&b.startFrame!==a.startFrame+a.durationFrames)throw Error('Same-track clips must touch before linking');
 if(!Number.isInteger(n)||n<2||n>60||n>=a.durationFrames||n>=b.durationFrames)throw Error('Transition needs 2–60 frames and must be shorter than both clips');
 b.startFrame=a.startFrame+a.durationFrames-n;if(aTrack!==bTrack){aTrack.clips.push(b);c.tracks=c.tracks.filter(t=>t!==bTrack);}
 c.transitions=[...(c.transitions||[]),{id,trackId:aTrack.id,fromClipId:a.id,toClipId:b.id,presetId:'transition.'+preset+'@1',durationFrames:n,params:{}}];validateTimeline(c);return c;
}
export function unlinkTransition(c,id){const tr=(c.transitions||[]).find(t=>t.id===id);if(!tr)return c;const track=c.tracks.find(t=>t.id===tr.trackId),a=track?.clips.find(x=>x.id===tr.fromClipId);if(!a)throw Error('Missing outgoing clip');a.durationFrames-=tr.durationFrames;c.transitions=c.transitions.filter(t=>t.id!==id);validateTimeline(c);return c;}
const scratchByContext=new WeakMap();
function scratch(ctx,w,h){let arr=scratchByContext.get(ctx);if(!arr){arr=Array.from({length:5},()=>document.createElement('canvas'));scratchByContext.set(ctx,arr);}for(const a of arr){if(a.width!==w)a.width=w;if(a.height!==h)a.height=h;const x=a.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.filter='none';x.clearRect(0,0,w,h);}return arr;}
function compositeTransition(ctx,c,tr,a,b,frame,assets){const W=c.canvas.width,H=c.canvas.height,p=transitionProgress(tr,a,frame),name=transitionName(tr),opts=tr.params||{};if(p===0){drawClip(ctx,c,a,frame,assets);return;}if(p===1){drawClip(ctx,c,b,frame,assets);return;}
 const [outgoing,incoming,mix,mask,temp]=scratch(ctx,W,H),m=mix.getContext('2d'),k=mask.getContext('2d'),q=temp.getContext('2d');drawClip(outgoing.getContext('2d'),c,a,frame,assets);drawClip(incoming.getContext('2d'),c,b,frame,assets);
 function blend(x=p,blur=0){m.globalCompositeOperation='lighter';m.filter=blur?`blur(${blur}px)`:'none';m.globalAlpha=1-x;m.drawImage(outgoing,0,0);m.globalAlpha=x;m.drawImage(incoming,0,0);m.globalAlpha=1;m.globalCompositeOperation='source-over';m.filter='none';}
 function scaled(img,s,alpha){m.globalCompositeOperation='lighter';m.globalAlpha=alpha;m.drawImage(img,(1-s)*W/2,(1-s)*H/2,W*s,H*s);m.globalAlpha=1;m.globalCompositeOperation='source-over';}
 function masked(){m.drawImage(outgoing,0,0);m.globalCompositeOperation='destination-out';m.drawImage(mask,0,0);m.globalCompositeOperation='source-over';q.drawImage(incoming,0,0);q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);q.globalCompositeOperation='source-over';m.globalCompositeOperation='lighter';m.drawImage(temp,0,0);m.globalCompositeOperation='source-over';}
 k.fillStyle='#ffffff';const reverse=opts.direction==='reverse';const cx=clamp(finite(opts.centerX,.5))*W,cy=clamp(finite(opts.centerY,.5))*H,rad=Math.max(Math.hypot(cx,cy),Math.hypot(W-cx,cy),Math.hypot(cx,H-cy),Math.hypot(W-cx,H-cy));
 switch(name){
 case'dip-black':case'dip-white':{const mid=clamp(finite(opts.midpoint,.5),.1,.9),s=p<mid?p/mid:(p-mid)/(1-mid);m.fillStyle=name==='dip-black'?'#000000':'#ffffff';m.globalAlpha=p<mid?s:1-s;m.fillRect(0,0,W,H);m.globalCompositeOperation='lighter';m.globalAlpha=p<mid?1-s:s;m.drawImage(p<mid?outgoing:incoming,0,0);m.globalAlpha=1;break;}
 case'slide-left':case'slide-right':case'slide-up':case'slide-down':case'whip-pan':{const horizontal=name!=='slide-up'&&name!=='slide-down'&&opts.direction!=='up'&&opts.direction!=='down',dir=name==='slide-right'||name==='slide-down'||opts.direction==='right'||opts.direction==='down'?1:-1,dist=clamp(finite(opts.distance,1),.25,1);const dx=horizontal?dir*W*dist:0,dy=horizontal?0:dir*H*dist;m.filter=name==='whip-pan'?`blur(${12*Math.sin(Math.PI*p)}px)`:'none';m.drawImage(outgoing,p*dx,p*dy);m.drawImage(incoming,(p-1)*dx,(p-1)*dy);break;}
 case'push-zoom':{const s=clamp(finite(opts.scale,1.25),1,1.5);scaled(outgoing,1+(s-1)*p,1-p);scaled(incoming,1-(1-1/s)*(1-p),p);break;}
 case'zoom-out':{const s=clamp(finite(opts.scale,1.25),1,1.5);scaled(outgoing,1-(1-1/s)*p,1-p);scaled(incoming,1+(s-1)*(1-p),p);break;}
 case'wipe-horizontal':k.fillRect(reverse?W*(1-p):0,0,W*p,H);masked();break;
 case'wipe-vertical':k.fillRect(0,reverse?H*(1-p):0,W,H*p);masked();break;
 case'wipe-diagonal':{k.save();k.translate(W/2,H/2);k.rotate(clamp(finite(opts.angle,45),-180,180)*Math.PI/180);const d=Math.hypot(W,H);k.fillRect(-d/2,-d/2,d*p,d);k.restore();masked();break;}
 case'circle-reveal':k.beginPath();k.arc(cx,cy,rad*p,0,Math.PI*2);k.fill();masked();break;
 case'iris-close-open':{const closing=p<.5,r=rad*(closing?1-p*2:(p-.5)*2);m.fillStyle=color(opts.color,'#000000');m.fillRect(0,0,W,H);m.save();m.beginPath();m.arc(cx,cy,r,0,Math.PI*2);m.clip();m.clearRect(0,0,W,H);m.drawImage(closing?outgoing:incoming,0,0);m.restore();break;}
 case'split-vertical':{if(reverse){k.fillRect(0,0,W*p/2,H);k.fillRect(W*(1-p/2),0,W*p/2,H);}else k.fillRect(W*(1-p)/2,0,W*p,H);masked();break;}
 case'split-horizontal':{if(reverse){k.fillRect(0,0,W,H*p/2);k.fillRect(0,H*(1-p/2),W,H*p/2);}else k.fillRect(0,H*(1-p)/2,W,H*p);masked();break;}
 case'blur-dissolve':blend(p,clamp(finite(opts.radius,18),0,24)*Math.sin(Math.PI*p));break;
 case'light-sweep':{blend();const x=W*(p*1.5-.25),g=m.createLinearGradient(x-W*.18,0,x+W*.18,H);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,color(opts.color,'#ffe5ac'));g.addColorStop(1,'#ffffff00');m.fillStyle=g;m.globalAlpha=clamp(finite(opts.intensity,.2),0,.4)*Math.sin(Math.PI*p);m.fillRect(0,0,W,H);break;}
 case'shutter-bars':{const n=Math.round(clamp(finite(opts.bars,6),2,12)),vertical=opts.direction==='vertical';for(let i=0;i<n;i++){const u=clamp((p-i*.35/(n-1))/.65);if(vertical)k.fillRect(i*W/n,0,W/n+.5,H*u);else k.fillRect(0,i*H/n,W*u,H/n+.5);}masked();break;}
 default:blend();}
 m.globalAlpha=1;m.globalCompositeOperation='source-over';m.filter='none';ctx.drawImage(mix,0,0,W,H);
}


// Built-in, original vector product artwork. No remote media or third-party logos.
// Normalized coordinates keep these editable shape layers deterministic at every ratio.
export const ARTWORKS=['perfume','phone','dish','bag','house','skincare','jewelry','shoe','landscape','gift','coffee','headphones','ticket','rings','car','book','burger','it-code','it-web','it-mobile','it-cloud','it-security','it-data','it-devops','it-enterprise','it-support','it-test','it-network','it-design'];
export const BACKDROPS=['studio','architectural','editorial','horizon','kinetic','paper'];
function artGradient(ctx,x,y,x2,y2,stops){const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));return g;}
function artRect(ctx,x,y,w,h,r,fill,stroke=null,line=2){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}}
function artEllipse(ctx,x,y,rx,ry,fill,stroke=null,line=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}}
function artPath(ctx,points,fill,stroke=null,line=2){ctx.beginPath();for(const [i,p] of points.entries()){if(i===0)ctx.moveTo(...p);else if(p.length===2)ctx.lineTo(...p);else if(p.length===4)ctx.quadraticCurveTo(...p);else ctx.bezierCurveTo(...p);}ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}}
function artText(ctx,text,x,y,size,fill,weight='600',family='Arial'){ctx.font=weight+' '+size+'px '+family;ctx.fillStyle=fill;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);}
function artRing(ctx,x,y,r,stroke,width){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
function drawBackdrop(ctx,w,h,s,frame){
 const base=color(s.fill,'#101218'),accent=color(s.endFill,'#b79960'),theme=s.backdrop,phase=(frame%360)/360;
 ctx.fillStyle=artGradient(ctx,0,0,w,h,[base,base,'#08090e']);ctx.fillRect(0,0,w,h);
 const g=ctx.createRadialGradient(w*(.56+.06*Math.sin(phase*Math.PI*2)),h*.38,0,w*.5,h*.42,Math.max(w,h)*.72);g.addColorStop(0,accent+'70');g.addColorStop(.55,accent+'16');g.addColorStop(1,base+'00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.scale(w/1000,h/1000);
 if(theme==='architectural'){for(let i=0;i<4;i++){ctx.strokeStyle=accent+(i===0?'65':'25');ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(100+i*60,800);ctx.lineTo(100+i*60,330);ctx.quadraticCurveTo(500,20+i*60,900-i*60,330);ctx.lineTo(900-i*60,800);ctx.stroke();}ctx.fillStyle=accent+'12';ctx.fillRect(0,760,1000,240);}
 else if(theme==='editorial'||theme==='paper'){ctx.fillStyle=accent+'10';ctx.fillRect(35,35,930,930);ctx.strokeStyle=accent+'55';ctx.lineWidth=1.2;ctx.strokeRect(36,36,928,928);ctx.fillStyle=accent+'18';ctx.fillRect(0,0,180,1000);}
 else if(theme==='kinetic'){for(let i=0;i<8;i++){ctx.fillStyle=accent+(i%2?'12':'24');artPath(ctx,[[i*180-500,1000],[i*180-300,1000],[i*180+400,0],[i*180+200,0]],ctx.fillStyle);}ctx.strokeStyle=accent+'30';ctx.lineWidth=2;ctx.strokeRect(32,32,936,936);}
 else if(theme==='horizon'){artPath(ctx,[[0,680],[250,370],[510,670],[690,440],[1000,700],[1000,1000],[0,1000]],accent+'19');artPath(ctx,[[0,840],[350,580],[680,790],[1000,540],[1000,1000],[0,1000]],base+'dd');}
 else{artEllipse(ctx,500,745,365,70,accent+'20');ctx.strokeStyle=accent+'35';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(500,745,365,70,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<3;i++){ctx.strokeStyle=accent+'18';ctx.beginPath();ctx.arc(500,400,180+i*90,0,Math.PI*2);ctx.stroke();}}
 ctx.restore();
}

export const IT_ARTWORKS=["it-code","it-web","it-mobile","it-cloud","it-security","it-data","it-devops","it-enterprise","it-support","it-test","it-network","it-design"];
function drawITArtwork(ctx,w,h,s,frame){
 const k=Math.min(w,h)/1000,accent=color(s.fill,'#65d5fc'),bg=color(s.endFill,'#15223a'),ink='#ecf5ff',muted='#8cacc6',kind=s.artwork;
 ctx.save();ctx.translate((w-k*1000)/2,(h-k*1000)/2);ctx.scale(k,k);
 const rr=(x,y,w,h,r,f,st=null,l=2)=>artRect(ctx,x,y,w,h,r,f,st,l);
 const el=(x,y,r,f,st=null,l=2)=>artEllipse(ctx,x,y,r,r,f,st,l);
 const txt=(v,x,y,z,f=ink,weight='600',family='Arial')=>artText(ctx,v,x,y,z,f,weight,family);
 const line=(pts,col=accent,width=5)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=col;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();};
 const panel=(x,y,w,h,title)=>{rr(x+13,y+18,w,h,24,'#080c1966');rr(x,y,w,h,24,artGradient(ctx,x,y,x+w,y+h,[bg,'#111c30']),accent+'a0',3);rr(x+1,y+1,w-2,54,22,'#ffffff16');[0,1,2].forEach(i=>el(x+27+i*24,y+26,5,i===0?accent:muted));txt(title,x+w/2,y+28,19,ink,'600');};
 const bars=(x,y,ww,hh)=>{for(let i=0;i<6;i++){const bh=hh*[.28,.48,.38,.74,.62,.91][i];rr(x+i*ww/6,y+hh-bh,ww/9,bh,5,i===5?accent:accent+'70');}};
 const spark=(x,y,r)=>{el(x,y,r,accent+'15',accent+'80',3);el(x,y,r*.19,accent);};
 const glow=ctx.createRadialGradient(500,510,40,500,510,460);glow.addColorStop(0,accent+'20');glow.addColorStop(1,accent+'00');ctx.fillStyle=glow;ctx.fillRect(0,0,1000,1000);
 if(kind==='it-code'||kind==='it-web'||kind==='it-data'||kind==='it-test'||kind==='it-design'||kind==='it-enterprise'){
  panel(70,180,860,565,({ 'it-code':'DEVELOPMENT WORKSPACE','it-web':'WEB EXPERIENCE','it-data':'ANALYTICS WORKSPACE','it-test':'QUALITY WORKSPACE','it-design':'DESIGN SYSTEM','it-enterprise':'BUSINESS WORKSPACE'})[kind]);
  rr(95,258,175,455,12,'#ffffff0d');for(let i=0;i<5;i++){el(119,293+i*61,6,i===0?accent:muted);rr(137,288+i*61,100-i%2*18,10,4,muted+'90');}
  if(kind==='it-code'){for(let i=0;i<8;i++){const x=306+(i%3)*30;rr(x,285+i*42,60+(i*73%280),12,5,i%3===0?accent:i%3===1?'#bd9aff':'#83d9bd');}rr(650,595,235,80,12,'#103c36',accent+'70');txt('BUILD READY',767,635,25,'#a8f5cf');}
  else if(kind==='it-web'){rr(296,266,602,202,15,artGradient(ctx,296,266,898,468,[accent+'a0','#253352']));rr(322,301,245,18,8,ink);rr(322,342,180,12,5,ink+'a0');rr(322,384,132,34,12,bg);for(let i=0;i<3;i++){rr(296+i*204,492,190,195,15,'#ffffff12');rr(315+i*204,514,152,79,10,accent+'50');rr(315+i*204,617,112,11,4,muted);}}
  else if(kind==='it-data'){rr(292,265,607,240,14,'#ffffff0d');bars(325,295,535,168);line([[320,420],[410,376],[500,390],[590,324],[680,342],[780,298]],ink,4);for(let i=0;i<3;i++){rr(292+i*204,532,190,151,14,'#ffffff12');txt(['DATA','INSIGHT','ACTION'][i],386+i*204,568,20,muted);el(386+i*204,626,24,accent+'33',accent,4);}}
  else if(kind==='it-test'){for(let i=0;i<5;i++){rr(292,267+i*82,607,65,12,'#ffffff0d');el(326,299+i*82,15,'#164c40','#8be5b7',2);line([[319,299+i*82],[325,306+i*82],[334,291+i*82]],'#8be5b7',4);txt(['Unit checks','API checks','UI journeys','Regression suite','Release review'][i],540,299+i*82,25);rr(760,292+i*82,106,12,5,accent+'90');}}
  else if(kind==='it-design'){for(let i=0;i<3;i++){rr(292+i*204,270,185,100,12,[accent,'#b8a8fb','#81d6c3'][i]);rr(292+i*204,394,185,290,14,'#ffffff11');rr(310+i*204,414,149,66,12,accent+'60');rr(310+i*204,502,112,13,5,ink);rr(310+i*204,533,143,9,4,muted);rr(310+i*204,570,128,32,10,accent+'66');}}
  else {for(let i=0;i<4;i++){const x=296+i%2*301,y=270+Math.floor(i/2)*210;rr(x,y,282,184,15,'#ffffff13');txt(['OPERATIONS','CUSTOMERS','WORKFLOW','REPORTING'][i],x+141,y+34,21,muted);bars(x+30,y+65,222,92);}}
  rr(370,757,260,35,11,'#45607a');rr(260,792,480,18,8,'#66829a'); 
 }else if(kind==='it-mobile'){
  [0,1].forEach(i=>{const x=175+i*345,y=130+i*55;rr(x+13,y+18,300,660,44,'#080b1666');rr(x,y,300,660,44,'#111a28',accent,4);rr(x+16,y+24,268,612,33,artGradient(ctx,x,y,x+300,y+660,['#22334c',bg]));rr(x+98,y+36,104,14,7,'#080c15');rr(x+38,y+86,224,130,16,accent+'80');txt(i?'WORKFLOW':'MOBILE APP',x+150,y+151,23);for(let j=0;j<3;j++){rr(x+38,y+250+j*95,224,72,12,'#ffffff15');el(x+70,y+286+j*95,15,accent+'90');rr(x+100,y+277+j*95,120,13,5,muted);}});
 }else if(kind==='it-cloud'||kind==='it-security'||kind==='it-network'||kind==='it-devops'||kind==='it-support'){
  const nodes=[[190,250],[810,250],[155,650],[845,650],[500,815]];
  nodes.forEach(([x,y],i)=>{line([[500,475],[x,y]],accent+'65',4);const p=(frame/70+i*.17)%1;el(500+(x-500)*p,475+(y-475)*p,8,accent);rr(x-65,y-42,130,84,17,'#13263c',accent+'90',3);txt((kind==='it-devops'?['BUILD','TEST','CODE','SHIP','MONITOR']:kind==='it-support'?['HELP','DESK','CARE','OPS','TEAM']:['APP','API','DATA','EDGE','SYNC'])[i],x,y,18,ink);});
  el(500,475,235,'#101d30',accent+'80',4);el(500,475,212,accent+'12',accent+'35',2);
  if(kind==='it-cloud'){ctx.beginPath();ctx.moveTo(365,555);ctx.bezierCurveTo(275,555,288,425,365,411);ctx.bezierCurveTo(385,302,543,296,581,400);ctx.bezierCurveTo(710,370,735,555,626,555);ctx.closePath();ctx.fillStyle=artGradient(ctx,300,350,700,560,[accent,accent+'60']);ctx.fill();line([[500,439],[500,530],[461,490],[500,530],[539,490]],ink,9);}
  else if(kind==='it-security'){artPath(ctx,[[500,290],[646,350],[638,505],[585,586,500,630,415,586],[362,505],[354,350]],artGradient(ctx,350,300,650,630,[accent+'cc','#193c61']),ink,4);rr(443,444,114,99,13,'#152e49',ink,3);ctx.strokeStyle=ink;ctx.lineWidth=12;ctx.beginPath();ctx.arc(500,443,41,Math.PI,0);ctx.stroke();el(500,480,11,ink);rr(496,480,8,27,3,ink);}
  else if(kind==='it-devops'){ctx.beginPath();ctx.moveTo(500,475);ctx.bezierCurveTo(310,240,230,630,415,565);ctx.bezierCurveTo(600,475,600,295,710,390);ctx.bezierCurveTo(840,555,660,690,500,475);ctx.strokeStyle=accent;ctx.lineWidth=23;ctx.lineCap='round';ctx.stroke();txt('CI / CD',500,665,26);}
  else if(kind==='it-support'){ctx.strokeStyle=accent;ctx.lineWidth=22;ctx.beginPath();ctx.arc(500,465,140,Math.PI,0);ctx.stroke();rr(336,460,66,120,22,accent);rr(598,460,66,120,22,accent);line([[635,575],[635,618],[532,618]],ink,9);el(521,618,12,ink);}
  else{[[500,340],[380,500],[620,500],[500,610]].forEach(([x,y])=>{line([[500,475],[x,y]],accent,7);spark(x,y,42);});spark(500,475,57);}
 }
 ctx.restore();
}

function drawArtwork(ctx,w,h,s,frame=0){if(IT_ARTWORKS.includes(s.artwork)){drawITArtwork(ctx,w,h,s,frame);return;}
 const kind=s.artwork,accent=color(s.fill,'#c9a56d'),dark=color(s.endFill,'#161923'),light='#f4eee4',k=Math.min(w,h)/1000;
 ctx.save();ctx.translate((w-k*1000)/2,(h-k*1000)/2);ctx.scale(k,k);
 const grad=(x,y,x2,y2,...stops)=>artGradient(ctx,x,y,x2,y2,stops);
 const rr=(x,y,w,h,r,f,st=null,l=2)=>artRect(ctx,x,y,w,h,r,f,st,l);
 const el=(x,y,rx,ry,f,st=null,l=2)=>artEllipse(ctx,x,y,rx,ry,f,st,l);
 const p=(pts,f,st=null,l=2)=>artPath(ctx,pts,f,st,l);
 const txt=(v,x,y,z,f=light,weight='600',family='Arial')=>artText(ctx,v,x,y,z,f,weight,family);
 const shadow=ctx.createRadialGradient(500,865,10,500,865,420);shadow.addColorStop(0,'#00000080');shadow.addColorStop(1,'#00000000');el(500,865,420,84,shadow);
 const metal=grad(200,0,800,0,dark,accent,light,accent,dark);
 if(kind==='perfume'||kind==='skincare'){
   const skin=kind==='skincare';
   rr(403,115,194,150,18,grad(403,0,597,0,'#33271d',accent,'#e9dbc1','#6c5134'));
   for(let i=0;i<8;i++)rr(417+i*22,125,5,123,2,'#ffffff26');
   rr(425,245,150,54,10,metal);
   rr(240,282,520,500,skin?80:38,grad(240,270,760,740,'#ffffffaa',accent,dark,accent),light+'77',4);
   rr(263,304,474,454,skin?67:26,grad(263,0,737,0,dark+'ee',accent+'b0',dark+'e8'));
   rr(302,403,396,240,6,skin?'#f5e9dd':'#151412',accent,3);
   txt(skin?'R I T U A L':'N O I R',500,478,60,skin?'#382e2e':accent,'500','Georgia');
   txt(skin?'DAILY ESSENCE':'EAU DE PARFUM',500,557,22,skin?'#67544f':'#e4d8c5','500');rr(335,595,330,2,0,accent+'99');
   rr(278,326,13,405,6,'#ffffff50');rr(703,344,6,372,3,'#ffffff42');
 }else if(kind==='phone'){
   ctx.save();ctx.translate(500,495);ctx.rotate(-.16);ctx.translate(-500,-495);
   rr(285,75,430,820,67,metal,'#ffffff99',3);rr(302,92,396,786,56,'#080a0d');
   rr(315,107,370,756,47,grad(315,107,685,863,'#172238',accent,'#0c182d'));
   el(570,380,180,235,grad(380,150,700,560,accent,'#ffffff44','#121a38'));el(385,610,125,180,'#11172d88');
   rr(421,132,158,38,19,'#080a0d');rr(460,831,80,5,3,'#ffffffbb');txt('01',500,475,160,'#ffffffc0','300');
   ctx.restore();
 }else if(kind==='headphones'){
   ctx.lineCap='round';ctx.lineWidth=70;ctx.strokeStyle=metal;ctx.beginPath();ctx.arc(500,450,295,Math.PI,0);ctx.stroke();
   ctx.lineWidth=32;ctx.strokeStyle='#22252c';ctx.beginPath();ctx.arc(500,450,256,Math.PI,0);ctx.stroke();
   for(const x of [178,650]){rr(x,420,174,305,76,metal);rr(x+23,441,128,263,58,grad(x,420,x+174,720,'#363a43','#111318'));rr(x+42,463,90,219,45,'#090b10');}
 }else if(kind==='bag'){
   ctx.lineWidth=37;ctx.strokeStyle=metal;ctx.beginPath();ctx.arc(500,375,166,Math.PI,0);ctx.stroke();
   p([[245,350],[755,350],[825,794],[770,840],[230,840],[175,794]],grad(180,350,820,830,dark,accent,dark),accent,3);
   p([[245,350],[755,350],[697,580],[303,580]],grad(250,350,700,600,accent,dark));rr(435,520,130,80,12,metal);rr(459,541,82,38,8,dark);
   for(let i=0;i<12;i++)rr(265+i*43,809,24,3,1,accent+'99');txt('A T E L I E R',500,700,28,light,'500','Georgia');
 }else if(kind==='jewelry'||kind==='rings'){
   const band=grad(200,200,800,800,'#70481e','#fff0bb',accent,'#96632d','#fff4d0');
   artRing(ctx,kind==='rings'?405:500,560,kind==='rings'?210:255,band,kind==='rings'?55:62);
   if(kind==='rings')artRing(ctx,610,500,210,band,52);
   const cx=kind==='rings'?605:500;
   p([[cx-135,287],[cx-72,201],[cx+72,201],[cx+135,287],[cx,450]],grad(cx-135,200,cx+135,450,'#f6ffff','#8cd7e7','#ffffff','#9fb2d0'),light,4);
   p([[cx-135,287],[cx,450],[cx-48,287],[cx-72,201]],'#ffffff77');p([[cx+135,287],[cx,450],[cx+48,287],[cx+72,201]],'#5b9abb77');
   p([[cx-135,287],[cx+135,287],[cx+72,201],[cx-72,201]],'#ffffff44');rr(cx-3,115,6,72,2,'#ffffffb0');rr(cx-39,148,78,6,2,'#ffffffb0');
 }else if(kind==='shoe'){
   p([[137,676],[215,578],[318,535],[367,348],[445,307],[506,385],[556,486],[703,554],[832,599],[890,704],[859,785],[146,785]],grad(180,320,830,780,dark,accent,'#f0f3e7',dark),light+'88',3);
   p([[137,676],[343,705],[580,683],[861,651],[890,704],[859,785],[146,785]],grad(120,690,850,790,'#f9f9f3','#c7c8c5','#727979'));
   rr(151,758,702,37,17,'#22262a');p([[310,537],[522,479],[673,574],[514,589],[423,646]],dark+'bb');
   for(let i=0;i<5;i++){ctx.strokeStyle=light;ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(371+i*30,429+i*26);ctx.lineTo(490+i*26,418+i*26);ctx.stroke();}
 }else if(kind==='coffee'){
   el(500,760,365,95,grad(150,700,850,840,'#fff0d8','#ac856d','#563a31'));el(500,740,265,48,'#44302888');
   ctx.lineWidth=55;ctx.strokeStyle=metal;ctx.beginPath();ctx.ellipse(744,494,111,124,0,0,Math.PI*2);ctx.stroke();
   p([[240,330],[760,330],[731,662],[655,735,500,754,345,735],[269,662]],grad(240,330,760,720,'#f9e8d1',accent,'#866454','#ebd1ae'));
   el(500,330,260,78,light);el(500,335,232,61,grad(260,280,740,390,'#543124','#b47744','#3c2015'));el(500,333,112,31,'#f4d1a088');txt('B R E W',500,544,46,dark,'500','Georgia');
   ctx.lineWidth=9;ctx.strokeStyle='#ffffff60';for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(430+i*73,220);ctx.bezierCurveTo(385+i*73,162,490+i*73,132,445+i*73,72);ctx.stroke();}
 }else if(kind==='dish'||kind==='burger'){
   el(500,550,410,350,grad(90,180,900,900,'#f8e5cb','#d6bda1','#947560'));el(500,550,345,285,'#eee4d5','#bca68c',5);
   if(kind==='burger'){
    p([[212,450],[240,250,500,200,760,250],[788,450]],grad(210,230,790,450,'#ffd994','#d48a38','#8c4b23'));rr(204,446,592,54,22,'#4d922e');rr(219,493,560,83,27,'#67301e');p([[219,565],[405,565],[500,612],[595,565],[779,565],[745,637],[253,637]],'#efb638');rr(220,617,560,73,30,'#b56e3a');for(let i=0;i<19;i++){let x=300+(i*91%400),y=292+(i*53%105);el(x,y,10,4,'#ffedc8');}
   }else{for(let i=0;i<13;i++){const a=i*2.4,r=65+(i*47%170),x=500+Math.cos(a)*r,y=550+Math.sin(a)*r*.75;el(x,y,85,47,i%3===0?'#d36a3b':i%3===1?'#658943':'#e5bc72','#a76e44',2);}for(let i=0;i<20;i++)el(350+(i*89%300),420+(i*67%260),12,6,'#315c36');}
 }else if(kind==='house'){
   p([[115,440],[450,230],[865,410],[865,795],[115,795]],grad(100,250,850,795,'#e7d9c4','#8e928f','#545b60'));
   p([[450,230],[865,410],[865,795],[450,795]],grad(450,230,865,795,'#c8c4b5','#4c5960'));
   p([[115,440],[450,230],[865,410],[730,433],[450,310],[115,493]],'#212e34');
   for(let i=0;i<3;i++)rr(168+i*95,510,75,210,2,grad(150,510,400,720,'#182e3a',accent,'#304e59'),'#eee1c9',3);
   for(let i=0;i<3;i++)rr(482+i*116,464,91,260,2,grad(470,460,830,730,'#294956','#e1bf85','#233b44'),'#d5d7c7',4);
   rr(105,788,773,21,3,'#d4c2ac');rr(50,821,900,15,4,accent+'88');
 }else if(kind==='landscape'){
   rr(70,140,860,690,28,grad(70,140,930,830,'#85bbcf','#e6c3a0','#435963'));el(720,335,100,100,'#fff0cf');
   p([[70,600],[300,285],[520,575],[690,360],[930,610],[930,830],[70,830]],'#425f6d');
   p([[70,708],[330,510],[510,730],[745,490],[930,700],[930,830],[70,830]],'#183e48');p([[70,730],[390,674],[660,752],[930,640],[930,830],[70,830]],'#226370');
   for(let i=0;i<5;i++)rr(400+i*43,725+i*15,190-i*22,4,2,'#e1e5cb88');rr(70,140,860,690,28,null,light+'77',4);
 }else if(kind==='car'){
   p([[92,633],[190,567],[304,540],[407,402],[616,390],[770,525],[892,576],[925,684],[865,746],[127,746]],grad(92,410,925,740,dark,accent,'#e4edf2',dark),accent,4);
   p([[320,539],[427,425],[604,418],[728,535]],grad(320,420,728,550,'#8fb9c9','#142a3b'));rr(492,424,13,115,0,dark);
   rr(114,596,105,27,10,'#fff1c7');rr(807,581,83,23,7,'#fa564d');rr(315,631,379,5,2,'#ffffff77');
   for(const x of [268,755]){el(x,743,92,92,'#111318');el(x,743,64,64,metal);el(x,743,25,25,dark);for(let i=0;i<6;i++){ctx.save();ctx.translate(x,743);ctx.rotate(i*Math.PI/3);rr(-5,-55,10,37,2,dark);ctx.restore();}}
 }else if(kind==='book'){
   ctx.save();ctx.translate(500,500);ctx.rotate(-.12);ctx.translate(-500,-500);
   rr(259,168,510,657,20,grad(250,168,770,825,'#f8e9d2','#bfb7a7'));rr(218,140,510,657,15,grad(218,140,728,797,dark,accent,dark));rr(218,140,40,657,9,dark);rr(294,204,371,526,2,null,light+'77',3);
   txt('THE',479,319,36,light,'500');txt('NEXT',479,423,105,light,'600','Georgia');txt('CHAPTER',479,526,58,light,'500','Georgia');rr(355,616,248,3,1,light+'aa');ctx.restore();
 }else if(kind==='ticket'){
   ctx.save();ctx.translate(500,500);ctx.rotate(-.13);ctx.translate(-500,-500);
   rr(110,260,780,480,32,grad(110,260,890,740,dark,accent,dark),light+'77',3);rr(140,290,720,420,16,null,light+'88',2);rr(692,290,3,420,0,light+'77');txt('ADMIT ONE',410,374,35,light);txt('LIVE',410,495,120,light,'800');txt('THE EXPERIENCE',410,612,27,light);for(let i=0;i<21;i++)rr(730+i*5,360,2+(i%3),250,0,light);ctx.restore();
 }else if(kind==='gift'){
   rr(220,350,560,430,22,grad(220,350,780,780,dark,accent,dark));rr(185,278,630,114,18,grad(185,278,815,392,accent,light,accent));rr(452,278,96,502,3,metal);
   p([[500,278],[280,240,275,105,380,130],[490,220],[500,278]],metal);p([[500,278],[720,240,725,105,620,130],[510,220],[500,278]],metal);el(500,260,58,50,metal);
 }else{rr(160,160,680,680,28,metal);}
 ctx.restore();
}


function seedFloat(n){const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);}
function starPath(ctx,r){ctx.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,z=j%2?r*.42:r;j?ctx.lineTo(Math.cos(a)*z,Math.sin(a)*z):ctx.moveTo(Math.cos(a)*z,Math.sin(a)*z);}ctx.closePath();}
function heartPath(ctx,r){ctx.beginPath();ctx.moveTo(0,r*.8);ctx.bezierCurveTo(-r*1.7,-r*.25,-r*.85,-r*1.3,0,-r*.45);ctx.bezierCurveTo(r*.85,-r*1.3,r*1.7,-r*.25,0,r*.8);ctx.closePath();}
export function drawAtmosphere(ctx,w,h,s,frame,seed=42){
 const type=s.atmosphere;if(!BACKGROUND_EFFECTS.includes(type))return;
 const intensity=clamp(finite(s.intensity,.65)),speed=clamp(finite(s.speed,1),.1,3),time=frame/30*speed,base=color(s.fill,'#ffd7a0'),unit=Math.min(w,h),n=Math.max(1,Math.round((type==='fire'?64:48)*intensity));
 if(intensity===0)return;ctx.save();const parentAlpha=ctx.globalAlpha;
 if(type==='light-rays'){ctx.globalAlpha*=intensity;ctx.translate(w/2,h*.32);for(let i=0;i<9;i++){ctx.save();ctx.rotate(i*Math.PI*2/9+time*.15);const g=ctx.createLinearGradient(0,0,0,Math.max(w,h));g.addColorStop(0,base+'35');g.addColorStop(1,base+'00');artPath(ctx,[[0,0],[-unit*.09,Math.max(w,h)],[unit*.09,Math.max(w,h)]],g);ctx.restore();}ctx.restore();return;}
 if(type==='neon-grid'){ctx.strokeStyle=base;ctx.lineWidth=Math.max(1,unit*.002);ctx.globalAlpha*=intensity*.48;const horizon=h*.38;for(let i=-8;i<=8;i++){ctx.beginPath();ctx.moveTo(w/2+i*w*.025,horizon);ctx.lineTo(w/2+i*w*.24,h);ctx.stroke();}for(let i=0;i<13;i++){const f=((i/13+time*.3)%1)**2,y=horizon+(h-horizon)*f;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}ctx.restore();return;}
 if(type==='fireworks'){for(let b=0;b<4;b++){const p=(time*.65+b*.27)%1,cx=w*(.18+.64*seedFloat(seed+b)),cy=h*(.13+.48*seedFloat(seed+b+55));for(let i=0;i<24;i++){const a=i*Math.PI*2/24,r=p*unit*.26*(.7+.3*seedFloat(i+b*31));ctx.globalAlpha=parentAlpha*intensity*(1-p);ctx.fillStyle=[base,'#fff3c5','#f2a2ff'][b%3];ctx.beginPath();ctx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r+p*p*unit*.05,Math.max(1,unit*.004*(1-p*.6)),0,Math.PI*2);ctx.fill();}}ctx.restore();return;}
 for(let i=0;i<n;i++){const a=seedFloat(seed+i*7),b=seedFloat(seed+i*7+1),q=seedFloat(seed+i*7+2),phase=(b+time*(.08+q*.14))%1;
 const x=w*a+Math.sin(time*1.2+i)*unit*.028,y=type==='snow'||type==='confetti'?h*phase:h*(1-phase);
 const r=unit*(.004+q*.014),opacity=(.25+.75*Math.sin(Math.PI*phase))*intensity;
 ctx.save();ctx.translate(x,y);ctx.rotate(time*(q-.5)+i);ctx.globalAlpha*=opacity;ctx.fillStyle=base;
 if(type==='starfield'){ctx.globalAlpha*=.35+.65*Math.abs(Math.sin(time*2+i));starPath(ctx,r*1.45);ctx.fill();}
 else if(type==='hearts'){heartPath(ctx,r*1.6);ctx.fill();}
 else if(type==='confetti'){ctx.fillStyle=[base,'#ff78ab','#8de8ff','#ffe66b','#b499ff'][i%5];ctx.fillRect(-r*.4,-r,r*.8,r*2);}
 else if(type==='snow'){ctx.strokeStyle=base;ctx.lineWidth=Math.max(1,r*.13);for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.stroke();ctx.rotate(Math.PI/3);}}
 else if(type==='bubbles'){ctx.strokeStyle=base;ctx.lineWidth=Math.max(1,r*.13);ctx.beginPath();ctx.arc(0,0,r*1.7,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffffff88';ctx.beginPath();ctx.arc(-r*.6,-r*.6,r*.3,0,Math.PI*2);ctx.fill();}
 else if(type==='gold-dust'){ctx.fillStyle=q>.6?'#fff8d4':base;ctx.beginPath();ctx.arc(0,0,r*.5,0,Math.PI*2);ctx.fill();}
 else if(type==='fire'){ctx.restore();const px=w*a+Math.sin(time*3+i)*unit*.025,py=h*(1-phase*.38),rr=unit*(.018+q*.038)*(1-phase*.65);ctx.save();ctx.translate(px,py);ctx.globalAlpha*=intensity*(1-phase);const g=ctx.createRadialGradient(0,0,0,0,0,rr);g.addColorStop(0,'#fff3a9');g.addColorStop(.32,'#ffae37');g.addColorStop(.67,'#f74d1e80');g.addColorStop(1,'#ff401000');ctx.scale(.68,1.7);ctx.fillStyle=g;ctx.fillRect(-rr,-rr,rr*2,rr*2);}
 ctx.restore();}
 ctx.restore();
}


export const SURFACE_STYLES=['glass','neu-light','neu-dark','editorial','brutalist','cinematic','neon','metallic','minimal','aurora'];
function surfaceBackdrop(ctx,w,h,s,frame){
 const theme=s.surface,bg=color(s.fill,'#17223b'),accent=color(s.endFill,'#a991ff'),light=theme==='neu-light'||theme==='minimal',m=Math.min(w,h);
 ctx.fillStyle=artGradient(ctx,0,0,w,h,[bg,light?'#f8f7f4':'#0d111c',bg]);ctx.fillRect(0,0,w,h);
 if(theme==='glass'||theme==='aurora'||theme==='neon'){
  for(let i=0;i<3;i++){const x=w*(.15+i*.35)+Math.sin(frame/150+i)*w*.05,y=h*(.23+i*.24),r=m*(.32+i*.07);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,(i===1?'#826af2':accent)+(theme==='aurora'?'bb':'70'));g.addColorStop(1,accent+'00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 }else if(theme==='neu-light'||theme==='neu-dark'){
  ctx.save();ctx.globalAlpha*=.33;for(let i=0;i<3;i++){const x=w*(.15+i*.35),y=h*(.15+i*.27),r=m*.17;ctx.shadowColor=light?'#8994a8':'#080b12';ctx.shadowBlur=m*.025;ctx.shadowOffsetX=m*.012;ctx.shadowOffsetY=m*.012;artEllipse(ctx,x,y,r,r,bg);ctx.shadowColor=light?'#ffffff':'#4e596d';ctx.shadowOffsetX=-m*.012;ctx.shadowOffsetY=-m*.012;artEllipse(ctx,x,y,r,r,bg);}ctx.restore();
 }else if(theme==='minimal'){ctx.fillStyle=accent+'30';ctx.fillRect(0,h*.78,w,h*.22);ctx.strokeStyle=accent;ctx.lineWidth=Math.max(1,m*.002);ctx.strokeRect(w*.045,h*.035,w*.91,h*.93);}
 else if(theme==='brutalist'){ctx.fillStyle=accent;artPath(ctx,[[0,0],[w*.15,0],[w*.66,h],[w*.50,h]],accent+'20');ctx.fillRect(w*.04,h*.045,w*.02,h*.91);ctx.fillRect(w*.94,h*.045,w*.02,h*.91);}
 else{const g=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,Math.max(w,h)*.66);g.addColorStop(0,accent+'55');g.addColorStop(1,bg+'00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.strokeStyle=accent+'55';ctx.lineWidth=Math.max(1,m*.0015);if(theme==='metallic'){for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(w*.5,h*.48,w*(.29+i*.065),h*(.22+i*.045),0,0,Math.PI*2);ctx.stroke();}}else ctx.strokeRect(w*.045,h*.035,w*.91,h*.93);}
}
function surfacePanel(ctx,w,h,s){
 const theme=s.surface,bg=color(s.fill,'#202633'),accent=color(s.endFill,'#a991ff'),m=Math.min(w,h),button=s.role==='button',light=theme==='neu-light'||theme==='minimal',pad=m*(button?.07:.045),ww=w-pad*2,hh=h-pad*2,r=Math.min(ww,hh)*(button?.42:.12);
 const x=pad,y=pad;ctx.save();
 if(theme==='glass'||theme==='aurora'){
  // Sample the already composited background in axis-aligned coordinates; the rounded
  // clip prevents the frosted tint from escaping the card. Rotated cards use tint only.
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,ww,hh,r);ctx.clip();const matrix=ctx.getTransform();
  if(Math.abs(matrix.b)<.0001&&Math.abs(matrix.c)<.0001&&matrix.a>0&&matrix.d>0){
   const sx=matrix.e+x*matrix.a,sy=matrix.f+y*matrix.d,sw=ww*matrix.a,sh=hh*matrix.d;
   if(sx>=0&&sy>=0&&sx+sw<=ctx.canvas.width+.01&&sy+sh<=ctx.canvas.height+.01){ctx.filter='blur('+Math.max(1,Math.min(16,m*.025))+'px)';ctx.drawImage(ctx.canvas,sx,sy,sw,sh,x,y,ww,hh);ctx.filter='none';}
  }
  ctx.fillStyle=artGradient(ctx,x,y,x+ww,y+hh,['#ffffff35',accent+'24','#ffffff0d']);ctx.fillRect(x,y,ww,hh);ctx.restore();
  artRect(ctx,x,y,ww,hh,r,null,'#ffffff70',Math.max(1,m*.005));
 }else if(theme==='neu-light'||theme==='neu-dark'){
  ctx.shadowColor=light?'#8c98ad':'#080b11';ctx.shadowBlur=m*.045;ctx.shadowOffsetX=m*.025;ctx.shadowOffsetY=m*.025;artRect(ctx,x,y,ww,hh,r,bg);
  ctx.shadowColor=light?'#ffffff':'#536071';ctx.shadowOffsetX=-m*.025;ctx.shadowOffsetY=-m*.025;artRect(ctx,x,y,ww,hh,r,bg);ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;
  artRect(ctx,x,y,ww,hh,r,artGradient(ctx,x,y,x+ww,y+hh,[light?'#f6f7fa':'#353d4b',bg]),light?'#ffffff80':'#53607166',Math.max(1,m*.002));
 }else if(theme==='neon'){artRect(ctx,x,y,ww,hh,r,'#101323cc');ctx.shadowColor=accent;ctx.shadowBlur=m*.04;artRect(ctx,x,y,ww,hh,r,null,accent,Math.max(1,m*.006));ctx.shadowBlur=0;artRect(ctx,x,y,ww,hh,r,null,'#ffffffaa',Math.max(1,m*.002));}
 else if(theme==='brutalist'){artRect(ctx,x+m*.025,y+m*.025,ww-m*.025,hh-m*.025,0,'#000000');artRect(ctx,x,y,ww-m*.025,hh-m*.025,0,button?bg:accent+'30',accent,Math.max(2,m*.008));}
 else if(theme==='metallic'){artRect(ctx,x,y,ww,hh,r,artGradient(ctx,x,y,x+ww,y+hh,[bg,accent+'55',bg]),artGradient(ctx,x,y,x+ww,y+hh,[accent,'#fff1c2',accent]),Math.max(1,m*.004));}
 else if(theme==='minimal'){artRect(ctx,x,y,ww,hh,r,button?'#e1ded8':'#ffffff90','#d0ccc3',Math.max(1,m*.002));}
 else{artRect(ctx,x,y,ww,hh,theme==='editorial'?0:r,button?bg:'#080b1280',accent+'90',Math.max(1,m*.003));}
 ctx.restore();
}

function drawClip(ctx,c,clip,frame,assets){const t=motionState(clip,frame),w=clamp(finite(t.width,1),1,5000),h=clamp(finite(t.height,1),1,5000),s=clip.style||{},fx=effectNames(clip);ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.rotation*Math.PI/180);ctx.scale(t.scaleX,t.scaleY);ctx.translate(-w*clamp(finite(t.anchorX,.5)),-h*clamp(finite(t.anchorY,.5)));ctx.globalAlpha=t.opacity;ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();if(t.mask){ctx.beginPath();if(t.mask==='mask-up')ctx.rect(0,h*(1-t.reveal),w,h*t.reveal);else if(t.mask==='mask-right')ctx.rect(w*(1-t.reveal),0,w*t.reveal,h);else if(t.mask==='mask-down')ctx.rect(0,0,w,h*t.reveal);else if(t.mask==='iris')ctx.arc(w/2,h/2,Math.hypot(w,h)/2*t.reveal,0,Math.PI*2);else ctx.rect(0,0,w*t.reveal,h);ctx.clip();}const filters=[];if(t.blur||fx.includes('soft-focus'))filters.push(`blur(${Math.min(24,t.blur+(fx.includes('soft-focus')?5:0))}px)`);if(fx.includes('monochrome'))filters.push('grayscale(1)');if(fx.includes('grade-basic'))filters.push('contrast(1.15) saturate(1.2)');if(s.brightness!=null)filters.push('brightness('+clamp(finite(s.brightness,1),0,2)+')');if(s.contrast!=null)filters.push('contrast('+clamp(finite(s.contrast,1),0,2)+')');if(s.saturation!=null)filters.push('saturate('+clamp(finite(s.saturation,1),0,2)+')');if(s.hue!=null)filters.push('hue-rotate('+clamp(finite(s.hue),-180,180)+'deg)');if(filters.length)ctx.filter=filters.join(' ');if(fx.includes('soft-glow')){ctx.shadowColor='#dcb67a';ctx.shadowBlur=18;}
 if(clip.type==='shape'){ctx.fillStyle=color(s.fill,'#a88b55');if(s.shape==='surface-backdrop'&&SURFACE_STYLES.includes(s.surface)){surfaceBackdrop(ctx,w,h,s,frame);}else if(s.shape==='surface-panel'&&SURFACE_STYLES.includes(s.surface)){surfacePanel(ctx,w,h,s);}else if(s.shape==='atmosphere'){drawAtmosphere(ctx,w,h,s,frame-clip.startFrame,c.seed||42);}else if(s.shape==='artwork'&&ARTWORKS.includes(s.artwork)){drawArtwork(ctx,w,h,s,frame-clip.startFrame);}else if(s.shape==='backdrop'&&BACKDROPS.includes(s.backdrop)){drawBackdrop(ctx,w,h,s,frame);}else if(['triangle','diamond','star','heart','arrow','line','ring','hexagon','check'].includes(s.shape)){
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(w/2,h/2);const path=pts=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
 if(s.shape==='star'){starPath(ctx,.95);ctx.fill();}
 else if(s.shape==='heart'){heartPath(ctx,.70);ctx.fill();}
 else if(s.shape==='triangle')path([[0,-.95],[.95,.9],[-.95,.9]]);
 else if(s.shape==='diamond')path([[0,-.95],[.95,0],[0,.95],[-.95,0]]);
 else if(s.shape==='hexagon')path([[-.48,-.9],[.48,-.9],[.95,0],[.48,.9],[-.48,.9],[-.95,0]]);
 else if(s.shape==='arrow')path([[-.95,-.28],[.12,-.28],[.12,-.85],[.95,0],[.12,.85],[.12,.28],[-.95,.28]]);
 else if(s.shape==='check')path([[-.95,.02],[-.72,-.22],[-.28,.23],[.72,-.83],[.95,-.6],[-.28,.78]]);
 else if(s.shape==='ring'){ctx.beginPath();ctx.arc(0,0,.95,0,Math.PI*2);ctx.arc(0,0,.62,0,Math.PI*2);ctx.fill('evenodd');}
 else ctx.fillRect(-1,-.25,2,.5);ctx.restore();
 }else if(s.shape==='ellipse'){ctx.beginPath();ctx.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);ctx.fill();}else if(s.shape==='roundrect'){artRect(ctx,0,0,w,h,Math.min(w,h)*.48,ctx.fillStyle);}else if(s.shape==='gradient'){const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7);g.addColorStop(0,color(s.fill,'#504028'));g.addColorStop(1,color(s.endFill,'#101218'));ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}else ctx.fillRect(0,0,w,h);}
 if(clip.type==='text'){
 const size=clamp(finite(s.fontSize,72),8,400),family=s.fontFamily==='serif'?'Georgia, serif':s.fontFamily==='mono'?'monospace':'Arial, sans-serif';
 ctx.font=`${s.italic?'italic ':''}${s.bold?'bold':'normal'} ${size}px ${family}`;ctx.textBaseline='middle';
 const align=['left','center','right'].includes(s.align)?s.align:'center';ctx.textAlign=align;
 const lines=wrap(ctx,clip.text||'',w).slice(0,20),lineH=size*clamp(finite(s.lineHeight,1.18),.8,3),x=align==='left'?0:align==='right'?w:w/2;
 const gradient=Array.isArray(s.gradient)?s.gradient.filter(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)).slice(0,5):[];
 const fill=()=>{if(gradient.length<2)return color(s.fill);const shift=s.animatedGradient?Math.sin((frame-clip.startFrame)/30*Math.PI)*w*.35:0;const g=ctx.createLinearGradient(shift,0,w+shift,h);gradient.forEach((v,i)=>g.addColorStop(i/(gradient.length-1),v));return g;};
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;const graphemes=l=>segmenter?[...segmenter.segment(l)].map(v=>v.segment):Array.from(l);
 const total=t.characterMode==='typewriter'?lines.reduce((n,l)=>n+graphemes(l).length,0):0;let consumed=0;
 lines.forEach((line,i)=>{let l=line,y=h/2+(i-(lines.length-1)/2)*lineH;ctx.save();
 if(t.characterMode==='typewriter'){const chars=graphemes(l);l=chars.slice(0,Math.max(0,Math.floor(total*t.characterProgress)-consumed)).join('');consumed+=chars.length;}
 if(t.characterMode==='word-stagger'){const words=l.split(/\s+/);l=words.slice(0,Math.ceil(words.length*t.characterProgress)).join(' ');ctx.globalAlpha*=t.characterProgress===0?0:1;}
 if(t.characterMode==='line-stagger'){const q=clamp(t.characterProgress*lines.length-i);ctx.globalAlpha*=q;y+=size*.25*(1-q);}
 if(t.characterMode==='tracking-reveal'){ctx.globalAlpha*=t.characterProgress;if('letterSpacing' in ctx)ctx.letterSpacing=(size*.12*(1-t.characterProgress))+'px';}
 if(!l){ctx.restore();return;}
 const depth=clamp(Math.round(finite(s.depth)),0,12);ctx.fillStyle=color(s.depthColor,'#303040');for(let z=depth;z>0;z--)ctx.fillText(l,x+z,y+z,w);
 ctx.shadowBlur=clamp(finite(s.glow),0,30);ctx.shadowColor=color(s.glowColor,'#ffffff');ctx.fillStyle=fill();
 if(s.strokeWidth>0){ctx.lineWidth=clamp(finite(s.strokeWidth),0,20);ctx.strokeStyle=color(s.strokeColor,'#000000');ctx.lineJoin='round';ctx.strokeText(l,x,y,w);}
 if(!s.outlineOnly)ctx.fillText(l,x,y,w);ctx.restore();});
 }
 if(['image','video'].includes(clip.type)&&(clip.type==='video'?videoInstances.get(assets)?.get(clip.id):assets[clip.assetId]))fitImage(ctx,clip.type==='video'?videoInstances.get(assets).get(clip.id):assets[clip.assetId],w,h,s.fit,s);
 if(clip.assetSlot&&['image','video'].includes(clip.type)){ctx.filter='none';ctx.shadowBlur=0;ctx.fillStyle='#273345';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#8195ad';ctx.lineWidth=Math.max(1,Math.min(w,h)*.012);ctx.setLineDash([Math.max(2,w*.025),Math.max(2,w*.015)]);ctx.strokeRect(w*.04,h*.04,w*.92,h*.92);ctx.setLineDash([]);ctx.font='bold '+Math.max(8,Math.min(42,w*.065,h*.14))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e2ebf5';ctx.fillText('Attach '+clip.type,w/2,h*.46,w*.8);ctx.font=Math.max(8,Math.min(24,w*.045,h*.09))+'px Arial';ctx.fillText(clip.name||clip.assetSlot,w/2,h*.61,w*.8);}
 ctx.filter='none';ctx.shadowBlur=0;
 if(fx.includes('vignette')){const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.15,w/2,h/2,Math.max(w,h)*.65);g.addColorStop(0,'#00000000');g.addColorStop(1,'#000000bb');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 if(fx.includes('color-tint')){ctx.fillStyle='#bf955733';ctx.fillRect(0,0,w,h);}
 if(fx.includes('film-grain')||fx.includes('particles')){const count=fx.includes('particles')?70:150;for(let i=0;i<count;i++){const seed=(c.seed||1)+i*83;const a=Math.sin(seed*12.9898)*43758.5453;const b=Math.sin(seed*78.233)*12345.678;const x=(a-Math.floor(a))*w;const y=((b-Math.floor(b)+frame*.0008)%1)*h;ctx.fillStyle=fx.includes('particles')?'#ead4a277':'#ffffff22';ctx.fillRect(x,y,fx.includes('particles')?4:2,fx.includes('particles')?4:2);}}
 if(fx.includes('reflection-sweep')||fx.includes('light-leak')||t.shine){const x=((frame%120)/120)*w*1.6-w*.3;const g=ctx.createLinearGradient(x-w*.18,0,x+w*.18,h);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffe5ac55');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 ctx.restore();}
export function drawFrame(ctx,c,frame,assets={}){const W=c.canvas.width,H=c.canvas.height;frame=clamp(Math.floor(frame),0,c.durationFrames-1);ctx.save();ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);ctx.globalAlpha=1;ctx.fillStyle=color(c.canvas.background,'#101218');ctx.fillRect(0,0,W,H);for(const track of c.tracks.filter(t=>t.kind==='visual'&&!t.hidden)){const clips=track.clips.filter(x=>frame>=x.startFrame&&frame<x.startFrame+x.durationFrames);const tr=(c.transitions||[]).find(t=>t.trackId===track.id&&clips.some(x=>x.id===t.fromClipId)&&clips.some(x=>x.id===t.toClipId));if(tr){compositeTransition(ctx,c,tr,clips.find(x=>x.id===tr.fromClipId),clips.find(x=>x.id===tr.toClipId),frame,assets);for(const x of clips.filter(x=>x.id!==tr.fromClipId&&x.id!==tr.toClipId))drawClip(ctx,c,x,frame,assets);}else for(const x of clips)drawClip(ctx,c,x,frame,assets);}ctx.restore();}
export function seekVideo(video,seconds){return new Promise((resolve,reject)=>{if(!Number.isFinite(video.duration)||video.duration<=0)return reject(new Error('Invalid video duration'));const target=clamp(seconds,0,Math.max(0,video.duration-.001));if(Math.abs(video.currentTime-target)<.0005&&video.readyState>=2)return resolve();const timer=setTimeout(()=>done(new Error('Video seek timeout')),10000);function done(e){clearTimeout(timer);video.removeEventListener('seeked',ok);video.removeEventListener('error',bad);e?reject(e):resolve();}function ok(){done();}function bad(){done(new Error('Video decode failed'));}video.addEventListener('seeked',ok,{once:true});video.addEventListener('error',bad,{once:true});video.currentTime=target;});}
// A source video cannot be simultaneously positioned at two timestamps. Each clip owns a decoder.
const videoInstances=new WeakMap();
export async function prepareFrame(c,frame,assets){let instances=videoInstances.get(assets);if(!instances){instances=new Map();videoInstances.set(assets,instances);}const active=activeClips(c,frame).filter(x=>x.type==='video'&&assets[x.assetId]);const keep=new Set(active.map(x=>x.id));for(const [id,v] of instances)if(!keep.has(id)){v.removeAttribute('src');v.load();instances.delete(id);}for(const clip of active){let v=instances.get(clip.id);const source=assets[clip.assetId].currentSrc||assets[clip.assetId].src;if(v&&v.src!==source){v.removeAttribute('src');v.load();instances.delete(clip.id);v=null;}if(!v){v=await loadVisual(source,'video/mp4');instances.set(clip.id,v);}await seekVideo(v,(frame-clip.startFrame+(clip.sourceStartFrame||0))/c.fps);}}
export async function loadVisual(url,mime){if(mime.startsWith('image/')){const img=new Image();img.src=url;await img.decode();return img;}if(mime.startsWith('video/')){const video=document.createElement('video');video.preload='auto';video.muted=true;video.playsInline=true;await new Promise((ok,bad)=>{const timer=setTimeout(()=>done(new Error('Video load timeout')),15000);function done(err){clearTimeout(timer);video.removeEventListener('loadeddata',loaded);video.removeEventListener('error',failed);if(err){video.removeAttribute('src');video.load();bad(err);}else ok();}function loaded(){done();}function failed(){done(new Error('Video load failed'));}video.addEventListener('loadeddata',loaded,{once:true});video.addEventListener('error',failed,{once:true});video.src=url;});return video;}return null;}

// Release independent video decoders after a browser export.
export function releaseVisualAssets(assets){const close=v=>{if(v&&typeof v.load==='function'){v.pause();v.removeAttribute('src');v.load();}};for(const v of videoInstances.get(assets)?.values()||[])close(v);videoInstances.delete(assets);for(const v of Object.values(assets))close(v);}
