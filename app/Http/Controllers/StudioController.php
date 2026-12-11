<?php
namespace App\Http\Controllers;
use App\Models\{User,Project,Asset,VideoExport};
use App\Jobs\RenderVideo;
use App\Support\CompositionTimeline;
use App\Support\MediaProbe;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth,Storage};
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
class StudioController {
 public function session(Request $r){
  $u=$r->user();
  if($u&&(!$u->is_active||(int)$r->session()->get('account_version',0)!==(int)$u->auth_version)){Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();$u=null;}
  $pending=$r->session()->get('signup');
  $ai=config('ai_studio.enabled',false)&&(!$u||$u->featureAllowed('ai'));
  return ['user'=>$u?->accountInfo(),'csrf'=>csrf_token(),'renderMode'=>config('studio.render_mode','server'),'aiEnabled'=>$ai,'aiProvider'=>$ai?config('ai_studio.provider'):null,'aiModel'=>$ai?config('ai_studio.model'):null,'registrationEnabled'=>config('accounts.registration_enabled'),'googleEnabled'=>AccountController::googleAvailable(),'pendingEmail'=>is_array($pending)?$pending['email']:null,'authNotice'=>$r->session()->pull('auth_notice')];
 }
 public function authorizeMedia(Request $r){return ['allowed'=>true];}
 public function authorizeBrowserExport(Request $r){abort_if(config('studio.render_mode')==='server',403,'Browser rendering is disabled.');return ['allowed'=>true];}
 public function createFromAi(Request $r){abort_unless(config('ai_studio.enabled'),404);return $this->create($r);}
 public function logout(Request $r){Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();return $this->session($r);}
 private function owned(Request $r,int $id):Project{return Project::where('user_id',$r->user()->id)->findOrFail($id);}
 public function projects(Request $r){return Project::where('user_id',$r->user()->id)->latest('updated_at')->limit(100)->get(['id','name','revision','updated_at']);}
 public function show(Request $r,int $id){return $this->owned($r,$id);}
 public function validateProjectJson(Request $r){$d=$r->validate(['name'=>'required|string|max:100','composition'=>'required|array']);$this->validateComposition($r,$d['composition']);return ['valid'=>true];}
 public function create(Request $r){$d=$r->validate(['name'=>'required|string|max:100','composition'=>'required|array']);$this->validateComposition($r,$d['composition']);return Project::create($d+['user_id'=>$r->user()->id,'revision'=>1]);}
 public function save(Request $r,int $id){$p=$this->owned($r,$id);$d=$r->validate(['name'=>'required|string|max:100','revision'=>'required|integer|min:1','composition'=>'required|array']);$this->validateComposition($r,$d['composition']);$updated=Project::whereKey($p->id)->where('revision',$d['revision'])->update(['name'=>$d['name'],'composition'=>json_encode($d['composition'],JSON_THROW_ON_ERROR),'revision'=>$d['revision']+1]);abort_unless($updated,409,'Project revision changed. Reload before saving.');return $p->fresh();}
 public function delete(Request $r,int $id){$p=$this->owned($r,$id);abort_if(VideoExport::where('project_id',$p->id)->exists(),409,'Project has exports.');$p->delete();return response()->noContent();}
 public function assets(Request $r){return Asset::where('user_id',$r->user()->id)->latest()->limit(100)->get();}
 public function upload(Request $r){abort_if(config('studio.render_mode')==='browser',403,'Media stays on your device in browser mode.');$r->validate(['file'=>'required|file|mimes:jpg,jpeg,png,webp,mp4,webm,mp3,wav,ogg,m4a|max:51200']);$f=$r->file('file');$id=(string)Str::uuid();$mime=$f->getMimeType();abort_unless(in_array($mime,['image/jpeg','image/png','image/webp','video/mp4','video/webm','audio/mpeg','audio/wav','audio/x-wav','audio/ogg','audio/mp4','audio/webm'],true),422,'Unsupported media.');$meta=MediaProbe::inspect($f->getRealPath(),$mime);$path=$f->storeAs('media/'.$r->user()->id,$id,'local');try{return Asset::create(['id'=>$id,'user_id'=>$r->user()->id,'name'=>Str::limit($f->getClientOriginalName(),200,''),'path'=>$path,'mime'=>$mime,'size'=>$f->getSize()]+$meta);}catch(\Throwable $e){Storage::disk('local')->delete($path);throw $e;}}
 public function media(Request $r,string $id){$a=Asset::where('user_id',$r->user()->id)->findOrFail($id);return response()->file(Storage::disk('local')->path($a->path),['Content-Type'=>$a->mime,'X-Content-Type-Options'=>'nosniff','Cache-Control'=>'private, no-store']);}
 public function exports(Request $r){return VideoExport::where('user_id',$r->user()->id)->latest()->limit(100)->get();}
 public function export(Request $r,int $id){abort_if(config('studio.render_mode')==='browser',403,'Server rendering is disabled. Export in your browser.');$p=$this->owned($r,$id);$this->validateComposition($r,$p->composition);return $this->queueExport($r,$p->id,$p->composition);}
 public function retryExport(Request $r,int $id){abort_if(config('studio.render_mode')==='browser',403,'Server rendering is disabled.');$e=VideoExport::where('user_id',$r->user()->id)->findOrFail($id);abort_unless(in_array($e->status,['failed','cancelled'],true),409,'Only failed or cancelled exports can be retried.');$this->validateComposition($r,$e->composition);return $this->queueExport($r,$e->project_id,$e->composition);}
 public function cancelExport(Request $r,int $id){$e=VideoExport::where('user_id',$r->user()->id)->findOrFail($id);$updated=VideoExport::whereKey($e->id)->where('status','queued')->update(['status'=>'cancelled','error'=>null]);abort_unless($updated,409,'Only queued exports can be cancelled.');return $e->fresh();}
 private function queueExport(Request $r,int $projectId,array $composition){foreach($composition['tracks'] as $track)foreach($track['clips'] as $clip){abort_if(!empty($clip['assetSlot']),422,'Attach all required media slots before exporting.');abort_if(!empty($clip['localAsset']),422,'This project contains device-only media. Use browser export or replace with uploaded media.');}$uid=$r->user()->id;$ids=[];foreach($composition['tracks'] as $track)foreach($track['clips'] as $clip)if(in_array($clip['type'],['image','video'],true))$ids[]=$clip['assetId'];abort_if(Asset::where('user_id',$uid)->whereIn('id',array_unique($ids))->sum('size')>256*1024*1024,422,'Visual source assets exceed 256 MiB per export.');$e=DB::transaction(function()use($uid,$projectId,$composition){$owner=User::whereKey($uid)->lockForUpdate()->firstOrFail();abort_unless($owner->featureAllowed('export'),403,'Export access is disabled.');abort_if(VideoExport::where('user_id',$uid)->whereIn('status',['queued','rendering'])->count()>=2,429,'Too many pending exports.');$e=VideoExport::create(['user_id'=>$uid,'project_id'=>$projectId,'composition'=>$composition,'status'=>'queued']);RenderVideo::dispatch($e->id);return $e;});return response()->json($e,202);}
 public function download(Request $r,int $id){$e=VideoExport::where('user_id',$r->user()->id)->findOrFail($id);abort_unless($e->status==='completed' && $e->path,404);return Storage::disk('local')->download($e->path,'advertisement-'.$e->id.'.mp4',['Content-Type'=>'video/mp4']);}
 private function validateComposition(Request $r,array $c):void {
  $v=validator($c,['schemaVersion'=>'required|in:1','engineVersion'=>'required|in:1.0.0','fps'=>'required|in:30','durationFrames'=>'required|integer|min:30|max:1800','canvas'=>'required|array','canvas.width'=>'required|integer|between:320,2560','canvas.height'=>'required|integer|between:320,2560','canvas.background'=>'required|regex:/^#[a-fA-F0-9]{6}$/','tracks'=>'present|array|max:20','tracks.*.id'=>'required|uuid|distinct','tracks.*.kind'=>'required|in:visual,audio','tracks.*.clips'=>'present|array|max:30','tracks.*.clips.*.id'=>'required|uuid|distinct','tracks.*.clips.*.type'=>'required|in:image,video,text,shape,audio','tracks.*.clips.*.startFrame'=>'required|integer|min:0|max:1799','tracks.*.clips.*.durationFrames'=>'required|integer|min:1|max:1800','tracks.*.clips.*.text'=>'nullable|string|max:1000','tracks.*.clips.*.assetId'=>'nullable|uuid','tracks.*.clips.*.localAsset'=>'sometimes|boolean','tracks.*.clips.*.assetSlot'=>'sometimes|string|regex:/^[a-zA-Z0-9_-]{1,80}$/','tracks.*.clips.*.transform'=>'required|array','tracks.*.clips.*.transform.x'=>'required|numeric|between:-10000,10000','tracks.*.clips.*.transform.y'=>'required|numeric|between:-10000,10000','tracks.*.clips.*.transform.width'=>'required|numeric|between:1,5000','tracks.*.clips.*.transform.height'=>'required|numeric|between:1,5000','tracks.*.clips.*.transform.opacity'=>'required|numeric|between:0,1','tracks.*.clips.*.transform.rotation'=>'required|numeric|between:-3600,3600',
  'tracks.*.clips.*.sourceStartFrame'=>'sometimes|integer|min:0|max:18000',
  'tracks.*.clips.*.style'=>'sometimes|array',
  'tracks.*.clips.*.style.surface'=>'sometimes|in:glass,neu-light,neu-dark,editorial,brutalist,cinematic,neon,metallic,minimal,aurora',
  'tracks.*.clips.*.style.role'=>'sometimes|in:button',

  'tracks.*.clips.*.style.atmosphere'=>'sometimes|in:starfield,fire,hearts,confetti,snow,bubbles,gold-dust,fireworks,light-rays,neon-grid',
  'tracks.*.clips.*.style.intensity'=>'sometimes|numeric|between:0,1','tracks.*.clips.*.style.speed'=>'sometimes|numeric|between:0.1,3',
  'tracks.*.clips.*.motions.*.params'=>'sometimes|array','tracks.*.clips.*.motions.*.params.distance'=>'sometimes|numeric|between:0,4000',

  'tracks.*.clips.*.style.artwork'=>'sometimes|in:perfume,phone,dish,bag,house,skincare,jewelry,shoe,landscape,gift,coffee,headphones,ticket,rings,car,book,burger,it-code,it-web,it-mobile,it-cloud,it-security,it-data,it-devops,it-enterprise,it-support,it-test,it-network,it-design',
  'tracks.*.clips.*.style.backdrop'=>'sometimes|in:studio,architectural,editorial,horizon,kinetic,paper',

  'tracks.*.clips.*.style.includeAudio'=>'sometimes|boolean','tracks.*.gainDb'=>'sometimes|numeric|between:-60,12','tracks.*.muted'=>'sometimes|boolean','tracks.*.hidden'=>'sometimes|boolean','tracks.*.clips.*.style.gainDb'=>'sometimes|numeric|between:-60,12',
  'tracks.*.clips.*.style.fadeInFrames'=>'sometimes|integer|min:0|max:1800',
  'tracks.*.clips.*.style.fadeOutFrames'=>'sometimes|integer|min:0|max:1800',
  'tracks.*.clips.*.motions'=>'sometimes|array|max:5',
  'tracks.*.clips.*.effects'=>'sometimes|array|max:5',
  'tracks.*.clips.*.keyframes'=>'sometimes|array|max:8',
  'tracks.*.clips.*.keyframes.*.property'=>'required|in:x,y,width,height,rotation,opacity,scaleX,scaleY,transform.x,transform.y,transform.width,transform.height,transform.rotation,transform.opacity,transform.scaleX,transform.scaleY',
  'tracks.*.clips.*.keyframes.*.points'=>'required|array|min:1|max:120',
  'tracks.*.clips.*.keyframes.*.points.*.frame'=>'required|integer|min:0|max:1799',
  'tracks.*.clips.*.keyframes.*.points.*.value'=>'required|numeric|between:-10000,10000',
  'tracks.*.clips.*.keyframes.*.points.*.easeToNext'=>'sometimes|in:linear,hold,easeInCubic,easeOutCubic,easeInOutCubic',
  'tracks.*.locked'=>'sometimes|boolean','tracks.*.clips.*.style.fit'=>'sometimes|in:contain,cover,stretch',
  'tracks.*.clips.*.style.cropLeft'=>'sometimes|numeric|between:0,0.45','tracks.*.clips.*.style.cropRight'=>'sometimes|numeric|between:0,0.45','tracks.*.clips.*.style.cropTop'=>'sometimes|numeric|between:0,0.45','tracks.*.clips.*.style.cropBottom'=>'sometimes|numeric|between:0,0.45',
  'tracks.*.clips.*.style.flipX'=>'sometimes|boolean','tracks.*.clips.*.style.flipY'=>'sometimes|boolean',
  'tracks.*.clips.*.style.brightness'=>'sometimes|numeric|between:0,2','tracks.*.clips.*.style.contrast'=>'sometimes|numeric|between:0,2','tracks.*.clips.*.style.saturation'=>'sometimes|numeric|between:0,2','tracks.*.clips.*.style.hue'=>'sometimes|numeric|between:-180,180',
  'tracks.*.clips.*.style.bold'=>'sometimes|boolean','tracks.*.clips.*.style.italic'=>'sometimes|boolean','tracks.*.clips.*.style.lineHeight'=>'sometimes|numeric|between:0.8,3','tracks.*.clips.*.style.strokeWidth'=>'sometimes|numeric|between:0,20','tracks.*.clips.*.style.strokeColor'=>'sometimes|regex:/^#[a-fA-F0-9]{6}$/',
  'tracks.*.clips.*.style.designId'=>'sometimes|string|max:40',
  'tracks.*.clips.*.style.gradient'=>'sometimes|array|min:2|max:5','tracks.*.clips.*.style.gradient.*'=>'required|regex:/^#[a-fA-F0-9]{6}$/',
  'tracks.*.clips.*.style.depth'=>'sometimes|integer|min:0|max:12','tracks.*.clips.*.style.depthColor'=>'sometimes|regex:/^#[a-fA-F0-9]{6}$/',
  'tracks.*.clips.*.style.glow'=>'sometimes|numeric|between:0,30','tracks.*.clips.*.style.glowColor'=>'sometimes|regex:/^#[a-fA-F0-9]{6}$/',
  'tracks.*.clips.*.style.outlineOnly'=>'sometimes|boolean','tracks.*.clips.*.style.animatedGradient'=>'sometimes|boolean',
  'tracks.*.clips.*.motions.*.presetId'=>'required|string|max:80','tracks.*.clips.*.motions.*.phase'=>'sometimes|in:enter,emphasis,exit','tracks.*.clips.*.motions.*.durationFrames'=>'required|integer|min:1|max:1800',


  'transitions'=>'sometimes|array|max:60','transitions.*.id'=>'required|uuid|distinct','transitions.*.trackId'=>'required|uuid','transitions.*.fromClipId'=>'required|uuid','transitions.*.toClipId'=>'required|uuid','transitions.*.presetId'=>'required|string|max:80','transitions.*.durationFrames'=>'required|integer|min:2|max:60','transitions.*.params'=>'sometimes|array',
  'transitions.*.params.ease'=>'sometimes|in:linear,easeInCubic,easeOutCubic,easeInOutCubic','transitions.*.params.midpoint'=>'sometimes|numeric|between:0.1,0.9','transitions.*.params.scale'=>'sometimes|numeric|between:1,1.5','transitions.*.params.radius'=>'sometimes|numeric|between:0,24','transitions.*.params.bars'=>'sometimes|integer|between:2,12','transitions.*.params.direction'=>'sometimes|in:reverse,left,right,up,down,vertical,horizontal','transitions.*.params.centerX'=>'sometimes|numeric|between:0,1','transitions.*.params.centerY'=>'sometimes|numeric|between:0,1','transitions.*.params.angle'=>'sometimes|numeric|between:-180,180','transitions.*.params.color'=>'sometimes|regex:/^#[a-fA-F0-9]{6}$/','transitions.*.params.intensity'=>'sometimes|numeric|between:0,0.4','transitions.*.params.distance'=>'sometimes|numeric|between:0.25,1',
  'masterAudio'=>'sometimes|array','masterAudio.gainDb'=>'sometimes|numeric|between:-60,12','masterAudio.muted'=>'sometimes|boolean']);$v->validate();
  foreach($c['tracks'] as $track)foreach($track['clips'] as $clip){
   $properties=[];$ranges=['x'=>[-10000,10000],'y'=>[-10000,10000],'width'=>[1,5000],'height'=>[1,5000],'rotation'=>[-3600,3600],'opacity'=>[0,1],'scaleX'=>[.01,10],'scaleY'=>[.01,10]];
   foreach($clip['keyframes']??[] as $key){$prop=str_replace('transform.','',$key['property']);abort_if(isset($properties[$prop]),422,'Duplicate keyframe property.');$properties[$prop]=true;$prev=-1;foreach($key['points'] as $point){abort_if($point['frame']<=$prev||$point['frame']>=$clip['durationFrames'],422,'Invalid keyframe time or order.');$prev=$point['frame'];abort_if($point['value']<$ranges[$prop][0]||$point['value']>$ranges[$prop][1],422,'Keyframe value outside property range.');}}
  }
  if ($error=CompositionTimeline::error($c)) throw ValidationException::withMessages(['composition.transitions'=>$error]);
  abort_if(strlen(json_encode($c))>500000,422,'Composition too large.');abort_unless($c['canvas']['width'] % 2 === 0 && $c['canvas']['height'] % 2 === 0 && $c['canvas']['width'] * $c['canvas']['height'] <= 4194304,422,'Use even canvas dimensions, up to 4,194,304 pixels.');
  $ids=[];$slots=[];$count=0;foreach($c['tracks'] as $t)foreach($t['clips'] as $clip){$count++;$fades=($clip['style']['fadeInFrames']??0)+($clip['style']['fadeOutFrames']??0);abort_if($fades>$clip['durationFrames'],422,'Audio fades exceed clip length.');abort_if($clip['startFrame']+$clip['durationFrames']>$c['durationFrames'],422,'Clip outside composition.');abort_if(($t['kind']==='audio')!==($clip['type']==='audio'),422,'Invalid track type.');abort_if(!empty($clip['localAsset'])&&!in_array($clip['type'],['image','video','audio'],true),422,'Invalid device-only media reference.');if(!empty($clip['assetSlot'])){abort_if(!in_array($clip['type'],['image','video','audio'],true)||!empty($clip['assetId'])||!empty($clip['localAsset']),422,'Invalid pending media slot.');$slot=$clip['assetSlot'];abort_if(isset($slots[$slot])&&$slots[$slot]!==$clip['type'],422,'Media slot mixes incompatible media types.');$slots[$slot]=$clip['type'];}elseif(in_array($clip['type'],['image','video','audio'],true)){abort_if(empty($clip['assetId']),422,'Missing asset.');if(empty($clip['localAsset']))$ids[$clip['assetId']][]=$clip['type'];}}
  abort_if($count>80,422,'Too many clips.');$assets=Asset::where('user_id',$r->user()->id)->whereIn('id',array_keys($ids))->get()->keyBy('id');foreach($ids as $id=>$types)foreach($types as $type)abort_unless(isset($assets[$id])&&str_starts_with($assets[$id]->mime,$type.'/'),422,'Invalid or inaccessible asset.');foreach($c['tracks'] as $track)foreach($track['clips'] as $clip){if(!in_array($clip['type'],['audio','video'],true)||!empty($clip['localAsset'])||!empty($clip['assetSlot']))continue;$duration=$assets[$clip['assetId']]->duration_frames;abort_if($duration!==null&&($clip['sourceStartFrame']??0)+$clip['durationFrames']>$duration,422,'Clip exceeds source media duration.');}
 }
}
