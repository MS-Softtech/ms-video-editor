<?php
namespace App\Support;
use Illuminate\Support\Facades\Mail;
class AccountOtpMail {
 public function send(string $email,string $code):void{
  // Never treat log/array delivery as verification in a production environment.
  if(!app()->environment('testing')&&in_array(config('mail.default'),['log','array'],true))throw new \RuntimeException('Email delivery is not configured.');
  $parent=(string)config('brand.parent_url');$studio=(string)config('brand.studio_url');
  $text="Your MS Video Studio verification code: ".$code."\n\nThis code expires in 10 minutes. Do not share it. If you did not request this, ignore this email.\n\nMS Video Studio: ".$studio."\nMS SoftTech: ".$parent;
  Mail::raw($text,function($message)use($email,$code,$parent,$studio){
   $logo=public_path('brand/mssofttech-logo-email.png');
   $img=is_file($logo)?'<img src="'.$message->embed($logo).'" alt="MS SoftTech" width="240" style="display:block;width:240px;height:auto;border:0">':'<strong style="font-size:20px;color:#00008b">MS SoftTech</strong>';
   $e=fn($v)=>htmlspecialchars($v,ENT_QUOTES,'UTF-8');
   $html='<!doctype html><html><body style="margin:0;padding:24px;background:#f3f4f8;font-family:Arial,Helvetica,sans-serif;color:#1d2030">'
    .'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:10px;border-top:4px solid #ffa500">'
    .'<tr><td style="padding:28px 32px 8px"><a href="'.$e($parent).'">'.$img.'</a></td></tr>'
    .'<tr><td style="padding:16px 32px"><h1 style="margin:0 0 12px;font-size:20px;color:#00008b">Verify your MS Video Studio account</h1><p style="margin:0 0 18px;font-size:14px;line-height:1.5">Use this code to finish creating your account:</p>'
    .'<p style="margin:0 0 18px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#00008b">'.$e($code).'</p>'
    .'<p style="margin:0;font-size:13px;line-height:1.5;color:#555">This code expires in 10 minutes. Do not share it. If you did not request this, ignore this email.</p></td></tr>'
    .'<tr><td style="padding:18px 32px 26px;border-top:1px solid #eee;font-size:12px;color:#777"><a href="'.$e($studio).'" style="color:#00008b">videostudio.mssofttech.in</a> &middot; <a href="'.$e($parent).'" style="color:#00008b">mssofttech.in</a></td></tr>'
    .'</table></td></tr></table></body></html>';
   $message->to($email)->subject('Verify your MS Video Studio account')->html($html);
  });
 }
}
