<?php
namespace App\Support;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
class AiQuota {
 public function reserve(int $userId):void{
  $now=Carbon::now('UTC');$day=$now->copy()->setTimezone('America/Los_Angeles')->format('Y-m-d');
  $end=$now->copy()->setTimezone('America/Los_Angeles')->addDay()->startOfDay()->utc()->toDateTimeString();
  $buckets=[
   ['global-day:'.$day,config('ai_studio.global_day'),$end],
   ['global-minute:'.$now->format('YmdHi'),config('ai_studio.global_minute'),$now->copy()->addMinute()->startOfMinute()->toDateTimeString()],
   ['user:'.$userId.':'.$day,config('ai_studio.user_day'),$end]
  ];
  DB::transaction(function()use($buckets){
   foreach($buckets as [$key,$limit,$expires]){
    DB::table('ai_quota_buckets')->insertOrIgnore(['bucket'=>$key,'used'=>0,'expires_at'=>$expires]);
    $changed=DB::table('ai_quota_buckets')->where('bucket',$key)->where('used','<',$limit)->increment('used');
    abort_unless($changed===1,429,'AI request quota reached. Try later or use JSON Studio.');
   }
  },3);
  // Bounded housekeeping. Expired buckets cannot affect the current quota.
  if(random_int(1,100)===1)DB::table('ai_quota_buckets')->where('expires_at','<',$now->copy()->subDays(2)->toDateTimeString())->delete();
 }
}
