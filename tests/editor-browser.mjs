// Full editor interaction smoke test against a running Laravel application.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.STUDIO_TEST_URL||'http://127.0.0.1:8000');
 await page.getByRole('button',{name:'Create an account',exact:true}).click();
 await page.locator('input[name=name]').fill('Editor test');
 await page.locator('input[name=email]').fill('editor-'+crypto.randomUUID()+'@example.test');
 await page.locator('input[name=password]').fill('test-password-12345');
 await page.getByRole('button',{name:'Create account',exact:true}).click();
 await page.getByRole('button',{name:'+ New project',exact:true}).click();
 await page.getByRole('button',{name:'Create project',exact:true}).click();
 await page.locator('.pro-editor').waitFor();
 await page.locator('.tools').getByRole('button',{name:'Text',exact:true}).click();
 await page.getByRole('button',{name:'+ Headline',exact:true}).click();
 const clip=page.locator('.visual-timeline .clip.selected');await clip.waitFor();
 const cv=page.locator('.interactive-canvas canvas');const box=await cv.boundingBox();assert.ok(box&&box.width>100&&box.height>100);
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5,{steps:8});await page.mouse.up();
 await page.locator('.selection-outline').waitFor();
 const handle=clip.locator('.trim-handle.right');const hb=await handle.boundingBox();assert.ok(hb);
 const rail=await page.locator('.visual-timeline .track-rail').first().boundingBox();assert.ok(rail);
 await page.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2);await page.mouse.down();await page.mouse.move(hb.x+hb.width/2-rail.width*.25,hb.y+hb.height/2,{steps:8});await page.mouse.up();
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.editor-bar .status')?.textContent==='Saved');
 const data=await page.evaluate(async()=>{const p=await (await fetch('/api/projects',{headers:{Accept:'application/json'}})).json();return (await fetch('/api/projects/'+p[0].id,{headers:{Accept:'application/json'}})).json();});
 const x=data.composition.tracks[0].clips[0];assert.ok(x.transform.x>data.composition.canvas.width*.55,'canvas drag persisted');assert.ok(x.durationFrames< data.composition.durationFrames*.85,'trim persisted');
 await page.getByRole('button',{name:'Zoom in',exact:true}).click();
 const widths=await page.locator('.timeline-content').evaluate(el=>({w:el.offsetWidth,p:el.parentElement.clientWidth}));assert.ok(widths.w>widths.p);
 assert.deepEqual(errors,[]);console.log('Editor workflow passed: sign-in, project, text, canvas drag, trim, save, zoom.');
}finally{await browser.close();}
