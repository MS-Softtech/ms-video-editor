import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {BACKGROUND_EFFECTS} from '../resources/js/engine.mjs';
import {createComposition,motionPacks,atmosphereClip,track,multiImageTracks} from '../resources/js/templates.mjs';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.setContent('<canvas width="270" height="480"></canvas>');
 await page.evaluate(async source=>{const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const engine=await import(url);URL.revokeObjectURL(url);const assets={};for(const [id,col] of [['first','#ff2222'],['second','#22ff22'],['third','#2222ff']]){const a=document.createElement('canvas');a.width=100;a.height=100;a.getContext('2d').fillStyle=col;a.getContext('2d').fillRect(0,0,100,100);assets[id]=a;}window.capture=(c,f)=>{const canvas=document.querySelector('canvas');engine.drawFrame(canvas.getContext('2d'),c,f,assets);return canvas.toDataURL('image/png');};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const capture=(c,f)=>page.evaluate(({c,f})=>window.capture(c,f),{c,f});
 const blank=createComposition('9:16',3),empty=await capture(blank,20),unique=new Set();
 for(const id of BACKGROUND_EFFECTS){const c=structuredClone(blank),x=atmosphereClip(c,id);c.tracks.push(track(x));const a=await capture(c,20),b=await capture(c,48);assert.notEqual(a,empty,id+' visible');assert.notEqual(a,b,id+' animated');assert.equal(a,await capture(c,20),id+' deterministic');unique.add(a);x.style.intensity=0;assert.equal(await capture(c,20),empty,id+' zero density');}
 assert.equal(unique.size,10);
 const images=[{id:'first',mime:'image/png'},{id:'second',mime:'image/png'},{id:'third',mime:'image/png'}];
 const c=createComposition('9:16',5);c.tracks.push(...multiImageTracks(c,images,'converge',0,12));
 const initial=await capture(c,0),settled=await capture(c,100);assert.notEqual(initial,settled);assert.equal(settled,await capture(c,100));
 const pixels=await page.evaluate(c=>{window.capture(c,100);const ctx=document.querySelector('canvas').getContext('2d');return c.tracks.map(t=>{const p=t.clips[0].transform;return Array.from(ctx.getImageData(Math.floor(p.x/c.canvas.width*270),Math.floor(p.y/c.canvas.height*480),1,1).data);});},c);
 assert.deepEqual(pixels,[[255,34,34,255],[34,255,34,255],[34,34,255,255]]);
 await mkdir('test-artifacts/motion-packs',{recursive:true});for(const t of motionPacks){const p=createComposition('9:16',10,t.id);const a=await capture(p,15),b=await capture(p,150);assert.notEqual(a,b,t.id+' motion');assert.equal(b,await capture(p,150));await writeFile('test-artifacts/motion-packs/'+t.id+'.png',Buffer.from(b.split(',')[1],'base64'));}
 console.log('10 animated backgrounds, real image convergence and 10 motion pack previews passed');
}finally{await browser.close();}
