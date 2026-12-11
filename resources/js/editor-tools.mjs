import {activeClips,motionState,validateTimeline,interpolate} from './engine.mjs';
export const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
export const titleCase=s=>String(s).replace(/[-_]/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
export function clipAt(c,id){for(const t of c.tracks){const x=t.clips.find(x=>x.id===id);if(x)return {track:t,clip:x};}return null;}
export const linked=(c,id)=>(c.transitions||[]).some(t=>t.fromClipId===id||t.toClipId===id);
export function hitLayer(c,frame,x,y){
 for(const clip of [...activeClips(c,frame)].reverse()){
  const t=motionState(clip,frame);if(t.opacity<=0)continue;
  const a=t.rotation*Math.PI/180,dx=x-t.x,dy=y-t.y;
  const lx=(dx*Math.cos(a)+dy*Math.sin(a))/t.scaleX+t.width*(t.anchorX??.5),ly=(-dx*Math.sin(a)+dy*Math.cos(a))/t.scaleY+t.height*(t.anchorY??.5);
  if(lx>=0&&ly>=0&&lx<=t.width&&ly<=t.height)return clip.id;
 }return null;
}
export function timelineEdit(c,id,mode,delta,sourceLimit=Infinity,snap=true,playhead=0){
 const next=structuredClone(c),found=clipAt(next,id);if(!found)throw Error('Clip no longer exists');
 const {track,clip:x}=found;if(track.locked)throw Error('Unlock the track before editing');
 if(linked(c,id))throw Error('Remove the linked transition before moving or trimming');
 if(mode!=='move'&&x.keyframes?.length)throw Error('Remove keyframes before trimming this clip');
 const start=x.startFrame,end=start+x.durationFrames,offset=x.sourceStartFrame||0,media=['audio','video'].includes(x.type);
 const edges=[0,c.durationFrames,playhead,...c.tracks.flatMap(t=>t.clips.filter(q=>q.id!==id).flatMap(q=>[q.startFrame,q.startFrame+q.durationFrames]))];
 const snapTo=v=>{if(!snap)return v;let best=v,d=5;for(const p of edges){const diff=Math.abs(p-v);if(diff<d){best=p;d=diff;}}return best;};
 delta=Math.round(delta);
 if(mode==='move')x.startFrame=bound(snapTo(start+delta),0,c.durationFrames-x.durationFrames);
 else if(mode==='left'){const low=media?Math.max(0,start-offset):0;const s=bound(snapTo(start+delta),low,end-1);x.startFrame=s;x.durationFrames=end-s;if(media)x.sourceStartFrame=offset+s-start;}
 else if(mode==='right'){const limit=media?Math.min(c.durationFrames,start+sourceLimit-offset):c.durationFrames;const e=bound(snapTo(end+delta),start+1,Math.max(start+1,limit));x.durationFrames=e-start;}
 else throw Error('Unknown editing command');
 if(media&&offset>18000)throw Error('Source offset exceeds limit');
 if(media&&((x.sourceStartFrame||0)>18000||(x.sourceStartFrame||0)+x.durationFrames>sourceLimit))throw Error('Clip exceeds source duration');
 x.style={...x.style,fadeInFrames:Math.min(x.style?.fadeInFrames||0,x.durationFrames)};
 x.style.fadeOutFrames=Math.min(x.style?.fadeOutFrames||0,x.durationFrames-x.style.fadeInFrames);
 validateTimeline(next);return next;
}
export const KEY_PROPERTIES=['x','y','width','height','rotation','opacity','scaleX','scaleY'];
export const localFrame=(clip,frame)=>bound(Math.round(frame)-clip.startFrame,0,clip.durationFrames-1);
export function keyValue(clip,property,frame){const k=(clip.keyframes||[]).find(k=>k.property==='transform.'+property||k.property===property);return interpolate(k?.points,localFrame(clip,frame),clip.transform[property]??1);}
export function putKey(clip,property,frame,value,easing='linear'){
 if(!KEY_PROPERTIES.includes(property)||!Number.isFinite(value))throw Error('Invalid keyframe');
 clip.keyframes??=[];let k=clip.keyframes.find(k=>k.property==='transform.'+property||k.property===property);
 if(!k){k={property:'transform.'+property,points:[]};clip.keyframes.push(k);}
 const f=localFrame(clip,frame);k.points=k.points.filter(p=>p.frame!==f);if(k.points.length>=120)throw Error('Keyframe limit reached');
 k.points.push({frame:f,value,easeToNext:easing});k.points.sort((a,b)=>a.frame-b.frame);
}
export function removeKey(clip,property,frame){const f=localFrame(clip,frame);clip.keyframes=(clip.keyframes||[]).map(k=>k.property==='transform.'+property||k.property===property?{...k,points:k.points.filter(p=>p.frame!==f)}:k).filter(k=>k.points.length);}
