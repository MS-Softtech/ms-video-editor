<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
class ActiveAccount {
 public function handle(Request $r,Closure $next){
  $user=$r->user();
  if(!$user||!$user->is_active||(int)$r->session()->get('account_version',0)!==(int)$user->auth_version){
   Auth::logout();$r->session()->invalidate();$r->session()->regenerateToken();
   abort(401,'Your session is no longer active. Sign in again or contact your administrator.');
  }
  return $next($r);
 }
}
