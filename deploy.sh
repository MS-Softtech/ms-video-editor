#!/usr/bin/env bash
# =============================================================================
#  deploy.sh - one-command deploy of MS Video Studio to
#              https://videostudio.mssofttech.in  (cPanel, same server as MS-ERP)
#  Same steps as deploy.ps1. Works in Git Bash on Windows, Linux and macOS.
#
#  Usage (from the project root):
#    ./deploy.sh                  # build + deploy (asks for confirmation)
#    ./deploy.sh --yes            # no confirmation
#    ./deploy.sh --skip-build     # reuse the existing public/build
#    ./deploy.sh --skip-composer  # never run composer install on the server
#    ./deploy.sh --skip-migrate   # don't run `php artisan migrate`
#
#  First deploy only (server has no .env yet): the server .env is created from
#  your local .env with production values (APP_ENV=production, APP_DEBUG=false,
#  APP_URL, STUDIO_RENDER_MODE=browser, DB_DATABASE=zkcgevjz_ms_video_editor) and
#  DB_HOST/PORT/USERNAME/PASSWORD copied on the server from the MS-ERP UAT backend
#  .env; a new APP_KEY is generated; a public/ rewrite is added to .htaccess.
#  After that the server .env is never touched again.
#
#  Needs once, in cPanel: MultiPHP Manager -> videostudio.mssofttech.in -> PHP 8.4.
# =============================================================================
set -euo pipefail

SERVER='zkcgevjz@37.27.108.55'
KEY="$HOME/.ssh/mserp_cpanel"
SITE_URL='https://videostudio.mssofttech.in'
DB_NAME='zkcgevjz_ms_video_editor'
COMPOSER_TIMEOUT=1800
REMOTE_TMP='deploy_tmp_videostudio'
SSH_OPTS=(-i "$KEY" -o BatchMode=yes)

# Server paths, prepended to every remote script ($HOME expands on the server).
REMOTE_VARS='APP="$HOME/videostudio.mssofttech.in"
TMPD="$HOME/deploy_tmp_videostudio"
ERP_ENV="$HOME/uat-backend.mssofttech.in/.env"
PHP=/opt/cpanel/ea-php84/root/usr/bin/php
COMPOSER=/usr/local/bin/composer'

SKIP_BUILD=0; SKIP_COMPOSER=0; SKIP_MIGRATE=0; YES=0
while [ $# -gt 0 ]; do
  case "$1" in
    --skip-build)    SKIP_BUILD=1 ;;
    --skip-composer) SKIP_COMPOSER=1 ;;
    --skip-migrate)  SKIP_MIGRATE=1 ;;
    -y|--yes)        YES=1 ;;
    -h|--help)       sed -n '2,22p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
  shift
done

step() { printf '\n\033[36m==> %s\033[0m\n' "$1"; }
ok()   { printf '    \033[32m%s\033[0m\n' "$1"; }
err()  { printf '\033[31m%s\033[0m\n' "$1" >&2; }

# Runs a bash script on the server (sent base64-encoded: no quoting or CRLF issues).
remote() {
  local script b64
  script="$(printf 'set -e\n%s\n%s\n' "$REMOTE_VARS" "$1" | tr -d '\r')"
  b64="$(printf '%s\n' "$script" | base64 | tr -d '\n')"
  ssh "${SSH_OPTS[@]}" "$SERVER" "echo $b64 | base64 -d | bash"
}

# KEY=value in a .env-style file (replace the line or append it).
setkey() {
  K="$2" V="$3" awk 'BEGIN{k=ENVIRON["K"];v=ENVIRON["V"];d=0} index($0,k"=")==1{print k"="v;d=1;next} {print} END{if(!d)print k"="v}' "$1" > "$1.tmp" && mv "$1.tmp" "$1"
}

cd "$(dirname "$0")"
[ -f artisan ] && [ -f resources/js/main.jsx ] || { err 'Run from the ms-video-editor project root'; exit 1; }
[ -f "$KEY" ] || { err "SSH key not found: $KEY"; exit 1; }

echo "MS Video Studio deploy -> $SITE_URL ($SERVER)"
echo "  build     : $([ $SKIP_BUILD = 1 ] && echo skip || echo yes)"
echo "  composer  : $([ $SKIP_COMPOSER = 1 ] && echo skip || echo 'when composer.lock changed')"
echo "  migrate   : $([ $SKIP_MIGRATE = 1 ] && echo skip || echo 'php artisan migrate --force')"
if [ $YES = 0 ]; then
  read -r -p 'Continue? [y/N] ' ans
  [[ "$ans" =~ ^[Yy]$ ]] || { echo 'Aborted.'; exit 1; }
fi

START=$SECONDS
OUT="$(mktemp -d)"
cleanup() {
  local rc=$?
  step 'Cleaning up'
  ssh "${SSH_OPTS[@]}" "$SERVER" "rm -rf ~/$REMOTE_TMP" || echo "    (could not remove ~/$REMOTE_TMP on server - remove it by hand, it may hold env.seed)"
  rm -rf "$OUT"
  if [ $rc = 0 ]; then printf '\033[32mDeploy finished in %ss -> %s\033[0m\n' "$((SECONDS-START))" "$SITE_URL"
  else err 'Deploy FAILED'; fi
}
trap cleanup EXIT

# =============================================================================
# Preflight (nothing is changed on the server yet)
# =============================================================================
step 'Checking the server'
STATE="$(remote '
[ -d "$APP" ] || { echo "Missing $APP - create the subdomain in cPanel first" >&2; exit 1; }
[ -x "$PHP" ] || { echo "Missing $PHP" >&2; exit 1; }
"$PHP" -r "exit(PHP_VERSION_ID >= 80300 ? 0 : 1);" || { echo "$PHP is older than 8.3" >&2; exit 1; }
if ! grep -qE "ea-php8[3-9]" "$APP/.htaccess" 2>/dev/null; then
  echo "The subdomain still runs PHP 8.2 on the web. In cPanel open MultiPHP Manager," >&2
  echo "tick videostudio.mssofttech.in and set it to PHP 8.4, then run the deploy again." >&2
  exit 1
fi
mkdir -p "$TMPD"
if [ -f "$APP/.env" ]; then echo ENV=present; else
  [ -f "$ERP_ENV" ] || { echo "No server .env and no $ERP_ENV to copy the DB login from" >&2; exit 1; }
  echo ENV=missing
fi
')" || { echo "$STATE"; exit 1; }
FIRST=0; grep -q 'ENV=missing' <<<"$STATE" && FIRST=1
ok "server ready (PHP 8.4, $([ $FIRST = 1 ] && echo 'FIRST deploy: .env will be created' || echo '.env present'))"

# =============================================================================
# Build
# =============================================================================
if [ $SKIP_BUILD = 0 ]; then
  step 'Building frontend'
  [ -d node_modules ] || npm ci
  npm run build
fi
[ -f public/build/manifest.json ] || { err 'public/build/manifest.json missing - run without --skip-build'; exit 1; }
ok 'public/build ready'

# =============================================================================
# Package
# =============================================================================
step 'Packaging app'
EXCLUDES=(./vendor ./node_modules './.env*' ./.git ./.github ./.claude ./tests ./docs
  ./public/hot ./public/storage './storage/app/*' './storage/logs/*' './storage/framework/cache/*'
  './storage/framework/sessions/*' './storage/framework/views/*' './bootstrap/cache/*.php'
  ./.phpunit.cache ./.phpunit.result.cache ./.tools ./smoke-test.mp4 ./Test.md
  ./setup.ps1 ./setup.sh ./deploy.ps1 ./deploy.sh)
TAR_ARGS=()
if tar --version 2>/dev/null | grep -q 'GNU tar'; then
  TAR_ARGS+=(--anchored); for e in "${EXCLUDES[@]}"; do TAR_ARGS+=("--exclude=$e"); done
else   # bsdtar (macOS): anchor with ^
  for e in "${EXCLUDES[@]}"; do TAR_ARGS+=("--exclude=^$e"); done
fi
TGZ="$OUT/app.tar.gz"
tar -czf "$TGZ" "${TAR_ARGS[@]}" .
LIST="$(tar -tzf "$TGZ")"
for must in ./artisan ./composer.lock ./public/index.php ./public/.htaccess ./public/build/manifest.json; do
  grep -qxF "$must" <<<"$LIST" || { err "app.tar.gz is missing $must"; exit 1; }
done
for never in ./.env ./vendor/autoload.php; do
  ! grep -qxF "$never" <<<"$LIST" || { err "app.tar.gz must not contain $never"; exit 1; }
done
UPLOAD=("$TGZ")
ok "app.tar.gz $(( $(wc -c < "$TGZ") / 1024 )) KB"

if [ $FIRST = 1 ]; then
  [ -f .env ] || { err 'First deploy needs a local .env to copy settings from'; exit 1; }
  SEED="$OUT/env.seed"
  tr -d '\r' < .env > "$SEED"; chmod 600 "$SEED"
  setkey "$SEED" APP_ENV production
  setkey "$SEED" APP_DEBUG false
  setkey "$SEED" APP_URL "$SITE_URL"
  setkey "$SEED" APP_KEY ''
  setkey "$SEED" DB_CONNECTION mysql
  setkey "$SEED" DB_DATABASE "$DB_NAME"
  setkey "$SEED" STUDIO_RENDER_MODE browser
  setkey "$SEED" SESSION_SECURE_COOKIE true
  setkey "$SEED" LOG_LEVEL warning
  setkey "$SEED" GOOGLE_REDIRECT_URI "$SITE_URL/auth/google/callback"
  UPLOAD+=("$SEED")
  ok 'prepared server .env from local .env (DB login is filled in on the server)'
fi

step 'Uploading'
scp "${SSH_OPTS[@]}" "${UPLOAD[@]}" "$SERVER:$REMOTE_TMP/"
ok "uploaded ${#UPLOAD[@]} file(s)"

# =============================================================================
# Install on the server
# =============================================================================
step 'Extracting on the server'
remote '
cd "$APP"
rm -rf public/build
tar -xzf "$TMPD/app.tar.gz"
mkdir -p storage/app/private storage/app/public storage/logs storage/framework/cache/data \
         storage/framework/sessions storage/framework/views bootstrap/cache

if [ ! -f .env ]; then
  cp "$TMPD/env.seed" .env
  chmod 600 .env
  setkey() { K="$1" V="$2" awk '"'"'BEGIN{k=ENVIRON["K"];v=ENVIRON["V"];d=0} index($0,k"=")==1{print k"="v;d=1;next} {print} END{if(!d)print k"="v}'"'"' .env > .env.tmp && mv .env.tmp .env; }
  for k in DB_HOST DB_PORT DB_USERNAME DB_PASSWORD; do
    setkey "$k" "$(grep -E "^$k=" "$ERP_ENV" | head -1 | cut -d= -f2-)"
  done
  chmod 600 .env
  echo "    created .env (DB login copied from the MS-ERP UAT backend)"
fi

# Serve public/ from the subdomain root. Appended once, below the cPanel blocks.
if ! grep -q "# BEGIN MS Video Studio" .htaccess 2>/dev/null; then
  cat >> .htaccess <<"HTA"

# BEGIN MS Video Studio
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^\.well-known/ - [L]
  RewriteRule ^(.*)$ public/$1 [L]
</IfModule>
# END MS Video Studio
HTA
  echo "    added public/ rewrite to .htaccess"
fi

chmod -R 775 storage bootstrap/cache
chmod 600 .env
echo "    extracted"
'

if [ $SKIP_COMPOSER = 0 ]; then
  NEED="$(remote '
cd "$APP"
cur=$(md5sum composer.lock | cut -d" " -f1)
if [ -f vendor/autoload.php ] && [ "$cur" = "$(cat vendor/.deploy-composer-lock 2>/dev/null)" ]; then echo current; else echo needed; fi
')"
  if [ "$NEED" = current ]; then
    step 'composer.lock unchanged - skipping composer install'
  else
    step 'Running composer install (detached; slow on this host)'
    remote '
cd "$APP"
rm -f "$TMPD/composer.exit"
nohup sh -c "cd '"'"'$APP'"'"' && COMPOSER_MEMORY_LIMIT=-1 '"'"'$PHP'"'"' '"'"'$COMPOSER'"'"' install --no-dev --optimize-autoloader --no-interaction --no-progress; echo \$? > '"'"'$TMPD/composer.exit'"'"'" > "$TMPD/composer.log" 2>&1 < /dev/null &
echo "    started"
'
    waited=0
    while true; do
      sleep 15; waited=$((waited+15))
      code="$(ssh "${SSH_OPTS[@]}" "$SERVER" "cat ~/$REMOTE_TMP/composer.exit 2>/dev/null || echo running" | tr -d '\r[:space:]')"
      [ "$code" != running ] && break
      echo "    still running (${waited}s) | $(ssh "${SSH_OPTS[@]}" "$SERVER" "tail -1 ~/$REMOTE_TMP/composer.log 2>/dev/null")"
      [ $waited -ge $COMPOSER_TIMEOUT ] && { err "composer install did not finish in ${COMPOSER_TIMEOUT}s (log: ~/$REMOTE_TMP/composer.log)"; exit 1; }
    done
    if [ "$code" != 0 ]; then
      ssh "${SSH_OPTS[@]}" "$SERVER" "tail -30 ~/$REMOTE_TMP/composer.log"
      err "composer install failed (exit $code)"; exit 1
    fi
    remote '
cd "$APP"
test -f vendor/autoload.php
md5sum composer.lock | cut -d" " -f1 > vendor/.deploy-composer-lock
'
    ok "composer install done (${waited}s)"
  fi
fi

step 'Laravel: app key, migrations, caches'
MIGRATE='"$PHP" artisan migrate --force'
[ $SKIP_MIGRATE = 1 ] && MIGRATE='echo "    migrate skipped"'
remote '
cd "$APP"
test -f vendor/autoload.php || { echo "vendor/ missing - run without --skip-composer"; exit 1; }
"$PHP" artisan optimize:clear
grep -qE "^APP_KEY=.+" .env || "$PHP" artisan key:generate --force
'"$MIGRATE"'
"$PHP" artisan config:cache
"$PHP" artisan route:cache
"$PHP" artisan view:cache
'

# =============================================================================
# Verify
# =============================================================================
step 'Verifying the live site'
bad=0
code="$(curl -s -o "$OUT/home.html" -w '%{http_code}' "$SITE_URL/")"
if [ "$code" = 200 ] && grep -q '/build/assets/' "$OUT/home.html"; then ok "$SITE_URL/ -> 200, app loaded"
else err "    $SITE_URL/ -> $code (app page not detected)"; bad=1; fi
for p in /.env /composer.json /storage/logs/laravel.log; do
  c="$(curl -s -o /dev/null -w '%{http_code}' "$SITE_URL$p")"
  if [ "$c" = 200 ]; then err "    $p is publicly readable ($c) - check .htaccess"; bad=1; else ok "$p blocked ($c)"; fi
done
[ $bad = 0 ] || { err 'Site check failed (logs: ~/videostudio.mssofttech.in/storage/logs/laravel.log, ~/logs/php.error.log)'; exit 1; }
