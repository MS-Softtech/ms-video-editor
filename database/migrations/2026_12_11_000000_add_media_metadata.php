<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {Schema::table('assets',function(Blueprint $t){$t->unsignedInteger('width')->nullable();$t->unsignedInteger('height')->nullable();$t->unsignedInteger('duration_frames')->nullable();$t->boolean('has_audio')->nullable();});}
 public function down():void {Schema::table('assets',function(Blueprint $t){$t->dropColumn(['width','height','duration_frames','has_audio']);});}
};
