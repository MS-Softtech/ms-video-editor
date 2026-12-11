<?php
return [
 'registration_enabled'=>(bool)env('REGISTRATION_ENABLED',true),
 'google_enabled'=>(bool)env('GOOGLE_LOGIN_ENABLED',false),
 'google_client_id'=>(string)env('GOOGLE_CLIENT_ID',''),
 'google_client_secret'=>(string)env('GOOGLE_CLIENT_SECRET',''),
 'google_redirect_uri'=>(string)env('GOOGLE_REDIRECT_URI',''),
 'otp_minutes'=>10,
 'otp_attempts'=>5,
 'otp_resend_seconds'=>60,
];
