<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {
  Schema::create('users',function(Blueprint $t){$t->id();$t->string('name');$t->string('email')->unique();$t->string('password');$t->rememberToken();$t->timestamps();});
  Schema::create('projects',function(Blueprint $t){$t->id();$t->foreignId('user_id')->constrained()->cascadeOnDelete();$t->string('name');$t->json('composition');$t->unsignedInteger('revision')->default(1);$t->timestamps();});
  Schema::create('assets',function(Blueprint $t){$t->uuid('id')->primary();$t->foreignId('user_id')->constrained()->cascadeOnDelete();$t->string('name');$t->string('path');$t->string('mime');$t->unsignedBigInteger('size');$t->timestamps();});
  Schema::create('video_exports',function(Blueprint $t){$t->id();$t->foreignId('user_id')->constrained()->cascadeOnDelete();$t->foreignId('project_id')->constrained()->restrictOnDelete();$t->json('composition');$t->string('status')->default('queued');$t->unsignedTinyInteger('progress')->default(0);$t->string('path')->nullable();$t->string('error')->nullable();$t->timestamps();});
  Schema::create('jobs',function(Blueprint $t){$t->bigIncrements('id');$t->string('queue')->index();$t->longText('payload');$t->unsignedTinyInteger('attempts');$t->unsignedInteger('reserved_at')->nullable();$t->unsignedInteger('available_at');$t->unsignedInteger('created_at');});
  Schema::create('failed_jobs',function(Blueprint $t){$t->id();$t->string('uuid')->unique();$t->text('connection');$t->text('queue');$t->longText('payload');$t->longText('exception');$t->timestamp('failed_at')->useCurrent();});
 }
 public function down():void { foreach(['failed_jobs','jobs','video_exports','assets','projects','users'] as $t) Schema::dropIfExists($t); }
};
