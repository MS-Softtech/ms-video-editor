<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Asset extends Model { public $incrementing=false; protected $keyType='string'; protected $fillable=['id','user_id','name','path','mime','size']; protected $hidden=['path']; }
