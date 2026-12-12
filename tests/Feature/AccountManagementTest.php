<?php
namespace Tests\Feature;
use App\Models\{User,VideoExport};
use App\Support\AccountOtpMail;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
use Illuminate\Support\Facades\{Auth,Hash,Http,Queue};
class AccountManagementTest extends TestCase {
 use RefreshDatabase;
 private function user(string $email,bool $admin=false):User{
  $u=User::create(['name'=>'Tester','email'=>$email,'password'=>'test-password-123']);
  if($admin)$u->forceFill(['is_admin'=>true])->save();return $u->fresh();
 }
 private function mailer():AccountOtpMail{
  $m=new class extends AccountOtpMail {public array $sent=[];public function send(string $email,string $code):void{$this->sent[]=['email'=>$email,'code'=>$code];}};
  $this->app->instance(AccountOtpMail::class,$m);return $m;
 }
 private function registration(string $email='new@example.test'):array{return ['name'=>'New member','email'=>$email,'password'=>'test-password-12345'];}
 private function features(bool $enabled=true):array{return array_fill_keys(User::FEATURES,$enabled);}
 private function composition():array{return ['schemaVersion'=>1,'engineVersion'=>'1.0.0','fps'=>30,'durationFrames'=>150,'canvas'=>['width'=>1080,'height'=>1920,'background'=>'#101218'],'tracks'=>[],'transitions'=>[]];}
 public function test_signup_verification_creates_active_account_and_all_features():void{
  $m=$this->mailer();$this->postJson('/api/register',$this->registration('NEW@example.test'))->assertOk()->assertJsonPath('user',null)->assertJsonPath('pendingEmail','new@example.test');
  $this->assertDatabaseMissing('users',['email'=>'new@example.test']);$this->getJson('/api/projects')->assertUnauthorized();
  $this->assertCount(1,$m->sent);$code=$m->sent[0]['code'];$wrong=$code==='123456'?'654321':'123456';
  $this->postJson('/api/register/verify',['code'=>$wrong])->assertUnprocessable();
  $this->postJson('/api/register/verify',['code'=>$code])->assertOk()->assertJsonPath('user.email','new@example.test')->assertJsonPath('user.is_active',true)->assertJsonPath('user.is_admin',false)->assertJsonPath('user.features',array_merge($this->features(),['ai'=>false]))->assertJsonPath('pendingEmail',null);
  $u=User::where('email','new@example.test')->firstOrFail();$this->assertNotNull($u->email_verified_at);$this->assertTrue(Hash::check('test-password-12345',$u->password));$this->getJson('/api/projects')->assertOk();
  $this->postJson('/api/register/verify',['code'=>$code])->assertStatus(409);
 }
 public function test_otp_expiry_resend_and_attempt_limit():void{
  $m=$this->mailer();$this->postJson('/api/register',$this->registration())->assertOk();
  $this->postJson('/api/register/resend')->assertStatus(429);
  $this->travel(11)->minutes();
  $this->postJson('/api/register/verify',['code'=>$m->sent[0]['code']])->assertUnprocessable();
  $this->postJson('/api/register/resend')->assertOk();$this->assertCount(2,$m->sent);
  $wrong=$m->sent[1]['code']==='123456'?'654321':'123456';
  for($i=0;$i<5;$i++)$this->postJson('/api/register/verify',['code'=>$wrong])->assertUnprocessable();
  $this->postJson('/api/register/verify',['code'=>$m->sent[1]['code']])->assertStatus(429);
  $this->assertDatabaseMissing('users',['email'=>'new@example.test']);
 }
 public function test_failed_email_does_not_create_or_activate_account():void{
  $this->app->instance(AccountOtpMail::class,new class extends AccountOtpMail{public function send(string $email,string $code):void{throw new \RuntimeException('SMTP unavailable');}});
  $this->postJson('/api/register',$this->registration())->assertStatus(503);$this->assertDatabaseMissing('users',['email'=>'new@example.test']);
 }
 public function test_admin_permissions_deactivation_and_reactivation():void{
  $member=$this->user('member@example.test');$admin=$this->user('admin-test@example.test',true);
  $this->actingAs($member)->getJson('/api/admin/users')->assertForbidden();
  $this->actingAs($member)->putJson('/api/admin/users/'.$member->id,['is_active'=>false,'features'=>$this->features(false)])->assertForbidden();
  $p=$this->postJson('/api/projects',['name'=>'Existing project','composition'=>$this->composition()])->assertCreated()->json();
  $this->actingAs($admin)->getJson('/api/admin/users?q=member@example.test')->assertOk()->assertJsonPath('total',1);
  $this->putJson('/api/admin/users/'.$admin->id,['is_active'=>false,'features'=>$this->features(false)])->assertForbidden();
  $this->putJson('/api/admin/users/'.$member->id,['is_active'=>true,'features'=>$this->features(false)])->assertOk()->assertJsonPath('features.ai',false);
  $this->actingAs($member->fresh());config(['ai_studio.enabled'=>true,'studio.render_mode'=>'both']);
  $this->getJson('/api/session')->assertOk()->assertJsonPath('aiEnabled',false);
  foreach(['/api/ai/generate','/api/ai/research','/api/projects/from-ai','/api/projects/from-template','/api/projects/from-json','/api/assets','/api/assets/authorize-local','/api/exports/authorize-browser','/api/projects/'.$p['id'].'/exports'] as $path)$this->postJson($path,[])->assertForbidden();
  $this->getJson('/api/projects/'.$p['id'])->assertOk();
  $this->actingAs($admin)->putJson('/api/admin/users/'.$member->id,['is_active'=>false,'features'=>$this->features(false)])->assertOk()->assertJsonPath('is_active',false);
  $this->actingAs($member->fresh())->getJson('/api/projects')->assertUnauthorized();
  $this->postJson('/api/login',['email'=>$member->email,'password'=>'test-password-123'])->assertForbidden();
  $this->actingAs($admin)->putJson('/api/admin/users/'.$member->id,['is_active'=>true,'features'=>$this->features()])->assertOk();
  $this->actingAs($member->fresh())->withSession(['account_version'=>0])->getJson('/api/projects')->assertUnauthorized();
  $this->postJson('/api/login',['email'=>$member->email,'password'=>'test-password-123'])->assertOk()->assertJsonPath('user.is_active',true);
  $this->getJson('/api/projects/'.$p['id'])->assertOk();
 }
 private function googleConfig():void{config(['accounts.google_enabled'=>true,'accounts.google_client_id'=>'client-id','accounts.google_client_secret'=>'client-secret','accounts.google_redirect_uri'=>'http://localhost/auth/google/callback']);}
 private function googleStart(string $suffix=''):string{
  $response=$this->get('/auth/google'.$suffix)->assertRedirect();parse_str(parse_url($response->headers->get('Location'),PHP_URL_QUERY),$params);
  $this->assertSame('S256',$params['code_challenge_method']);$this->assertNotEmpty($params['code_challenge']);return $params['state'];
 }
 private function googleProfile(string $email,string $sub='google-subject',bool $verified=true):void{
  Http::swap(new \Illuminate\Http\Client\Factory); // Http::fake stubs stack and the first match wins; start clean for each profile
  Http::fake(['https://oauth2.googleapis.com/token'=>Http::response(['access_token'=>'fake-access-token'],200),'https://openidconnect.googleapis.com/v1/userinfo'=>Http::response(['sub'=>$sub,'email'=>$email,'email_verified'=>$verified,'name'=>'Google member'],200)]);
 }
 public function test_google_signup_verified_and_returning_login():void{
  $this->googleConfig();$this->googleProfile('google@example.test');$state=$this->googleStart();
  $this->get('/auth/google/callback?code=valid-code&state='.$state)->assertRedirect('/');
  $u=User::where('email','google@example.test')->firstOrFail();$this->assertSame('google-subject',$u->google_id);$this->assertTrue($u->is_active);$this->assertNotNull($u->email_verified_at);
  $this->getJson('/api/session')->assertJsonPath('user.id',$u->id)->assertJsonPath('user.google_connected',true);
  Http::assertSent(fn($r)=>$r->url()==='https://oauth2.googleapis.com/token'&&strlen($r['code_verifier'])>=43);
  $this->postJson('/api/logout')->assertOk();$state=$this->googleStart();$this->get('/auth/google/callback?code=again&state='.$state)->assertRedirect('/');
  $this->getJson('/api/session')->assertJsonPath('user.id',$u->id);$this->assertSame(1,User::where('email','google@example.test')->count());
 }
 public function test_google_state_unverified_and_existing_account_collision():void{
  $this->googleConfig();$this->googleProfile('google@example.test');$state=$this->googleStart();
  $this->get('/auth/google/callback?code=x&state=wrong')->assertRedirect('/');Http::assertNothingSent();
  $this->googleProfile('unverified@example.test','unverified-sub',false);$state=$this->googleStart();
  $this->get('/auth/google/callback?code=x&state='.$state)->assertRedirect('/');$this->assertDatabaseMissing('users',['email'=>'unverified@example.test']);
  $u=$this->user('existing@example.test');$this->googleProfile($u->email);$state=$this->googleStart();
  $this->get('/auth/google/callback?code=x&state='.$state)->assertRedirect('/');$this->assertNull($u->fresh()->google_id);
  $this->actingAs($u);$state=$this->googleStart('?link=1');$this->get('/auth/google/callback?code=x&state='.$state)->assertRedirect('/');
  $this->assertSame('google-subject',$u->fresh()->google_id);
 }
}
