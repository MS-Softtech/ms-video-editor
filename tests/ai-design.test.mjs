import test from 'node:test';
import assert from 'node:assert/strict';
import {designContext,compileDesignPlan,shortlistTemplates,designVocabulary} from '../resources/js/ai-design.mjs';
import {createComposition} from '../resources/js/templates.mjs';
import {mediaSlots} from '../resources/js/json-project.mjs';
import {validateTimeline,ALL_MOTIONS} from '../resources/js/engine.mjs';
import {SIZE_PRESETS} from '../resources/js/design-tools.mjs';
const sample={version:1,mode:'original',name:'Original IT ad',background:'#102139',layers:[
 {kind:'shape',label:'Backdrop',shape:'surface-backdrop',surface:'aurora',color:'#102139',accent:'#66b9ee',x:500,y:500,w:1000,h:1000},
 {kind:'atmosphere',label:'Stars',atmosphere:'starfield',color:'#ffffff'},
 {kind:'text',label:'Headline',text:'BUILD BETTER SOFTWARE',design:'glass',x:500,y:180,w:850,h:140,enter:'fade-up'},
 {kind:'artwork',label:'Dashboard',artwork:'it-code',x:500,y:500,w:800,h:400,enter:'fly-from-left'},
 {kind:'image',label:'Screenshot',x:500,y:760,w:600,h:100,start:.1},
 {kind:'text',label:'CTA',text:'Contact us',x:500,y:900,w:800,h:80,start:.5,enter:'scale-in'},
 {kind:'audio',label:'Music',start:0,end:1}
]};
test('original AI plans compile to valid editable projects at all sizes',()=>{for(const size of [...SIZE_PRESETS.map(x=>x.id),'custom:320x320','custom:1000x1000'])for(const seconds of [1,15,60]){const p=compileDesignPlan(sample,{mode:'original',size,seconds,context:designContext('IT','original',size,seconds)});assert.equal(validateTimeline(p.composition),true);assert.equal(mediaSlots(p.composition).filter(x=>x.required).length,2);assert.equal(p.composition.durationFrames,seconds*30);assert.equal(p.composition.tracks.length,7);}});
test('shortlist is small, relevant and uses actual layer references',()=>{const candidates=shortlistTemplates('Software development company cloud IT glassmorphism multi-image','9:16',15);assert.equal(candidates.length,4);assert.ok(candidates.some(x=>x.id.startsWith('it-')));const t=candidates[0],layer=t.layers.find(x=>x.type==='text');const p=compileDesignPlan({version:1,mode:'template',name:'New copy',templateId:t.id,edits:[{ref:layer.ref,text:'MS SOFTTECH',enter:'fade-up'}]},{mode:'template',size:'9:16',seconds:15,context:{candidates}});assert.ok(p.composition.tracks.flatMap(t=>t.clips).some(x=>x.text==='MS SOFTTECH'));assert.equal(validateTimeline(p.composition),true);});
test('modify preserves IDs, media and all unmodified content',()=>{const base=compileDesignPlan(sample,{mode:'original',size:'9:16',seconds:15,context:{}}),before=JSON.stringify(base),context=designContext('Change headline','modify','9:16',15,base),ref=context.layers.find(x=>x.label==='Headline').ref;const p=compileDesignPlan({version:1,mode:'modify',name:'Revised',edits:[{ref,text:'NEW HEADLINE',color:'#ffdd00',exit:'fade-out'}]},{mode:'modify',size:'9:16',seconds:15,context,base});assert.equal(JSON.stringify(base),before);assert.deepEqual(p.composition.tracks.map(t=>t.id),base.composition.tracks.map(t=>t.id));assert.deepEqual(p.composition.tracks[4],base.composition.tracks[4]);assert.equal(p.composition.tracks[2].clips[0].text,'NEW HEADLINE');assert.equal(p.composition.tracks[2].clips[0].style.fill,'#ffdd00');});
test('invalid plans and unknown fields are rejected',()=>{const opts={mode:'original',size:'9:16',seconds:15,context:{}};const bad=structuredClone(sample);bad.layers[2].enter='arbitrary-script';assert.throws(()=>compileDesignPlan(bad,opts));bad.layers[2].enter='fade-up';bad.layers[2].x=0;assert.throws(()=>compileDesignPlan(bad,opts),/bounds/);bad.layers[2].x=500;bad.layers[2].url='https://example.test';assert.throws(()=>compileDesignPlan(bad,opts),/Unsupported plan property/);const v=designVocabulary();assert.equal(v.enter.length+v.loop.length+v.exit.length,ALL_MOTIONS.length);});
