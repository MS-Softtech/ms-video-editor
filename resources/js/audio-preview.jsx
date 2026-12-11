import {assetUrl} from './local-media.mjs';
import {useEffect,useRef} from 'react';
// Browser playback is separate from the deterministic video decoder used by Canvas.
// Media elements remain per clip. This is best-effort preview, not a sample-accurate mix.
export function useAudioPreview(c,frame,playing,assets,report){
 const elements=useRef(new Map()),context=useRef(null),warned=useRef(false);
 function unlock(){
  try{if(!context.current){const AC=window.AudioContext||window.webkitAudioContext;if(AC)context.current=new AC();}
   if(context.current?.state==='suspended')context.current.resume().catch(()=>{});
  }catch{}
 }
 const remove=(entry)=>{entry.media.pause();entry.media.removeAttribute('src');entry.media.load();entry.node?.disconnect();entry.gain?.disconnect();};
 useEffect(()=>()=>{for(const entry of elements.current.values())remove(entry);elements.current.clear();context.current?.close().catch(()=>{});context.current=null;},[]);
 useEffect(()=>{
  const active=new Map();
  if(playing&&!c.masterAudio?.muted)for(const t of c.tracks){if(t.muted||t.hidden)continue;for(const x of t.clips){if(frame<x.startFrame||frame>=x.startFrame+x.durationFrames||!(x.type==='audio'||x.type==='video'&&x.style?.includeAudio))continue;
    const a=assets.find(a=>a.id===x.assetId);if(a)active.set(x.id,{clip:x,track:t,asset:a});}}
  for(const [id,entry] of elements.current)if(!active.has(id)){remove(entry);elements.current.delete(id);}
  for(const [id,{clip,track,asset}] of active){let e=elements.current.get(id);
   if(e&&e.asset!==asset.id){remove(e);elements.current.delete(id);e=null;}
   if(!e){const media=new Audio();media.preload='auto';media.src=assetUrl(asset);e={media,asset:asset.id,node:null,gain:null,starting:false};if(context.current){try{e.node=context.current.createMediaElementSource(media);e.gain=context.current.createGain();e.node.connect(e.gain).connect(context.current.destination);}catch{e.node?.disconnect();e.gain?.disconnect();e.gain=null;}}
    elements.current.set(id,e);}
   const k=frame-clip.startFrame,s=(k+(clip.sourceStartFrame||0))/c.fps,style=clip.style||{},fadeIn=style.fadeInFrames||0,fadeOut=style.fadeOutFrames||0;
   const fade=(fadeIn?Math.min(1,k/fadeIn):1)*(fadeOut?Math.min(1,Math.max(0,(clip.durationFrames-1-k)/fadeOut)):1);
   const amp=Math.pow(10,((style.gainDb||0)+(track.gainDb||0)+(c.masterAudio?.gainDb||0))/20)*fade;
   if(e.gain&&context.current)e.gain.gain.setTargetAtTime(Math.min(4,amp),context.current.currentTime,.015);else e.media.volume=Math.max(0,Math.min(1,amp));
   if(e.media.readyState>=1&&Math.abs(e.media.currentTime-s)>.12){try{e.media.currentTime=Math.min(s,Math.max(0,e.media.duration-.001));}catch{}}
   if(e.media.paused&&!e.starting){e.starting=true;e.media.play().catch(err=>{if(elements.current.get(id)===e&&!warned.current&&err.name!=='AbortError'){warned.current=true;report(Error('Audio preview unavailable for this media or browser. Export is unaffected.'));}}).finally(()=>{e.starting=false;});}
  }
 },[c,frame,playing,assets]);
 return unlock;
}
