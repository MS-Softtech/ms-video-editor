# Account management and activation

## What changed
New registrations require a six-digit email verification code. Accounts are created and activated automatically only after a successful verification. No manual administrator approval is required. Email/password login remains available; existing users remain active and their projects are unchanged. Their previously unverified email is not represented as verified. Google signup creates an active user with a verified email. Returning users authenticate by the Google subject identifier. Existing password users sign in normally, then explicitly connect Google using their same verified email; an email match alone never links accounts. Google is optional and hidden until credentials are configured.

Administrators can search and paginate accounts, activate/deactivate regular members, and independently enable Templates, JSON Studio, AI Studio, adding/uploading media, and video export. Existing projects and media are not deleted. Core project editing remains enabled for active members. New accounts get all permissions except AI Studio, which is off until an administrator enables it; global configuration (AI_ENABLED, rendering mode, registration availability) still applies. Admin accounts are protected from remote deactivation and permission changes. The new API authorization checks apply to authenticated requests even if a user bypasses hidden UI controls. Browser-only operations require authorization before normal app usage, but a locally downloaded composition, already downloaded files or a modified client cannot be remotely revoked. In-flight requests may finish; queued renders are cancelled and render completion checks permissions. A deactivation changes the account's session version and remember token; reactivation requires signing in again.

## Deployment

Run migrations (backup your database first), rebuild frontend, and clear config:

```bash
git pull origin main
composer install --no-dev --optimize-autoloader
php artisan migrate --force
npm ci
npm run build
php artisan optimize:clear
php artisan config:cache
```

Use an interactive terminal with a privileged server account to create/reset an administrator when needed:

```bash
php artisan studio:admin admin@yourdomain.com
```

Enter a strong password at the hidden prompts. The command preserves existing account/project data, makes the account active/admin, resets its password, disconnects Google and invalidates previous sessions. On fresh installations the earlier admin migration can also use ADMIN_EMAIL/ADMIN_PASSWORD set before migrations; default credentials are now blank. Existing example-password administrators must be reset, because editing .env does not change an existing password. Do not commit real credentials.

## Email OTP (Razorhost / any SMTP service)

Configure SMTP with your provider's actual host, authenticated mailbox, TLS settings and sender address. Example only:
```dotenv
REGISTRATION_ENABLED=true
MAIL_MAILER=smtp
MAIL_HOST=mail.yourdomain.com
MAIL_PORT=587
MAIL_SCHEME=smtp
MAIL_USERNAME=studio@yourdomain.com
MAIL_PASSWORD="your-mailbox-password"
MAIL_FROM_ADDRESS=studio@yourdomain.com
MAIL_FROM_NAME="MS Video Studio"
SESSION_DRIVER=file
CACHE_STORE=file
```
For implicit TLS on port 465 use MAIL_SCHEME=smtps if your SMTP provider requires it. Verify SPF/DKIM/DMARC, TLS and outbound SMTP connectivity with the hosting provider. Do not use log/array mail drivers in production: the app refuses them for OTP delivery. A mail error does not create an account. Codes expire after ten minutes, allow five wrong attempts, resend after 60 seconds, and email sending is capped at five attempts per address per hour; route throttling also applies. Server-side sessions and atomic cache locks are required. Registration is session-bound; keep the verification page in the original browser. No password or OTP is logged by the application; CI uses a test-only log mail transport.

## Google sign-in

In Google Cloud Console / Google Auth Platform create a Web application OAuth client, configure the consent screen and permitted test users if needed. Register the exact redirect URI:
```text
https://studio.yourdomain.com/auth/google/callback
```
For local Laravel development register:
```text
http://127.0.0.1:8000/auth/google/callback
```
Use the matching redirect URI and credentials:
```dotenv
APP_URL=https://studio.yourdomain.com
GOOGLE_LOGIN_ENABLED=true
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_CLIENT_SECRET
GOOGLE_REDIRECT_URI=https://studio.yourdomain.com/auth/google/callback
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
```
Use HTTPS in production; do not set secure cookies for plain HTTP localhost. Google OAuth uses authorization code, server-side state and S256 PKCE, a fixed Google token endpoint and authenticated userinfo endpoint; only verified emails are accepted. No access/refresh tokens or provider credentials are stored in the user record. Existing password users connect Google from their signed-in workspace. Set GOOGLE_LOGIN_ENABLED=false to hide and disable Google routes. Setting REGISTRATION_ENABLED=false blocks both new email and new Google registrations, while existing login remains available.

## Verification and limitations
Automated feature tests cover OTP validity, wrong codes, expiry, resend, failed mail, admin authorization, module access, session revocation, Google state/verified email/returning login/linking using HTTP fakes. Browser tests exercise OTP registration through the test mail transport, editor, admin changes and hidden features. The previous website test's missing Mockery dependency was removed using a simple in-process test double. Actual SMTP delivery, actual Google consent/callback and shared-hosting configuration must be tested with your own settings. No new external package is required.
