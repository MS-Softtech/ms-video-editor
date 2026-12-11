import React,{useEffect,useRef,useState} from 'react';
import {renderInBrowser,browserExportOptions} from './browser-export.mjs';
export function BrowserExportPanel({composition,assets,name,onClose}){
 const ref=useRef(null),controller=useRef(null),resultURL=useRef(null),mounted=useRef(true);
 const options=browserExportOptions(composition),[format,setFormat]=useState(options[0]?.id||''),[progress,setProgress]=useState(0),[phase,setPhase]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null);
 useEffect(()=>{mounted.current=true;ref.current?.showModal();return()=>{mounted.current=false;controller.current?.abort();if(resultURL.current)URL.revokeObjectURL(resultURL.current);};},[]);
 const close=()=>{controller.current?.abort();onClose();};
 const start=async()=>{if(controller.current)return;const ac=new AbortController();controller.current=ac;setBusy(true);setError('');setProgress(0);setResult(null);if(resultURL.current){URL.revokeObjectURL(resultURL.current);resultURL.current=null;}
  try{const output=await renderInBrowser(composition,assets,{format,signal:ac.signal,onProgress:(n,p)=>{if(mounted.current){setProgress(n);setPhase(p);}}});if(!mounted.current)return;const url=URL.createObjectURL(output.blob);resultURL.current=url;setResult({url,format:output.format,size:output.blob.size});}
  catch(e){if(mounted.current)setError(e.name==='AbortError'?'Export cancelled.':e.message||String(e));}
  finally{controller.current=null;if(mounted.current)setBusy(false);}
 };
 return <dialog ref={ref} className="campaign-preview-dialog browser-export-dialog" onCancel={e=>{e.preventDefault();close();}}><section className="campaign-preview-content"><header><div><small>LOCAL DEVICE · NO SERVER RENDER</small><h2>Export video in browser</h2></div><button aria-label="Close browser export" onClick={close}>×</button></header>
 <p className="muted">{composition.canvas.width} × {composition.canvas.height} · {composition.durationFrames/composition.fps}s · target 30 FPS</p>
 <p>Keep this tab visible. Encoding uses your device and may take longer on complex projects. MP4 is offered only when the browser supports H.264 recording (and AAC when audio is present).</p>
 {options.length?<label>Video format<select aria-label="Browser video format" value={format} disabled={busy} onChange={e=>setFormat(e.target.value)}>{options.map(o=><option key={o.id} value={o.id}>{o.id==='mp4'?'MP4 (H.264)':'WebM'}</option>)}</select></label>:<p role="alert">This browser has no supported video recorder. Try a current Chrome, Edge or Safari, or use server export.</p>}
 {options.length>0&&!options.some(o=>o.id==='mp4')&&<p className="muted">MP4 encoding is not supported on this device. WebM is available instead.</p>}
 {busy&&<><progress max="100" value={progress}/><small>{phase} · {progress}%</small><button onClick={()=>controller.current?.abort()}>Cancel export</button></>}
 {error&&<p role="alert" className="notice">{error}</p>}
 {!busy&&options.length>0&&<button className="primary" onClick={start}>Start browser export</button>}
 {result&&<a className="primary" download={(name||'advertisement').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,80)+'.'+result.format} href={result.url}>Download {result.format.toUpperCase()} · {(result.size/1048576).toFixed(1)} MB</a>}
 <small>Browser downloads are not stored in server export history. The server-rendered MP4 remains the frame-accurate option.</small></section></dialog>;
}
