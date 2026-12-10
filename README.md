# MS Video Studio

A non-AI, programmable social advertisement editor. Laravel 13 + React 19.3.1 + a shared deterministic Canvas 2D engine, Chromium and FFmpeg. This is an **initial engineering vertical slice**, not a complete production implementation of the blueprint.

## Requirements

- PHP 8.3+ (8.4 recommended), Composer 2; standard Laravel PHP extensions including PDO SQLite or PDO MySQL, mbstring, fileinfo, openssl, XML and cURL.
- Node.js 22.12+ (24 LTS recommended), npm, FFmpeg and FFprobe on PATH; Chromium dependencies. On Linux, Playwright may need `npx playwright install --with-deps chromium`.
- For local development use SQLite and loopback HTTP. For a public environment use HTTPS, persistent private storage, restricted worker execution, and review the security checklist in the blueprint. Browser crypto UUID generation requires a secure context or localhost.

## Local setup

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
# SQLite (skip if using MySQL)
touch database/database.sqlite
php artisan migrate
npx playwright install chromium
npm run build
php artisan serve --host=127.0.0.1 --port=8000
```

In a second terminal, from the same directory:

```bash
php artisan queue:work --timeout=600 --tries=1
```

Open http://127.0.0.1:8000, register, create a project or select a starter template, upload an image, add text, adjust the inspector, save and request export. The export screen polls status. To develop with hot reload, run `npm run dev` in a third terminal instead of building each time.

For MySQL, create a database and set `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` in `.env` before migration. Keep `.env` and media private. Do not enable `APP_DEBUG` in production. Set PHP upload and POST size limits above the application limit (50 MiB). No default admin password or bundled private credentials.

## Tests

```bash
npm test
npm run build
vendor/bin/phpunit
npm run test:render -- /tmp/ms-studio-smoke.mp4
ffprobe -v error -show_streams /tmp/ms-studio-smoke.mp4
```

The GitHub Actions workflow runs dependency installation, unit tests, Vite build and PHP feature tests on push. Dependency lock files are not present because dependency downloads were blocked in the authoring environment; generate and review them on the first connected installation before production deployment. The optional render smoke test exercises the Canvas engine and FFmpeg, not Laravel's queue or media server.

## Architecture

- `resources/js/main.jsx`: React dashboard, authentication and editor.
- `resources/js/engine.mjs`: frame-indexed transforms, easing, basic motion and effects, image/video composition; shared with renderer.
- `resources/js/templates.mjs`: four canvas formats, five editable starter template manifests.
- `app/Http/Controllers/StudioController.php`: session authentication, owner-scoped projects/assets/exports, optimistic revision checks, validation.
- `app/Jobs/RenderVideo.php`: queue job, snapshot and private media manifest, progress, failure handling.
- `renderer/render.mjs`: loopback media server, Chromium frame rendering, FFmpeg H.264 and optional mixed audio.
- `database/migrations`: initial persistence model.
- `docs/TECHNICAL_BLUEPRINT.md`: full original product specification.
- `docs/IMPLEMENTATION_STATUS.md`: exact scope, verification and remaining release gates.

No AI service, model, credentials or API calls are included. All output is based on user-entered content, assets and programmatic animation.
