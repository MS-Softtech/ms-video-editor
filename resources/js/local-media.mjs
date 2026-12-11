// IndexedDB media storage for browser mode. No media bytes are sent to Laravel.
const DB='ms-video-studio-media-v1',STORE='assets',MAX_FILE=50*1024*1024,MAX_SOURCE_SECONDS=600;
const urls=new Map();
function database(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'key'}).createIndex('owner','owner');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Device media storage is unavailable'));req.onblocked=()=>reject(Error('Close other Studio tabs and retry'));});}
async function tx(mode,action){const db=await database();try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode);let result;const req=action(t.objectStore(STORE));req.onsuccess=()=>{result=req.result;};t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error||req.error||Error('Device storage failed'));t.onabort=()=>reject(t.error||Error('Device storage aborted'));});}finally{db.close();}}
export function assetUrl(a){return a.local?a.url:'/api/assets/'+encodeURIComponent(a.id)+'/media';}
function present(row){let url=urls.get(row.key);if(!url){url=URL.createObjectURL(row.blob);urls.set(row.key,url);}const {blob,key,owner,...meta}=row;return {...meta,local:true,url};}
export function releaseLocalUrls(){for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();}
export async function listLocalAssets(owner){return (await tx('readonly',store=>store.index('owner').getAll(String(owner)))).sort((a,b)=>b.createdAt-a.createdAt).map(present);}
export async function storeLocalAsset(owner,file){
 if(!owner)throw Error('Sign in before adding media');if(!file.size||file.size>MAX_FILE)throw Error('Select media up to 50 MiB.');
 const mime=({'audio/x-m4a':'audio/mp4','audio/x-wav':'audio/wav','audio/mp3':'audio/mpeg'})[file.type]||file.type;
 if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/mpeg','audio/wav','audio/ogg','audio/mp4','audio/webm'].includes(mime))throw Error('Unsupported file type. Use JPG, PNG, WebP, MP4, WebM, MP3, WAV, OGG or M4A.');
 const url=URL.createObjectURL(file),meta={width:null,height:null,duration_frames:null,has_audio:null};
 try{if(mime.startsWith('image/')){const img=new Image();img.src=url;await img.decode();meta.width=img.naturalWidth;meta.height=img.naturalHeight;if(meta.width*meta.height>24000000)throw Error('Image exceeds 24 megapixels.');}
 else{const media=document.createElement(mime.startsWith('video/')?'video':'audio');media.preload='metadata';try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Media metadata timed out')),12000);media.onloadedmetadata=()=>{clearTimeout(timer);resolve();};media.onerror=()=>{clearTimeout(timer);reject(Error('Your browser cannot decode this media'));};media.src=url;});if(!Number.isFinite(media.duration)||media.duration<=0||media.duration>MAX_SOURCE_SECONDS)throw Error('Source media must be between 1 frame and 10 minutes.');meta.duration_frames=Math.floor(media.duration*30);if(meta.duration_frames<1)throw Error('Source media is shorter than one frame.');if(mime.startsWith('video/')){meta.width=media.videoWidth;meta.height=media.videoHeight;if(!meta.width||!meta.height||Math.max(meta.width,meta.height)>4096||meta.width*meta.height>9000000)throw Error('Video exceeds supported source dimensions.');}else meta.has_audio=true;}
 finally{media.onloadedmetadata=null;media.onerror=null;media.removeAttribute('src');media.load();}}
 }finally{URL.revokeObjectURL(url);}
 const id=crypto.randomUUID(),row={key:String(owner)+':'+id,owner:String(owner),id,name:file.name.slice(0,200),mime,size:file.size,createdAt:Date.now(),blob:file,...meta};
 await tx('readwrite',store=>store.add(row));return present(row);
}
