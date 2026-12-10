<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Project extends Model { protected $fillable=['user_id','name','composition','revision']; protected function casts(): array { return ['composition'=>'array','revision'=>'integer']; } }
