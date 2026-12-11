<?php
namespace App\Http\Controllers;
use App\Models\{User,VideoExport};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
class AdminUserController {
 public function index(Request $r){
  $d=$r->validate(['q'=>'nullable|string|max:100','status'=>'nullable|in:active,inactive','page'=>'nullable|integer|min:1']);
  $q=User::query();
  if(!empty($d['q'])){$term='%'.$d['q'].'%';$q->where(fn($b)=>$b->where('name','like',$term)->orWhere('email','like',$term));}
  if(!empty($d['status']))$q->where('is_active',$d['status']==='active');
  return $q->orderByDesc('id')->paginate(25)->through(fn(User $u)=>$u->accountInfo());
 }
 public function update(Request $r,int $id){
  $rules=['is_active'=>'required|boolean','features'=>'required|array:'.implode(',',User::FEATURES)];
  foreach(User::FEATURES as $f)$rules['features.'.$f]='required|boolean';
  $d=$r->validate($rules);
  return DB::transaction(function()use($r,$id,$d){
   $u=User::whereKey($id)->lockForUpdate()->firstOrFail();
   abort_if($u->is_admin||$u->id===$r->user()->id,403,'Administrator accounts are protected.');
   $active=(bool)$d['is_active'];$features=array_map(fn($v)=>(bool)$v,$d['features']);
   if($u->is_active!==$active){$u->auth_version++;$u->remember_token=Str::random(60);}
   $u->is_active=$active;$u->feature_access=$features;$u->save();
   if(!$active||!$features['export'])VideoExport::where('user_id',$u->id)->where('status','queued')->update(['status'=>'cancelled','error'=>null]);
   return $u->accountInfo();
  });
 }
}
