import React,{useEffect,useRef,useState} from 'react';
import {drawFrame} from './engine.mjs';
import {SizePicker} from './design-panel.jsx';
import {designContext,compileDesignPlan,chooseDesignMode,auditGeneratedCopy} from './ai-design.mjs';
import {portableComposition,projectJSON,mediaSlots,stringifyJSON} from './json-project.mjs';
const samples=[
 'Create a premium software development advertisement. Brand: MS Softtech. Highlight web development, mobile apps and cloud services. Glassmorphism, blue gradients, animated headlines and a contact CTA.',
 'Create a luxury perfume launch, with a cinematic black and gold background, gold dust, product photo placeholder and elegant animated typography.',
 'Create a vibrant restaurant promotion with three product image slots, a bold headline, warm colors and a clear order-now CTA.'
];
export function AiStudio({provider,model,projects,loadProject,generate,research,validateJson,importProject}){
 const [mode,setMode]=useState('auto'),[websiteResearch,setWebsiteResearch]=useState(true),[prompt,setPrompt]=useState(''),[size,setSize]=useState('9:16'),[seconds,setSeconds]=useState(15),[source,setSource]=useState('generated'),[result,setResult]=useState(null),[meta,setMeta]=useState(null),[frame,setFrame]=useState(0),[playing,setPlaying]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const canvas=useRef(null),active=useRef(false),preview=useRef(null);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 useEffect(()=>{preview.current=result?portableComposition(result.composition):null;},[result]);
 useEffect(()=>{if(canvas.current&&preview.current)drawFrame(canvas.current.getContext('2d'),preview.current,frame,{});},[frame,result]);
 useEffect(()=>{if(!playing||!result)return;const start=performance.now(),base=frame;let raf;const tick=now=>{setFrame((base+Math.floor((now-start)*result.composition.fps/1000))%result.composition.durationFrames);raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[playing,result]);
 const run=async()=>{
  if(busy||!prompt.trim())return;
  setPlaying(false);setBusy(true);setError('');setNotice('');
  try{
   let base=null,actualSize=size,actualSeconds=seconds;
   if(mode==='modify'){base=source==='generated'?result:await loadProject(source);if(!base)throw Error('Generate a design or select a saved project first.');const c=base.composition;actualSize='custom:'+c.canvas.width+'x'+c.canvas.height;actualSeconds=Math.max(1,Math.min(60,Math.round(c.durationFrames/c.fps)));}
   // Public source research happens before local template ranking, with no AI call.
   const hasWebsite=/(?:https?:\/\/|\bwww\.|\b(?:website|web\s*site|url)\s*[:=]\s*[a-z0-9.-]+\.[a-z]{2,})/i.test(prompt);
   let sourceData=null;
   if(websiteResearch&&hasWebsite){const res=await research({prompt:prompt.trim()});sourceData=res.source;}
   const brief=prompt+(sourceData?.text?'\n'+sourceData.text:'');
   const actualMode=mode==='auto'?chooseDesignMode(brief):mode;
   const context=designContext(brief,actualMode,actualSize,actualSeconds,base);
   if(actualMode==='modify'&&!context.layers.length)throw Error('There are no visible, unlocked visual layers to modify.');
   const response=await generate({prompt:prompt.trim(),mode:actualMode,size:actualSize,seconds:actualSeconds,context,websiteResearch});
   const compiled=compileDesignPlan(response.plan,{mode:actualMode,size:actualSize,seconds:actualSeconds,context,base});
   const issues=auditGeneratedCopy(compiled,response.plan,context,prompt);
   if(issues.length)throw Error('The model returned incomplete text. '+issues.slice(0,5).join('; ')+'. Try Original design or revise your prompt. No project was created.');
   await validateJson(compiled);
   if(!active.current)return;
   setResult(compiled);setFrame(Math.floor(compiled.composition.durationFrames*.45));setMeta(response);setNotice('Design validated · '+(actualMode==='template'?'Smart template':actualMode==='original'?'Original design':'Revision')+'. Preview and open it in the editor when ready.');
  }catch(e){if(active.current)setError(e.message||String(e));}finally{if(active.current)setBusy(false);}
 };
 const open=async()=>{if(!result||busy)return;setBusy(true);setPlaying(false);setError('');try{await importProject(result);}catch(e){setError(e.message||String(e));}finally{if(active.current)setBusy(false);}};
 const download=()=>{const url=URL.createObjectURL(new Blob([stringifyJSON(projectJSON(result.name,result.composition))],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ai-design.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};
 const c=result?.composition,slots=result?mediaSlots(c):[],scale=c?Math.min(1,640/Math.max(c.canvas.width,c.canvas.height)):1;
 return <div className="ai-studio-page"><section className="ai-intro"><div><p className="eyebrow">MS STUDIO / PROMPT DESIGN</p><h2>Describe it. Design it. Make it yours.</h2><p>Generate an editable video composition using your installed component library, not a separate AI video renderer.</p></div><div className="ai-provider"><strong>{provider}</strong><small>{model}</small></div></section>
 <div className="ai-workspace"><section className="panel ai-controls"><h2>Design brief</h2><div className="ai-modes">{[['auto','Automatic','Choose the best approach'],['template','Smart template','Customize a matching design'],['original','Original design','Create a new layer structure'],['modify','Modify design','Revise a generated or saved project']].map(([id,label,sub])=><button type="button" key={id} className={mode===id?'active':''} disabled={busy} onClick={()=>{setMode(id);setError('');}}><strong>{label}</strong><small>{sub}</small></button>)}</div>
 {mode==='modify'?<label>Design to modify<select aria-label="Design to modify" disabled={busy} value={source} onChange={e=>setSource(e.target.value)}><option value="generated">Current generated design</option>{projects.map(p=><option key={p.id} value={String(p.id)}>{p.name}</option>)}</select></label>:<div className="ai-size"><SizePicker value={size} onChange={setSize} label="AI canvas size"/><label>Duration (seconds)<input aria-label="AI duration" type="number" min="1" max="60" value={seconds} disabled={busy} onChange={e=>setSeconds(Math.max(1,Math.min(60,Math.round(Number(e.target.value)||1))))}/></label></div>}
 <label>Your prompt<textarea aria-label="AI design prompt" maxLength={1800} rows={7} value={prompt} disabled={busy} placeholder={mode==='modify'?'Change the headline, use gold typography and animate the image from the left…':'Describe the brand, product, audience, visual style, copy and motion…'} onChange={e=>setPrompt(e.target.value)}/></label><div className="ai-hints"><small>{prompt.length}/1800 characters · One provider request per uncached generation</small>{mode!=='modify'&&<div className="ai-samples">{samples.map((s,i)=><button key={s} disabled={busy} onClick={()=>setPrompt(s)}>{['IT company','Luxury launch','Restaurant'][i]}</button>)}</div>}</div>
 <label className="ai-research-toggle"><input type="checkbox" checked={websiteResearch} disabled={busy} onChange={e=>setWebsiteResearch(e.target.checked)}/> Read public website content when a URL is included</label><p className="muted">Describe any industry, product, event or design. Only your prompt, relevant layer summaries, preset names and an optional public website excerpt are sent to the configured provider. Private or JavaScript-only pages may be unavailable; paste their content instead. Do not include confidential information unless its data terms permit it.</p>
 <button className="primary ai-generate" disabled={busy||!prompt.trim()} onClick={run}>{busy?'Generating / validating…':'Generate design'}</button>{error&&<p role="alert" className="notice">{error}</p>}{notice&&<p role="status" className="json-status">{notice}</p>}
 <small>Requests may be billed by your configured provider. No automatic retries or paid fallback. Manual JSON Studio stays available.</small></section>
 <section className="panel ai-result"><div className="ai-result-heading"><h2>Design preview</h2>{result&&<small>{c.canvas.width} × {c.canvas.height} · {(c.durationFrames/30).toFixed(1)}s</small>}</div>
 {result?<><div className="ai-canvas"><canvas ref={canvas} width={Math.round(c.canvas.width*scale)} height={Math.round(c.canvas.height*scale)}/></div><label>Preview time · {(frame/30).toFixed(2)}s<input aria-label="AI preview time" type="range" min="0" max={c.durationFrames-1} value={frame} onChange={e=>{setPlaying(false);setFrame(+e.target.value);}}/></label><div className="json-toolbar"><button onClick={()=>setPlaying(p=>!p)}>{playing?'Pause preview':'Play preview'}</button><button onClick={()=>{setPlaying(false);setFrame(0);}}>Restart</button><button disabled={busy} onClick={()=>{setMode('modify');setSource('generated');setPrompt('');}}>Revise with AI</button></div><strong>{result.name}</strong><details><summary>Review all generated text</summary><div className="ai-copy-review">{c.tracks.flatMap(t=>t.clips.filter(x=>x.type==='text').map(x=><div key={x.id}><small>{x.name}</small><span>{x.text}</span></div>))}</div></details><small>{c.tracks.length} tracks · {slots.filter(s=>s.required).length} required media slots · {slots.filter(s=>!s.required).length} optional artwork replacements</small><small>Preview uses placeholders for source media. All layers remain editable; attach required media before exporting.</small>
 {meta?.source&&<p className="muted">Public text source: {meta.source.url}</p>}{meta&&<div className="ai-usage"><small>{meta.cached?'Cached plan · No new model request':'Provider token usage (when reported)'}</small><span>Input: {meta.usage?.input??'—'} · Output: {meta.usage?.output??'—'} · Total: {meta.usage?.total??'—'}</span></div>}
 <button disabled={busy} onClick={download}>Download project JSON</button><details><summary>Compact AI plan</summary><pre>{stringifyJSON(meta?.plan||{})}</pre></details><button disabled={busy} className="primary" onClick={open}>Create project & open editor</button></>:<div className="ai-empty"><span>✦</span><h3>Your design will appear here</h3><p>Generate a design, play its animation, then edit the result or download its JSON.</p></div>}</section></div></div>;
}
