import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createComposition,itTemplates,IT_SERVICES,IT_STYLES,IT_OBJECTIVES} from '../resources/js/templates.mjs';
const browser=await chromium.launch({headless:true});const dir='test-artifacts/it-library';
try{
 await mkdir(dir,{recursive:true});const page=await browser.newPage({viewport:{width:1440,height:900}});await page.setContent('<canvas width="270" height="480"></canvas>');
 await page.evaluate(async source=>{const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const e=await import(url);URL.revokeObjectURL(url);window.capture=(c,f)=>{const cv=document.querySelector('canvas');cv.width=c.canvas.width>c.canvas.height?480:270;cv.height=Math.round(cv.width*c.canvas.height/c.canvas.width);e.drawFrame(cv.getContext('2d'),c,f);return cv.toDataURL('image/png');};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const capture=(c,f)=>page.evaluate(({c,f})=>window.capture(c,f),{c,f}),outputs=new Set(),cards=[];
 for(const [i,s] of IT_SERVICES.entries())for(const [j,style] of IT_STYLES.entries()){
  const t=itTemplates.find(t=>t.serviceId===s.id&&t.styleId===style.id&&t.objectiveId===IT_OBJECTIVES[(i+j)%3].id&&t.format===(j%2?'multi':'campaign'));
  const c=createComposition('9:16',10,t.id),a=await capture(c,125),b=await capture(c,265);
  assert.equal(a,await capture(c,125),t.id+' deterministic');assert.notEqual(a,b,t.id+' changing frames');assert.ok(!outputs.has(a),t.id+' distinct cover');outputs.add(a);
  await writeFile(dir+'/'+t.id+'.png',Buffer.from(a.split(',')[1],'base64'));cards.push({image:a,title:t.title});
  if(j===0)await capture(createComposition('16:9',5,t.id),60);
 }
 assert.equal(outputs.size,48);
 await page.setContent('<body style="background:#161822;color:#fff;font:14px Arial;padding:24px"><h1>IT and software service collection</h1><div id="grid" style="display:grid;grid-template-columns:repeat(6,1fr);gap:14px"></div></body>');
 await page.evaluate(cards=>{const grid=document.querySelector('#grid');for(const a of cards){const box=document.createElement('div'),img=document.createElement('img'),label=document.createElement('p');img.src=a.image;img.style.width='100%';img.style.borderRadius='8px';label.textContent=a.title;box.append(img,label);grid.append(box);}},cards);
 await page.screenshot({path:dir+'/contact-sheet.png',fullPage:true});console.log('48 IT campaign covers rendered; 12 services and four styles represented.');
}finally{await browser.close();}
