<#
.SYNOPSIS
  One-shot local setup for MS Video Studio (Laravel + React) on Windows / XAMPP.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\setup.ps1
  powershell -ExecutionPolicy Bypass -File .\setup.ps1 -Database sqlite
  powershell -ExecutionPolicy Bypass -File .\setup.ps1 -Start
#>
[CmdletBinding()]
param(
    [ValidateSet('sqlite', 'mysql')]
    [string]$Database = 'mysql',
    [string]$DbHost = '127.0.0.1',
    [string]$DbPort = '3306',
    [string]$DbName = 'ms_video_editor',
    [string]$DbUser = 'root',
    [string]$DbPass = '',
    [string]$XamppPath = '',
    [switch]$SkipBrowser,   # skip Playwright Chromium download
    [switch]$SkipBuild,     # skip "npm run build" (use "npm run dev" instead)
    [switch]$Start          # launch web server + queue worker when done
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
Set-Location $Root

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "    $msg" -ForegroundColor Green }
function Write-Warn2($msg){ Write-Host "    WARNING: $msg" -ForegroundColor Yellow }
function Stop-Setup($msg) { Write-Host "`nERROR: $msg" -ForegroundColor Red; exit 1 }

function Invoke-Native {
    param([string]$Exe, [string[]]$Arguments)
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Command failed ($LASTEXITCODE): $Exe $($Arguments -join ' ')" }
}

function Set-EnvValue {
    param([string]$Key, [string]$Value)
    $path = Join-Path $Root '.env'
    $lines = @(Get-Content $path)
    $found = $false
    $out = foreach ($l in $lines) {
        if ($l -match "^\s*#?\s*$Key=") { $found = $true; "$Key=$Value" } else { $l }
    }
    if (-not $found) { $out = @($out) + "$Key=$Value" }
    [IO.File]::WriteAllLines($path, [string[]]$out, (New-Object Text.UTF8Encoding($false)))
}

# ---------------------------------------------------------------- XAMPP / PHP
Write-Step 'Locating PHP'
if (-not $XamppPath) {
    # Project usually lives in <xampp>\htdocs\<project>
    $guess = Split-Path (Split-Path $Root -Parent) -Parent
    if (Test-Path (Join-Path $guess 'php\php.exe')) { $XamppPath = $guess }
    elseif (Test-Path 'C:\xampp\php\php.exe') { $XamppPath = 'C:\xampp' }
}
$Php = $null
if ($XamppPath -and (Test-Path (Join-Path $XamppPath 'php\php.exe'))) {
    $Php = Join-Path $XamppPath 'php\php.exe'
} else {
    $cmd = Get-Command php -ErrorAction SilentlyContinue
    if ($cmd) { $Php = $cmd.Source }
}
if (-not $Php) { Stop-Setup 'php.exe not found. Pass -XamppPath C:\path\to\xampp or add PHP to PATH.' }
Write-Ok "PHP: $Php"

$phpVer = & $Php -r 'echo PHP_VERSION;'
if ([version]($phpVer -replace '[^0-9.].*$', '') -lt [version]'8.3.0') { Stop-Setup "PHP 8.3+ required, found $phpVer" }
Write-Ok "Version $phpVer"

$mods = (& $Php -m) -join "`n"
$need = @('mbstring', 'fileinfo', 'openssl', 'curl', 'PDO', 'xml')
$need += $(if ($Database -eq 'mysql') { 'pdo_mysql' } else { 'pdo_sqlite' })
$missing = $need | Where-Object { $mods -notmatch "(?im)^$_$" }
if ($missing) {
    Stop-Setup "Missing PHP extensions: $($missing -join ', '). Enable them in $(Split-Path $Php)\php.ini (remove the ';' before extension=...)."
}
Write-Ok 'Required PHP extensions present'

$upload = & $Php -r 'echo ini_get("upload_max_filesize")."/".ini_get("post_max_size");'
Write-Ok "upload_max_filesize/post_max_size = $upload (app accepts uploads up to 50M; raise both to 64M in php.ini if lower)"

# ---------------------------------------------------------------- Composer
Write-Step 'Locating Composer'
$ComposerArgs = @()
$composerCmd = Get-Command composer -ErrorAction SilentlyContinue
if ($composerCmd) {
    $ComposerExe = $composerCmd.Source
    Write-Ok "Composer: $ComposerExe"
} else {
    $toolsDir = Join-Path $Root '.tools'
    $phar = Join-Path $toolsDir 'composer.phar'
    if (-not (Test-Path $phar)) {
        Write-Ok 'Composer not on PATH - downloading composer.phar to .tools\'
        New-Item -ItemType Directory -Force $toolsDir | Out-Null
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $base = 'https://getcomposer.org/download/latest-stable'
        Invoke-WebRequest "$base/composer.phar" -OutFile $phar -UseBasicParsing
        $expected = ((Invoke-WebRequest "$base/composer.phar.sha256" -UseBasicParsing).Content -split '\s+')[0].Trim()
        $actual = (Get-FileHash $phar -Algorithm SHA256).Hash
        if ($actual -ne $expected.ToUpper()) { Remove-Item $phar -Force; Stop-Setup 'composer.phar checksum mismatch' }
        Write-Ok 'composer.phar verified (SHA-256)'
    }
    $ComposerExe = $Php
    $ComposerArgs = @($phar)
}

# ---------------------------------------------------------------- Node
Write-Step 'Checking Node.js'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Stop-Setup 'Node.js 22.12+ not found. Install from https://nodejs.org (24 LTS recommended).' }
$nodeVer = (& node -v).TrimStart('v')
if ([version]$nodeVer -lt [version]'22.12.0') { Stop-Setup "Node 22.12+ required, found $nodeVer" }
Write-Ok "Node $nodeVer"

# ---------------------------------------------------------------- FFmpeg (optional)
Write-Step 'Checking FFmpeg / FFprobe'
$ff = Get-Command ffmpeg -ErrorAction SilentlyContinue
$fp = Get-Command ffprobe -ErrorAction SilentlyContinue
if ($ff -and $fp) { Write-Ok 'ffmpeg and ffprobe found' }
else {
    Write-Warn2 'ffmpeg/ffprobe not on PATH. The editor works, but video EXPORT and media probing will fail.'
    Write-Warn2 'Install with:  winget install Gyan.FFmpeg   (then open a new terminal)'
}

# ---------------------------------------------------------------- Dependencies
Write-Step 'Installing PHP dependencies (composer install)'
Invoke-Native $ComposerExe ($ComposerArgs + @('install', '--no-interaction', '--prefer-dist'))

Write-Step 'Installing JS dependencies (npm install)'
Invoke-Native 'npm' @('install', '--no-audit', '--no-fund')

# ---------------------------------------------------------------- .env
Write-Step 'Configuring .env'
if (-not (Test-Path (Join-Path $Root '.env'))) {
    Copy-Item (Join-Path $Root '.env.example') (Join-Path $Root '.env')
    Write-Ok 'Created .env from .env.example'
} else {
    Write-Ok '.env already exists - keeping it'
}

foreach ($d in @('storage\app\private', 'storage\framework\cache', 'storage\framework\sessions',
                 'storage\framework\views', 'storage\logs', 'bootstrap\cache')) {
    New-Item -ItemType Directory -Force (Join-Path $Root $d) | Out-Null
}

$envText = Get-Content (Join-Path $Root '.env') -Raw
if ($envText -notmatch '(?m)^APP_KEY=\S+') {
    Invoke-Native $Php @('artisan', 'key:generate', '--force')
} else {
    Write-Ok 'APP_KEY already set'
}

# ---------------------------------------------------------------- Database
Write-Step "Setting up database ($Database)"
if ($Database -eq 'sqlite') {
    Set-EnvValue 'DB_CONNECTION' 'sqlite'
    $sqlite = Join-Path $Root 'database\database.sqlite'
    if (-not (Test-Path $sqlite)) { New-Item -ItemType File $sqlite | Out-Null; Write-Ok 'Created database\database.sqlite' }
} else {
    Set-EnvValue 'DB_CONNECTION' 'mysql'
    Set-EnvValue 'DB_HOST' $DbHost
    Set-EnvValue 'DB_PORT' $DbPort
    Set-EnvValue 'DB_DATABASE' $DbName
    Set-EnvValue 'DB_USERNAME' $DbUser
    Set-EnvValue 'DB_PASSWORD' $DbPass

    $mysql = $null
    if ($XamppPath -and (Test-Path (Join-Path $XamppPath 'mysql\bin\mysql.exe'))) { $mysql = Join-Path $XamppPath 'mysql\bin\mysql.exe' }
    elseif (Get-Command mysql -ErrorAction SilentlyContinue) { $mysql = (Get-Command mysql).Source }

    if ($mysql) {
        $myArgs = @("-h$DbHost", "-P$DbPort", "-u$DbUser")
        if ($DbPass) { $myArgs += "-p$DbPass" }
        $myArgs += @('-e', "CREATE DATABASE IF NOT EXISTS ``$DbName`` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
        & $mysql @myArgs
        if ($LASTEXITCODE -ne 0) { Stop-Setup 'Could not create MySQL database. Is MySQL started in the XAMPP Control Panel?' }
        Write-Ok "Database '$DbName' ready"
    } else {
        Write-Warn2 "mysql client not found - create database '$DbName' manually before continuing."
    }
}

Write-Step 'Running migrations'
Invoke-Native $Php @('artisan', 'migrate', '--force')

# ---------------------------------------------------------------- Browser + build
if (-not $SkipBrowser) {
    Write-Step 'Installing Playwright Chromium (used by the export renderer)'
    Invoke-Native 'npx' @('playwright', 'install', 'chromium')
}

if (-not $SkipBuild) {
    Write-Step 'Building frontend (npm run build)'
    Invoke-Native 'npm' @('run', 'build')
}

& $Php artisan optimize:clear | Out-Null

# ---------------------------------------------------------------- Done
Write-Host "`nSetup complete." -ForegroundColor Green
Write-Host @"

Run the app (two terminals, from $Root):
  1) "$Php" artisan serve --host=127.0.0.1 --port=8000
  2) "$Php" artisan queue:work --timeout=600 --tries=1
  (optional hot reload) npm run dev

Then open http://127.0.0.1:8000 and register an account.
"@

if ($Start) {
    Write-Step 'Starting queue worker and web server in new windows'
    Start-Process -FilePath $Php -ArgumentList 'artisan', 'queue:work', '--timeout=600', '--tries=1' -WorkingDirectory $Root
    Start-Process -FilePath $Php -ArgumentList 'artisan', 'serve', '--host=127.0.0.1', '--port=8000' -WorkingDirectory $Root
    Start-Process 'http://127.0.0.1:8000'
}
