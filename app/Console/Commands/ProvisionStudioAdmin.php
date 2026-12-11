<?php
namespace App\Console\Commands;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\{DB,Hash};
use Illuminate\Support\Str;
class ProvisionStudioAdmin extends Command {
 protected $signature='studio:admin {email : Administrator email} {--name=Administrator : Name for a new account}';
 protected $description='Create or securely reset a studio administrator using an interactive password prompt';
 public function handle():int{
  $email=mb_strtolower(trim((string)$this->argument('email')));
  if(strlen($email)>255||!filter_var($email,FILTER_VALIDATE_EMAIL)){$this->error('Enter a valid email address.');return self::FAILURE;}
  $existing=User::whereRaw('LOWER(email) = ?',[$email])->first();
  if($existing&&!$this->confirm('Promote/reset this existing account and revoke its sessions?'))return self::FAILURE;
  $password=$this->secret('New administrator password (12–72 bytes)');
  if(!is_string($password)||strlen($password)<12||strlen($password)>72||$password!==$this->secret('Confirm password')){$this->error('Password is invalid or confirmation did not match.');return self::FAILURE;}
  DB::transaction(function()use($email,$password){
   $u=User::whereRaw('LOWER(email) = ?',[$email])->lockForUpdate()->first()??new User();
   if(!$u->exists)$u->forceFill(['name'=>mb_substr((string)$this->option('name'),0,100),'email'=>$email]);
   $u->forceFill(['password'=>Hash::make($password),'is_admin'=>true,'is_active'=>true,'feature_access'=>null,'google_id'=>null,'auth_version'=>(int)$u->auth_version+1,'remember_token'=>Str::random(60)])->save();
  });
  $this->info('Administrator is active. Previous sessions and Google connection were revoked.');return self::SUCCESS;
 }
}
