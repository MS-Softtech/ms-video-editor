import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {templates,createComposition} from '../resources/js/templates.mjs';
const browser=await chromium.launch({headless:true});
const out='test-artifacts/premium-templates';
try{
 await mkdir(out,{recursive:true});
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.setContent('<canvas width="270" height="480"></canvas>');
 await page.evaluate(async source=>{const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const engine=await import(url);URL.revokeObjectURL(url);window.capture=(c,f)=>{const canvas=document.querySelector('canvas');canvas.width=c.canvas.width>c.canvas.height?480:270;canvas.height=Math.round(canvas.width*c.canvas.height/c.canvas.width);engine.drawFrame(canvas.getContext('2d'),c,f);return canvas.toDataURL('image/png');};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const capture=(c,f)=>page.evaluate(({c,f})=>window.capture(c,f),{c,f});
 const covers=new Set(),cards=[];
 for(const t of templates.filter(t=>t.premium)){
  const c=createComposition('9:16',10,t.id),frames=[Math.round(c.durationFrames*.15),Math.round(c.durationFrames*.51),Math.round(c.durationFrames*.9)];
  const images=[];for(const f of frames){const png=await capture(c,f);assert.equal(png,await capture(c,f),t.id+' deterministic');images.push(png);}
  assert.equal(new Set(images).size,3,t.id+' three different scenes');covers.add(images[1]);
  await writeFile(out+'/'+t.id+'.png',Buffer.from(images[1].split(',')[1],'base64'));
  cards.push({title:t.title,image:images[1]});
  const wide=createComposition('16:9',10,t.id);await capture(wide,Math.round(wide.durationFrames*.51));
 }
 assert.equal(covers.size,17);
 await page.setContent('<body style="background:#151722;color:white;font:14px Arial;padding:24px"><h1>MS Studio — Campaign collection</h1><div id="grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px"></div></body>');
 await page.evaluate(cards=>{const g=document.querySelector('#grid');for(const card of cards){const div=document.createElement('div'),img=document.createElement('img'),label=document.createElement('p');img.src=card.image;img.style.width='100%';img.style.borderRadius='8px';label.textContent=card.title;div.append(img,label);g.append(div);}},cards);
 await page.screenshot({path:out+'/collection.png',fullPage:true});
 console.log('17 campaign covers and 51 scene frames rendered deterministically; portrait and landscape smoke passed.');
}finally{await browser.close();}
