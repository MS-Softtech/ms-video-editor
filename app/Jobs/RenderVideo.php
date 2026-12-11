<?php
namespace App\Jobs;
use App\Models\{Asset,VideoExport,User};
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\{Storage,Log};
use Symfony\Component\Process\Process;
class RenderVideo implements ShouldQueue {
 use Queueable;
 public int $timeout=600; public int $tries=1;
 public function __construct(public int $exportId){}
 public function handle():void {
  if(config('studio.render_mode')==='browser'){VideoExport::whereKey($this->exportId)->where('status','queued')->update(['status'=>'failed','error'=>'Server rendering disabled by configuration.']);return;}
  $claimed=VideoExport::whereKey($this->exportId)->where('status','queued')->update(['status'=>'rendering','progress'=>1]);if(!$claimed)return;$e=VideoExport::findOrFail($this->exportId);
  if(!User::find($e->user_id)?->featureAllowed('export')){$e->update(['status'=>'cancelled','error'=>'Account or export access disabled.']);return;}
  $disk=Storage::disk('local');$dir='exports/'.$e->user_id.'/'.$e->id;$disk->makeDirectory($dir);$manifest=$dir.'/manifest.json';$out=$dir.'/video.mp4';
  try{$assets=[];foreach($e->composition['tracks'] as $track)foreach($track['clips'] as $clip){if(!empty($clip['assetSlot']))throw new \RuntimeException('Required media slot is empty.');if(!empty($clip['localAsset']))throw new \RuntimeException('Device-only media cannot be rendered on the server.');}foreach($e->composition['tracks'] as $track)foreach($track['clips'] as $clip)if(!empty($clip['assetId'])){$a=Asset::where('user_id',$e->user_id)->findOrFail($clip['assetId']);$assets[$a->id]=['path'=>$disk->path($a->path),'mime'=>$a->mime];}if(!$disk->put($manifest,json_encode(['composition'=>$e->composition,'assets'=>$assets],JSON_THROW_ON_ERROR)))throw new \RuntimeException('Manifest write failed');$p=new Process(['node',base_path('renderer/render.mjs'),$disk->path($manifest),$disk->path($out)],base_path(),null,null,540);$p->mustRun(function($type,$buffer)use($e){if(preg_match_all('/PROGRESS (\d+)/',$buffer,$m))$e->update(['progress'=>min(99,(int)end($m[1]))]);});if(!$disk->exists($out)||$disk->size($out)<100)throw new \RuntimeException('Missing rendered video');if(!User::find($e->user_id)?->featureAllowed('export')){$disk->delete($out);$e->update(['status'=>'cancelled','error'=>'Account or export access disabled.']);return;}$e->update(['status'=>'completed','progress'=>100,'path'=>$out]);}
  catch(\Throwable $ex){$detail=$ex instanceof \Symfony\Component\Process\Exception\ProcessFailedException?trim(mb_substr($ex->getProcess()->getErrorOutput(),-2000)):$ex->getMessage();Log::error('Video export failed',['id'=>$e->id,'exception'=>get_class($ex),'detail'=>$detail]);$e->update(['status'=>'failed','error'=>'Rendering failed. Check worker logs and media format.']);$disk->delete($out);}
  finally{$disk->delete($manifest);}
 }
 public function failed(?\Throwable $e):void{VideoExport::whereKey($this->exportId)->whereIn('status',['queued','rendering'])->update(['status'=>'failed','error'=>'Worker failed or timed out.']);}
}
