<?php
namespace Tests\Feature;
use App\Models\User;
use App\Support\AiProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\{Cache,Http,DB};
class AiStudioTest extends TestCase {
 use RefreshDatabase;
 private function payload():array{return ['prompt'=>'Create a software ad','mode'=>'original','size'=>'9:16','seconds'=>10,'context'=>['vocabulary'=>['enter'=>['fade-up']]]];}
 private function plan():array{return ['version'=>1,'mode'=>'original','name'=>'AI ad','layers'=>[['kind'=>'text','label'=>'Headline','text'=>'Hello','x'=>500,'y'=>200,'w'=>800,'h'=>100,'enter'=>'fade-up']]];}
 private function login():void{$this->actingAs(tap(User::create(['name'=>'AI Tester','email'=>'ai@example.test','password'=>'test-password-123']),fn($u)=>$u->forceFill(['feature_access'=>array_fill_keys(User::FEATURES,true)])->save()));}
 private function configure(string $provider):void{config(['ai_studio.enabled'=>true,'ai_studio.provider'=>$provider,'ai_studio.model'=>'test-model','ai_studio.api_key'=>'test-key','ai_studio.base_url'=>'','ai_studio.cache_enabled'=>false,'ai_studio.global_minute'=>12,'ai_studio.global_day'=>450,'ai_studio.user_day'=>10,'ai_studio.token_field'=>'max_tokens']);}
 public function test_disabled_api_and_session_flag():void{
  Http::fake();$this->login();config(['ai_studio.enabled'=>false]);
  $this->getJson('/api/session')->assertOk()->assertJsonPath('aiEnabled',false)->assertJsonPath('aiProvider',null);
  $this->postJson('/api/ai/generate',$this->payload())->assertNotFound();Http::assertNothingSent();
 }
 public function test_unauthenticated_generation():void{config(['ai_studio.enabled'=>true]);Http::fake();$this->postJson('/api/ai/generate',$this->payload())->assertUnauthorized();Http::assertNothingSent();}
 public function test_all_provider_adapters():void{
  $this->login();$plan=json_encode($this->plan());
  foreach(AiProvider::DEFAULTS as $p=>$url){
   $this->configure($p);if($p==='compatible'){config(['ai_studio.base_url'=>'https://custom.example.test/v1']);$url='https://custom.example.test/v1';}
   $cfg=app(AiProvider::class)->configuration();
   if($p==='gemini'){$target=$url.'/models/test-model:generateContent';$response=['candidates'=>[['content'=>['parts'=>[['text'=>$plan]]]]],'usageMetadata'=>['promptTokenCount'=>100,'candidatesTokenCount'=>50,'totalTokenCount'=>150]];}
   elseif($p==='anthropic'){$target=$url.'/messages';$response=['content'=>[['type'=>'text','text'=>$plan]],'usage'=>['input_tokens'=>100,'output_tokens'=>50]];}
   else{$target=$url.'/chat/completions';$response=['choices'=>[['message'=>['content'=>$plan]]],'usage'=>['prompt_tokens'=>100,'completion_tokens'=>50,'total_tokens'=>150]];}
   Http::fake([$target=>Http::response($response,200)]);
   $result=app(AiProvider::class)->generate($cfg,'Return JSON','Create a design');
   $this->assertSame($this->plan(),$result['plan']);$this->assertSame(100,$result['usage']['input']);
   Http::assertSent(fn($request)=>$request->url()===$target&&($p==='gemini'?$request->hasHeader('x-goog-api-key','test-key'):($p==='anthropic'?$request->hasHeader('x-api-key','test-key'):$request->hasHeader('Authorization','Bearer test-key'))));
  }
 }
 public function test_cache_and_quota_limit():void{
  $this->login();$this->configure('gemini');config(['ai_studio.cache_enabled'=>true,'ai_studio.user_day'=>1]);Cache::flush();
  Http::fake(['*'=>Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode($this->plan())]]]]]],200)]);
  $this->postJson('/api/ai/generate',$this->payload())->assertOk()->assertJsonPath('cached',false)->assertJsonPath('plan.name','AI ad');
  $this->postJson('/api/ai/generate',$this->payload())->assertOk()->assertJsonPath('cached',true);
  $next=$this->payload();$next['prompt']='Another prompt';$this->postJson('/api/ai/generate',$next)->assertStatus(429);Http::assertSentCount(1);
  $this->assertEquals(1,DB::table('ai_quota_buckets')->where('bucket','like','global-day:%')->value('used'));
 }
 public function test_invalid_json_does_not_retry_or_fall_back():void{
  $this->login();$this->configure('deepseek');
  Http::fake(['*'=>Http::response(['choices'=>[['message'=>['content'=>'not JSON']]]],200)]);
  $this->postJson('/api/ai/generate',$this->payload())->assertUnprocessable();Http::assertSentCount(1);
 }
 public function test_provider_errors_are_sanitized():void{
  $this->login();$this->configure('openai');Http::fake(['*'=>Http::response(['error'=>'secret upstream message'],429)]);
  $r=$this->postJson('/api/ai/generate',$this->payload())->assertStatus(429);$this->assertStringNotContainsString('secret upstream message',$r->getContent());Http::assertSentCount(1);
 }
 public function test_template_copy_must_cover_all_text_layers():void{
  $this->login();$this->configure('gemini');
  $p=['version'=>1,'mode'=>'template','name'=>'Incomplete','templateId'=>'example-template','edits'=>[['ref'=>'1.1','text'=>'Brand']]];
  Http::fake(['*'=>Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode($p)]]]]]],200)]);
  $d=$this->payload();$d['mode']='template';$d['context']['candidates']=[['id'=>'example-template','layers'=>[['ref'=>'1.1','type'=>'text'],['ref'=>'2.1','type'=>'text']]]];
  $this->postJson('/api/ai/generate',$d)->assertUnprocessable()->assertJsonPath('message','AI returned incomplete text for layers 2.1. Try again or choose Original design.');
  Http::assertSentCount(1);
 }
}
