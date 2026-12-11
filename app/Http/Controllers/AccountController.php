<?php
namespace App\Http\Controllers;

use App\Models\User;
use App\Support\AccountOtpMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Auth,Hash,RateLimiter,Log,Http,DB};
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\QueryException;

class AccountController {
 private function session(Request $r){return app(StudioController::class)->session($r);}
 public static function googleAvailable():bool{
  return config('accounts.google_enabled')&&config('accounts.google_client_id')!==''&&config('accounts.google_client_secret')!=='';
 }
 private function emailUser(string $email):?User{return User::whereRaw('LOWER(email) = ?',[$email])->first();}
 private function loginUser(Request $r,User $u):void{
  abort_unless($u->is_active,403,'This account is inactive. Contact your administrator.');
  Auth::login($u);$r->session()->regenerate();
  $r->session()->put('account_version',(int)$u->auth_version);
  $r->session()->forget(['signup','google_oauth']);
 }
 private function digest(string $code,string $salt):string{return hash_hmac('sha256',$salt.':'.$code,(string)config('app.key'));}
 private function sendCode(Request $r,array $pending,AccountOtpMail $mail):array{
  abort_if(config('session.driver')==='cookie',503,'Email activation requires server-side sessions.');
  $key='signup-mail:'.hash('sha256',$pending['email']);
  abort_if(RateLimiter::tooManyAttempts($key,5),429,'Too many verification emails. Try again later.');
  RateLimiter::hit($key,3600);
  $code=(string)random_int(100000,999999);$salt=Str::random(32);
  try{$mail->send($pending['email'],$code);}catch(\Throwable $e){
   Log::warning('Signup verification delivery failed',['exception'=>get_class($e)]);
   abort(503,'Unable to send verification email. Check mail configuration or try again later.');
  }
  $pending['salt']=$salt;$pending['digest']=$this->digest($code,$salt);
  $pending['expires']=now()->addMinutes(config('accounts.otp_minutes'))->timestamp;
  $pending['sent_at']=now()->timestamp;$pending['attempts']=0;
  $r->session()->put('signup',$pending);
  return $this->session($r);
 }
 public function register(Request $r,AccountOtpMail $mail){
  abort_unless(config('accounts.registration_enabled'),403,'Registration is disabled.');
  abort_if($r->user(),409,'Sign out before creating another account.');
  $r->merge(['email'=>mb_strtolower(trim((string)$r->input('email','')))]);
  $d=$r->validate(['name'=>'required|string|max:100','email'=>'required|email|max:255','password'=>'required|string|min:12|max:72']);
  abort_if(strlen($d['password'])>72,422,'Password must be at most 72 bytes.');
  if($this->emailUser($d['email']))throw ValidationException::withMessages(['email'=>'An account already exists. Sign in instead.']);
  $previous=$r->session()->get('signup');
  abort_if(is_array($previous)&&$previous['email']===$d['email']&&now()->timestamp-$previous['sent_at']<config('accounts.otp_resend_seconds'),429,'A code was recently sent. Use it or wait before requesting another.');
  $r->session()->migrate(true);
  return $this->sendCode($r,['name'=>trim($d['name']),'email'=>$d['email'],'password'=>Hash::make($d['password']),'created_at'=>now()->timestamp],$mail);
 }
 public function verify(Request $r){
  abort_unless(config('accounts.registration_enabled'),403,'Registration is disabled.');
  abort_if($r->user(),409,'Already signed in.');
  $d=$r->validate(['code'=>'required|string|regex:/^\d{6}$/D']);
  $pending=$r->session()->get('signup');
  abort_unless(is_array($pending),422,'Start registration again.');
  abort_if(now()->timestamp>=$pending['expires'],422,'Code expired. Request a new code.');
  abort_if($pending['attempts']>=config('accounts.otp_attempts'),429,'Too many incorrect codes. Request a new code.');
  $pending['attempts']++;$r->session()->put('signup',$pending);
  if(!hash_equals($pending['digest'],$this->digest($d['code'],$pending['salt'])))throw ValidationException::withMessages(['code'=>'Incorrect verification code.']);
  if($this->emailUser($pending['email'])){$r->session()->forget('signup');abort(409,'An account already exists. Sign in instead.');}
  try{
   $u=new User();$u->forceFill(['name'=>$pending['name'],'email'=>$pending['email'],'password'=>$pending['password'],'is_active'=>true,'is_admin'=>false,'email_verified_at'=>now()])->save();
  }catch(QueryException $e){if($this->emailUser($pending['email']))abort(409,'An account already exists. Sign in instead.');throw $e;}
  $this->loginUser($r,$u);return $this->session($r);
 }
 public function resend(Request $r,AccountOtpMail $mail){
  abort_unless(config('accounts.registration_enabled'),403,'Registration is disabled.');
  abort_if($r->user(),409,'Already signed in.');
  $pending=$r->session()->get('signup');abort_unless(is_array($pending)&&now()->timestamp-$pending['created_at']<86400,422,'Start registration again.');
  abort_if(now()->timestamp-$pending['sent_at']<config('accounts.otp_resend_seconds'),429,'Wait 60 seconds before requesting another code.');
  return $this->sendCode($r,$pending,$mail);
 }
 public function cancel(Request $r){$r->session()->forget('signup');return $this->session($r);}
 public function login(Request $r){
  abort_if($r->user(),409,'Already signed in.');
  $d=$r->validate(['email'=>'required|email|max:255','password'=>'required|string|max:128']);
  $u=$this->emailUser(mb_strtolower(trim($d['email'])));
  if(!$u||!Hash::check($d['password'],$u->password))throw ValidationException::withMessages(['email'=>'Invalid credentials.']);
  $this->loginUser($r,$u);return $this->session($r);
 }
 private function redirectUri():string{return config('accounts.google_redirect_uri')?:rtrim(config('app.url'),'/').'/auth/google/callback';}
 private function googleFailure(Request $r,string $message){$r->session()->flash('auth_notice',$message);return redirect('/');}
 public function googleStart(Request $r){
  abort_unless(self::googleAvailable(),404);
  $link=$r->boolean('link');$u=$r->user();
  if($link)abort_unless($u&&$u->is_active&&(int)$r->session()->get('account_version',0)===(int)$u->auth_version,403);
  else abort_if($u,409,'Sign out before using another account.');
  abort_if(config('session.driver')==='cookie',503,'Google login requires server-side sessions.');
  $state=Str::random(64);$verifier=Str::random(96);
  $challenge=rtrim(strtr(base64_encode(hash('sha256',$verifier,true)),'+/','-_'),'=');
  $r->session()->put('google_oauth',['state'=>$state,'verifier'=>$verifier,'expires'=>now()->addMinutes(10)->timestamp,'link_user'=>$link?$u->id:null]);
  return redirect()->away('https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query(['client_id'=>config('accounts.google_client_id'),'redirect_uri'=>$this->redirectUri(),'response_type'=>'code','scope'=>'openid email profile','state'=>$state,'code_challenge'=>$challenge,'code_challenge_method'=>'S256','prompt'=>'select_account'],'','&',PHP_QUERY_RFC3986));
 }
 public function googleCallback(Request $r){
  abort_unless(self::googleAvailable(),404);
  $pending=$r->session()->pull('google_oauth');
  if(!is_array($pending)||now()->timestamp>=$pending['expires']||!is_string($r->query('state'))||!hash_equals($pending['state'],$r->query('state'))||!is_string($r->query('code'))||strlen($r->query('code'))>4096)return $this->googleFailure($r,'Google sign-in expired or was cancelled. Try again.');
  try{
   $http=Http::acceptJson()->connectTimeout(5)->timeout(15)->withOptions(['allow_redirects'=>false]);
   $token=$http->asForm()->post('https://oauth2.googleapis.com/token',['code'=>$r->query('code'),'client_id'=>config('accounts.google_client_id'),'client_secret'=>config('accounts.google_client_secret'),'redirect_uri'=>$this->redirectUri(),'grant_type'=>'authorization_code','code_verifier'=>$pending['verifier']]);
   if(!$token->successful()||!is_string($token->json('access_token')))return $this->googleFailure($r,'Google sign-in failed. Try again.');
   $profile=$http->withToken($token->json('access_token'))->get('https://openidconnect.googleapis.com/v1/userinfo');
   if(!$profile->successful())return $this->googleFailure($r,'Unable to verify the Google account.');
   $data=$profile->json();$sub=$data['sub']??null;$email=mb_strtolower(trim(is_string($data['email']??null)?$data['email']:''));
   if(!is_string($sub)||$sub===''||strlen($sub)>255||($data['email_verified']??false)!==true||strlen($email)>255||!filter_var($email,FILTER_VALIDATE_EMAIL))return $this->googleFailure($r,'Google must provide a verified email address.');
   $linked=User::where('google_id',$sub)->first();
   if($pending['link_user']!==null){
    $u=$r->user();
    if(!$u||$u->id!==$pending['link_user']||!$u->is_active||(int)$r->session()->get('account_version',0)!==(int)$u->auth_version||mb_strtolower($u->email)!==$email||($linked&&$linked->id!==$u->id)||($u->google_id&&$u->google_id!==$sub))return $this->googleFailure($r,'Connect Google using the same verified email as your signed-in account.');
    $u->forceFill(['google_id'=>$sub,'email_verified_at'=>$u->email_verified_at??now()])->save();
    return $this->googleFailure($r,'Google account connected successfully.');
   }
   if($r->user())return $this->googleFailure($r,'Sign out before signing in with a different account.');
   if($linked){if(!$linked->is_active)return $this->googleFailure($r,'This account is inactive. Contact your administrator.');$this->loginUser($r,$linked);return redirect('/');}
   if($this->emailUser($email))return $this->googleFailure($r,'An account already exists. Sign in with your password and connect Google from your workspace.');
   if(!config('accounts.registration_enabled'))return $this->googleFailure($r,'New account registration is disabled.');
   $name=is_string($data['name']??null)?trim($data['name']):'';$u=new User();
   $u->forceFill(['name'=>mb_substr($name?:strtok($email,'@'),0,100),'email'=>$email,'password'=>Hash::make(Str::random(48)),'google_id'=>$sub,'email_verified_at'=>now(),'is_active'=>true,'is_admin'=>false])->save();
   $this->loginUser($r,$u);return redirect('/');
  }catch(\Throwable $e){Log::warning('Google account flow failed',['exception'=>get_class($e)]);return $this->googleFailure($r,'Google sign-in could not be completed. Try again.');}
 }
}
