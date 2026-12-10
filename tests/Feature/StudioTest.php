<?php
namespace Tests\Feature;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
class StudioTest extends TestCase {
 use RefreshDatabase;
 private function user(string $email):User{return User::create(['name'=>'Tester','email'=>$email,'password'=>'test-password-123']);}
 private function composition():array{return ['schemaVersion'=>1,'engineVersion'=>'1.0.0','fps'=>30,'durationFrames'=>150,'canvas'=>['width'=>1080,'height'=>1920,'background'=>'#101218'],'tracks'=>[],'transitions'=>[]];}
 public function test_project_revision_and_ownership():void{$u=$this->user('first@example.test');$v=$this->user('second@example.test');$this->actingAs($u);$p=$this->postJson('/api/projects',['name'=>'Campaign','composition'=>$this->composition()])->assertSuccessful()->json();$id=$p['id'];$this->putJson('/api/projects/'.$id,['name'=>'Updated','revision'=>1,'composition'=>$this->composition()])->assertOk()->assertJsonPath('revision',2);$this->putJson('/api/projects/'.$id,['name'=>'Stale','revision'=>1,'composition'=>$this->composition()])->assertStatus(409);$this->actingAs($v)->getJson('/api/projects/'.$id)->assertNotFound();}
 public function test_unauthenticated_project_request():void{$this->getJson('/api/projects')->assertUnauthorized();}
 public function test_invalid_canvas():void{$this->actingAs($this->user('third@example.test'));$c=$this->composition();$c['canvas']['height']=100;$this->postJson('/api/projects',['name'=>'Invalid','composition'=>$c])->assertUnprocessable();}
}
