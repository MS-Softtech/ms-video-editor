<?php
namespace Tests\Feature;
use App\Models\User;
use App\Models\VideoExport;
use App\Jobs\RenderVideo;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
class StudioTest extends TestCase {
 use RefreshDatabase;
 private function user(string $email):User{return User::create(['name'=>'Tester','email'=>$email,'password'=>'test-password-123']);}
 private function composition():array{return ['schemaVersion'=>1,'engineVersion'=>'1.0.0','fps'=>30,'durationFrames'=>150,'canvas'=>['width'=>1080,'height'=>1920,'background'=>'#101218'],'tracks'=>[],'transitions'=>[]];}
 public function test_project_revision_and_ownership():void{$u=$this->user('first@example.test');$v=$this->user('second@example.test');$this->actingAs($u);$p=$this->postJson('/api/projects',['name'=>'Campaign','composition'=>$this->composition()])->assertSuccessful()->json();$id=$p['id'];$this->putJson('/api/projects/'.$id,['name'=>'Updated','revision'=>1,'composition'=>$this->composition()])->assertOk()->assertJsonPath('revision',2);$this->putJson('/api/projects/'.$id,['name'=>'Stale','revision'=>1,'composition'=>$this->composition()])->assertStatus(409);$this->actingAs($v)->getJson('/api/projects/'.$id)->assertNotFound();}
 public function test_unauthenticated_project_request():void{$this->getJson('/api/projects')->assertUnauthorized();}
 public function test_invalid_canvas():void{$this->actingAs($this->user('third@example.test'));$c=$this->composition();$c['canvas']['height']=100;$this->postJson('/api/projects',['name'=>'Invalid','composition'=>$c])->assertUnprocessable();}
 public function test_transition_validation_rejects_unlinked_overlap():void {
  $this->actingAs($this->user('transition@example.test'));$c=$this->composition();$track=(string)Str::uuid();$a=(string)Str::uuid();$b=(string)Str::uuid();$base=['type'=>'shape','durationFrames'=>60,'transform'=>['x'=>540,'y'=>960,'width'=>1080,'height'=>1920,'opacity'=>1,'rotation'=>0]];
  $c['tracks']=[['id'=>$track,'kind'=>'visual','clips'=>[$base+['id'=>$a,'startFrame'=>0],$base+['id'=>$b,'startFrame'=>45]]]];
  $this->postJson('/api/projects',['name'=>'Unlinked','composition'=>$c])->assertUnprocessable();
  $c['transitions']=[['id'=>(string)Str::uuid(),'trackId'=>$track,'fromClipId'=>$a,'toClipId'=>$b,'presetId'=>'transition.cross-dissolve@1','durationFrames'=>15,'params'=>[]]];
  $this->postJson('/api/projects',['name'=>'Linked','composition'=>$c])->assertSuccessful();
  $c['transitions'][0]['durationFrames']=10;$this->postJson('/api/projects',['name'=>'Invalid overlap','composition'=>$c])->assertUnprocessable();
 }
 public function test_export_cancel_retry_snapshot_and_ownership():void {
  Queue::fake();$u=$this->user('owner-export@example.test');$v=$this->user('other-export@example.test');$this->actingAs($u);$p=$this->postJson('/api/projects',['name'=>'Campaign','composition'=>$this->composition()])->assertSuccessful()->json();
  $e=$this->postJson('/api/projects/'.$p['id'].'/exports')->assertAccepted()->json();$id=$e['id'];Queue::assertPushed(RenderVideo::class);
  $this->actingAs($v)->postJson('/api/exports/'.$id.'/cancel')->assertNotFound();$this->actingAs($u)->postJson('/api/exports/'.$id.'/cancel')->assertOk()->assertJsonPath('status','cancelled');
  $this->postJson('/api/exports/'.$id.'/cancel')->assertStatus(409);
  $retry=$this->postJson('/api/exports/'.$id.'/retry')->assertAccepted()->json();$this->assertNotSame($id,$retry['id']);$this->assertEquals(VideoExport::find($id)->composition,VideoExport::find($retry['id'])->composition);$this->postJson('/api/exports/'.$retry['id'].'/retry')->assertStatus(409);
 }
 public function test_cancelled_job_cannot_claim_export():void {
  Queue::fake();$this->actingAs($this->user('cancelled-worker@example.test'));$p=$this->postJson('/api/projects',['name'=>'Campaign','composition'=>$this->composition()])->assertSuccessful()->json();$e=$this->postJson('/api/projects/'.$p['id'].'/exports')->assertAccepted()->json();$this->postJson('/api/exports/'.$e['id'].'/cancel')->assertOk();(new RenderVideo($e['id']))->handle();$this->assertSame('cancelled',VideoExport::find($e['id'])->status);
 }
 public function test_media_metadata_and_trim_limit():void {
  Storage::fake('local');$this->actingAs($this->user('media@example.test'));
  $png=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=');
  $image=$this->post('/api/assets',['file'=>UploadedFile::fake()->createWithContent('fixture.png',$png)],['Accept'=>'application/json'])->assertSuccessful()->assertJsonPath('width',1)->assertJsonPath('height',1)->json();$this->assertNull($image['duration_frames']);
  // One second of 16-bit mono PCM silence, standard RIFF/WAVE header.
  $samples=str_repeat("\0",16000);$wav='RIFF'.pack('V',36+strlen($samples)).'WAVEfmt '.pack('VvvVVvv',16,1,1,8000,16000,2,16).'data'.pack('V',strlen($samples)).$samples;
  $audio=$this->post('/api/assets',['file'=>UploadedFile::fake()->createWithContent('fixture.wav',$wav)],['Accept'=>'application/json'])->assertSuccessful()->assertJsonPath('duration_frames',30)->json();
  $c=$this->composition();$clip=['id'=>(string)Str::uuid(),'type'=>'audio','assetId'=>$audio['id'],'startFrame'=>0,'durationFrames'=>31,'sourceStartFrame'=>0,'transform'=>['x'=>1,'y'=>1,'width'=>1,'height'=>1,'opacity'=>1,'rotation'=>0]];$c['tracks']=[['id'=>(string)Str::uuid(),'kind'=>'audio','clips'=>[$clip]]];
  $this->postJson('/api/projects',['name'=>'Out of range','composition'=>$c])->assertUnprocessable();$c['tracks'][0]['clips'][0]['durationFrames']=30;$this->postJson('/api/projects',['name'=>'Valid source range','composition'=>$c])->assertSuccessful();
 }
 public function test_custom_canvas_dimensions():void {
  $this->actingAs($this->user('canvas@example.test'));$c=$this->composition();
  foreach([[1000,1000],[1920,640],[2560,1440],[320,480]] as [$w,$h]){$c['canvas']['width']=$w;$c['canvas']['height']=$h;$this->postJson('/api/projects',['name'=>'Custom','composition'=>$c])->assertSuccessful();}
  foreach([[321,480],[2560,2560],[100,480],[3000,720]] as [$w,$h]){$c['canvas']['width']=$w;$c['canvas']['height']=$h;$this->postJson('/api/projects',['name'=>'Invalid','composition'=>$c])->assertUnprocessable();}
 }
 public function test_browser_mode_rejects_server_upload_and_export_but_saves_device_metadata():void {
  config(['studio.render_mode'=>'browser']);Queue::fake();$this->actingAs($this->user('browser-mode@example.test'));
  $this->getJson('/api/session')->assertOk()->assertJsonPath('renderMode','browser');
  $this->post('/api/assets',['file'=>UploadedFile::fake()->create('media.mp4',1,'video/mp4')],['Accept'=>'application/json'])->assertForbidden();
  $c=$this->composition();$clip=['id'=>(string)Str::uuid(),'type'=>'image','assetId'=>(string)Str::uuid(),'localAsset'=>true,'startFrame'=>0,'durationFrames'=>150,'transform'=>['x'=>540,'y'=>960,'width'=>300,'height'=>300,'opacity'=>1,'rotation'=>0]];$c['tracks']=[['id'=>(string)Str::uuid(),'kind'=>'visual','clips'=>[$clip]]];
  $p=$this->postJson('/api/projects',['name'=>'Device media','composition'=>$c])->assertSuccessful()->assertJsonPath('composition.tracks.0.clips.0.localAsset',true)->json();
  $this->getJson('/api/projects/'.$p['id'])->assertOk()->assertJsonPath('composition.tracks.0.clips.0.assetId',$clip['assetId']);
  $this->postJson('/api/projects/'.$p['id'].'/exports')->assertForbidden();Queue::assertNothingPushed();
  config(['studio.render_mode'=>'both']);
  $this->postJson('/api/projects/'.$p['id'].'/exports')->assertUnprocessable();Queue::assertNothingPushed();
  unset($c['tracks'][0]['clips'][0]['localAsset']);
  $this->postJson('/api/projects',['name'=>'Unknown remote asset','composition'=>$c])->assertUnprocessable();
  $c=$this->composition();$p=$this->postJson('/api/projects',['name'=>'Both mode','composition'=>$c])->assertSuccessful()->json();
  $this->postJson('/api/projects/'.$p['id'].'/exports')->assertAccepted();Queue::assertPushed(RenderVideo::class);
 }
 public function test_existing_queued_job_does_not_render_in_browser_mode():void {
  Queue::fake();$this->actingAs($this->user('switch-mode@example.test'));
  $p=$this->postJson('/api/projects',['name'=>'Campaign','composition'=>$this->composition()])->assertSuccessful()->json();
  $e=$this->postJson('/api/projects/'.$p['id'].'/exports')->assertAccepted()->json();
  config(['studio.render_mode'=>'browser']);(new RenderVideo($e['id']))->handle();
  $this->assertSame('failed',VideoExport::findOrFail($e['id'])->status);
  $this->postJson('/api/exports/'.$e['id'].'/retry')->assertForbidden();
 }
 public function test_portable_json_validation_and_pending_slots():void {
  Queue::fake();$this->actingAs($this->user('portable-json@example.test'));
  $c=$this->composition();$clip=['id'=>(string)Str::uuid(),'type'=>'image','assetSlot'=>'media-1','startFrame'=>0,'durationFrames'=>150,'transform'=>['x'=>540,'y'=>960,'width'=>300,'height'=>300,'opacity'=>1,'rotation'=>0]];$c['tracks']=[['id'=>(string)Str::uuid(),'kind'=>'visual','clips'=>[$clip]]];
  $this->postJson('/api/projects/validate-json',['name'=>'Portable','composition'=>$c])->assertOk()->assertJsonPath('valid',true);
  $this->assertDatabaseMissing('projects',['name'=>'Portable']);
  $p=$this->postJson('/api/projects',['name'=>'Portable','composition'=>$c])->assertSuccessful()->assertJsonPath('composition.tracks.0.clips.0.assetSlot','media-1')->json();
  $this->postJson('/api/projects/'.$p['id'].'/exports')->assertUnprocessable();Queue::assertNothingPushed();
  $c['tracks'][0]['clips'][0]['assetId']=(string)Str::uuid();$this->postJson('/api/projects/validate-json',['name'=>'Invalid','composition'=>$c])->assertUnprocessable();
  unset($c['tracks'][0]['clips'][0]['assetSlot']);$this->postJson('/api/projects/validate-json',['name'=>'Invalid','composition'=>$c])->assertUnprocessable();
 }
}
