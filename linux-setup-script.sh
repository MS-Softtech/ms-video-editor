#!/usr/bin/env bash
#
# MS Video Studio Linux development setup.
# Linux counterpart of windows-setup-script.ps1.
#
# Configures:
#   http://videostudio.dv/      -> Laravel ms-video-editor/public  (Nginx + PHP-FPM)
#   http://www.videostudio.dv/  -> Laravel ms-video-editor/public
#
# Target platform: Ubuntu/Debian with Nginx, systemd, PHP 8.3+ FPM and MySQL/MariaDB.
#
# What it does (safe to re-run; every step is idempotent):
#    1. Checks prerequisites: PHP 8.3+, PHP-FPM, the PHP extensions Laravel needs
#       (installed with apt when missing), Composer, and Node.js 22 (installed with
#       nvm for the app user when missing). Raises PHP-FPM upload limits to 64M.
#    2. Writes the /etc/hosts block and the Nginx site.
#    3. Laravel: creates .env, composer install, APP_KEY, starts MySQL, fixes the DB
#       credentials, creates the database and runs `php artisan migrate`
#       (only adds new tables).
#    4. npm ci when node_modules is missing, then builds the frontend (npm run build).
#    5. Server render mode only (STUDIO_RENDER_MODE=server|both in .env): installs
#       Playwright Chromium + FFmpeg and a systemd queue-worker service.
#
# Run (from the project folder):
#   chmod +x linux-setup-script.sh
#   sudo ./linux-setup-script.sh
#
# RESYNC (after pulling new code - safe, never deletes data):
#   sudo ./linux-setup-script.sh --resync
#   Everything above, plus:
#     - composer install (always, not only when vendor/ is missing)
#     - npm ci only when package-lock.json changed
#     - applies only NEW migrations (php artisan migrate) - never refresh
#     - php artisan optimize:clear
#     - restarts the queue worker (server render mode) so it runs the new code
#
# RESET DATABASE (DESTRUCTIVE - drop + re-create the database, then migrate):
#   sudo ./linux-setup-script.sh --reset-database
#   Asks you to type the database name before anything is dropped. All projects,
#   users and exports in the database are lost; the admin login is re-created from
#   ADMIN_EMAIL / ADMIN_PASSWORD in .env.
#   Can be combined: --resync --reset-database
#
# Change only the configuration values below when your paths differ.
#
set -Eeuo pipefail

# ============================================================
# CONFIGURATION
# ============================================================
# Project folder. Empty = the folder this script is in.
PROJECT_ROOT=""

APP_DOMAIN="videostudio.dv"
APP_WWW_DOMAIN="www.videostudio.dv"

# Used when .env has no DB_DATABASE yet.
DEFAULT_DB_NAME="ms_video_editor"

# PHP-FPM version. Empty = use the same version as the "php" CLI (recommended).
PHP_FPM_VERSION=""
PHP_MIN_VERSION="8.3.0"

NGINX_SITE_NAME="msvideo-dev"
NGINX_SITE_AVAILABLE="/etc/nginx/sites-available/${NGINX_SITE_NAME}"
NGINX_SITE_ENABLED="/etc/nginx/sites-enabled/${NGINX_SITE_NAME}"

# Node.js installed with nvm when node is missing (the project needs 22.12+).
NODE_MAJOR_VERSION="22"
NODE_MIN_VERSION="22.12.0"
NVM_INSTALL_VERSION="v0.40.1"

# MySQL / MariaDB. The script tries the password from .env first,
# then these, and writes the first one that works back into .env.
MYSQL_USER="root"
MYSQL_FALLBACK_PASSWORDS=("" "Admin@12345")

INSTALL_NGINX_IF_MISSING="true"
INSTALL_PHP_PACKAGES_IF_MISSING="true"
INSTALL_NODE_IF_MISSING="true"
INSTALL_COMPOSER_IF_MISSING="true"
RUN_COMPOSER_INSTALL="true"
BUILD_FRONTEND="true"

# upload_max_filesize / post_max_size for PHP-FPM, and Nginx client_max_body_size.
UPLOAD_LIMIT_MB="64"

QUEUE_SERVICE="msvideo-queue"

# PHP extensions Laravel needs. Value = apt package suffix
# (php<version>-<suffix>); "-" means built into PHP, only checked.
declare -A PHP_EXTENSIONS=(
    [openssl]="-" [fileinfo]="-" [tokenizer]="-" [ctype]="-"
    [curl]="curl" [mbstring]="mbstring" [pdo_mysql]="mysql" [gd]="gd"
    [intl]="intl" [zip]="zip" [dom]="xml" [xml]="xml" [bcmath]="bcmath"
)

# ============================================================
# ARGUMENTS
# ============================================================
RESYNC="false"
RESET_DATABASE="false"

usage() {
    sed -n '2,45p' "$0" | sed 's/^# \{0,1\}//'
}

for argument in "$@"; do
    case "${argument}" in
        --resync)         RESYNC="true" ;;
        --reset-database) RESET_DATABASE="true" ;;
        -h|--help)        usage; exit 0 ;;
        *) printf 'Unknown option: %s (use --resync, --reset-database or --help)\n' "${argument}" >&2; exit 1 ;;
    esac
done

[[ -n "${PROJECT_ROOT}" ]] || PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_PUBLIC="${PROJECT_ROOT}/public"
PROJECT_ENV="${PROJECT_ROOT}/.env"

# ============================================================
# OUTPUT HELPERS
# ============================================================
info() {
    printf '\n\033[1;36m==> %s\033[0m\n' "$1"
}

success() {
    printf '\033[1;32m[OK]\033[0m %s\n' "$1"
}

warn() {
    printf '\033[1;33m[WARNING]\033[0m %s\n' "$1"
}

fail() {
    printf '\033[1;31m[ERROR]\033[0m %s\n' "$1" >&2
    exit 1
}

on_error() {
    printf '\033[1;31m[ERROR]\033[0m Command failed (exit %s) at line %s: %s\n' "$1" "$2" "$3" >&2
}
trap 'on_error $? $LINENO "$BASH_COMMAND"' ERR

require_root() {
    if [[ "${EUID}" -ne 0 ]]; then
        fail "Run this script with sudo: sudo $0 $*"
    fi
}

require_directory() {
    [[ -d "$1" ]] || fail "$2 directory was not found: $1"
}

require_file() {
    [[ -f "$1" ]] || fail "$2 file was not found: $1"
}

backup_file() {
    local path="$1"

    if [[ -e "${path}" || -L "${path}" ]]; then
        local backup="${path}.backup-$(date +%Y%m%d-%H%M%S)"
        cp -a "${path}" "${backup}"
        printf '%s\n' "${backup}"
    fi
}

# Returns 0 when version $1 >= version $2.
version_ge() {
    [[ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -n 1)" == "$2" ]]
}

port_is_listening() {
    ss -ltnH "sport = :$1" 2>/dev/null | grep -q .
}

apt_install() {
    command -v apt-get >/dev/null 2>&1 ||
        fail "Automatic installation is supported only on Debian/Ubuntu. Install manually: $*"

    if [[ -z "${APT_UPDATED:-}" ]]; then
        apt-get update
        APT_UPDATED="true"
    fi
    DEBIAN_FRONTEND=noninteractive apt-get install -y "$@"
}

# ============================================================
# .env HELPERS
# ============================================================
# Replaces every "KEY=..." (or "#KEY=...") line, or appends KEY=VALUE.
# Values go through ENVIRON so passwords with \ or & are written verbatim.
set_dotenv_value() {
    local file="$1" key="$2" value="$3" temporary_file

    temporary_file="$(mktemp)"
    DOTENV_KEY="${key}" DOTENV_VALUE="${value}" awk '
        BEGIN { k = ENVIRON["DOTENV_KEY"]; v = ENVIRON["DOTENV_VALUE"]; found = 0 }
        {
            line = $0
            sub(/\r$/, "", line)
            if (line ~ "^[ \t]*#?[ \t]*" k "[ \t]*=") { print k "=" v; found = 1; next }
            print $0
        }
        END { if (!found) print k "=" v }
    ' "${file}" > "${temporary_file}"

    # cat > keeps the original owner and permissions of .env
    cat "${temporary_file}" > "${file}"
    rm -f "${temporary_file}"
}

get_dotenv_value() {
    local file="$1" key="$2" value

    value="$(grep -m 1 -E "^[[:space:]]*${key}[[:space:]]*=" "${file}" 2>/dev/null | cut -d= -f2- | tr -d '\r' || true)"
    value="${value#"${value%%[![:space:]]*}"}"
    value="${value%"${value##*[![:space:]]}"}"

    if [[ ${#value} -ge 2 ]]; then
        if [[ "${value:0:1}" == '"' && "${value: -1}" == '"' ]] ||
           [[ "${value:0:1}" == "'" && "${value: -1}" == "'" ]]; then
            value="${value:1:${#value}-2}"
        fi
    fi
    printf '%s' "${value}"
}

# ============================================================
# APPLICATION USER
# ============================================================
resolve_application_user() {
    local owner=""
    owner="$(stat -c '%U' "${PROJECT_ROOT}" 2>/dev/null || true)"

    if [[ -n "${owner}" && "${owner}" != "root" && "${owner}" != "UNKNOWN" ]]; then
        APP_USER="${owner}"
    elif [[ -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]]; then
        APP_USER="${SUDO_USER}"
    else
        fail "Unable to determine the non-root user that owns the project. Set APP_USER in this script."
    fi

    id "${APP_USER}" >/dev/null 2>&1 || fail "Linux user does not exist: ${APP_USER}"

    APP_GROUP="$(id -gn "${APP_USER}")"
    APP_HOME="$(getent passwd "${APP_USER}" | cut -d: -f6)"

    [[ -n "${APP_HOME}" && -d "${APP_HOME}" ]] ||
        fail "Home directory was not found for user ${APP_USER}"

    success "composer, npm and artisan will run as ${APP_USER}:${APP_GROUP}"
}

run_as_app_user() {
    local command="$1"

    sudo -u "${APP_USER}" -H bash -lc \
        'export NVM_DIR="$HOME/.nvm";
         if [[ -s "$NVM_DIR/nvm.sh" ]]; then
             # shellcheck disable=SC1090
             source "$NVM_DIR/nvm.sh";
         fi;
         '"${command}"
}

in_project() {
    run_as_app_user "cd $(printf '%q' "${PROJECT_ROOT}") && $1"
}

run_artisan() {
    in_project "php artisan $*"
}

# ============================================================
# PREREQUISITES: PHP, PHP-FPM, EXTENSIONS, COMPOSER, NODE
# ============================================================
ensure_php_cli() {
    info "Checking PHP"

    if ! command -v php >/dev/null 2>&1; then
        [[ "${INSTALL_PHP_PACKAGES_IF_MISSING}" == "true" ]] || fail "PHP is not installed."
        apt_install php-cli
    fi

    PHP_VERSION="$(php -r 'echo PHP_VERSION;')"
    PHP_MINOR="$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')"

    version_ge "${PHP_VERSION}" "${PHP_MIN_VERSION}" ||
        fail "PHP ${PHP_VERSION} is too old - MS Video Studio (Laravel 13) needs PHP ${PHP_MIN_VERSION}+.
On Ubuntu add the ondrej/php PPA: sudo add-apt-repository ppa:ondrej/php && sudo apt install php8.4-cli php8.4-fpm"

    [[ -n "${PHP_FPM_VERSION}" ]] || PHP_FPM_VERSION="${PHP_MINOR}"
    PHP_FPM_SERVICE="php${PHP_FPM_VERSION}-fpm"
    PHP_FPM_SOCKET="/run/php/php${PHP_FPM_VERSION}-fpm.sock"

    success "PHP ${PHP_VERSION} ($(command -v php))"
}

ensure_php_extensions() {
    info "Checking PHP extensions required by Laravel"

    local loaded extension package missing_packages=() missing_builtin=()
    loaded="$(php -m | tr '[:upper:]' '[:lower:]')"

    for extension in "${!PHP_EXTENSIONS[@]}"; do
        if grep -qx "${extension}" <<< "${loaded}"; then
            continue
        fi

        package="${PHP_EXTENSIONS[${extension}]}"
        if [[ "${package}" == "-" ]]; then
            missing_builtin+=("${extension}")
        elif [[ ! " ${missing_packages[*]} " =~ " php${PHP_MINOR}-${package} " ]]; then
            missing_packages+=("php${PHP_MINOR}-${package}")
        fi
    done

    if [[ ${#missing_packages[@]} -gt 0 ]]; then
        if [[ "${INSTALL_PHP_PACKAGES_IF_MISSING}" == "true" ]]; then
            info "Installing PHP extension packages: ${missing_packages[*]}"
            apt_install "${missing_packages[@]}"
            PHP_EXTENSIONS_CHANGED="true"
        else
            warn "Missing PHP extension packages: ${missing_packages[*]}"
        fi
    fi

    for extension in "${missing_builtin[@]}"; do
        warn "PHP extension not loaded: ${extension} (normally built in - check your PHP build)"
    done

    success "PHP extensions checked."
}

ensure_php_fpm() {
    info "Checking PHP ${PHP_FPM_VERSION} FPM"

    if ! systemctl list-unit-files --type=service 2>/dev/null | grep -q "^${PHP_FPM_SERVICE}\.service"; then
        [[ "${INSTALL_PHP_PACKAGES_IF_MISSING}" == "true" ]] ||
            fail "${PHP_FPM_SERVICE} is not installed."
        apt_install "php${PHP_FPM_VERSION}-fpm"
    fi

    # The app accepts uploads up to 50 MB.
    local fpm_ini_dir="/etc/php/${PHP_FPM_VERSION}/fpm/conf.d"
    local fpm_ini="${fpm_ini_dir}/99-msvideo.ini"
    local wanted
    wanted="$(printf '; Written by linux-setup-script.sh (MS Video Studio)\nupload_max_filesize = %sM\npost_max_size = %sM\n' "${UPLOAD_LIMIT_MB}" "${UPLOAD_LIMIT_MB}")"
    if [[ -d "${fpm_ini_dir}" && "$(cat "${fpm_ini}" 2>/dev/null)" != "${wanted}" ]]; then
        printf '%s\n' "${wanted}" > "${fpm_ini}"
        PHP_EXTENSIONS_CHANGED="true"
        success "PHP-FPM upload limits set to ${UPLOAD_LIMIT_MB}M (${fpm_ini})"
    fi

    systemctl enable --now "${PHP_FPM_SERVICE}"
    if [[ "${PHP_EXTENSIONS_CHANGED:-}" == "true" ]]; then
        systemctl restart "${PHP_FPM_SERVICE}"
    fi

    if [[ ! -S "${PHP_FPM_SOCKET}" ]]; then
        fail "PHP-FPM socket was not found: ${PHP_FPM_SOCKET}
Start ${PHP_FPM_SERVICE}, or set PHP_FPM_VERSION in this script."
    fi

    success "PHP-FPM socket is available: ${PHP_FPM_SOCKET}"
}

ensure_composer() {
    info "Checking Composer"

    if ! command -v composer >/dev/null 2>&1; then
        [[ "${INSTALL_COMPOSER_IF_MISSING}" == "true" ]] || fail "Composer is not installed."
        command -v curl >/dev/null 2>&1 || apt_install curl

        info "Installing Composer into /usr/local/bin"
        local base="https://getcomposer.org/download/latest-stable" phar expected actual
        phar="$(mktemp)"
        curl -fsSL "${base}/composer.phar" -o "${phar}"
        expected="$(curl -fsSL "${base}/composer.phar.sha256" | awk '{print $1}')"
        actual="$(sha256sum "${phar}" | awk '{print $1}')"
        [[ -n "${expected}" && "${expected}" == "${actual}" ]] || { rm -f "${phar}"; fail "composer.phar checksum mismatch - download aborted."; }
        install -m 0755 "${phar}" /usr/local/bin/composer
        rm -f "${phar}"
    fi

    success "$(composer --version --no-ansi 2>/dev/null | grep -m 1 Composer || echo Composer)"
}

ensure_nginx_installed() {
    if command -v nginx >/dev/null 2>&1; then
        success "Nginx is installed"
        return
    fi

    [[ "${INSTALL_NGINX_IF_MISSING}" == "true" ]] ||
        fail "Nginx is not installed."

    info "Installing Nginx"
    apt_install nginx
    success "Nginx installed"
}

resolve_node_tools() {
    info "Resolving Node.js and npm for ${APP_USER}"

    NODE_BIN="$(run_as_app_user 'command -v node' 2>/dev/null | tail -n 1 || true)"

    if [[ ! -x "${NODE_BIN}" ]]; then
        [[ "${INSTALL_NODE_IF_MISSING}" == "true" ]] ||
            fail "Node.js was not found for ${APP_USER}. Install Node.js ${NODE_MIN_VERSION}+ first."
        command -v curl >/dev/null 2>&1 || apt_install curl

        info "Installing Node.js ${NODE_MAJOR_VERSION} with nvm for ${APP_USER}"
        run_as_app_user "curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/${NVM_INSTALL_VERSION}/install.sh | bash \
            && export NVM_DIR=\"\$HOME/.nvm\" && source \"\$NVM_DIR/nvm.sh\" \
            && nvm install ${NODE_MAJOR_VERSION} && nvm alias default ${NODE_MAJOR_VERSION}"

        NODE_BIN="$(run_as_app_user 'command -v node' 2>/dev/null | tail -n 1 || true)"
    fi

    NPM_BIN="$(run_as_app_user 'command -v npm' 2>/dev/null | tail -n 1 || true)"
    NPX_BIN="$(run_as_app_user 'command -v npx' 2>/dev/null | tail -n 1 || true)"

    [[ -x "${NODE_BIN}" ]] || fail "Node.js was not found for ${APP_USER}."
    [[ -x "${NPM_BIN}" ]] || fail "npm was not found for ${APP_USER}."

    NODE_VERSION="$(run_as_app_user 'node --version' | tail -n 1)"
    version_ge "${NODE_VERSION#v}" "${NODE_MIN_VERSION}" ||
        fail "Node ${NODE_VERSION} is too old - the frontend build needs Node ${NODE_MIN_VERSION}+ (as ${APP_USER}: nvm install ${NODE_MAJOR_VERSION} && nvm alias default ${NODE_MAJOR_VERSION})."

    success "Node ${NODE_VERSION}; npm $(run_as_app_user 'npm --version' | tail -n 1)"
}

# ============================================================
# HOSTS FILE
# ============================================================
ensure_managed_hosts_block() {
    info "Configuring local domains"

    local hosts_file="/etc/hosts"
    local begin_marker="# BEGIN MS VIDEO STUDIO - MANAGED"
    local end_marker="# END MS VIDEO STUDIO - MANAGED"
    local domains="${APP_DOMAIN} ${APP_WWW_DOMAIN}"
    local temporary_file

    backup_file "${hosts_file}" >/dev/null
    temporary_file="$(mktemp)"

    # Drop the old managed block and any stray entries for these domains that
    # were added outside it.
    MSVIDEO_DOMAINS="${domains}" awk -v begin="${begin_marker}" -v end="${end_marker}" '
        BEGIN { n = split(ENVIRON["MSVIDEO_DOMAINS"], d, " "); for (i = 1; i <= n; i++) wanted[d[i]] = 1 }
        $0 == begin { skip = 1; next }
        $0 == end   { skip = 0; next }
        skip        { next }
        $1 !~ /^#/ { for (i = 2; i <= NF; i++) if ($i in wanted) next }
        { print }
    ' "${hosts_file}" > "${temporary_file}"

    {
        sed -e :a -e '/^\n*$/{$d;N;ba' -e '}' "${temporary_file}"
        printf '\n%s\n' "${begin_marker}"
        printf '127.0.0.1 %s\n' "${domains}"
        printf '%s\n' "${end_marker}"
    } > "${hosts_file}"

    rm -f "${temporary_file}"

    for domain in ${domains}; do
        success "${domain} -> 127.0.0.1"
    done
}

# ============================================================
# NGINX
# ============================================================
write_nginx_configuration() {
    info "Writing Nginx configuration"

    mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled

    NGINX_PREVIOUS_BACKUP="$(backup_file "${NGINX_SITE_AVAILABLE}" || true)"

    cat > "${NGINX_SITE_AVAILABLE}" <<NGINX
# Generated by linux-setup-script.sh (MS Video Studio) - re-run that script to regenerate.

server {
    listen 80;
    listen [::]:80;
    server_name ${APP_DOMAIN} ${APP_WWW_DOMAIN};

    root ${PROJECT_PUBLIC};
    index index.php index.html;

    client_max_body_size ${UPLOAD_LIMIT_MB}m;

    access_log /var/log/nginx/videostudio-access.log;
    error_log  /var/log/nginx/videostudio-error.log;

    location / {
        try_files \$uri \$uri/ /index.php?\$query_string;
    }

    location ~ \.php\$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:${PHP_FPM_SOCKET};
        fastcgi_param SCRIPT_FILENAME \$document_root\$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_read_timeout 600s;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }
}
NGINX

    ln -sfn "${NGINX_SITE_AVAILABLE}" "${NGINX_SITE_ENABLED}"

    if ! nginx -t; then
        warn "Nginx validation failed."

        rm -f "${NGINX_SITE_ENABLED}"

        if [[ -n "${NGINX_PREVIOUS_BACKUP:-}" && -e "${NGINX_PREVIOUS_BACKUP}" ]]; then
            cp -a "${NGINX_PREVIOUS_BACKUP}" "${NGINX_SITE_AVAILABLE}"
            ln -sfn "${NGINX_SITE_AVAILABLE}" "${NGINX_SITE_ENABLED}"
            warn "Previous Nginx configuration restored."
        fi

        fail "Nginx configuration is invalid. Check the output above."
    fi

    systemctl enable nginx
    if systemctl is-active --quiet nginx; then
        systemctl reload nginx || systemctl restart nginx
    else
        port_is_listening 80 &&
            fail "Port 80 is already used by another process (Apache?). Stop it and re-run: sudo ss -ltnp 'sport = :80'"
        systemctl start nginx
    fi

    success "Nginx configuration validated and loaded"
}

# ============================================================
# MYSQL
# ============================================================
start_mysql() {
    info "Starting MySQL"

    if port_is_listening "${MYSQL_PORT}"; then
        success "MySQL is already running on port ${MYSQL_PORT}."
        return
    fi

    local service
    for service in mysql mariadb mysqld; do
        if systemctl list-unit-files --type=service 2>/dev/null | grep -q "^${service}\.service"; then
            systemctl enable --now "${service}"
            break
        fi
    done

    local waited=0
    until port_is_listening "${MYSQL_PORT}"; do
        sleep 1
        waited=$((waited + 1))
        [[ ${waited} -lt 30 ]] ||
            fail "MySQL is not running on port ${MYSQL_PORT}. Install/start it: sudo apt install mariadb-server"
    done

    success "MySQL is running on port ${MYSQL_PORT}."
}

mysql_login_works() {
    MYSQL_PWD="$1" mysql -h 127.0.0.1 -P "${MYSQL_PORT}" -u "${MYSQL_USER}" -N -B -e "SELECT 1" >/dev/null 2>&1
}

mysql_query() {
    local query="$1"

    MYSQL_PWD="${DB_WORKING_PASSWORD}" mysql -h 127.0.0.1 -P "${MYSQL_PORT}" -u "${MYSQL_USER}" -N -B -e "${query}" ||
        fail "MySQL query failed: ${query}"
}

# ============================================================
# LARAVEL
# ============================================================
configure_laravel_permissions() {
    info "Configuring Laravel writable directories"

    local path
    for path in \
        "${PROJECT_ROOT}/storage/app/private" "${PROJECT_ROOT}/storage/app/public" \
        "${PROJECT_ROOT}/storage/framework/cache/data" "${PROJECT_ROOT}/storage/framework/sessions" \
        "${PROJECT_ROOT}/storage/framework/views" "${PROJECT_ROOT}/storage/logs" "${PROJECT_ROOT}/bootstrap/cache"
    do
        mkdir -p "${path}"
    done

    for path in "${PROJECT_ROOT}/storage" "${PROJECT_ROOT}/bootstrap/cache"; do
        chown -R "${APP_USER}:www-data" "${path}"
        find "${path}" -type d -exec chmod 0775 {} +
        find "${path}" -type f -exec chmod 0664 {} +
        success "Laravel permissions configured: ${path}"
    done
}

composer_install() {
    if [[ "${RUN_COMPOSER_INSTALL}" != "true" ]]; then
        return
    fi

    if [[ "${RESYNC}" != "true" && -f "${PROJECT_ROOT}/vendor/autoload.php" ]]; then
        success "Composer dependencies already exist."
        return
    fi

    info "Running composer install"
    in_project "composer install --no-interaction" || fail "composer install failed"
    success "Composer dependencies installed."
}

prepare_laravel() {
    info "Preparing Laravel"

    if [[ ! -f "${PROJECT_ENV}" ]]; then
        install -o "${APP_USER}" -g "${APP_GROUP}" -m 0640 "${PROJECT_ROOT}/.env.example" "${PROJECT_ENV}"
        success "Created .env from .env.example"
    fi
    set_dotenv_value "${PROJECT_ENV}" "APP_URL" "http://${APP_DOMAIN}"

    configure_laravel_permissions
    composer_install

    if [[ -z "$(get_dotenv_value "${PROJECT_ENV}" APP_KEY)" ]]; then
        run_artisan "key:generate --force"
        success "APP_KEY generated."
    fi

    # Admin login created by the migrations. A short password stops the migration halfway.
    local admin_email admin_password
    admin_email="$(get_dotenv_value "${PROJECT_ENV}" ADMIN_EMAIL)"
    admin_password="$(get_dotenv_value "${PROJECT_ENV}" ADMIN_PASSWORD)"
    if [[ -z "${admin_email}" || -z "${admin_password}" ]]; then
        warn "ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env - no admin login is created. Set them and run --reset-database, or register on the login page."
    elif [[ ${#admin_password} -lt 7 ]]; then
        fail "ADMIN_PASSWORD in .env must be at least 7 characters (the admin migration would fail). Fix it and re-run."
    else
        success "Admin login: ${admin_email}"
    fi

    # Database credentials: find the root password that actually works and save it in .env
    local db_name db_password candidate seen=() already s
    db_name="$(get_dotenv_value "${PROJECT_ENV}" DB_DATABASE)"
    db_password="$(get_dotenv_value "${PROJECT_ENV}" DB_PASSWORD)"
    if [[ -z "${db_name}" ]]; then
        db_name="${DEFAULT_DB_NAME}"
        set_dotenv_value "${PROJECT_ENV}" "DB_DATABASE" "${db_name}"
    fi

    DB_WORKING_PASSWORD=""
    local found="false"
    for candidate in "${db_password}" "${MYSQL_FALLBACK_PASSWORDS[@]}"; do
        already="false"
        for s in "${seen[@]+"${seen[@]}"}"; do [[ "${s}" == "${candidate}" ]] && already="true"; done
        [[ "${already}" == "true" ]] && continue
        seen+=("${candidate}")

        if mysql_login_works "${candidate}"; then
            DB_WORKING_PASSWORD="${candidate}"
            found="true"
            break
        fi
    done

    if [[ "${found}" != "true" ]]; then
        fail "Could not log in to MySQL as '${MYSQL_USER}' over 127.0.0.1:${MYSQL_PORT}. Put the correct password in .env (DB_PASSWORD) and re-run.
(On Ubuntu, root often uses auth_socket - give it a password: sudo mysql -e \"ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'yourpass';\")"
    fi

    set_dotenv_value "${PROJECT_ENV}" "DB_CONNECTION" "mysql"
    set_dotenv_value "${PROJECT_ENV}" "DB_HOST" "127.0.0.1"
    set_dotenv_value "${PROJECT_ENV}" "DB_PORT" "${MYSQL_PORT}"
    set_dotenv_value "${PROJECT_ENV}" "DB_USERNAME" "${MYSQL_USER}"
    if [[ "${DB_WORKING_PASSWORD}" != "${db_password}" ]]; then
        set_dotenv_value "${PROJECT_ENV}" "DB_PASSWORD" "${DB_WORKING_PASSWORD}"
        success "DB_PASSWORD in .env updated to the working MySQL password."
    fi

    if [[ "${RESET_DATABASE}" == "true" ]]; then
        info "RESET DATABASE requested"
        printf '\033[1;31mThis permanently deletes ALL data in database %s (users, projects, assets, exports).\033[0m\n' "'${db_name}'"
        local confirmation=""
        read -r -p "Type the database name '${db_name}' to confirm (anything else cancels): " confirmation < /dev/tty || true
        [[ "${confirmation}" == "${db_name}" ]] || fail "Database reset cancelled - nothing was changed."

        mysql_query "DROP DATABASE IF EXISTS \`${db_name}\`;" >/dev/null
        success "Database '${db_name}' dropped."
    fi

    mysql_query "CREATE DATABASE IF NOT EXISTS \`${db_name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" >/dev/null
    success "Database '${db_name}' is available."
    DB_NAME="${db_name}"

    # Non-destructive: `migrate` only runs migrations not yet recorded in the migrations table.
    info "Applying migrations (non-destructive)"
    run_artisan "config:clear" >/dev/null
    run_artisan "migrate --force" || fail "php artisan migrate failed"
    run_artisan "optimize:clear" >/dev/null || fail "php artisan optimize:clear failed"
    success "Database schema is up to date and Laravel caches are cleared."

    if [[ -z "$(get_dotenv_value "${PROJECT_ENV}" MAIL_HOST)" || -z "$(get_dotenv_value "${PROJECT_ENV}" MAIL_PASSWORD)" ]]; then
        warn "MAIL_HOST / MAIL_PASSWORD are empty in .env - registration verification codes cannot be emailed."
    fi

    RENDER_MODE="$(get_dotenv_value "${PROJECT_ENV}" STUDIO_RENDER_MODE)"
    RENDER_MODE="${RENDER_MODE:-server}"
    RENDER_MODE="${RENDER_MODE,,}"
    success "Render mode: ${RENDER_MODE}"
}

# ============================================================
# NODE DEPENDENCIES + FRONTEND BUILD
# ============================================================
prepare_frontend() {
    local lock_file="${PROJECT_ROOT}/package-lock.json"
    local node_dir="${PROJECT_ROOT}/node_modules"
    local marker="${node_dir}/.msvideo-lock-hash"
    local lock_hash="" known_hash=""

    [[ -f "${lock_file}" ]] && lock_hash="$(sha256sum "${lock_file}" | awk '{print $1}')"
    [[ -f "${marker}" ]] && known_hash="$(tr -d '[:space:]' < "${marker}")"

    if [[ ! -d "${node_dir}" ]] || [[ "${RESYNC}" == "true" && -n "${known_hash}" && "${known_hash}" != "${lock_hash}" ]]; then
        info "Installing Node dependencies (npm ci)"
        in_project "npm ci --no-audit --no-fund" || fail "npm ci failed"
        success "Node dependencies installed."
    else
        success "Node dependencies up to date."
    fi
    run_as_app_user "printf '%s\n' $(printf '%q' "${lock_hash}") > $(printf '%q' "${marker}")"

    # A public/hot file left by an old "npm run dev" makes Laravel load assets from a
    # dev server that is no longer running (blank page).
    if [[ -f "${PROJECT_PUBLIC}/hot" ]] && ! port_is_listening 5173; then
        rm -f "${PROJECT_PUBLIC}/hot"
        success "Removed stale public/hot (Vite dev server is not running)."
    fi

    if [[ "${BUILD_FRONTEND}" == "true" ]]; then
        info "Building the frontend (npm run build)"
        in_project "npm run build" || fail "npm run build failed"
        success "Frontend built into public/build."
    fi
}

# ============================================================
# SERVER RENDERING (Chromium + FFmpeg + queue worker)
# ============================================================
configure_server_rendering() {
    local unit="/etc/systemd/system/${QUEUE_SERVICE}.service"

    if [[ "${RENDER_MODE}" != "server" && "${RENDER_MODE}" != "both" ]]; then
        if systemctl list-unit-files --type=service 2>/dev/null | grep -q "^${QUEUE_SERVICE}\.service"; then
            systemctl disable --now "${QUEUE_SERVICE}.service" >/dev/null 2>&1 || true
            success "Browser render mode - queue worker service stopped and disabled."
        else
            success "Browser render mode - no queue worker, Chromium or FFmpeg needed."
        fi
        return
    fi

    info "Preparing server rendering (STUDIO_RENDER_MODE=${RENDER_MODE})"

    if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
        apt_install ffmpeg
    fi
    success "ffmpeg and ffprobe found."

    in_project "npx playwright install chromium" || fail "Playwright Chromium install failed"
    # System libraries Chromium needs (root).
    (cd "${PROJECT_ROOT}" && PATH="$(dirname "${NODE_BIN}"):${PATH}" "${NPX_BIN}" playwright install-deps chromium) ||
        warn "playwright install-deps failed - Chromium may miss system libraries."
    success "Playwright Chromium installed."

    cat > "${unit}" <<UNIT
# Generated by linux-setup-script.sh (MS Video Studio) - re-run that script to regenerate.
[Unit]
Description=MS Video Studio queue worker (server video export)
After=network.target mysql.service mariadb.service

[Service]
User=${APP_USER}
Group=${APP_GROUP}
WorkingDirectory=${PROJECT_ROOT}
Environment=PATH=$(dirname "${NODE_BIN}"):/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
ExecStart=$(command -v php) ${PROJECT_ROOT}/artisan queue:work --timeout=600 --tries=1
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT

    systemctl daemon-reload
    systemctl enable "${QUEUE_SERVICE}.service" >/dev/null 2>&1
    if [[ "${RESYNC}" == "true" ]] || systemctl is-active --quiet "${QUEUE_SERVICE}.service"; then
        systemctl restart "${QUEUE_SERVICE}.service"
    else
        systemctl start "${QUEUE_SERVICE}.service"
    fi

    if systemctl is-active --quiet "${QUEUE_SERVICE}.service"; then
        success "Queue worker service is running: ${QUEUE_SERVICE}"
    else
        systemctl status "${QUEUE_SERVICE}.service" --no-pager || true
        fail "Queue worker service did not start."
    fi
}

# ============================================================
# SUMMARY
# ============================================================
print_summary() {
    local code mode="setup"
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://${APP_DOMAIN}/" 2>/dev/null || true)"
    if [[ "${code}" == "200" ]]; then success "http://${APP_DOMAIN}/ responds (200)."
    else warn "http://${APP_DOMAIN}/ returned '${code}' - check /var/log/nginx/videostudio-error.log and storage/logs/laravel.log"; fi

    if [[ "${RESYNC}" == "true" && "${RESET_DATABASE}" == "true" ]]; then mode="resync + database reset"
    elif [[ "${RESET_DATABASE}" == "true" ]]; then mode="database reset"
    elif [[ "${RESYNC}" == "true" ]]; then mode="resync"; fi

    printf '\n\033[1;32m============================================================\033[0m\n'
    printf '\033[1;32mMS Video Studio Linux %s completed.\033[0m\n' "${mode}"
    printf '\033[1;32m============================================================\033[0m\n'
    printf 'App      : http://%s/\n' "${APP_DOMAIN}"
    printf 'App WWW  : http://%s/\n' "${APP_WWW_DOMAIN}"
    printf 'Database : %s\n' "${DB_NAME}"
    printf 'Render   : %s\n' "${RENDER_MODE}"
    printf '\nAfter pulling new code:\n  sudo %s --resync\n' "$0"
    printf '\nFrontend hot reload while coding (optional, as %s):  npm run dev\n' "${APP_USER}"
    printf '  (stop it with Ctrl+C; run "npm run build" or --resync afterwards)\n'
    if [[ "${RENDER_MODE}" == "server" || "${RENDER_MODE}" == "both" ]]; then
        printf '\nQueue worker:\n'
        printf '  sudo systemctl status %s\n' "${QUEUE_SERVICE}"
        printf '  sudo journalctl -u %s -f\n' "${QUEUE_SERVICE}"
    fi
    printf '\nLogs:\n'
    printf '  sudo nginx -t\n'
    printf '  sudo tail -f /var/log/nginx/videostudio-error.log\n'
    printf '  tail -f %s/storage/logs/laravel.log\n\n' "${PROJECT_ROOT}"
}

# ============================================================
# MAIN
# ============================================================
main() {
    require_root "$@"

    info "Validating project paths"

    require_directory "${PROJECT_ROOT}" "Project"
    require_file "${PROJECT_ROOT}/artisan" "Laravel artisan"
    require_file "${PROJECT_ROOT}/package.json" "package.json"
    require_file "${PROJECT_ROOT}/.env.example" ".env.example"
    require_file "${PROJECT_PUBLIC}/index.php" "Laravel public/index.php"

    MYSQL_PORT="$(get_dotenv_value "${PROJECT_ENV}" DB_PORT)"
    [[ -n "${MYSQL_PORT}" ]] || MYSQL_PORT="3306"

    success "All required paths are available."

    resolve_application_user

    # Prerequisites
    ensure_php_cli
    ensure_php_extensions
    ensure_php_fpm
    ensure_composer
    ensure_nginx_installed
    resolve_node_tools

    # Domains + web server
    ensure_managed_hosts_block
    write_nginx_configuration

    # Laravel + database
    start_mysql
    prepare_laravel

    # Frontend + rendering
    prepare_frontend
    configure_server_rendering

    print_summary
}

main "$@"
