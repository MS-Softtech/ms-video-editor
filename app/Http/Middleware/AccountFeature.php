<?php
namespace App\Http\Middleware;
use Closure;
use Illuminate\Http\Request;
class AccountFeature {
 public function handle(Request $r,Closure $next,string ...$features){
  foreach($features as $feature)if($r->user()?->featureAllowed($feature))return $next($r);
  abort(403,'This feature has been disabled for your account by the administrator.');
 }
}
