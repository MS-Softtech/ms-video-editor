import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createComposition,sectorTemplates,SECTORS,VISUAL_STYLES} from '../resources/js/templates.mjs';
import {CONCEPTS} from '../resources/js/sector-catalog.mjs';
const browser=await chromium.launch({headless:true});
const dir='test-artifacts/sector-library';
try{
 await mkdir(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.setContent('<canvas width="270" height="480"></canvas>');
 await page.evaluate(async source=>{const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const engine=await import(url);URL.revokeObjectURL(url);window.capture=(c,f)=>{const cv=document.querySelector('canvas');cv.width=c.canvas.width>c.canvas.height?480:270;cv.height=Math.round(cv.width*c.canvas.height/c.canvas.width);engine.drawFrame(cv.getContext('2d'),c,f);return cv.toDataURL('image/png');};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const capture=(c,f)=>page.evaluate(({c,f})=>window.capture(c,f),{c,f});
 const choose=(sector,format,concept,style)=>sectorTemplates.find(t=>t.sector===sector&&t.format===format&&t.conceptId===concept&&t.styleId===style);
 const byId=new Map();const include=t=>byId.set(t.id,t);
 SECTORS.forEach((s,i)=>{include(choose(s.id,'campaign',CONCEPTS[i%12].id,VISUAL_STYLES[i%10].id));include(choose(s.id,'multi',CONCEPTS[(i+4)%12].id,VISUAL_STYLES[(i+3)%10].id));});
 VISUAL_STYLES.forEach(s=>include(choose('luxury','campaign','hero',s.id)));
 CONCEPTS.forEach(c=>include(choose('technology','multi',c.id,'glass')));
 const outputs=new Set(),cards=[];
 for(const t of byId.values()){const c=createComposition('9:16',10,t.id),f=Math.round(c.durationFrames*.49),a=await capture(c,f),b=await capture(c,Math.round(c.durationFrames*.90));assert.equal(a,await capture(c,f),t.id+' deterministic');assert.notEqual(a,b,t.id+' animated');assert.ok(!outputs.has(a),t.id+' duplicate rendered cover');outputs.add(a);
  await writeFile(dir+'/'+t.id+'.png',Buffer.from(a.split(',')[1],'base64'));cards.push({image:a,title:t.title});
  if(t.styleId==='glass'||t.styleId==='neu-light'||t.styleId==='neu-dark'){const wide=createComposition('16:9',5,t.id);assert.ok((await capture(wide,60)).startsWith('data:image/png'));}}
 await page.setContent('<body style="background:#161822;color:#fff;font:14px Arial;padding:24px"><h1>Sector creative collection</h1><div id="grid" style="display:grid;grid-template-columns:repeat(6,1fr);gap:14px"></div></body>');
 await page.evaluate(cards=>{const grid=document.querySelector('#grid');for(const a of cards){const box=document.createElement('div'),img=document.createElement('img'),label=document.createElement('p');img.src=a.image;img.style.width='100%';img.style.borderRadius='8px';label.textContent=a.title;box.append(img,label);grid.append(box);}},cards);
 await page.screenshot({path:dir+'/contact-sheet.png',fullPage:true});
 console.log(byId.size+' sector covers rendered; all style families and sectors represented.');
}finally{await browser.close();}
