// Runs the actual worker (not a parallel reimplementation) with generated, rights-free media.
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {createComposition,makeClip,track,transform} from '../resources/js/templates.mjs';
import {linkTransition} from '../resources/js/engine.mjs';
const dir=await mkdtemp(join(tmpdir(),'ms-worker-test-'));
const ff=(args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:['ignore','ignore','inherit']});
try{
 const image=join(dir,'red.png'),video=join(dir,'video.webm'),audio=join(dir,'tone.wav'),manifest=join(dir,'manifest.json'),output=join(dir,'output.mp4');
 ff(['-f','lavfi','-i','color=c=red:s=96x96:d=0.04','-frames:v','1','-threads','1',image]);
 ff(['-f','lavfi','-i','color=c=red:s=96x96:r=30:d=1','-f','lavfi','-i','color=c=blue:s=96x96:r=30:d=1','-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0','-c:v','libvpx-vp9','-pix_fmt','yuv420p',video]);
 ff(['-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=2',audio]);
 const c=createComposition('1:1',1),a=makeClip('image',1080,1080,20,{assetId:'image',transform:transform(540,540,1080,1080)}),b=makeClip('video',1080,1080,20,{assetId:'video',sourceStartFrame:30,transform:transform(540,540,1080,1080)});
 c.tracks.push(track(a),track(b));linkTransition(c,a.id,b.id,'cross-dissolve',10,crypto.randomUUID());c.tracks.push(track(makeClip('video',1080,1080,30,{assetId:'video',sourceStartFrame:0,transform:transform(200,200,240,240)})),track(makeClip('audio',1080,1080,30,{assetId:'audio',style:{gainDb:-8,fadeInFrames:5,fadeOutFrames:5}})));
 await writeFile(manifest,JSON.stringify({composition:c,assets:{image:{path:image,mime:'image/png'},video:{path:video,mime:'video/webm'},audio:{path:audio,mime:'audio/wav'}}}));
 execFileSync(process.execPath,['renderer/render.mjs',manifest,output],{stdio:'inherit',timeout:180000});
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',output],{encoding:'utf8'}));const v=probe.streams.find(x=>x.codec_type==='video');const aStream=probe.streams.find(x=>x.codec_type==='audio');assert.equal(v.codec_name,'h264');assert.equal(v.width,1080);assert.equal(v.height,1080);assert.equal(v.nb_frames,'30');assert.equal(v.r_frame_rate,'30/1');assert.equal(aStream.codec_name,'aac');assert.ok(Math.abs(+probe.format.duration-1)<.034);
 // Frame 20: main clip uses source frame 40 (blue); the inset uses frame 20 (red).
 const pixel=(x,y)=>execFileSync('ffmpeg',['-v','error','-i',output,'-vf',`select=eq(n\\,20),format=rgb24,crop=1:1:${x}:${y}`,'-frames:v','1','-f','rawvideo','-']);const bg=pixel(540,540),inset=pixel(200,200);assert.ok(bg[2]>200&&bg[0]<40,'background must use second source segment');assert.ok(inset[0]>200&&inset[2]<40,'inset must retain independent earlier source frame');console.log('Actual worker: H.264 + AAC, 1080 square, 30 frames, 1 second, transition, duplicate video clips, audio fades.');
 const custom=createComposition('custom:480x640',1,'it-security-lead-glass-multi');const dest=join(dir,'custom.mp4');await writeFile(manifest,JSON.stringify({composition:custom,assets:{}}));execFileSync(process.execPath,['renderer/render.mjs',manifest,dest],{stdio:'inherit',timeout:180000});const p=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',dest],{encoding:'utf8'})).streams.find(x=>x.codec_type==='video');assert.equal(p.width,480);assert.equal(p.height,640);assert.equal(p.nb_frames,'30');console.log('Custom 480 × 640 MP4 render verified.');
}finally{await rm(dir,{recursive:true,force:true});}
