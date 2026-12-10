import {createReadStream} from 'node:fs';
import {readFile,stat,mkdtemp,rm,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {validateTimeline} from '../resources/js/engine.mjs';

const exec=promisify(execFile);
const [manifestPath,out]=process.argv.slice(2);
if(!manifestPath||!out)throw Error('Usage: node renderer/render.mjs manifest.json output.mp4');
const data=JSON.parse(await readFile(manifestPath,'utf8')),c=data.composition;
validateTimeline(c);
if(c.fps!==30||![[1080,1920],[1080,1080],[1080,1350],[1920,1080]].some(([w,h])=>w===c.canvas.width&&h===c.canvas.height)||!Number.isInteger(c.durationFrames)||c.durationFrames<30||c.durationFrames>1800)throw Error('Unsupported render dimensions or duration');
// Bound in-browser media bytes; never navigate to external or even loopback URLs.
const visualAssets=Object.entries(data.assets).filter(([,a])=>a.mime.startsWith('image/')||a.mime.startsWith('video/'));
let bytes=0;for(const [,a] of visualAssets){const info=await stat(a.path);if(!info.isFile()||info.size>50*1024**2)throw Error('Invalid asset size');bytes+=info.size;}
if(bytes>256*1024**2)throw Error('Visual source assets exceed 256 MiB per export');
const here=dirname(fileURLToPath(import.meta.url)),work=await mkdtemp(join(tmpdir(),'msvideo-'));
const visual=join(work,'visual.mp4'),partial=out+'.partial.mp4';
let browser,encoder,completed=false;
const probe=async path=>JSON.parse((await exec('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path],{timeout:20000,maxBuffer:2*1024**2})).stdout);
function run(args){const p=spawn('ffmpeg',args,{stdio:['ignore','ignore','inherit']});return new Promise((ok,bad)=>{p.once('error',bad);p.once('close',code=>code===0?ok():bad(Error('FFmpeg exit '+code)));});}
const num=(x,min,max)=>Math.max(min,Math.min(max,Number(x)||0));
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage({viewport:{width:c.canvas.width,height:c.canvas.height},deviceScaleFactor:1});
 // Trusted renderer code only. All asset bytes are passed via the Playwright transport
 // and become browser-local Blob URLs. No open local HTTP listener or external requests.
 await page.route('**/*',route=>route.abort());
 await page.setContent('<!doctype html><meta charset="utf-8"><canvas></canvas>');
 await page.evaluate(async ({source,composition})=>{
   const engineUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   const engine=await import(engineUrl);URL.revokeObjectURL(engineUrl);
   const canvas=document.querySelector('canvas');canvas.width=composition.canvas.width;canvas.height=composition.canvas.height;
   const assets=Object.create(null),parts=[];
   window.appendAsset=chunk=>{const b=atob(chunk),buf=new Uint8Array(b.length);for(let i=0;i<b.length;i++)buf[i]=b.charCodeAt(i);parts.push(buf);};
   window.finishAsset=async ({id,mime})=>{const url=URL.createObjectURL(new Blob(parts.splice(0),{type:mime}));assets[id]=await engine.loadVisual(url,mime);};
   window.renderFrame=async frame=>{await engine.prepareFrame(composition,frame,assets);engine.drawFrame(canvas.getContext('2d'),composition,frame,assets);return canvas.toDataURL('image/png').split(',')[1];};
 },{source:await readFile(join(here,'../resources/js/engine.mjs'),'utf8'),composition:c});
 for(const [id,a] of visualAssets){for await(const chunk of createReadStream(a.path,{highWaterMark:1024**2}))await page.evaluate(b64=>window.appendAsset(b64),chunk.toString('base64'));await page.evaluate(d=>window.finishAsset(d),{id,mime:a.mime});}
 encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(c.fps),'-vcodec','png','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',visual],{stdio:['pipe','ignore','inherit']});
 const closed=new Promise((ok,bad)=>{encoder.once('error',bad);encoder.once('close',code=>code===0?ok():bad(Error('Encoder exit '+code)));});closed.catch(()=>{});encoder.stdin.on('error',()=>{});
 for(let i=0;i<c.durationFrames;i++){if(encoder.exitCode!==null)throw Error('Encoder stopped');const png=Buffer.from(await page.evaluate(f=>window.renderFrame(f),i),'base64');if(!encoder.stdin.write(png))await Promise.race([once(encoder.stdin,'drain'),closed.then(()=>{throw Error('Encoder stopped');})]);if(i%10===0)console.log('PROGRESS '+Math.floor(90*i/c.durationFrames));}
 encoder.stdin.end();await closed;await browser.close();browser=null;
 const audio=[];const audioAvailability=new Map();
 if(!c.masterAudio?.muted){for(const t of c.tracks.filter(t=>!t.muted&&!(t.kind==='visual'&&t.hidden)))for(const clip of t.clips){const asset=data.assets[clip.assetId];if(!asset||!(clip.type==='audio'||(clip.type==='video'&&clip.style?.includeAudio)))continue;if(!audioAvailability.has(clip.assetId))audioAvailability.set(clip.assetId,(await probe(asset.path)).streams.some(s=>s.codec_type==='audio'));if(audioAvailability.get(clip.assetId))audio.push({clip,track:t,asset});else if(clip.type==='audio')throw Error('Audio asset does not contain an audio stream');}}
 const args=['-hide_banner','-loglevel','error','-y','-i',visual];
 if(audio.length){for(const a of audio)args.push('-i',a.asset.path);const filters=audio.map(({clip:a,track:t},i)=>{const gain=num(a.style?.gainDb,-60,12)+num(t.gainDb,-60,12),delay=Math.round(a.startFrame/c.fps*1000),duration=a.durationFrames/c.fps,fadeIn=num(a.style?.fadeInFrames,0,a.durationFrames)/c.fps,fadeOut=num(a.style?.fadeOutFrames,0,a.durationFrames)/c.fps;return `[${i+1}:a:0]atrim=start=${num(a.sourceStartFrame,0,18000)/c.fps}:duration=${duration},asetpts=PTS-STARTPTS,aresample=48000,volume=${gain}dB${fadeIn?',afade=t=in:st=0:d='+fadeIn:''}${fadeOut?',afade=t=out:st='+Math.max(0,duration-fadeOut)+':d='+fadeOut:''},adelay=${delay}:all=1[a${i}]`;});filters.push(audio.map((_,i)=>`[a${i}]`).join('')+`amix=inputs=${audio.length}:duration=longest:normalize=0,volume=${num(c.masterAudio?.gainDb,-60,12)}dB,alimiter=limit=0.95:latency=1,apad[mix]`);args.push('-filter_complex',filters.join(';'),'-map','0:v','-map','[mix]','-c:a','aac','-b:a','192k','-ar','48000');}else args.push('-map','0:v','-an');
 args.push('-c:v','copy','-t',String(c.durationFrames/c.fps),'-movflags','+faststart',partial);await run(args);
 const result=await probe(partial),v=result.streams.find(s=>s.codec_type==='video');
 if(!v||v.codec_name!=='h264'||v.width!==c.canvas.width||v.height!==c.canvas.height||Number(v.nb_frames)!==c.durationFrames||Math.abs(Number(result.format.duration)-c.durationFrames/c.fps)>1/c.fps||(audio.length&&!result.streams.some(s=>s.codec_type==='audio'&&s.codec_name==='aac')))throw Error('Rendered file failed integrity checks');
 await rename(partial,out);completed=true;console.log('PROGRESS 100');
}finally{if(encoder&&encoder.exitCode===null)encoder.kill();await browser?.close();if(!completed)await rm(partial,{force:true});await rm(work,{recursive:true,force:true});}
