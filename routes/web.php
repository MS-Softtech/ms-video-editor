<?php
use App\Http\Controllers\StudioController as Studio;
use Illuminate\Support\Facades\Route;
Route::view('/','app');
Route::prefix('api')->group(function(){
 Route::get('/session',[Studio::class,'session']);
 Route::middleware('throttle:10,1')->group(function(){Route::post('/register',[Studio::class,'register']);Route::post('/login',[Studio::class,'login']);});
 Route::middleware('auth')->group(function(){
  Route::post('/ai/research',[\App\Http\Controllers\AiStudioController::class,'research'])->middleware('throttle:6,1');
  Route::post('/ai/generate',[\App\Http\Controllers\AiStudioController::class,'generate'])->middleware('throttle:20,1');
  Route::post('/logout',[Studio::class,'logout']);
  Route::post('/projects/validate-json',[Studio::class,'validateProjectJson'])->middleware('throttle:30,1');Route::get('/projects',[Studio::class,'projects']);Route::post('/projects',[Studio::class,'create']);
  Route::get('/projects/{id}',[Studio::class,'show']);Route::put('/projects/{id}',[Studio::class,'save']);Route::delete('/projects/{id}',[Studio::class,'delete']);
  Route::get('/assets',[Studio::class,'assets']);Route::post('/assets',[Studio::class,'upload'])->middleware('throttle:20,1');Route::get('/assets/{id}/media',[Studio::class,'media']);
  Route::get('/exports',[Studio::class,'exports']);Route::post('/projects/{id}/exports',[Studio::class,'export'])->middleware('throttle:5,1');Route::post('/exports/{id}/retry',[Studio::class,'retryExport'])->middleware('throttle:5,1');Route::post('/exports/{id}/cancel',[Studio::class,'cancelExport']);Route::get('/exports/{id}/download',[Studio::class,'download']);
 });
});
