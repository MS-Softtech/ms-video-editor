<?php
namespace App\Support;
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Log;
class AiProvider {
 public const DEFAULTS=[
  'gemini'=>'https://generativelanguage.googleapis.com/v1beta',
  'openai'=>'https://api.openai.com/v1',
  'deepseek'=>'https://api.deepseek.com/v1',
  'groq'=>'https://api.groq.com/openai/v1',
  'openrouter'=>'https://openrouter.ai/api/v1',
  'mistral'=>'https://api.mistral.ai/v1',
  'together'=>'https://api.together.xyz/v1',
  'xai'=>'https://api.x.ai/v1',
  'perplexity'=>'https://api.perplexity.ai',
  'ollama'=>'http://127.0.0.1:11434/v1',
  'llama-cpp'=>'http://127.0.0.1:8080/v1',
  'lm-studio'=>'http://127.0.0.1:1234/v1',
  'anthropic'=>'https://api.anthropic.com/v1',
  'compatible'=>'',
 ];
 public function configuration():array{
  $p=config('ai_studio.provider');$p=match($p){'llama.cpp','llamacpp'=>'llama-cpp','claude'=>'anthropic','openai-compatible'=>'compatible',default=>$p};
  abort_unless(array_key_exists($p,self::DEFAULTS),503,'AI provider is not configured.');
  $url=rtrim(config('ai_studio.base_url')?:self::DEFAULTS[$p],'/');$key=config('ai_studio.api_key');$model=trim(config('ai_studio.model'));
  $parts=parse_url($url);
  abort_unless($parts&&in_array($parts['scheme']??'', ['https','http'],true)&&isset($parts['host'])&&!isset($parts['user'])&&!isset($parts['pass'])&&!isset($parts['query'])&&!isset($parts['fragment']),503,'Configure a valid AI API base URL.');
  abort_unless($model!==''&&strlen($model)<=200,503,'Configure AI_MODEL.');
  abort_if($p==='gemini'&&!preg_match('/^[A-Za-z0-9._-]+$/',$model),503,'Invalid Gemini model ID.');
  $local=in_array($p,['ollama','llama-cpp','lm-studio','compatible'],true);
  abort_if(!$local&&$key==='',503,'Configure AI_API_KEY on the server.');
  abort_if(!$local&&$parts['scheme']!=='https',503,'Cloud AI endpoints require HTTPS.');
  $field=config('ai_studio.token_field');abort_unless(in_array($field,['max_tokens','max_completion_tokens'],true),503,'Invalid AI_TOKEN_FIELD.');
  return compact('p','url','key','model','field');
 }
 public function generate(array $cfg,string $system,string $input):array{
  ['p'=>$p,'url'=>$url,'key'=>$key,'model'=>$model,'field'=>$field]=$cfg;
  $max=config('ai_studio.max_output_tokens');$json=config('ai_studio.json_mode');
  $http=Http::acceptJson()->asJson()->connectTimeout(8)->timeout(config('ai_studio.timeout'))->withOptions(['allow_redirects'=>false]);
  if($p==='gemini'){
   $http=$http->withHeaders(['x-goog-api-key'=>$key]);$url.='/models/'.rawurlencode($model).':generateContent';
   $body=['systemInstruction'=>['parts'=>[['text'=>$system]]],'contents'=>[['role'=>'user','parts'=>[['text'=>$input]]]],'generationConfig'=>['maxOutputTokens'=>$max]+($json?['responseMimeType'=>'application/json']:[])];
  }elseif($p==='anthropic'){
   $http=$http->withHeaders(['x-api-key'=>$key,'anthropic-version'=>'2023-06-01']);$url.='/messages';
   $body=['model'=>$model,'system'=>$system,'messages'=>[['role'=>'user','content'=>$input]],'max_tokens'=>$max];
  }else{
   if($key!=='')$http=$http->withToken($key);$url.='/chat/completions';
   $body=['model'=>$model,'messages'=>[['role'=>'system','content'=>$system],['role'=>'user','content'=>$input]],$field=>$max,'stream'=>false]+($json?['response_format'=>['type'=>'json_object']]:[]);
  }
  try{$response=$http->post($url,$body);}catch(ConnectionException $e){abort(502,'AI provider is unreachable or timed out. Check its connection and try again.');}
  if(!$response->successful()){
   // Never expose upstream response bodies (they can contain prompts or credentials).
   Log::warning('AI provider request failed',['provider'=>$p,'status'=>$response->status()]);
   abort($response->status()===429?429:502,$response->status()===429?'AI provider quota reached. Use manual JSON Studio or try later.':'AI provider rejected the request. Check model, key, endpoint and JSON mode.');
  }
  $r=$response->json();abort_unless(is_array($r),502,'AI provider returned an invalid response.');
  if($p==='gemini'){
   $parts=data_get($r,'candidates.0.content.parts',[]);$content=implode('',array_map(fn($x)=>empty($x['thought'])?($x['text']??''):'',is_array($parts)?$parts:[]));
   $usage=['input'=>data_get($r,'usageMetadata.promptTokenCount'),'output'=>data_get($r,'usageMetadata.candidatesTokenCount'),'total'=>data_get($r,'usageMetadata.totalTokenCount')];
  }elseif($p==='anthropic'){
   $content=implode('',array_map(fn($x)=>($x['type']??'')==='text'?($x['text']??''):'',$r['content']??[]));
   $usage=['input'=>data_get($r,'usage.input_tokens'),'output'=>data_get($r,'usage.output_tokens'),'total'=>null];
  }else{
   $content=data_get($r,'choices.0.message.content','');
   $usage=['input'=>data_get($r,'usage.prompt_tokens'),'output'=>data_get($r,'usage.completion_tokens'),'total'=>data_get($r,'usage.total_tokens')];
  }
  abort_unless(is_string($content)&&strlen($content)<=60000,502,'AI response exceeds the design plan limit.');
  $content=trim($content);
  if(preg_match('/^\x60\x60\x60(?:json)?\s*(.*?)\s*\x60\x60\x60$/is',$content,$matches))$content=$matches[1];
  try{$plan=json_decode($content,true,24,JSON_THROW_ON_ERROR);}catch(\JsonException $e){abort(422,'AI did not return valid JSON. Try a clearer prompt or another configured model.');}
  abort_unless(is_array($plan)&&!array_is_list($plan),422,'AI did not return a design plan.');
  foreach($usage as $k=>$v)$usage[$k]=is_numeric($v)?max(0,(int)$v):null;
  return ['plan'=>$plan,'usage'=>$usage];
 }
}
