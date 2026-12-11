<?php
return [
 'enabled'=>(bool)env('AI_ENABLED',false),
 'website_enabled'=>(bool)env('AI_WEBSITE_RESEARCH',true),
 'provider'=>strtolower((string)env('AI_PROVIDER','gemini')),
 'model'=>(string)env('AI_MODEL','gemini-3.5-flash-lite'),
 'api_key'=>(string)env('AI_API_KEY',''),
 'base_url'=>(string)env('AI_BASE_URL',''),
 // Only the server operator may set an endpoint or choose a paid provider.
 'json_mode'=>(bool)env('AI_JSON_MODE',true),
 'token_field'=>(string)env('AI_TOKEN_FIELD','max_tokens'),
 'max_context_bytes'=>max(4000,min(30000,(int)env('AI_MAX_CONTEXT_BYTES',16000))),
 'max_output_tokens'=>max(256,min(8192,(int)env('AI_MAX_OUTPUT_TOKENS',2000))),
 'timeout'=>max(5,min(120,(int)env('AI_TIMEOUT',45))),
 'global_minute'=>max(1,min(1000,(int)env('AI_GLOBAL_REQUESTS_PER_MINUTE',12))),
 'global_day'=>max(1,min(100000,(int)env('AI_GLOBAL_DAILY_LIMIT',450))),
 'user_day'=>max(1,min(10000,(int)env('AI_USER_DAILY_LIMIT',10))),
 'cache_enabled'=>(bool)env('AI_CACHE_ENABLED',true),
 'cache_minutes'=>max(1,min(1440,(int)env('AI_CACHE_MINUTES',60))),
];
