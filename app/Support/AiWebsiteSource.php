<?php
namespace App\Support;

use GuzzleHttp\Psr7\{Uri,UriResolver};
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Public HTML reference only. No cookies, credentials, proxies, scripts, browser,
 * private-network access or recursive crawling. Resolve and pin IPv4 for every hop.
 */
class AiWebsiteSource {
 public function findUrl(string $prompt): ?string {
  // Explicit HTTP(S), www., or a bare hostname following a website/URL label.
  if(!preg_match('~(?<![\w@])(?:https?://|www\.)[^\s<>"\x27]+~iu',$prompt,$m)
   && !preg_match('~\b(?:website|web\s*site|url)\s*[:=]\s*([a-z0-9][a-z0-9.-]*\.[a-z]{2,63}(?:/[^\s<>"\x27]*)?)~iu',$prompt,$m))return null;
  $value=rtrim($m[1]??$m[0],".,;!?)\x5d}");
  return preg_match('~^https?://~i',$value)?$value:'https://'.$value;
 }
 public function normalize(string $url): string {
  if(strlen($url)>2048||preg_match('/[\x00-\x20\x7f\\\\]/',$url))throw new \RuntimeException('Invalid website URL.');
  $p=parse_url($url);
  $host=strtolower($p['host']??'');$scheme=strtolower($p['scheme']??'');
  if(!$p||!in_array($scheme,['https','http'],true)||isset($p['user'])||isset($p['pass'])||isset($p['port'])&&$p['port']!==($scheme==='https'?443:80)
   || !preg_match('/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/D',$host)
   || filter_var($host,FILTER_VALIDATE_IP)||preg_match('/\.(?:localhost|local|internal|test|invalid|onion|home|lan)$/D',$host))throw new \RuntimeException('Only public HTTP(S) website hostnames are allowed.');
  // Deliberately drop query strings/fragments (may contain access tokens).
  return $scheme.'://'.$host.($p['path']??'/');
 }
 public function publicIp(string $ip): bool {
  return filter_var($ip,FILTER_VALIDATE_IP,FILTER_FLAG_IPV4|FILTER_FLAG_GLOBAL_RANGE)!==false;
 }
 protected function addresses(string $host): array {
  return gethostbynamel($host)?:[];
 }
 protected function fetch(string $url,string $ip): array {
  if(!function_exists('curl_init'))throw new \RuntimeException('The host needs PHP cURL to retrieve website content.');
  $p=parse_url($url);$port=$p['scheme']==='https'?443:80;
  $body='';$location=null;$tooLarge=false;$ch=curl_init($url);
  curl_setopt_array($ch,[
   CURLOPT_RESOLVE=>[$p['host'].':'.$port.':'.$ip],CURLOPT_IPRESOLVE=>CURL_IPRESOLVE_V4,
   CURLOPT_PROTOCOLS=>CURLPROTO_HTTP|CURLPROTO_HTTPS,CURLOPT_FOLLOWLOCATION=>false,
   CURLOPT_PROXY=>'',CURLOPT_NOPROXY=>'*',CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>8,
   CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_USERAGENT=>'MSVideoStudio/1.0 (public content reference)',
   CURLOPT_HTTPHEADER=>['Accept: text/html, application/xhtml+xml, text/plain','Accept-Encoding: identity'],
   CURLOPT_HEADERFUNCTION=>function($ch,$line)use(&$location){if(stripos($line,'Location:')===0)$location=trim(substr($line,9));return strlen($line);},
   CURLOPT_WRITEFUNCTION=>function($ch,$chunk)use(&$body,&$tooLarge){if(strlen($body)+strlen($chunk)>524288){$tooLarge=true;return 0;}$body.=$chunk;return strlen($chunk);},
  ]);
  try{$ok=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);$type=(string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);$peer=(string)curl_getinfo($ch,CURLINFO_PRIMARY_IP);
   if($peer!==$ip||$ok===false||$tooLarge)throw new \RuntimeException('Website did not return a readable page within the download limit.');
   return compact('status','type','body','location');
  }finally{curl_close($ch);}
 }
 public function extract(string $body,string $type): string {
  if(!preg_match('~^(?:text/html|application/xhtml\+xml|text/plain)(?:;|$)~i',$type))throw new \RuntimeException('Only public HTML and plain-text pages are supported.');
  if(str_starts_with(strtolower($type),'text/plain'))$text=$body;
  else{
   $doc=new \DOMDocument();$previous=libxml_use_internal_errors(true);
   try{$ok=$doc->loadHTML('<?xml encoding="UTF-8">'.$body,LIBXML_NONET|LIBXML_NOERROR|LIBXML_NOWARNING);if(!$ok)throw new \RuntimeException('Website HTML could not be read.');}finally{libxml_clear_errors();libxml_use_internal_errors($previous);}
   $xp=new \DOMXPath($doc);
   $title=trim($doc->getElementsByTagName('title')->item(0)?->textContent??'');
   $description=$xp->query('//meta[translate(@name,"ABCDEFGHIJKLMNOPQRSTUVWXYZ","abcdefghijklmnopqrstuvwxyz")="description"]')->item(0)?->getAttribute('content')??'';
   foreach(iterator_to_array($xp->query('//script|//style|//noscript|//svg|//iframe|//template|//nav|//form|//button')?:[]) as $node)$node->parentNode?->removeChild($node);
   $main=$xp->query('//main|//article')->item(0)??$doc->getElementsByTagName('body')->item(0);
   $parts=[];if($main)foreach($xp->query('.//text()[normalize-space(.)!=""]',$main) as $node)$parts[]=trim($node->nodeValue);
   $text=$title."\n".$description."\n".implode(' ',$parts);
  }
  $text=mb_convert_encoding($text,'UTF-8','UTF-8');
  $text=trim(preg_replace('/\s+/u',' ',$text)??'');
  if(mb_strlen($text)<40)throw new \RuntimeException('No usable public text found. Paste company or product details into the prompt instead.');
  return mb_strcut($text,0,3500,'UTF-8');
 }
 public function research(string $prompt,int $userId): ?array {
  $raw=$this->findUrl($prompt);if($raw===null)return null;
  if(!config('ai_studio.website_enabled'))throw new \RuntimeException('Website research is disabled. Turn off website research and paste the relevant content.');
  $url=$this->normalize($raw);$key='ai-website-v1:'.hash('sha256',$url);
  $cached=Cache::get($key);if(is_array($cached))return $cached;
  // Cache backend rate limit is supplementary to the authenticated route throttle.
  if(!RateLimiter::attempt('ai-website-user:'.$userId,6,fn()=>true,60)||!RateLimiter::attempt('ai-website-global',20,fn()=>true,60))throw new \RuntimeException('Website research limit reached. Try later.');
  for($hop=0;$hop<=2;$hop++){
   $host=parse_url($url,PHP_URL_HOST);$ips=$this->addresses($host);
   if(!$ips||count($ips)>32||array_filter($ips,fn($ip)=>!$this->publicIp($ip)))throw new \RuntimeException('Website could not be resolved to a public address.');
   $r=$this->fetch($url,$ips[0]);
   if(in_array($r['status'],[301,302,303,307,308],true)&&$r['location']&&$hop<2){
    $next=$this->normalize((string)UriResolver::resolve(new Uri($url),new Uri($r['location'])));
    if(str_starts_with($url,'https:')&&str_starts_with($next,'http:'))throw new \RuntimeException('Insecure website redirect.');
    $url=$next;continue;
   }
   if($r['status']!==200)throw new \RuntimeException('Website returned an unavailable or restricted page. Paste the relevant content instead.');
   $result=['url'=>$url,'text'=>$this->extract($r['body'],$r['type'])];
   Cache::put($key,$result,now()->addHours(6));return $result;
  }
  throw new \RuntimeException('Website redirect limit reached.');
 }
}
