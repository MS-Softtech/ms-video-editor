import {verifySignup} from './browser-signup.mjs';
// Actual Laravel browser mode, local IndexedDB media, download, and FFprobe verification.
import {chromium} from 'playwright';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'studio-device-export-')),browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});page.setDefaultTimeout(60000);
 const requests=[],errors=[];page.on('request',r=>{if(r.method()==='POST')requests.push(new URL(r.url()).pathname);});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.STUDIO_TEST_URL||'http://127.0.0.1:8001');
 await page.getByRole('button',{name:'Create an account',exact:true}).click();
 await page.locator('input[name=name]').fill('Browser mode test');
 const signupEmail='browser-'+crypto.randomUUID()+'@example.test';await page.locator('input[name=email]').fill(signupEmail);
 await page.locator('input[name=password]').fill('test-password-12345');
 await page.getByRole('button',{name:'Create account',exact:true}).click();
 await verifySignup(page,signupEmail);
 await page.getByRole('button',{name:'+ New project',exact:true}).click();
 await page.getByLabel('Name',{exact:true}).fill('Local export test');
 await page.getByLabel('Canvas size',{exact:true}).selectOption('custom');
 await page.locator('.custom-size').getByLabel('Width',{exact:true}).fill('480');
 await page.locator('.custom-size').getByLabel('Height',{exact:true}).fill('640');
 await page.getByRole('button',{name:'Apply size',exact:true}).click();
 await page.getByLabel('Duration (seconds)',{exact:true}).fill('2');
 await page.getByRole('button',{name:'Create project',exact:true}).click();
 await page.locator('.pro-editor').waitFor();
 const png=join(dir,'red.png'),wav=join(dir,'tone.wav');
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','color=c=red:s=96x96:d=0.04','-frames:v','1','-threads','1',png]);
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=3',wav]);
 await page.locator('.library input[type=file]').first().setInputFiles(png);
 await page.waitForFunction(()=>document.querySelectorAll('.visual-timeline .clip').length===1);
 await page.locator('.tools').getByRole('button',{name:'Audio',exact:true}).click();
 await page.locator('.library input[type=file]').first().setInputFiles(wav);
 await page.waitForFunction(()=>document.querySelectorAll('.visual-timeline .clip').length===2);
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.editor-bar .status')?.textContent==='Saved');
 const metadata=await page.evaluate(async()=>{const p=await (await fetch('/api/projects',{headers:{Accept:'application/json'}})).json();return (await fetch('/api/projects/'+p[0].id,{headers:{Accept:'application/json'}})).json();});
 assert.equal(metadata.composition.canvas.width,480);assert.equal(metadata.composition.canvas.height,640);
 assert.ok(metadata.composition.tracks.flatMap(t=>t.clips).every(x=>x.localAsset===true));
 assert.equal((await page.evaluate(async()=>await(await fetch('/api/assets',{headers:{Accept:'application/json'}})).json())).length,0);
 await page.locator('.editor-bar').getByRole('button',{name:'Projects',exact:true}).click();await page.reload();
 await page.getByRole('button',{name:/Local export test/}).click();await page.locator('.pro-editor').waitFor();
 await page.getByRole('button',{name:'Browser export ↗',exact:true}).click();
 const picker=page.getByLabel('Browser video format',{exact:true});await picker.waitFor();
 const formats=await picker.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));assert.ok(formats.length>0);
 const selected=formats.includes('webm')?['webm',...(formats.includes('mp4')?['mp4']:[])]:formats;
 for(const format of selected){await picker.selectOption(format);await page.getByRole('button',{name:'Start browser export',exact:true}).click();
  const link=page.getByRole('link',{name:new RegExp('Download '+format.toUpperCase())});await link.waitFor();
  const downloadPromise=page.waitForEvent('download');await link.click();const dl=await downloadPromise;const path=join(dir,'browser.'+format);await dl.saveAs(path);
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',path],{encoding:'utf8'}));const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');assert.equal(v.width,480);assert.equal(v.height,640);assert.ok(Number(v.nb_read_frames)>=20,'video has recorded frames');assert.ok(a,'audio track present');if(format==='mp4'){assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');}
  const pix=execFileSync('ffmpeg',['-v','error','-ss','0.5','-i',path,'-vf','format=rgb24,crop=1:1:240:320','-frames:v','1','-f','rawvideo','-']);assert.ok(pix[0]>160&&pix[1]<80,'red local image rendered');console.log('Local '+format+' export verified with audio and 480×640 video.');
 }
 assert.ok(!requests.some(x=>x==='/api/assets'||/^\/api\/projects\/\d+\/exports$/.test(x)),'no media upload or server export');assert.deepEqual(errors,[]);
}finally{await browser.close();await rm(dir,{recursive:true,force:true});}
