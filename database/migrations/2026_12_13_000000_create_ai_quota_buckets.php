<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void{Schema::create('ai_quota_buckets',function(Blueprint $table){$table->string('bucket',120)->primary();$table->unsignedInteger('used')->default(0);$table->dateTime('expires_at')->index();});}
 public function down():void{Schema::dropIfExists('ai_quota_buckets');}
};
