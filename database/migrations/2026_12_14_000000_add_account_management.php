<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
 public function up():void {
  Schema::table('users',function(Blueprint $t){
   $t->boolean('is_active')->default(true)->index();
   $t->timestamp('email_verified_at')->nullable();
   $t->string('google_id',255)->nullable()->unique();
   $t->json('feature_access')->nullable();
   $t->unsignedInteger('auth_version')->default(0);
  });
 }
 public function down():void {
  Schema::table('users',function(Blueprint $t){$t->dropUnique(['google_id']);$t->dropIndex(['is_active']);$t->dropColumn(['is_active','email_verified_at','google_id','feature_access','auth_version']);});
 }
};
