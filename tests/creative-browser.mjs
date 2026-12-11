import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {TEXT_DESIGNS,applyTextDesign,ALL_MOTIONS,motionPhase} from '../resources/js/engine.mjs';
import {createComposition,makeClip,track,transform} from '../resources/js/templates.mjs';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();await page.setContent('<canvas width="320" height="180"></canvas>');
 await page.evaluate(async source=>{const u=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));const e=await import(u);URL.revokeObjectURL(u);window.capture=(c,f)=>{const canvas=document.querySelector('canvas');e.drawFrame(canvas.getContext('2d'),c,f);return canvas.toDataURL('image/png');};},await readFile(new URL('../resources/js/engine.mjs',import.meta.url),'utf8'));
 const capture=(c,f)=>page.evaluate(({c,f})=>window.capture(c,f),{c,f});
 const c=createComposition('16:9',3);c.canvas={width:320,height:180,background:'#191a26'};
 const x=makeClip('text',320,180,90,{text:'Aa',transform:transform(160,90,300,160),style:{fontSize:70,fill:'#ffffff',align:'center',bold:true}});c.tracks.push(track(x));
 const empty=structuredClone(c);empty.tracks=[];const bg=await capture(empty,30);const outputs=new Set();
 for(const p of TEXT_DESIGNS){applyTextDesign(x,p.id);const a=await capture(c,30);assert.notEqual(a,bg,p.id+' visible');assert.equal(a,await capture(c,30),p.id+' deterministic');outputs.add(a);}
 assert.equal(outputs.size,TEXT_DESIGNS.length,'all designs visually distinct');
 applyTextDesign(x,'rainbow');assert.notEqual(await capture(c,15),await capture(c,45),'animated gradient varies over time');
 applyTextDesign(x,'classic');
 x.text='HELLO WORLD';
 x.motions=[{presetId:'text.typewriter@1',phase:'enter',durationFrames:30}];assert.equal(await capture(c,0),bg);assert.notEqual(await capture(c,15),await capture(c,29));
 for(const id of ALL_MOTIONS){x.motions=[{presetId:'text.'+id+'@1',phase:motionPhase(id),durationFrames:30}];const f=motionPhase(id)==='exit'?75:15;assert.equal(await capture(c,f),await capture(c,f),id);}
 console.log('24 text designs, animated gradient, typewriter, and 40 motion determinism checks passed');
}finally{await browser.close();}
