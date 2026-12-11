// Shared size policy for editor and renderer. PHP enforces the same limits.
export const SIZE_PRESETS=[
 ['9:16','Reels / Stories / Shorts',1080,1920],['1:1','Square social post',1080,1080],['4:5','Portrait social post',1080,1350],['16:9','YouTube / landscape',1920,1080],
 ['3:4','Portrait 3:4',1080,1440],['4:3','Presentation 4:3',1440,1080],['3:2','Landscape 3:2',1620,1080],['2:3','Portrait 2:3',1080,1620],
 ['linkedin','LinkedIn landscape',1200,628],['facebook','Facebook cover',1640,624],['banner','Wide display banner',1920,640],['hd','HD video',1280,720],['qhd','QHD video',2560,1440],['mobile-hd','HD vertical',720,1280],['square-hd','HD square',720,720],['pinterest','Pinterest pin',1000,1500],['cinema','Cinematic wide',1920,816],['tablet','Tablet portrait',1536,2048]
].map(([id,label,width,height])=>({id,label,width,height}));
export const validSize=(w,h)=>Number.isInteger(w)&&Number.isInteger(h)&&w>=320&&h>=320&&w<=2560&&h<=2560&&w%2===0&&h%2===0&&w*h<=4194304;
export function resolveSize(value){const p=typeof value==='string'?(SIZE_PRESETS.find(x=>x.id===value)||(/^custom:\d+x\d+$/.test(value)?{width:Number(value.split(':')[1].split('x')[0]),height:Number(value.split('x')[1])}:null)):value;if(!p||!validSize(p.width,p.height))throw Error('Choose even pixel dimensions from 320 to 2560, up to 4,194,304 pixels.');return {width:p.width,height:p.height};}
export function nearestRatio({width,height},ratios){return Object.keys(ratios).sort((a,b)=>Math.abs(Math.log(width/height/(ratios[a][0]/ratios[a][1])))-Math.abs(Math.log(width/height/(ratios[b][0]/ratios[b][1]))))[0];}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=n=>Math.round(n*1000)/1000;
const background=(x,w,h)=>x.type==='shape'&&x.transform.width>=w*.99&&x.transform.height>=h*.99&&Math.abs(x.transform.x-w/2)<2&&Math.abs(x.transform.y-h/2)<2&&!x.keyframes?.length;
export function resizeComposition(source,size,mode='fit'){
 const {width:w,height:h}=resolveSize(size),{width:ow,height:oh}=source.canvas;if(!validSize(ow,oh))throw Error('Invalid source dimensions');if(!['fit','reflow'].includes(mode))throw Error('Unknown resize mode');
 const c=structuredClone(source),sx=w/ow,sy=h/oh,k=Math.min(sx,sy),mapX=x=>mode==='reflow'?x*sx:(x-ow/2)*k+w/2,mapY=y=>mode==='reflow'?y*sy:(y-oh/2)*k+h/2;
 c.canvas.width=w;c.canvas.height=h;
 for(const t of c.tracks)for(const x of t.clips){if(x.type==='audio')continue;const p=x.transform,full=background(x,ow,oh);p.x=round(mapX(p.x));p.y=round(mapY(p.y));p.width=round(clamp(p.width*k,1,5000));p.height=round(clamp(p.height*k,1,5000));
 if(full){Object.assign(p,{x:w/2,y:h/2,width:w,height:h});}
 if(x.style){if(x.style.fontSize!=null)x.style.fontSize=round(clamp(x.style.fontSize*k,8,400));for(const [prop,max] of [['strokeWidth',20],['glow',30],['depth',12]])if(x.style[prop]!=null)x.style[prop]=prop==='depth'?Math.round(clamp(x.style[prop]*k,0,max)):round(clamp(x.style[prop]*k,0,max));}
 for(const motion of x.motions||[])if(motion.params?.distance!=null)motion.params.distance=round(clamp(motion.params.distance*k,0,4000));
 for(const key of x.keyframes||[]){const prop=key.property.replace(/^transform\./,'');for(const point of key.points){const n=point.value;point.value=round(prop==='x'?clamp(mapX(n),-10000,10000):prop==='y'?clamp(mapY(n),-10000,10000):['width','height'].includes(prop)?clamp(n*k,1,5000):n);}}
 p.x=clamp(p.x,-10000,10000);p.y=clamp(p.y,-10000,10000);
 }
 return c;
}
// Align transformed layer bounds, not just the anchor point.
export function layerBounds(p){const a=(p.rotation||0)*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),ax=p.anchorX??.5,ay=p.anchorY??.5;const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{const x=(u-ax)*p.width*(p.scaleX??1),y=(v-ay)*p.height*(p.scaleY??1);return [p.x+x*cos-y*sin,p.y+x*sin+y*cos];});return {left:Math.min(...corners.map(x=>x[0])),right:Math.max(...corners.map(x=>x[0])),top:Math.min(...corners.map(x=>x[1])),bottom:Math.max(...corners.map(x=>x[1]))};}
export function alignClip(clip,canvas,where,margin=0){if(clip.type==='audio')throw Error('Select a visual layer');const p=clip.transform,b=layerBounds(p);let dx=0,dy=0;
 if(where==='left')dx=margin-b.left;else if(where==='center')dx=canvas.width/2-(b.left+b.right)/2;else if(where==='right')dx=canvas.width-margin-b.right;else if(where==='top')dy=margin-b.top;else if(where==='middle')dy=canvas.height/2-(b.top+b.bottom)/2;else if(where==='bottom')dy=canvas.height-margin-b.bottom;else throw Error('Unknown alignment');
 p.x=round(clamp(p.x+dx,-10000,10000));p.y=round(clamp(p.y+dy,-10000,10000));for(const k of clip.keyframes||[]){const prop=k.property.replace(/^transform\./,'');if(prop==='x'||prop==='y')for(const q of k.points)q.value=round(clamp(q.value+(prop==='x'?dx:dy),-10000,10000));}return clip;
}
export const ELEMENTS=[['rectangle','Rectangle'],['roundrect','Rounded pill'],['ellipse','Circle'],['triangle','Triangle'],['diamond','Diamond'],['star','Star'],['heart','Heart'],['arrow','Arrow'],['line','Line'],['ring','Ring'],['hexagon','Hexagon'],['check','Check mark'],['gradient','Gradient'],['surface-panel','Glass card']].map(([id,label])=>({id,label}));
