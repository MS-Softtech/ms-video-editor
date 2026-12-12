<?php
namespace App\Models;
use Illuminate\Foundation\Auth\User as Authenticatable;
class User extends Authenticatable {
 public const FEATURES=['templates','json','ai','media','export'];
 protected $attributes=['is_active'=>true,'is_admin'=>false,'auth_version'=>0];
 protected $fillable=['name','email','password'];
 protected $hidden=['password','remember_token','google_id','auth_version','feature_access'];
 // New member accounts start with AI Studio disabled; an administrator can enable it per user.
 public const NEW_USER_FEATURES=['templates'=>true,'json'=>true,'ai'=>false,'media'=>true,'export'=>true];
 protected static function booted():void{static::creating(function(User $u){if(!$u->is_admin&&$u->feature_access===null)$u->feature_access=self::NEW_USER_FEATURES;});}
 protected function casts():array{return ['password'=>'hashed','is_admin'=>'boolean','is_active'=>'boolean','email_verified_at'=>'datetime','feature_access'=>'array','auth_version'=>'integer'];}
 public function featureAllowed(string $key):bool{
  if(!in_array($key,self::FEATURES,true))return false;
  return $this->is_active&&($this->is_admin||($this->feature_access[$key]??true)===true);
 }
 public function features():array{return array_combine(self::FEATURES,array_map(fn($key)=>$this->is_admin||($this->feature_access[$key]??true)===true,self::FEATURES));}
 public function accountInfo():array{return $this->only(['id','name','email','is_admin','is_active','email_verified_at','created_at'])+['features'=>$this->features(),'google_connected'=>!empty($this->google_id)];}
}
