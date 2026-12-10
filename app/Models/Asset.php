<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Asset extends Model { public $incrementing=false; protected $keyType='string'; protected $fillable=['id','user_id','name','path','mime','size','width','height','duration_frames','has_audio']; protected $hidden=['path']; protected function casts():array{return ['width'=>'integer','height'=>'integer','duration_frames'=>'integer','has_audio'=>'boolean','size'=>'integer'];} }
