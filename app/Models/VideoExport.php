<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class VideoExport extends Model { protected $fillable=['user_id','project_id','composition','status','progress','path','error']; protected $hidden=['path','composition']; protected function casts(): array { return ['composition'=>'array','progress'=>'integer']; } }
