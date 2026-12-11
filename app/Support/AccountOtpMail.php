<?php
namespace App\Support;
use Illuminate\Support\Facades\Mail;
class AccountOtpMail {
 public function send(string $email,string $code):void{
  // Never treat log/array delivery as verification in a production environment.
  if(!app()->environment('testing')&&in_array(config('mail.default'),['log','array'],true))throw new \RuntimeException('Email delivery is not configured.');
  Mail::raw("Your MS Video Studio verification code: ".$code."\n\nThis code expires in 10 minutes. Do not share it. If you did not request this, ignore this email.",function($message)use($email){$message->to($email)->subject('Verify your MS Video Studio account');});
 }
}
