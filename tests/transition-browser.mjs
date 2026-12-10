import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {TRANSITIONS,linkTransition} from '../resources/js/engine.mjs';
import {createComposition,makeClip,track,transform} from '../resources/js/templates.mjs';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage();await page.setContent('<canvas width="96" height="96"></canvas>');
 await page.evaluate(async source=>{const u=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const {drawFrame}=await import(u);URL.revokeObjectURL(u);window.pixels=(c,f)=>{const ctx=document.querySelector('canvas').getContext('2d');drawFrame(ctx,c,f);return Array.from(ctx.getImageData(0,0,96,96).data);};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const pixels=(c,f)=>page.evaluate(({c,f})=>window.pixels(c,f),{c,f});
 const solid=(r,g,b)=>Array.from({length:96*96*4},(_,i)=>[r,g,b,255][i%4]);
 for(const p of TRANSITIONS){const c=createComposition('1:1',2);c.canvas={width:96,height:96,background:'#000000'};const a=makeClip('shape',96,96,30,{style:{fill:'#ff0000'},transform:transform(48,48,96,96)}),b=makeClip('shape',96,96,30,{style:{fill:'#0000ff'},transform:transform(48,48,96,96)});c.tracks.push(track(a),track(b));linkTransition(c,a.id,b.id,p,11,crypto.randomUUID());assert.deepEqual(await pixels(c,19),solid(255,0,0),`${p} start`);assert.deepEqual(await pixels(c,29),solid(0,0,255),`${p} end`);const mid=await pixels(c,24);assert.deepEqual(mid,await pixels(c,24),`${p} deterministic`);assert.notDeepEqual(mid,solid(255,0,0),`${p} midpoint`);assert.notDeepEqual(mid,solid(0,0,255),`${p} midpoint`);if(p==='cross-dissolve'){assert.ok(Math.abs(mid[0]-128)<=1&&Math.abs(mid[2]-128)<=1,'opaque crossfade');a.transform.opacity=.5;b.transform.opacity=.5;const trans=await pixels(c,24);assert.ok(Math.abs(trans[0]-64)<=1&&Math.abs(trans[2]-64)<=1,'premultiplied alpha crossfade');}}
 console.log('20 transition pixel endpoint, midpoint and determinism checks passed');
}finally{await browser.close();}
