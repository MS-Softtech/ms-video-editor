#!/usr/bin/env bash
# One-shot local setup for MS Video Studio (Laravel + React).
# Works in Git Bash on Windows (XAMPP) as well as Linux/macOS.
#
# Usage:
#   ./setup.sh                                   # MySQL (default, XAMPP root / no password)
#   ./setup.sh --db sqlite                       # SQLite instead
#   ./setup.sh --skip-browser --skip-build --start
#   ./setup.sh --xampp /c/xampp8.5
set -euo pipefail

DB=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=ms_video_editor
DB_USER=root
DB_PASS=
XAMPP=
SKIP_BROWSER=0
SKIP_BUILD=0
START=0

while [ $# -gt 0 ]; do
  case "$1" in
    --db)           DB="$2"; shift 2 ;;
    --db-host)      DB_HOST="$2"; shift 2 ;;
    --db-port)      DB_PORT="$2"; shift 2 ;;
    --db-name)      DB_NAME="$2"; shift 2 ;;
    --db-user)      DB_USER="$2"; shift 2 ;;
    --db-pass)      DB_PASS="$2"; shift 2 ;;
    --xampp)        XAMPP="$2"; shift 2 ;;
    --skip-browser) SKIP_BROWSER=1; shift ;;
    --skip-build)   SKIP_BUILD=1; shift ;;
    --start)        START=1; shift ;;
    -h|--help)      sed -n '2,10p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done
case "$DB" in sqlite|mysql) ;; *) echo "--db must be sqlite or mysql" >&2; exit 1 ;; esac

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

c_step=$'\033[36m'; c_ok=$'\033[32m'; c_warn=$'\033[33m'; c_err=$'\033[31m'; c_end=$'\033[0m'
step() { printf '\n%s==> %s%s\n' "$c_step" "$1" "$c_end"; }
ok()   { printf '    %s%s%s\n' "$c_ok" "$1" "$c_end"; }
warn() { printf '    %sWARNING: %s%s\n' "$c_warn" "$1" "$c_end"; }
die()  { printf '\n%sERROR: %s%s\n' "$c_err" "$1" "$c_end" >&2; exit 1; }

# version_ge A B  -> true if A >= B
version_ge() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n1)" = "$2" ]; }

set_env() {
  local key="$1" val="$2"
  if grep -qE "^[#[:space:]]*${key}=" .env; then
    # use a delimiter unlikely to appear in values
    sed -i.bak -E "s|^[#[:space:]]*${key}=.*|${key}=${val//|/\\|}|" .env && rm -f .env.bak
  else
    printf '%s=%s\n' "$key" "$val" >> .env
  fi
}

# ------------------------------------------------------------------ PHP
step "Locating PHP"
if [ -z "$XAMPP" ]; then
  guess="$(cd "$ROOT/../.." && pwd)"
  if [ -x "$guess/php/php.exe" ] || [ -x "$guess/php/php" ]; then XAMPP="$guess"
  elif [ -x /c/xampp/php/php.exe ]; then XAMPP=/c/xampp
  elif [ -x /opt/lampp/bin/php ]; then XAMPP=/opt/lampp
  fi
fi

PHP=
for cand in "$XAMPP/php/php.exe" "$XAMPP/php/php" "$XAMPP/bin/php"; do
  [ -n "$XAMPP" ] && [ -x "$cand" ] && { PHP="$cand"; break; }
done
[ -z "$PHP" ] && PHP="$(command -v php || true)"
[ -z "$PHP" ] && die "php not found. Pass --xampp /path/to/xampp or add PHP to PATH."
ok "PHP: $PHP"

PHP_VER="$("$PHP" -r 'echo PHP_VERSION;')"
version_ge "${PHP_VER%%[-+]*}" 8.3.0 || die "PHP 8.3+ required, found $PHP_VER"
ok "Version $PHP_VER"

MODS="$("$PHP" -m | tr -d '\r')"
NEED="mbstring fileinfo openssl curl PDO xml"
[ "$DB" = mysql ] && NEED="$NEED pdo_mysql" || NEED="$NEED pdo_sqlite"
MISSING=
for m in $NEED; do printf '%s\n' "$MODS" | grep -qix "$m" || MISSING="$MISSING $m"; done
[ -n "$MISSING" ] && die "Missing PHP extensions:$MISSING. Enable them in php.ini."
ok "Required PHP extensions present"
ok "upload_max_filesize/post_max_size = $("$PHP" -r 'echo ini_get("upload_max_filesize")."/".ini_get("post_max_size");') (raise to 64M if lower than 50M)"

# ------------------------------------------------------------------ Composer
step "Locating Composer"
if command -v composer >/dev/null 2>&1; then
  COMPOSER=(composer)
  ok "Composer: $(command -v composer)"
else
  PHAR="$ROOT/.tools/composer.phar"
  if [ ! -f "$PHAR" ]; then
    ok "Composer not on PATH - downloading composer.phar to .tools/"
    mkdir -p "$ROOT/.tools"
    base=https://getcomposer.org/download/latest-stable
    curl -fsSL "$base/composer.phar" -o "$PHAR"
    expected="$(curl -fsSL "$base/composer.phar.sha256" | awk '{print $1}')"
    actual="$("$PHP" -r 'echo hash_file("sha256", $argv[1]);' "$PHAR")"
    if [ "$expected" != "$actual" ]; then rm -f "$PHAR"; die "composer.phar checksum mismatch"; fi
    ok "composer.phar verified (SHA-256)"
  fi
  COMPOSER=("$PHP" "$PHAR")
fi

# ------------------------------------------------------------------ Node
step "Checking Node.js"
command -v node >/dev/null 2>&1 || die "Node.js 22.12+ not found. Install from https://nodejs.org"
NODE_VER="$(node -v | tr -d 'v\r')"
version_ge "$NODE_VER" 22.12.0 || die "Node 22.12+ required, found $NODE_VER"
ok "Node $NODE_VER"

# ------------------------------------------------------------------ FFmpeg
step "Checking FFmpeg / FFprobe"
if command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1; then
  ok "ffmpeg and ffprobe found"
else
  warn "ffmpeg/ffprobe not on PATH. The editor works, but video EXPORT and media probing will fail."
  warn "Install: Windows 'winget install Gyan.FFmpeg' | Debian/Ubuntu 'sudo apt install ffmpeg' | macOS 'brew install ffmpeg'"
fi

# ------------------------------------------------------------------ Dependencies
step "Installing PHP dependencies (composer install)"
"${COMPOSER[@]}" install --no-interaction --prefer-dist

step "Installing JS dependencies (npm install)"
npm install --no-audit --no-fund

# ------------------------------------------------------------------ .env
step "Configuring .env"
if [ ! -f .env ]; then cp .env.example .env; ok "Created .env from .env.example"
else ok ".env already exists - keeping it"; fi

mkdir -p storage/app/private storage/framework/{cache,sessions,views} storage/logs bootstrap/cache

if grep -qE '^APP_KEY=.+' .env; then ok "APP_KEY already set"
else "$PHP" artisan key:generate --force; fi

# ------------------------------------------------------------------ Database
step "Setting up database ($DB)"
if [ "$DB" = sqlite ]; then
  set_env DB_CONNECTION sqlite
  [ -f database/database.sqlite ] || { touch database/database.sqlite; ok "Created database/database.sqlite"; }
else
  set_env DB_CONNECTION mysql
  set_env DB_HOST "$DB_HOST"
  set_env DB_PORT "$DB_PORT"
  set_env DB_DATABASE "$DB_NAME"
  set_env DB_USERNAME "$DB_USER"
  set_env DB_PASSWORD "$DB_PASS"

  MYSQL=
  for cand in "$XAMPP/mysql/bin/mysql.exe" "$XAMPP/mysql/bin/mysql" "$XAMPP/bin/mysql"; do
    [ -n "$XAMPP" ] && [ -x "$cand" ] && { MYSQL="$cand"; break; }
  done
  [ -z "$MYSQL" ] && MYSQL="$(command -v mysql || true)"
  if [ -n "$MYSQL" ]; then
    args=(-h"$DB_HOST" -P"$DB_PORT" -u"$DB_USER")
    [ -n "$DB_PASS" ] && args+=(-p"$DB_PASS")
    "$MYSQL" "${args[@]}" -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" \
      || die "Could not create MySQL database. Is MySQL running (XAMPP Control Panel)?"
    ok "Database '$DB_NAME' ready"
  else
    warn "mysql client not found - create database '$DB_NAME' manually."
  fi
fi

step "Running migrations"
"$PHP" artisan migrate --force

# ------------------------------------------------------------------ Browser + build
if [ "$SKIP_BROWSER" -eq 0 ]; then
  step "Installing Playwright Chromium (used by the export renderer)"
  npx playwright install chromium
fi

if [ "$SKIP_BUILD" -eq 0 ]; then
  step "Building frontend (npm run build)"
  npm run build
fi

"$PHP" artisan optimize:clear >/dev/null

# ------------------------------------------------------------------ Done
printf '\n%sSetup complete.%s\n' "$c_ok" "$c_end"
cat <<EOF

Run the app (two terminals, from $ROOT):
  1) "$PHP" artisan serve --host=127.0.0.1 --port=8000
  2) "$PHP" artisan queue:work --timeout=600 --tries=1
  (optional hot reload) npm run dev

Then open http://127.0.0.1:8000 and register an account.
EOF

if [ "$START" -eq 1 ]; then
  step "Starting queue worker (background) and web server"
  "$PHP" artisan queue:work --timeout=600 --tries=1 &
  WORKER_PID=$!
  trap 'kill $WORKER_PID 2>/dev/null || true' EXIT INT TERM
  "$PHP" artisan serve --host=127.0.0.1 --port=8000
fi
