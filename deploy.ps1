<#
=============================================================================
 deploy.ps1 - one-command deploy of MS Video Studio to
              https://videostudio.mssofttech.in  (cPanel, same server as MS-ERP)

 Run from PowerShell in the project root:
   .\deploy.ps1                 # build + deploy (asks for confirmation)
   .\deploy.ps1 -Yes            # no confirmation
   .\deploy.ps1 -SkipBuild      # reuse the existing public/build
   .\deploy.ps1 -SkipComposer   # never run composer install on the server
   .\deploy.ps1 -SkipMigrate    # don't run `php artisan migrate`

 If scripts are blocked:  powershell -ExecutionPolicy Bypass -File .\deploy.ps1

 What it does
   - builds the React frontend locally (npm run build)
   - uploads the app (no vendor, node_modules, .env, tests, local storage data)
   - composer install --no-dev on the server, only when composer.lock changed
   - plain `php artisan migrate --force` (never migrate:fresh / refresh)
   - rebuilds Laravel caches and checks the live site

 First deploy only (server has no .env yet)
   - creates the server .env from your local .env, with production values:
     APP_ENV=production, APP_DEBUG=false, APP_URL, STUDIO_RENDER_MODE=browser,
     DB_DATABASE=zkcgevjz_ms_video_editor, and DB_HOST/PORT/USERNAME/PASSWORD
     copied on the server from the MS-ERP UAT backend .env (same DB user)
   - generates a new APP_KEY
   - adds a rewrite block to the subdomain .htaccess that serves public/
   After the first deploy the server .env is never touched again.

 Needs once, in cPanel: MultiPHP Manager -> videostudio.mssofttech.in -> PHP 8.4
 (Laravel 13 needs PHP 8.3+; the server default is 8.2). The script stops
 before uploading anything if the subdomain is still on PHP 8.2.
=============================================================================
#>
[CmdletBinding()]
param(
    [switch]$SkipBuild,
    [switch]$SkipComposer,
    [switch]$SkipMigrate,
    [switch]$Yes
)

$ErrorActionPreference = 'Stop'

# ---------- config ----------
$Server          = 'zkcgevjz@37.27.108.55'
$Key             = Join-Path $HOME '.ssh\mserp_cpanel'
$SshOpts         = @('-i', $Key, '-o', 'BatchMode=yes')
$Out             = 'C:\temp\msvideo-deploy'
$SiteUrl         = 'https://videostudio.mssofttech.in'
$DbName          = 'zkcgevjz_ms_video_editor'
$ComposerTimeout = 1800   # seconds
$Tar             = Join-Path $env:SystemRoot 'System32\tar.exe'   # bsdtar; Git's GNU tar mis-reads C:\ paths

# Server paths, prepended to every remote script (single-quoted: $HOME is expanded by bash, not PowerShell).
$RemoteVars = @'
APP="$HOME/videostudio.mssofttech.in"
TMPD="$HOME/deploy_tmp_videostudio"
ERP_ENV="$HOME/uat-backend.mssofttech.in/.env"
PHP=/opt/cpanel/ea-php84/root/usr/bin/php
COMPOSER=/usr/local/bin/composer
'@

$env:Path = "C:\Program Files\nodejs;C:\Users\Arunkumar\AppData\Roaming\npm;$env:Path"

# ---------- helpers ----------
function Write-Step([string]$Msg) { Write-Host ''; Write-Host "==> $Msg" -ForegroundColor Cyan }
function Write-Ok([string]$Msg)   { Write-Host "    $Msg" -ForegroundColor Green }

function Invoke-Ssh([string]$Command) {
    $result = & ssh @SshOpts $Server $Command
    if ($LASTEXITCODE -ne 0) { throw "ssh failed (exit $LASTEXITCODE): $Command" }
    return $result
}

# Runs a multi-line bash script on the server. Sent base64-encoded so neither
# PowerShell quoting nor CRLF line endings can break it.
function Invoke-Remote([string]$Script) {
    $lf  = ("set -e`n" + $RemoteVars + "`n" + $Script) -replace "`r`n", "`n"
    $b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($lf))
    & ssh @SshOpts $Server "echo $b64 | base64 -d | bash"
    if ($LASTEXITCODE -ne 0) { throw "Remote step failed (exit $LASTEXITCODE)" }
}

function Invoke-Native([string]$Exe, [string[]]$ArgList, [string]$What) {
    & $Exe @ArgList
    if ($LASTEXITCODE -ne 0) { throw "$What failed (exit $LASTEXITCODE)" }
}

# Sets KEY=value in a list of .env lines (replaces the line, or appends it).
function Set-EnvLine([System.Collections.Generic.List[string]]$Lines, [string]$Name, [string]$Value) {
    for ($i = 0; $i -lt $Lines.Count; $i++) {
        if ($Lines[$i] -match "^$([regex]::Escape($Name))=") { $Lines[$i] = "$Name=$Value"; return }
    }
    $Lines.Add("$Name=$Value")
}

# ---------- checks ----------
Set-Location $PSScriptRoot
if (-not (Test-Path 'artisan') -or -not (Test-Path 'resources\js\main.jsx')) { throw 'Run from the ms-video-editor project root' }
if (-not (Test-Path $Key)) { throw "SSH key not found: $Key" }
if (-not (Test-Path $Tar)) { throw "tar.exe not found at $Tar" }

# ---------- confirm ----------
Write-Host "MS Video Studio deploy -> $SiteUrl ($Server)"
Write-Host "  build     : $(if ($SkipBuild) { 'skip' } else { 'yes' })"
Write-Host "  composer  : $(if ($SkipComposer) { 'skip' } else { 'when composer.lock changed' })"
Write-Host "  migrate   : $(if ($SkipMigrate) { 'skip' } else { 'php artisan migrate --force' })"
if (-not $Yes) {
    $ans = Read-Host 'Continue? [y/N]'
    if ($ans -notmatch '^[Yy]$') { Write-Host 'Aborted.'; exit 1 }
}

$sw = [Diagnostics.Stopwatch]::StartNew()
New-Item -ItemType Directory -Force $Out | Out-Null
$failed = $false

try {
    # =========================================================================
    # Preflight (nothing is changed on the server yet)
    # =========================================================================
    Write-Step 'Checking the server'
    $state = Invoke-Remote @'
[ -d "$APP" ] || { echo "Missing $APP - create the subdomain in cPanel first" >&2; exit 1; }
[ -x "$PHP" ] || { echo "Missing $PHP" >&2; exit 1; }
"$PHP" -r 'exit(PHP_VERSION_ID >= 80300 ? 0 : 1);' || { echo "$PHP is older than 8.3" >&2; exit 1; }
if ! grep -qE 'ea-php8[3-9]' "$APP/.htaccess" 2>/dev/null; then
  echo "The subdomain still runs PHP 8.2 on the web. In cPanel open MultiPHP Manager," >&2
  echo "tick videostudio.mssofttech.in and set it to PHP 8.4, then run the deploy again." >&2
  exit 1
fi
mkdir -p "$TMPD"
if [ -f "$APP/.env" ]; then echo "ENV=present"; else
  [ -f "$ERP_ENV" ] || { echo "No server .env and no $ERP_ENV to copy the DB login from" >&2; exit 1; }
  echo "ENV=missing"
fi
'@
    $firstDeploy = ($state -contains 'ENV=missing')
    Write-Ok "server ready (PHP 8.4, $(if ($firstDeploy) { 'FIRST deploy: .env will be created' } else { '.env present' }))"

    # =========================================================================
    # Build
    # =========================================================================
    if (-not $SkipBuild) {
        Write-Step 'Building frontend'
        if (-not (Test-Path 'node_modules')) { Invoke-Native 'npm.cmd' @('ci') 'npm ci' }
        Invoke-Native 'npm.cmd' @('run', 'build') 'npm run build'
    }
    if (-not (Test-Path 'public\build\manifest.json')) { throw 'public\build\manifest.json missing - run without -SkipBuild' }
    Write-Ok 'public/build ready'

    # =========================================================================
    # Package
    # =========================================================================
    Write-Step 'Packaging app'
    $tgz = Join-Path $Out 'app.tar.gz'
    # bsdtar matches excludes anywhere in the path unless anchored with '^'.
    $excludes = @('./vendor', './node_modules', './.env*', './.git', './.github', './.claude', './tests', './docs',
        './public/hot', './public/storage', './storage/app/*', './storage/logs/*', './storage/framework/cache/*',
        './storage/framework/sessions/*', './storage/framework/views/*', './bootstrap/cache/*.php',
        './.phpunit.cache', './.phpunit.result.cache', './.tools', './smoke-test.mp4', './Test.md',
        './setup.ps1', './setup.sh', './deploy.ps1', './deploy.sh')
    $tarArgs = @('-czf', $tgz)
    foreach ($e in $excludes) { $tarArgs += "--exclude=^$e" }
    Invoke-Native $Tar ($tarArgs + '.') 'tar app'
    $listing = & $Tar -tzf $tgz
    foreach ($must in './artisan', './composer.lock', './public/index.php', './public/.htaccess', './public/build/manifest.json') {
        if (-not ($listing -contains $must)) { throw "app.tar.gz is missing $must" }
    }
    foreach ($never in './.env', './vendor/autoload.php') {
        if ($listing -contains $never) { throw "app.tar.gz must not contain $never" }
    }
    $upload = @($tgz)
    Write-Ok ("app.tar.gz {0:N0} KB" -f ((Get-Item $tgz).Length / 1KB))

    if ($firstDeploy) {
        if (-not (Test-Path '.env')) { throw 'First deploy needs a local .env to copy settings from' }
        $lines = New-Object System.Collections.Generic.List[string]
        Get-Content '.env' | ForEach-Object { $lines.Add($_) }
        Set-EnvLine $lines 'APP_ENV' 'production'
        Set-EnvLine $lines 'APP_DEBUG' 'false'
        Set-EnvLine $lines 'APP_URL' $SiteUrl
        Set-EnvLine $lines 'APP_KEY' ''
        Set-EnvLine $lines 'DB_CONNECTION' 'mysql'
        Set-EnvLine $lines 'DB_DATABASE' $DbName
        Set-EnvLine $lines 'STUDIO_RENDER_MODE' 'browser'
        Set-EnvLine $lines 'SESSION_SECURE_COOKIE' 'true'
        Set-EnvLine $lines 'LOG_LEVEL' 'warning'
        Set-EnvLine $lines 'GOOGLE_REDIRECT_URI' "$SiteUrl/auth/google/callback"
        $seed = Join-Path $Out 'env.seed'
        [IO.File]::WriteAllText($seed, (($lines -join "`n") + "`n"))
        $upload += $seed
        Write-Ok 'prepared server .env from local .env (DB login is filled in on the server)'
    }

    Write-Step 'Uploading'
    Invoke-Native 'scp' ($SshOpts + $upload + "${Server}:deploy_tmp_videostudio/") 'scp'
    Write-Ok "uploaded $($upload.Count) file(s)"

    # =========================================================================
    # Install on the server
    # =========================================================================
    Write-Step 'Extracting on the server'
    Invoke-Remote @'
cd "$APP"
rm -rf public/build
tar -xzf "$TMPD/app.tar.gz"
mkdir -p storage/app/private storage/app/public storage/logs storage/framework/cache/data \
         storage/framework/sessions storage/framework/views bootstrap/cache

if [ ! -f .env ]; then
  cp "$TMPD/env.seed" .env
  chmod 600 .env
  setkey() { K="$1" V="$2" awk 'BEGIN{k=ENVIRON["K"];v=ENVIRON["V"];d=0} index($0,k"=")==1{print k"="v;d=1;next} {print} END{if(!d)print k"="v}' .env > .env.tmp && mv .env.tmp .env; }
  for k in DB_HOST DB_PORT DB_USERNAME DB_PASSWORD; do
    setkey "$k" "$(grep -E "^$k=" "$ERP_ENV" | head -1 | cut -d= -f2-)"
  done
  chmod 600 .env
  echo '    created .env (DB login copied from the MS-ERP UAT backend)'
fi

# Serve public/ from the subdomain root. Appended once, below the cPanel blocks.
if ! grep -q '# BEGIN MS Video Studio' .htaccess 2>/dev/null; then
  cat >> .htaccess <<'HTA'

# BEGIN MS Video Studio
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^\.well-known/ - [L]
  RewriteRule ^(.*)$ public/$1 [L]
</IfModule>
# END MS Video Studio
HTA
  echo '    added public/ rewrite to .htaccess'
fi

chmod -R 775 storage bootstrap/cache
chmod 600 .env
echo '    extracted'
'@

    if (-not $SkipComposer) {
        $need = (Invoke-Remote @'
cd "$APP"
cur=$(md5sum composer.lock | cut -d' ' -f1)
if [ -f vendor/autoload.php ] && [ "$cur" = "$(cat vendor/.deploy-composer-lock 2>/dev/null)" ]; then echo current; else echo needed; fi
'@ | Out-String).Trim()
        if ($need -eq 'current') {
            Write-Step 'composer.lock unchanged - skipping composer install'
        } else {
            Write-Step 'Running composer install (detached; slow on this host)'
            Invoke-Remote @'
cd "$APP"
rm -f "$TMPD/composer.exit"
nohup sh -c "cd '$APP' && COMPOSER_MEMORY_LIMIT=-1 '$PHP' '$COMPOSER' install --no-dev --optimize-autoloader --no-interaction --no-progress; echo \$? > '$TMPD/composer.exit'" > "$TMPD/composer.log" 2>&1 < /dev/null &
echo '    started'
'@
            $waited = 0
            while ($true) {
                Start-Sleep -Seconds 15
                $waited += 15
                $code = ("$(Invoke-Ssh 'cat ~/deploy_tmp_videostudio/composer.exit 2>/dev/null || echo running')").Trim()
                if ($code -ne 'running') { break }
                $last = & ssh @SshOpts $Server 'tail -1 ~/deploy_tmp_videostudio/composer.log 2>/dev/null'
                Write-Host "    still running (${waited}s) | $last"
                if ($waited -ge $ComposerTimeout) { throw "composer install did not finish in ${ComposerTimeout}s (log: ~/deploy_tmp_videostudio/composer.log)" }
            }
            if ($code -ne '0') {
                & ssh @SshOpts $Server 'tail -30 ~/deploy_tmp_videostudio/composer.log'
                throw "composer install failed (exit $code)"
            }
            Invoke-Remote @'
cd "$APP"
test -f vendor/autoload.php
md5sum composer.lock | cut -d' ' -f1 > vendor/.deploy-composer-lock
'@
            Write-Ok "composer install done (${waited}s)"
        }
    }

    Write-Step 'Laravel: app key, migrations, caches'
    $migrateLine = if ($SkipMigrate) { 'echo "    migrate skipped"' } else { '"$PHP" artisan migrate --force' }
    Invoke-Remote (@'
cd "$APP"
test -f vendor/autoload.php || { echo 'vendor/ missing - run without -SkipComposer'; exit 1; }
"$PHP" artisan optimize:clear
grep -qE '^APP_KEY=.+' .env || "$PHP" artisan key:generate --force
'@ + "`n" + $migrateLine + "`n" + @'
"$PHP" artisan config:cache
"$PHP" artisan route:cache
"$PHP" artisan view:cache
'@)

    # =========================================================================
    # Verify
    # =========================================================================
    Write-Step 'Verifying the live site'
    $bad = $false
    $body = & curl.exe -s "$SiteUrl/"
    $code = & curl.exe -s -o NUL -w '%{http_code}' "$SiteUrl/"
    if ($code -eq '200' -and ("$body" -match '/build/assets/')) { Write-Ok "$SiteUrl/ -> 200, app loaded" }
    else { Write-Host "    $SiteUrl/ -> $code (app page not detected)" -ForegroundColor Red; $bad = $true }
    foreach ($p in '/.env', '/composer.json', '/storage/logs/laravel.log') {
        $c = & curl.exe -s -o NUL -w '%{http_code}' "$SiteUrl$p"
        if ($c -eq '200') { Write-Host "    $p is publicly readable ($c) - check .htaccess" -ForegroundColor Red; $bad = $true }
        else { Write-Ok "$p blocked ($c)" }
    }
    if ($bad) { throw 'Site check failed (logs: ~/videostudio.mssofttech.in/storage/logs/laravel.log, ~/logs/php.error.log)' }
}
catch {
    $failed = $true
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    Write-Step 'Cleaning up'
    & ssh @SshOpts $Server 'rm -rf ~/deploy_tmp_videostudio'
    if ($LASTEXITCODE -ne 0) { Write-Host '    (could not remove ~/deploy_tmp_videostudio on server - remove it by hand, it may hold env.seed)' }
    Remove-Item $Out -Recurse -Force -ErrorAction SilentlyContinue
    if ($failed) { Write-Host 'Deploy FAILED' -ForegroundColor Red }
    else { Write-Host ("Deploy finished in {0:N0}s -> $SiteUrl" -f $sw.Elapsed.TotalSeconds) -ForegroundColor Green }
}
if ($failed) { exit 1 }
