// Native browser encoder. No WASM/CDN downloads, no media upload or server queue.
import {drawFrame,prepareFrame,loadVisual,releaseVisualAssets,validateTimeline} from './engine.mjs';
import {validSize} from './design-tools.mjs';
import {assetUrl} from './local-media.mjs';
const MAX_BYTES=256*1024*1024,MAX_DECODED=192*1024*1024;
const formats={mp4:{video:['video/mp4;codecs=avc1.420034','video/mp4;codecs=avc1'],audio:['video/mp4;codecs=avc1.420034,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2']},webm:{video:['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'],audio:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']}};
export function audibleClips(c){return c.masterAudio?.muted?[]:c.tracks.filter(t=>!t.hidden&&!t.muted).flatMap(t=>t.clips.filter(x=>x.type==='audio'||x.type==='video'&&x.style?.includeAudio).map(clip=>({clip,track:t})));}
export function browserExportOptions(c){if(typeof MediaRecorder==='undefined'||typeof HTMLCanvasElement==='undefined'||!HTMLCanvasElement.prototype.captureStream)return [];const audio=audibleClips(c).length>0;return Object.entries(formats).map(([id,v])=>({id,mime:(audio?v.audio:v.video).find(m=>MediaRecorder.isTypeSupported(m))})).filter(x=>x.mime);}
const check=signal=>{if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');if(document.hidden)throw Error('Keep this tab visible while exporting.');};
const amp=db=>Math.pow(10,db/20);
async function mixAudio(c,items,byId,ac,signal){
 if(!items.length)return null;
 const sampleRate=48000,duration=c.durationFrames/c.fps,offline=new OfflineAudioContext(2,Math.ceil(duration*sampleRate),sampleRate),master=offline.createDynamicsCompressor();master.threshold.value=-3;master.knee.value=0;master.ratio.value=20;master.attack.value=.003;master.release.value=.1;master.connect(offline.destination);
 const decoded=new Map();let bytes=0;
 for(const {clip:x,track:t} of items){check(signal);const a=byId.get(x.assetId);if(x.type==='video'&&a.has_audio===false)continue;
 let buffer=decoded.get(a.id);if(!buffer){const res=await fetch(assetUrl(a),{signal,credentials:'same-origin'});if(!res.ok)throw Error('Unable to read audio: '+a.name);try{buffer=await ac.decodeAudioData(await res.arrayBuffer());}catch{throw Error('Browser cannot decode audio in '+a.name+'. Convert to WAV/MP3 or disable video audio.');}bytes+=buffer.length*buffer.numberOfChannels*4;if(bytes>MAX_DECODED)throw Error('Decoded audio exceeds device export memory limit. Shorten source files.');decoded.set(a.id,buffer);}
 const start=x.startFrame/c.fps,len=x.durationFrames/c.fps,offset=(x.sourceStartFrame||0)/c.fps;
 if(offset+len>buffer.duration+.035)throw Error('Audio trim exceeds source duration: '+a.name);
 const source=offline.createBufferSource(),gain=offline.createGain(),level=amp((x.style?.gainDb||0)+(t.gainDb||0)+(c.masterAudio?.gainDb||0)),fi=Math.min(len,(x.style?.fadeInFrames||0)/c.fps),fo=Math.min(len-fi,(x.style?.fadeOutFrames||0)/c.fps);
 source.buffer=buffer;source.connect(gain).connect(master);gain.gain.setValueAtTime(fi?0:level,start);if(fi)gain.gain.linearRampToValueAtTime(level,start+fi);if(fo){gain.gain.setValueAtTime(level,start+len-fo);gain.gain.linearRampToValueAtTime(0,start+len);}source.start(start,offset,Math.min(len,Math.max(0,buffer.duration-offset)));
 }
 check(signal);return offline.startRendering();
}
const delay=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
export async function renderInBrowser(c,assets,{format='mp4',signal,onProgress=()=>{}}={}){
 validateTimeline(c);if(c.tracks.some(t=>t.clips.some(x=>x.assetSlot)))throw Error('Attach all required media slots before exporting.');if(!validSize(c.canvas.width,c.canvas.height)||c.fps!==30||c.durationFrames<30||c.durationFrames>1800)throw Error('Unsupported canvas or duration');
 if(!globalThis.isSecureContext)throw Error('Browser export requires HTTPS or localhost.');
 const option=browserExportOptions(c).find(x=>x.id===format);if(!option)throw Error('This browser cannot encode '+format.toUpperCase()+'. Select a supported format or use server rendering.');
 const byId=new Map(assets.map(a=>[a.id,a])),used=new Set(),visual=new Set(),items=audibleClips(c);
 for(const t of c.tracks)for(const x of t.clips){if(!['image','video','audio'].includes(x.type))continue;if(t.hidden||x.type==='audio'&&(t.muted||c.masterAudio?.muted))continue;const a=byId.get(x.assetId);if(!a||Boolean(a.local)!==Boolean(x.localAsset)||!a.mime.startsWith(x.type+'/'))throw Error('Missing media: '+x.name+'. Open the original device or replace the layer.');if(a.duration_frames!=null&&(x.sourceStartFrame||0)+x.durationFrames>a.duration_frames)throw Error('Media trim exceeds source: '+a.name);used.add(a.id);if(x.type!=='audio')visual.add(a.id);}
 if([...used].reduce((n,id)=>n+(byId.get(id).size||0),0)>MAX_BYTES)throw Error('Device export source media exceeds 256 MiB.');
 const loaded={},chunks=[];let ac,stream,recorder,audioSource,stopDone,recordError=null;
 try{
  // Resume audio in the initiating click, before asynchronous loading.
  if(items.length){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC||!globalThis.OfflineAudioContext)throw Error('Browser audio encoding is unavailable');ac=new AC();await ac.resume();if(ac.state!=='running')throw Error('Audio context is suspended. Click export again.');}
  check(signal);onProgress(1,'Preparing media');
  for(const id of visual){check(signal);const a=byId.get(id);loaded[id]=await loadVisual(assetUrl(a),a.mime);}
  const mix=items.length?await mixAudio(c,items,byId,ac,signal):null;check(signal);
  const canvas=document.createElement('canvas');canvas.width=c.canvas.width;canvas.height=c.canvas.height;const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Unable to allocate export canvas');
  await prepareFrame(c,0,loaded);drawFrame(ctx,c,0,loaded);
  stream=canvas.captureStream(c.fps);
  if(mix){const dest=ac.createMediaStreamDestination();audioSource=ac.createBufferSource();audioSource.buffer=mix;audioSource.connect(dest);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));}
  recorder=new MediaRecorder(stream,{mimeType:option.mime,videoBitsPerSecond:Math.min(12000000,Math.max(1500000,Math.round(c.canvas.width*c.canvas.height*4))),audioBitsPerSecond:128000});
  stopDone=new Promise(resolve=>{recorder.onstop=resolve;});recorder.onerror=e=>{recordError=e.error||Error('Browser encoder failed');};recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  recorder.start(250);drawFrame(ctx,c,0,loaded);const started=performance.now();if(audioSource)audioSource.start();const step=1000/c.fps;
  for(let f=1;f<c.durationFrames;f++){check(signal);if(recordError)throw recordError;if(recorder.state==='inactive')throw Error('Browser encoder stopped unexpectedly');
   await prepareFrame(c,f,loaded);const target=started+f*step;await delay(target-performance.now());check(signal);
   if(performance.now()-target>300)throw Error('Device cannot render this composition in real time. Try smaller dimensions, fewer videos or server export.');
   drawFrame(ctx,c,f,loaded);onProgress(Math.min(98,Math.round(f/c.durationFrames*98)),'Recording on device');
  }
  await delay(started+c.durationFrames*step-performance.now());check(signal);if(recordError)throw recordError;if(recorder.state!=='inactive')recorder.stop();await Promise.race([stopDone,delay(10000).then(()=>{throw Error('Encoder finalization timed out');})]);if(recordError)throw recordError;
  const blob=new Blob(chunks,{type:format==='mp4'?'video/mp4':'video/webm'});if(blob.size<100)throw Error('Browser returned an empty recording');
  const signature=new Uint8Array(await blob.slice(0,12).arrayBuffer());
  if(format==='mp4'&&String.fromCharCode(...signature.slice(4,8))!=='ftyp'||format==='webm'&&!(signature[0]===0x1a&&signature[1]===0x45&&signature[2]===0xdf&&signature[3]===0xa3))throw Error('Browser returned an unexpected video container.');
  check(signal);onProgress(100,'Ready to download');return {blob,format};
 }finally{if(recorder&&recorder.state!=='inactive')try{recorder.stop();}catch{};try{audioSource?.stop();}catch{};stream?.getTracks().forEach(t=>t.stop());if(ac)await ac.close().catch(()=>{});releaseVisualAssets(loaded);}
}
