#requires -version 5.1
<#
MS Video Studio Windows (XAMPP) development setup.
Windows counterpart of linux-setup-script.sh.

Configures:
  http://videostudio.dv/      -> Laravel ms-video-editor\public  (XAMPP Apache + PHP)
  http://www.videostudio.dv/  -> Laravel ms-video-editor\public
  http://localhost/           -> XAMPP htdocs (phpMyAdmin keeps working)

What it does (safe to re-run; every step is idempotent):
   1. Checks prerequisites: PHP 8.3+, installs Node.js (winget) and Composer if missing,
      adds XAMPP PHP to PATH, enables the PHP extensions Laravel needs and raises the
      PHP upload limits to 64M (the app accepts uploads up to 50 MB).
   2. Fixes XAMPP paths left over from a non-default install folder (httpd-xampp.conf)
      and points mod_php at the XAMPP php.ini (PHPIniDir).
   3. Writes the hosts-file block, enables mod_rewrite and writes the Apache vhost.
   4. Starts Apache and MySQL.
   5. Laravel: creates .env, composer install, APP_KEY, fixes the DB credentials,
      creates the database and runs `php artisan migrate` (only adds new tables).
   6. npm ci when node_modules is missing, then builds the frontend (npm run build).
   7. Server render mode only (STUDIO_RENDER_MODE=server|both in .env): installs
      Playwright Chromium, checks FFmpeg and runs the queue worker.
   8. Writes a start script, registers it to run at logon and starts everything.

Run (from the project folder):
  powershell -ExecutionPolicy Bypass -File .\windows-setup-script.ps1
The script re-opens itself as Administrator when needed.

RESYNC (after pulling new code - safe, never deletes data):
  powershell -ExecutionPolicy Bypass -File .\windows-setup-script.ps1 -Resync
  Everything above, plus:
    - composer install (always, not only when vendor\ is missing)
    - npm ci only when package-lock.json changed
    - applies only NEW migrations (php artisan migrate) - never refresh
    - php artisan optimize:clear
    - restarts the queue worker (server render mode) so it runs the new code

RESET DATABASE (DESTRUCTIVE - drop + re-create the database, then migrate):
  powershell -ExecutionPolicy Bypass -File .\windows-setup-script.ps1 -ResetDatabase
  Asks you to type the database name before anything is dropped. All projects, users
  and exports in the database are lost; the admin login is re-created from
  ADMIN_EMAIL / ADMIN_PASSWORD in .env.
  Can be combined: -Resync -ResetDatabase

Change only the configuration values below when your paths differ.
#>

param(
    # After pulling new code: composer, changed npm lockfile, new migrations,
    # caches, frontend build, queue-worker restart. Non-destructive.
    [switch]$Resync,

    # DESTRUCTIVE: drop and re-create the database, then migrate.
    [switch]$ResetDatabase
)

$ErrorActionPreference = "Stop"

# =========================
# CONFIGURATION
# =========================
$XamppRoot   = "C:\xampp8.5"
$ProjectRoot = $PSScriptRoot

$AppDomain    = "videostudio.dv"
$AppWwwDomain = "www.videostudio.dv"

# Used when .env has no DB_DATABASE yet.
$DefaultDbName = "ms_video_editor"

# Node.js installed with winget when node is missing (the project needs 22.12+).
$NodeWingetId   = "OpenJS.NodeJS.LTS"
$NodeMinVersion = [version]"22.12.0"
$PhpMinVersion  = [version]"8.3.0"

# MySQL (XAMPP MariaDB). The script tries the password from .env first,
# then these, and writes the first one that works back into .env.
$MySqlUser              = "root"
$MySqlFallbackPasswords = @("", "Admin@12345")

$InstallNodeIfMissing     = $true
$InstallComposerIfMissing = $true
$RunComposerInstall       = $true
$BuildFrontend            = $true
$RegisterLogonStartupTask = $true
$StartServices            = $true

$PhpExtensionsToEnable = @("openssl", "curl", "fileinfo", "mbstring", "pdo_mysql", "gd", "intl", "zip")
# upload_max_filesize / post_max_size are raised to this when lower.
$PhpUploadLimitMb = 64

# =========================
# DERIVED PATHS
# =========================
$ProjectPublic  = Join-Path $ProjectRoot "public"
$ProjectEnv     = Join-Path $ProjectRoot ".env"
$ApacheBin      = Join-Path $XamppRoot "apache\bin"
$HttpdExe       = Join-Path $ApacheBin "httpd.exe"
$HttpdConf      = Join-Path $XamppRoot "apache\conf\httpd.conf"
$VhostsConf     = Join-Path $XamppRoot "apache\conf\extra\httpd-vhosts.conf"
$XamppConf      = Join-Path $XamppRoot "apache\conf\extra\httpd-xampp.conf"
$PhpDir         = Join-Path $XamppRoot "php"
$PhpExe         = Join-Path $PhpDir "php.exe"
$PhpIni         = Join-Path $PhpDir "php.ini"
$MySqlBin       = Join-Path $XamppRoot "mysql\bin"
$MySqldExe      = Join-Path $MySqlBin "mysqld.exe"
$MySqlExe       = Join-Path $MySqlBin "mysql.exe"
$MySqlIni       = Join-Path $MySqlBin "my.ini"
$HostsFile      = Join-Path $env:SystemRoot "System32\drivers\etc\hosts"
$StartScriptDir = Join-Path $env:LOCALAPPDATA "MSVideoStudio"
$StartScript    = Join-Path $StartScriptDir "start-msvideo-dev.ps1"
$StartupTask    = "MS Video Studio Dev Servers"
$ManagedBegin   = "# BEGIN MS VIDEO STUDIO - MANAGED"
$ManagedEnd     = "# END MS VIDEO STUDIO - MANAGED"

$XamppRootFwd = $XamppRoot -replace '\\', '/'
$Utf8NoBom    = New-Object System.Text.UTF8Encoding($false)

# =========================
# HELPERS
# =========================
function Write-Step {
    param([string]$Message)
    Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "[OK] $Message" -ForegroundColor Green
}

function Write-WarningMessage {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Assert-Path {
    param([string]$Path, [string]$Description)

    if (-not (Test-Path -LiteralPath $Path)) {
        throw "$Description was not found: $Path"
    }
}

function Read-TextFile {
    param([string]$Path)
    if (Test-Path -LiteralPath $Path) { return [IO.File]::ReadAllText($Path) }
    return ""
}

# Apache and PHP do not accept a UTF-8 BOM, so always write without one.
function Write-TextFile {
    param([string]$Path, [string]$Content)
    [IO.File]::WriteAllText($Path, $Content, $Utf8NoBom)
}

function Backup-File {
    param([string]$Path)

    if (Test-Path -LiteralPath $Path) {
        $timestamp  = Get-Date -Format "yyyyMMdd-HHmmss"
        $backupPath = "$Path.backup-$timestamp"
        Copy-Item -LiteralPath $Path -Destination $backupPath -Force
        Write-Success "Backup created: $backupPath"
        return $backupPath
    }

    return $null
}

# Windows PowerShell 5.1 turns native stderr into terminating errors when
# $ErrorActionPreference is Stop and stderr is redirected. httpd -t, mysql and php
# all write to stderr, so native output is captured through this helper.
function Invoke-NativeCapture {
    param([string]$FilePath, [string[]]$Arguments = @())

    $previous = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $output = & $FilePath @Arguments 2>&1 | ForEach-Object { "$_" }
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previous
    }

    return [pscustomobject]@{ ExitCode = $code; Output = @($output) }
}

function Invoke-NativeChecked {
    param([string]$FilePath, [string[]]$Arguments = @(), [string]$ErrorMessage)

    & $FilePath @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$ErrorMessage (exit code $LASTEXITCODE)"
    }
}

function Invoke-Artisan {
    param([string[]]$Arguments)

    Push-Location $ProjectRoot
    try {
        Invoke-NativeChecked -FilePath $PhpExe -Arguments (@("artisan") + $Arguments) -ErrorMessage "php artisan $($Arguments -join ' ') failed"
    }
    finally {
        Pop-Location
    }
}

function Update-SessionPath {
    $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $user    = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = (@($machine, $user) | Where-Object { $_ }) -join ";"
}

function Add-ToMachinePath {
    param([string]$Directory)

    $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $parts   = @($machine -split ";" | Where-Object { $_ })
    $exists  = $parts | Where-Object { $_.TrimEnd('\') -ieq $Directory.TrimEnd('\') }

    if (-not $exists) {
        [Environment]::SetEnvironmentVariable("Path", (($parts + $Directory) -join ";"), "Machine")
        Write-Success "Added to the system PATH: $Directory"
    }

    Update-SessionPath
}

function Set-OrReplaceManagedBlock {
    param(
        [string]$FilePath,
        [string]$BeginMarker,
        [string]$EndMarker,
        [string]$Block
    )

    $existing = Read-TextFile -Path $FilePath
    $pattern  = "(?s)$([regex]::Escape($BeginMarker)).*?$([regex]::Escape($EndMarker))"
    $managed  = "$BeginMarker`r`n$Block`r`n$EndMarker"

    if ($existing -match $pattern) {
        $updated = [regex]::Replace($existing, $pattern, { param($m) $managed })
    }
    else {
        $updated = $existing.TrimEnd() + "`r`n`r`n" + $managed + "`r`n"
    }

    Write-TextFile -Path $FilePath -Content $updated
}

function Set-ConfigLine {
    param(
        [string]$FilePath,
        [string]$Pattern,
        [string]$Line
    )

    $content = Read-TextFile -Path $FilePath

    if ($content -match $Pattern) {
        $content = [regex]::Replace($content, $Pattern, { param($m) $Line })
    }
    else {
        $content = $content.TrimEnd() + "`r`n$Line`r`n"
    }

    Write-TextFile -Path $FilePath -Content $content
}

function Enable-ApacheModule {
    param([string]$ModuleName, [string]$ModuleFile)

    $pattern = "(?m)^[ \t]*#?[ \t]*LoadModule[ \t]+$([regex]::Escape($ModuleName))[ \t]+modules/$([regex]::Escape($ModuleFile))[ \t]*(?=\r?$)"
    Set-ConfigLine -FilePath $HttpdConf -Pattern $pattern -Line "LoadModule $ModuleName modules/$ModuleFile"
}

function Set-DotEnvValue {
    param([string]$FilePath, [string]$Key, [string]$Value)

    Set-ConfigLine -FilePath $FilePath -Pattern "(?m)^[ \t]*#?[ \t]*$([regex]::Escape($Key))[ \t]*=.*?(?=\r?$)" -Line "$Key=$Value"
}

function Get-DotEnvValue {
    param([string]$FilePath, [string]$Key)

    $match = [regex]::Match((Read-TextFile -Path $FilePath), "(?m)^[ \t]*$([regex]::Escape($Key))[ \t]*=[ \t]*(.*?)[ \t]*\r?$")
    if (-not $match.Success) { return $null }

    $value = $match.Groups[1].Value
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    return $value
}

# "64M" / "2G" / "512K" -> megabytes
function ConvertTo-Megabytes {
    param([string]$Size)

    $m = [regex]::Match("$Size".Trim(), '^(\d+)\s*([KMG]?)', 'IgnoreCase')
    if (-not $m.Success) { return 0 }
    $n = [double]$m.Groups[1].Value
    switch ($m.Groups[2].Value.ToUpper()) {
        'G'     { return $n * 1024 }
        'M'     { return $n }
        'K'     { return $n / 1024 }
        default { return $n / 1MB }
    }
}

function Get-ListeningProcess {
    param([int]$Port)

    $connection = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $connection) { return $null }

    $process = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
    if ($process) { return $process }
    return [pscustomobject]@{ Id = $connection.OwningProcess; ProcessName = "PID $($connection.OwningProcess)" }
}

function Wait-ForPort {
    param([int]$Port, [int]$TimeoutSeconds = 30)

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Get-ListeningProcess -Port $Port) { return $true }
        Start-Sleep -Milliseconds 500
    }
    return $false
}

function Test-MySqlLogin {
    param([string]$Password)

    $env:MYSQL_PWD = $Password
    try {
        $result = Invoke-NativeCapture -FilePath $MySqlExe -Arguments @("-h", "127.0.0.1", "-P", "$script:MySqlPort", "-u", $MySqlUser, "-N", "-B", "-e", "SELECT 1")
        return ($result.ExitCode -eq 0)
    }
    finally {
        Remove-Item Env:\MYSQL_PWD -ErrorAction SilentlyContinue
    }
}

function Invoke-MySqlQuery {
    param([string]$Password, [string]$Query)

    $env:MYSQL_PWD = $Password
    try {
        $result = Invoke-NativeCapture -FilePath $MySqlExe -Arguments @("-h", "127.0.0.1", "-P", "$script:MySqlPort", "-u", $MySqlUser, "-N", "-B", "-e", $Query)
        if ($result.ExitCode -ne 0) {
            throw "MySQL query failed: $Query`n$($result.Output -join "`n")"
        }
        return $result.Output
    }
    finally {
        Remove-Item Env:\MYSQL_PWD -ErrorAction SilentlyContinue
    }
}

# Queue workers started by the start script run "php.exe <project>\artisan queue:work",
# so they can be found by their command line.
function Get-QueueWorkerProcess {
    $artisan = Join-Path $ProjectRoot "artisan"
    Get-CimInstance Win32_Process -Filter "Name = 'php.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -and $_.CommandLine.Contains($artisan) -and $_.CommandLine -match 'queue:work' }
}

function Stop-QueueWorker {
    foreach ($worker in @(Get-QueueWorkerProcess)) {
        $parentId = $worker.ParentProcessId
        Stop-Process -Id $worker.ProcessId -Force -ErrorAction SilentlyContinue
        $parent = Get-CimInstance Win32_Process -Filter "ProcessId = $parentId" -ErrorAction SilentlyContinue
        if ($parent -and $parent.Name -eq "cmd.exe") {
            Stop-Process -Id $parentId -Force -ErrorAction SilentlyContinue
        }
        Write-Success "Stopped queue worker (PID $($worker.ProcessId)) for restart."
    }
}

# =========================
# SELF-ELEVATION
# =========================
$currentIdentity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal       = New-Object Security.Principal.WindowsPrincipal($currentIdentity)
$isAdministrator = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdministrator) {
    Write-Host "Administrator access is required. Reopening this script as Administrator..."
    $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    if ($Resync)        { $arguments += " -Resync" }
    if ($ResetDatabase) { $arguments += " -ResetDatabase" }
    Start-Process powershell.exe -Verb RunAs -ArgumentList $arguments
    exit
}

try {

# =========================
# PATH VALIDATION
# =========================
Write-Step "Validating XAMPP and project paths"

Assert-Path -Path $HttpdConf  -Description "Apache httpd.conf"
Assert-Path -Path $VhostsConf -Description "Apache virtual-host file"
Assert-Path -Path $XamppConf  -Description "XAMPP Apache config (httpd-xampp.conf)"
Assert-Path -Path $HttpdExe   -Description "Apache executable"
Assert-Path -Path $PhpExe     -Description "XAMPP php.exe"
Assert-Path -Path $PhpIni     -Description "XAMPP php.ini"
Assert-Path -Path $MySqldExe  -Description "XAMPP mysqld.exe"
Assert-Path -Path $MySqlExe   -Description "XAMPP mysql.exe"
Assert-Path -Path $HostsFile  -Description "Windows hosts file"

Assert-Path -Path (Join-Path $ProjectRoot "artisan")       -Description "Laravel artisan"
Assert-Path -Path (Join-Path $ProjectRoot "package.json")  -Description "package.json"
Assert-Path -Path (Join-Path $ProjectRoot ".env.example")  -Description ".env.example"
Assert-Path -Path (Join-Path $ProjectPublic "index.php")   -Description "Laravel public index.php"

$script:MySqlPort = 3306
if (Test-Path -LiteralPath $MySqlIni) {
    $portMatch = [regex]::Match((Read-TextFile -Path $MySqlIni), "(?m)^\s*port\s*=\s*(\d+)")
    if ($portMatch.Success) { $script:MySqlPort = [int]$portMatch.Groups[1].Value }
}

Write-Success "All required paths are available."

# =========================
# PREREQUISITES: PHP, NODE, COMPOSER
# =========================
Write-Step "Checking PHP, Node.js and Composer"

# XAMPP PHP on PATH - composer and artisan call plain "php".
Add-ToMachinePath -Directory $PhpDir
$phpVersion = (Invoke-NativeCapture -FilePath $PhpExe -Arguments @("-r", "echo PHP_VERSION;")).Output -join ""
if ([version]($phpVersion -replace '[^0-9.].*$', '') -lt $PhpMinVersion) {
    throw "PHP $phpVersion is too old - MS Video Studio (Laravel 13) needs PHP $PhpMinVersion+. Install a newer XAMPP."
}
Write-Success "PHP $phpVersion ($PhpExe)"

# Node.js / npm / npx
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    if (-not $InstallNodeIfMissing) {
        throw "Node.js is not available in PATH. Install Node.js $NodeMinVersion+ first."
    }
    if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
        throw "Node.js is missing and winget is not available. Install Node.js LTS from https://nodejs.org and re-run."
    }

    Write-Step "Installing Node.js ($NodeWingetId) with winget"
    & winget.exe install --id $NodeWingetId --exact --silent --accept-package-agreements --accept-source-agreements
    Update-SessionPath

    if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
        $defaultNode = Join-Path $env:ProgramFiles "nodejs"
        if (Test-Path -LiteralPath (Join-Path $defaultNode "node.exe")) {
            Add-ToMachinePath -Directory $defaultNode
        }
    }
    if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
        throw "Node.js installation did not finish. Install Node.js LTS manually and re-run."
    }
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw "npm is not available in PATH." }
if (-not (Get-Command npx.cmd -ErrorAction SilentlyContinue)) { throw "npx is not available in PATH." }

$nodeVersion = (& node.exe --version).Trim()
if ([version]($nodeVersion.TrimStart('v')) -lt $NodeMinVersion) {
    throw "Node $nodeVersion is too old - the frontend build needs Node $NodeMinVersion+. Update Node.js (winget upgrade $NodeWingetId) and re-run."
}
Write-Success "Node $nodeVersion; npm $((& npm.cmd --version).Trim())"

# Composer (installed as composer.phar + composer.bat inside the XAMPP php folder)
if (-not (Get-Command composer -ErrorAction SilentlyContinue)) {
    if (-not $InstallComposerIfMissing) {
        throw "Composer is not available in PATH. Install Composer first."
    }

    Write-Step "Installing Composer into $PhpDir"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $composerPhar = Join-Path $PhpDir "composer.phar"
    $composerBase = "https://getcomposer.org/download/latest-stable"
    Invoke-WebRequest -UseBasicParsing -Uri "$composerBase/composer.phar" -OutFile $composerPhar
    $expected = ((Invoke-WebRequest -UseBasicParsing -Uri "$composerBase/composer.phar.sha256").Content -split '\s+')[0].Trim()
    if ((Get-FileHash $composerPhar -Algorithm SHA256).Hash -ne $expected.ToUpper()) {
        Remove-Item $composerPhar -Force
        throw "composer.phar checksum mismatch - download aborted."
    }
    Write-TextFile -Path (Join-Path $PhpDir "composer.bat") -Content "@echo off`r`nphp `"%~dp0composer.phar`" %*`r`n"
    Update-SessionPath

    if (-not (Get-Command composer -ErrorAction SilentlyContinue)) {
        throw "Composer installation failed."
    }
}
Write-Success ((Invoke-NativeCapture -FilePath "composer" -Arguments @("--version", "--no-ansi")).Output | Where-Object { $_ -match "Composer" } | Select-Object -First 1)

# =========================
# BACKUPS
# =========================
Write-Step "Creating configuration backups"

$HttpdBackup     = Backup-File -Path $HttpdConf
$VhostsBackup    = Backup-File -Path $VhostsConf
$XamppConfBackup = Backup-File -Path $XamppConf
$HostsBackup     = Backup-File -Path $HostsFile
$PhpIniBackup    = Backup-File -Path $PhpIni

# =========================
# PHP EXTENSIONS + UPLOAD LIMITS
# =========================
Write-Step "Enabling PHP extensions and upload limits"

$loadedModules = (Invoke-NativeCapture -FilePath $PhpExe -Arguments @("-m")).Output | ForEach-Object { $_.Trim().ToLower() }

foreach ($extension in $PhpExtensionsToEnable) {
    if ($loadedModules -contains $extension) {
        Write-Success "PHP extension already loaded: $extension"
        continue
    }

    if (-not (Test-Path -LiteralPath (Join-Path $PhpDir "ext\php_$extension.dll"))) {
        Write-WarningMessage "PHP extension DLL not found, skipped: php_$extension.dll"
        continue
    }

    Set-ConfigLine -FilePath $PhpIni -Pattern "(?m)^[ \t]*;?[ \t]*extension[ \t]*=[ \t]*`"?(php_)?$extension(\.dll)?`"?[ \t]*(?=\r?$)" -Line "extension=$extension"
    Write-Success "PHP extension enabled: $extension"
}

foreach ($setting in @("upload_max_filesize", "post_max_size")) {
    $current = (Invoke-NativeCapture -FilePath $PhpExe -Arguments @("-r", "echo ini_get('$setting');")).Output -join ""
    if ($current -ne "-1" -and $current -ne "0" -and (ConvertTo-Megabytes $current) -lt $PhpUploadLimitMb) {
        Set-ConfigLine -FilePath $PhpIni -Pattern "(?m)^[ \t]*;?[ \t]*$setting[ \t]*=.*?(?=\r?$)" -Line "$setting = $($PhpUploadLimitMb)M"
        Write-Success "$setting raised from $current to $($PhpUploadLimitMb)M"
    }
    else {
        Write-Success "$setting = $current"
    }
}

$phpCheck = Invoke-NativeCapture -FilePath $PhpExe -Arguments @("-m")
if ($phpCheck.Output -match "Warning|Unable to load") {
    $phpCheck.Output | Where-Object { $_ -match "Warning|Unable to load" } | ForEach-Object { Write-WarningMessage $_ }
}

# =========================
# WINDOWS HOSTS FILE
# =========================
Write-Step "Configuring Windows local domains"

$domains = @($AppDomain, $AppWwwDomain)

# Drop stray entries for these domains that were added outside the managed block.
$hostsText = Read-TextFile -Path $HostsFile
$hostsBlockPattern = "(?s)$([regex]::Escape($ManagedBegin)).*?$([regex]::Escape($ManagedEnd))"
$hostsOutside = [regex]::Replace($hostsText, $hostsBlockPattern, "")
$hostsLines = $hostsOutside -split "\r?\n" | Where-Object {
    $line = $_
    -not ($domains | Where-Object { $line -match "(?i)^\s*[0-9a-f:.]+\s+(.*\s)?$([regex]::Escape($_))(\s|$)" })
}
Write-TextFile -Path $HostsFile -Content (($hostsLines -join "`r`n").TrimEnd() + "`r`n")

Set-OrReplaceManagedBlock -FilePath $HostsFile -BeginMarker $ManagedBegin -EndMarker $ManagedEnd -Block "127.0.0.1 $($domains -join ' ')"
& ipconfig.exe /flushdns | Out-Null

foreach ($domain in $domains) { Write-Success "$domain -> 127.0.0.1" }

# =========================
# XAMPP PATH FIXES
# =========================
Write-Step "Fixing XAMPP paths for $XamppRoot"

# httpd-xampp.conf ships with "\\xampp\\..." paths that only work when XAMPP lives in
# C:\xampp. Rewrite them to the real install folder.
$xamppConfText = Read-TextFile -Path $XamppConf
$xamppConfText = [regex]::Replace($xamppConfText, '"\\\\xampp\\\\([^"]*)"', {
    param($m)
    '"' + $XamppRootFwd + '/' + ($m.Groups[1].Value -replace '\\\\', '/') + '"'
})

# mod_php has to be told where php.ini is, otherwise Apache's PHP runs without the
# extensions (pdo_mysql, openssl, ...) that the CLI has.
if ($xamppConfText -notmatch "(?m)^\s*PHPIniDir\s") {
    $xamppConfText = [regex]::Replace(
        $xamppConfText,
        '(?m)^(\s*LoadModule\s+php_module\s+[^\r\n]+)(\r?\n)',
        { param($m) $m.Groups[1].Value + "`r`nPHPIniDir `"$XamppRootFwd/php`"" + $m.Groups[2].Value }
    )
}
else {
    $xamppConfText = [regex]::Replace($xamppConfText, '(?m)^\s*PHPIniDir\s+[^\r\n]+', "PHPIniDir `"$XamppRootFwd/php`"")
}
Write-TextFile -Path $XamppConf -Content $xamppConfText
Write-Success "httpd-xampp.conf points at $XamppRoot and PHPIniDir is set."

# =========================
# APACHE MODULES + VIRTUAL HOST
# =========================
Write-Step "Configuring Apache"

Enable-ApacheModule -ModuleName "rewrite_module" -ModuleFile "mod_rewrite.so"

Set-ConfigLine `
    -FilePath $HttpdConf `
    -Pattern '(?m)^[ \t]*#?[ \t]*Include[ \t]+"?conf/extra/httpd-vhosts\.conf"?[ \t]*(?=\r?$)' `
    -Line 'Include conf/extra/httpd-vhosts.conf'

$ProjectPublicApache = $ProjectPublic -replace '\\', '/'
$HtdocsApache        = "$XamppRootFwd/htdocs"

# The first vhost is Apache's default host. Add a localhost vhost (so http://localhost/
# and phpMyAdmin keep working) only when no other block in the file already has one.
$vhostsOutside = [regex]::Replace((Read-TextFile -Path $VhostsConf), $hostsBlockPattern, "")
$localhostVhost = ""
if ($vhostsOutside -notmatch "(?im)^\s*ServerName\s+localhost(:80)?\s*$") {
    $localhostVhost = @"
<VirtualHost *:80>
    ServerName localhost
    DocumentRoot "$HtdocsApache"

    <Directory "$HtdocsApache">
        Options Indexes FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>

"@
}

$VhostBlock = @"
$localhostVhost<VirtualHost *:80>
    ServerName $AppDomain
    ServerAlias $AppWwwDomain

    DocumentRoot "$ProjectPublicApache"
    DirectoryIndex index.php index.html

    <Directory "$ProjectPublicApache">
        Options FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>

    ErrorLog "logs/videostudio-error.log"
    CustomLog "logs/videostudio-access.log" combined
</VirtualHost>
"@

Set-OrReplaceManagedBlock -FilePath $VhostsConf -BeginMarker $ManagedBegin -EndMarker $ManagedEnd -Block $VhostBlock
Write-Success "Apache mod_rewrite and the $AppDomain virtual host are configured."

Push-Location $ApacheBin
try {
    $syntax = Invoke-NativeCapture -FilePath $HttpdExe -Arguments @("-t")
    $syntax.Output | ForEach-Object { Write-Host $_ }

    if ($syntax.ExitCode -ne 0) {
        Write-WarningMessage "Apache validation failed. Restoring configuration backups."

        if ($HttpdBackup)     { Copy-Item -LiteralPath $HttpdBackup     -Destination $HttpdConf  -Force }
        if ($VhostsBackup)    { Copy-Item -LiteralPath $VhostsBackup    -Destination $VhostsConf -Force }
        if ($XamppConfBackup) { Copy-Item -LiteralPath $XamppConfBackup -Destination $XamppConf  -Force }

        throw "Apache configuration was invalid and has been restored."
    }

    Write-Success "Apache configuration syntax is valid."
}
finally {
    Pop-Location
}

# =========================
# START APACHE + MYSQL
# =========================
function Start-XamppApache {
    $service = Get-Service -Name "Apache2.4" -ErrorAction SilentlyContinue
    if ($service) {
        if ($service.Status -eq "Running") { Restart-Service -Name "Apache2.4" -Force } else { Start-Service -Name "Apache2.4" }
    }
    else {
        $running = Get-Process -Name "httpd" -ErrorAction SilentlyContinue
        if ($running) {
            # httpd -k restart only works for the service install; restart the console process instead.
            $running | Stop-Process -Force
            Start-Sleep -Seconds 2
        }

        $owner = Get-ListeningProcess -Port 80
        if ($owner) {
            throw "Port 80 is already used by '$($owner.ProcessName)' (PID $($owner.Id)). Stop it (IIS / World Wide Web Publishing Service, Skype, another web server) and re-run."
        }

        Start-Process -FilePath $HttpdExe -WorkingDirectory $ApacheBin -WindowStyle Hidden
    }

    if (-not (Wait-ForPort -Port 80 -TimeoutSeconds 20)) {
        throw "Apache did not start. Check $XamppRoot\apache\logs\error.log"
    }
    Write-Success "Apache is running on port 80."
}

function Start-XamppMySql {
    if (Get-ListeningProcess -Port $script:MySqlPort) {
        Write-Success "MySQL is already running on port $script:MySqlPort."
        return
    }

    $service = Get-Service -Name "mysql" -ErrorAction SilentlyContinue
    if ($service) {
        Start-Service -Name "mysql"
    }
    else {
        Start-Process -FilePath $MySqldExe -ArgumentList "--defaults-file=`"$MySqlIni`"", "--standalone" -WorkingDirectory $MySqlBin -WindowStyle Hidden
    }

    if (-not (Wait-ForPort -Port $script:MySqlPort -TimeoutSeconds 30)) {
        throw "MySQL did not start. Check $XamppRoot\mysql\data\mysql_error.log"
    }
    Write-Success "MySQL is running on port $script:MySqlPort."
}

Write-Step "Starting or restarting Apache and MySQL"
Start-XamppApache
Start-XamppMySql

# =========================
# LARAVEL
# =========================
Write-Step "Preparing Laravel"

if (-not (Test-Path -LiteralPath $ProjectEnv)) {
    Copy-Item -LiteralPath (Join-Path $ProjectRoot ".env.example") -Destination $ProjectEnv
    Write-Success "Created .env from .env.example"
}
Set-DotEnvValue -FilePath $ProjectEnv -Key "APP_URL" -Value "http://$AppDomain"

foreach ($dir in @("storage\app\private", "storage\app\public", "storage\framework\cache\data",
                   "storage\framework\sessions", "storage\framework\views", "storage\logs", "bootstrap\cache")) {
    New-Item -ItemType Directory -Force (Join-Path $ProjectRoot $dir) | Out-Null
}

# composer install (always on -Resync: composer.lock may have changed)
if ($RunComposerInstall -and ($Resync -or -not (Test-Path -LiteralPath (Join-Path $ProjectRoot "vendor\autoload.php")))) {
    Write-Step "Running composer install"
    Push-Location $ProjectRoot
    try {
        Invoke-NativeChecked -FilePath "composer" -Arguments @("install", "--no-interaction") -ErrorMessage "composer install failed"
    }
    finally {
        Pop-Location
    }
    Write-Success "Composer dependencies installed."
}
else {
    Write-Success "Composer dependencies already exist."
}

if (-not (Get-DotEnvValue -FilePath $ProjectEnv -Key "APP_KEY")) {
    Invoke-Artisan @("key:generate", "--force")
    Write-Success "APP_KEY generated."
}

# Admin login created by the migrations. A short password stops the migration halfway.
$adminEmail    = Get-DotEnvValue -FilePath $ProjectEnv -Key "ADMIN_EMAIL"
$adminPassword = Get-DotEnvValue -FilePath $ProjectEnv -Key "ADMIN_PASSWORD"
if (-not $adminEmail -or -not $adminPassword) {
    Write-WarningMessage "ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env - no admin login is created. Set them and run -ResetDatabase, or register on the login page."
}
elseif ($adminPassword.Length -lt 7) {
    throw "ADMIN_PASSWORD in .env must be at least 7 characters (the admin migration would fail). Fix it and re-run."
}
else {
    Write-Success "Admin login: $adminEmail"
}

# Database credentials: find the root password that actually works and save it in .env
$dbName     = Get-DotEnvValue -FilePath $ProjectEnv -Key "DB_DATABASE"
$dbPassword = Get-DotEnvValue -FilePath $ProjectEnv -Key "DB_PASSWORD"
if (-not $dbName) { $dbName = $DefaultDbName; Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_DATABASE" -Value $dbName }

$workingPassword = $null
foreach ($candidate in (@($dbPassword) + $MySqlFallbackPasswords | Where-Object { $_ -ne $null } | Select-Object -Unique)) {
    if (Test-MySqlLogin -Password $candidate) { $workingPassword = $candidate; break }
}
if ($null -eq $workingPassword) {
    throw "Could not log in to MySQL as '$MySqlUser'. Put the correct password in .env (DB_PASSWORD) and re-run."
}

Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_CONNECTION" -Value "mysql"
Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_HOST"       -Value "127.0.0.1"
Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_PORT"       -Value "$script:MySqlPort"
Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_USERNAME"   -Value $MySqlUser
if ($workingPassword -ne $dbPassword) {
    Set-DotEnvValue -FilePath $ProjectEnv -Key "DB_PASSWORD" -Value $workingPassword
    Write-Success "DB_PASSWORD in .env updated to the working MySQL password."
}

if ($ResetDatabase) {
    Write-Step "RESET DATABASE requested"
    Write-Host "This permanently deletes ALL data in database '$dbName' (users, projects, assets, exports)." -ForegroundColor Red
    $confirmation = Read-Host "Type the database name '$dbName' to confirm (anything else cancels)"
    if ($confirmation -ne $dbName) {
        throw "Database reset cancelled - nothing was changed."
    }
    Invoke-MySqlQuery -Password $workingPassword -Query "DROP DATABASE IF EXISTS ``$dbName``;" | Out-Null
    Write-Success "Database '$dbName' dropped."
}

Invoke-MySqlQuery -Password $workingPassword -Query "CREATE DATABASE IF NOT EXISTS ``$dbName`` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" | Out-Null
Write-Success "Database '$dbName' is available."

# Non-destructive: `migrate` only runs migrations not yet recorded in the migrations table.
Write-Step "Applying migrations (non-destructive)"
Invoke-Artisan @("config:clear")
Invoke-Artisan @("migrate", "--force")
Invoke-Artisan @("optimize:clear")
Write-Success "Database schema is up to date and Laravel caches are cleared."

$mailHost     = Get-DotEnvValue -FilePath $ProjectEnv -Key "MAIL_HOST"
$mailPassword = Get-DotEnvValue -FilePath $ProjectEnv -Key "MAIL_PASSWORD"
if (-not $mailHost -or -not $mailPassword) {
    Write-WarningMessage "MAIL_HOST / MAIL_PASSWORD are empty in .env - registration verification codes cannot be emailed."
}

$renderMode = Get-DotEnvValue -FilePath $ProjectEnv -Key "STUDIO_RENDER_MODE"
if (-not $renderMode) { $renderMode = "server" }
$serverRendering = @("server", "both") -contains $renderMode.ToLower()
Write-Success "Render mode: $renderMode"

# =========================
# NODE DEPENDENCIES + FRONTEND BUILD
# =========================
$lockFile   = Join-Path $ProjectRoot "package-lock.json"
$nodeDir    = Join-Path $ProjectRoot "node_modules"
$markerFile = Join-Path $nodeDir ".msvideo-lock-hash"
$lockHash   = if (Test-Path -LiteralPath $lockFile) { (Get-FileHash -LiteralPath $lockFile -Algorithm SHA256).Hash } else { "" }
$knownHash  = if (Test-Path -LiteralPath $markerFile) { (Get-Content -LiteralPath $markerFile -Raw).Trim() } else { "" }

if (-not (Test-Path -LiteralPath $nodeDir) -or ($Resync -and $knownHash -and $knownHash -ne $lockHash)) {
    Write-Step "Installing Node dependencies (npm ci)"
    Push-Location $ProjectRoot
    try { Invoke-NativeChecked -FilePath "npm.cmd" -Arguments @("ci", "--no-audit", "--no-fund") -ErrorMessage "npm ci failed" }
    finally { Pop-Location }
    Write-Success "Node dependencies installed."
}
else {
    Write-Success "Node dependencies up to date."
}
Write-TextFile -Path $markerFile -Content $lockHash

# A public\hot file left by an old "npm run dev" makes Laravel load assets from a dev
# server that is no longer running (blank page).
$hotFile = Join-Path $ProjectPublic "hot"
if ((Test-Path -LiteralPath $hotFile) -and -not (Get-ListeningProcess -Port 5173)) {
    Remove-Item -LiteralPath $hotFile -Force
    Write-Success "Removed stale public\hot (Vite dev server is not running)."
}

if ($BuildFrontend) {
    Write-Step "Building the frontend (npm run build)"
    Push-Location $ProjectRoot
    try { Invoke-NativeChecked -FilePath "npm.cmd" -Arguments @("run", "build") -ErrorMessage "npm run build failed" }
    finally { Pop-Location }
    Write-Success "Frontend built into public\build."
}

# =========================
# SERVER RENDERING (Chromium + FFmpeg + queue worker)
# =========================
if ($serverRendering) {
    Write-Step "Preparing server rendering (STUDIO_RENDER_MODE=$renderMode)"
    Push-Location $ProjectRoot
    try { Invoke-NativeChecked -FilePath "npx.cmd" -Arguments @("playwright", "install", "chromium") -ErrorMessage "Playwright Chromium install failed" }
    finally { Pop-Location }
    Write-Success "Playwright Chromium installed."

    if ((Get-Command ffmpeg -ErrorAction SilentlyContinue) -and (Get-Command ffprobe -ErrorAction SilentlyContinue)) {
        Write-Success "ffmpeg and ffprobe found."
    }
    else {
        Write-WarningMessage "ffmpeg/ffprobe are not on PATH - server video export will fail. Install: winget install Gyan.FFmpeg"
    }
}
else {
    Write-Success "Browser render mode - no queue worker, Chromium or FFmpeg needed."
}

# =========================
# START SCRIPT + LOGON TASK
# =========================
Write-Step "Writing the start script"

if (-not (Test-Path -LiteralPath $StartScriptDir)) {
    New-Item -Path $StartScriptDir -ItemType Directory -Force | Out-Null
}

$ArtisanPath = Join-Path $ProjectRoot "artisan"

# Starts Apache + MySQL when they are not running and, in server render mode, opens
# one minimized queue-worker window if none is running for this project.
$startScriptContent = @"
# Generated by windows-setup-script.ps1 - re-run that script to regenerate.
`$ErrorActionPreference = 'Continue'

function Test-Port([int]`$Port) {
    [bool](Get-NetTCPConnection -State Listen -LocalPort `$Port -ErrorAction SilentlyContinue)
}

if (-not (Test-Port 80)) {
    if (Get-Service -Name 'Apache2.4' -ErrorAction SilentlyContinue) { Start-Service -Name 'Apache2.4' }
    else { Start-Process -FilePath '$HttpdExe' -WorkingDirectory '$ApacheBin' -WindowStyle Hidden }
}

if (-not (Test-Port $script:MySqlPort)) {
    if (Get-Service -Name 'mysql' -ErrorAction SilentlyContinue) { Start-Service -Name 'mysql' }
    else { Start-Process -FilePath '$MySqldExe' -ArgumentList '--defaults-file="$MySqlIni"', '--standalone' -WorkingDirectory '$MySqlBin' -WindowStyle Hidden }
}

# Queue worker only in server/both render mode (read from .env at start time).
`$mode = 'server'
`$line = Select-String -Path '$ProjectEnv' -Pattern '^\s*STUDIO_RENDER_MODE\s*=\s*"?([a-z]+)' -ErrorAction SilentlyContinue | Select-Object -First 1
if (`$line) { `$mode = `$line.Matches[0].Groups[1].Value.ToLower() }

if (@('server', 'both') -contains `$mode) {
    `$running = Get-CimInstance Win32_Process -Filter "Name = 'php.exe'" -ErrorAction SilentlyContinue |
        Where-Object { `$_.CommandLine -and `$_.CommandLine.Contains('$ArtisanPath') -and `$_.CommandLine -match 'queue:work' }
    if (`$running) {
        Write-Host 'MS Video Studio queue worker is already running.'
    }
    else {
        `$command = 'title MS Video Studio queue worker && cd /d "$ProjectRoot" && "$PhpExe" "$ArtisanPath" queue:work --timeout=600 --tries=1'
        Start-Process -FilePath 'cmd.exe' -ArgumentList '/k', `$command -WindowStyle Minimized
        Write-Host 'Started the MS Video Studio queue worker.'
    }
}

Write-Host 'MS Video Studio: http://$AppDomain/'
"@
Write-TextFile -Path $StartScript -Content $startScriptContent
Write-Success "Start script: $StartScript"

if ($RegisterLogonStartupTask) {
    $taskUser      = "$env:USERDOMAIN\$env:USERNAME"
    $action        = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$StartScript`""
    $trigger       = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
    $taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
    $settings      = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)

    Register-ScheduledTask -TaskName $StartupTask -Action $action -Trigger $trigger -Principal $taskPrincipal -Settings $settings -Force | Out-Null
    Write-Success "Logon task registered: '$StartupTask' (starts everything when $taskUser signs in)."
}

if ($Resync) {
    Write-Step "Restarting the queue worker"
    Stop-QueueWorker
}

if ($StartServices) {
    Write-Step "Starting services"
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $StartScript
}

$siteCode = (Invoke-NativeCapture -FilePath "curl.exe" -Arguments @("-s", "-o", "NUL", "-w", "%{http_code}", "http://$AppDomain/")).Output -join ""
if ($siteCode -eq "200") { Write-Success "http://$AppDomain/ responds (200)." }
else { Write-WarningMessage "http://$AppDomain/ returned '$siteCode' - check $XamppRoot\apache\logs\videostudio-error.log and storage\logs\laravel.log" }

# =========================
# COMPLETE
# =========================
Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
$completedMode = if ($ResetDatabase -and $Resync) { "resync + database reset" } elseif ($ResetDatabase) { "database reset" } elseif ($Resync) { "resync" } else { "setup" }
Write-Host "MS Video Studio Windows/XAMPP $completedMode completed." -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host "App      : http://$AppDomain/"
Write-Host "App WWW  : http://$AppWwwDomain/"
Write-Host "XAMPP    : http://localhost/  (phpMyAdmin: http://localhost/phpmyadmin/)"
Write-Host "Database : $dbName"
Write-Host "Render   : $renderMode$(if ($serverRendering) { ' (queue worker runs in a minimized window)' })"
Write-Host ""
Write-Host "Start everything again later:"
Write-Host "  powershell -ExecutionPolicy Bypass -File `"$StartScript`""
if ($RegisterLogonStartupTask) {
    Write-Host "  (also runs automatically at logon - Task Scheduler: '$StartupTask')"
}
Write-Host ""
Write-Host "Frontend hot reload while coding (optional):  npm run dev"
Write-Host "  (stop it with Ctrl+C; re-run this script or 'npm run build' afterwards)"
Write-Host ""
Write-Host "Logs:"
Write-Host "  $XamppRoot\apache\logs\videostudio-error.log"
Write-Host "  $ProjectRoot\storage\logs\laravel.log"
Write-Host ""

}
catch {
    Write-Host ""
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host $_.ScriptStackTrace -ForegroundColor DarkGray
}
finally {
    Read-Host "Press Enter to close this setup window"
}
