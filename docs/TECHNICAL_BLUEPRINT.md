# Premium Social Advertisement Studio

## Product Requirements, UX Specification, Technical Architecture & Development Blueprint

| Document control | Value |
|---|---|
| Version | 1.0 — development baseline |
| Date | 10 December 2026 |
| Working product name | MotionAd Studio (placeholder; not trademark-checked) |
| Product | Browser-based, template-driven premium social advertisement creator |
| Target release | V1: manual editing, procedural animation, reusable templates, MP4 export |
| Architecture | TypeScript animation engine + React editor + Laravel API + Node rendering worker + FFmpeg |
| Status | Proposed implementation specification; not an implemented or benchmarked product |
| AI scope | Excluded entirely from V1; no AI SDK, API, credentials, generation, prompts or AI-related screens |

> **Core principle:** An advertisement is a versioned, editable composition of assets, tracks, clips, keyframes, effects and audio. The same deterministic rendering engine evaluates the composition at any frame for both interactive preview and final video export. The project JSON is the source of truth; the browser DOM, editor canvas, output video and database caches are not.

## Contents

1. [Product vision and scope](#1-product-vision-and-scope)
2. [Users and workflows](#2-users-and-workflows)
3. [Release scope and requirements](#3-release-scope-and-requirements)
4. [Technology decisions](#4-technology-decisions)
5. [System architecture](#5-system-architecture)
6. [Repository and development setup](#6-repository-and-development-setup)
7. [UX design and screen inventory](#7-ux-design-and-screen-inventory)
8. [Editor interaction specification](#8-editor-interaction-specification)
9. [Composition and timeline data model](#9-composition-and-timeline-data-model)
10. [Animation and rendering engine](#10-animation-and-rendering-engine)
11. [Effect, transition and text animation catalog](#11-effect-transition-and-text-animation-catalog)
12. [Premium template and brand system](#12-premium-template-and-brand-system)
13. [Media ingestion and asset management](#13-media-ingestion-and-asset-management)
14. [Audio, synchronization and mixing](#14-audio-synchronization-and-mixing)
15. [Export and rendering pipeline](#15-export-and-rendering-pipeline)
16. [Database design](#16-database-design)
17. [API contracts and background jobs](#17-api-contracts-and-background-jobs)
18. [Security, privacy and commercial licensing](#18-security-privacy-and-commercial-licensing)
19. [Performance, reliability and scalability](#19-performance-reliability-and-scalability)
20. [Testing and acceptance criteria](#20-testing-and-acceptance-criteria)
21. [Deployment, operations and cost controls](#21-deployment-operations-and-cost-controls)
22. [Implementation roadmap and backlog](#22-implementation-roadmap-and-backlog)
23. [Developer handoff, decisions and release gates](#23-developer-handoff-decisions-and-release-gates)
24. [Official technical references](#24-official-technical-references)

---

## 1. Product vision and scope

### 1.1 Problem and opportunity

Small businesses, agencies and independent creators repeatedly produce short promotional videos with similar visual structures. Conventional editors offer extensive control but require manual work for each campaign. MotionAd Studio will combine a simplified timeline editor with professionally authored motion templates and predictable, programmable rendering. Users supply their own product photography, videos, logos, copy, pricing and audio. They can replace template content, edit timing and visual properties and export finished social advertisements without writing code.

### 1.2 Target use cases

- Jewellery, perfume, cosmetics and other luxury product reveals.
- Food and restaurant promotions, new menu launches and offers.
- Apparel, footwear and ecommerce campaigns.
- Technology product and feature launches.
- Real estate property showcases.
- Local business promotions, event announcements and service advertisements.
- Agencies reusing a consistent brand design for several products and formats.

### 1.3 Product differentiators

- Frame-accurate, reusable, data-driven animation rather than manually recreating effects.
- Premium motion language: controlled timing, typography, masks, lighting simulation, visual hierarchy, brand consistency and clean transitions.
- Editable templates, not flattened prerecorded videos; media, text, colors, timing and effect strength remain editable.
- Shared composition semantics across preview and export.
- No external generative service required; local development and self-hosting are possible.
- Output is a conventional downloadable media file, not just a web animation.

### 1.4 Design assumptions (confirm before launch)

| Decision | Proposed default |
|---|---|
| Audience | Small businesses and agency creators; desktop-first |
| Initial business model | Private beta / self-hosted application; paid subscriptions not implemented in V1 |
| Editing language | English UI; user text may include supported Unicode scripts, including Tamil |
| Project ownership | Workspace isolation from day one; one owner plus one-user workflow initially |
| Output | MP4 H.264/AAC, SDR, 30 fps, 1080-class presets; 720-class draft exports |
| Default project | 15 seconds, 1080 × 1920 portrait, 30 fps |
| Maximum V1 project | 60 seconds, 12 visual tracks + 4 audio tracks, 100 clips, 50 assets per project |
| Initial formats | 9:16, 1:1, 4:5, 16:9; explicit output size presets |
| Preview | Local browser playback; lower resolution permitted; exported video is authoritative |
| Commercial deployment | Private object storage and server-side renderer; provider-neutral interfaces |
| Advanced work | 4K, 60 fps, 3D, HDR, collaboration, public publishing, billing deferred |

These are proposed engineering/product constraints, not measured capacities or guaranteed social-platform upload rules. Make operational limits configurable with safe hard caps. Adjust after the rendering and usability spikes.

### 1.5 Explicitly out of scope for V1

AI generation or assistance, automatic voice generation, image generation, automatic background removal, cloud stock-media integration, real-time collaboration, mobile timeline editing, automatic publishing to social accounts, advanced rotoscoping, 3D model editor, HDR mastering, pro color-management tools, arbitrary user-authored scripts/plugins, native mobile applications, subscriptions/payment gateway, marketplace and public share links. Avoid stub screens for unimplemented features. Do not claim feature parity with Premiere Pro, After Effects or CapCut.

---

## 2. Users and workflows

### 2.1 Personas and permissions

| Persona | Needs | V1 permissions |
|---|---|---|
| Business owner / creator | Create an ad quickly using own media | Manage owned workspace, brands, assets, projects, exports |
| Agency designer | Reuse templates, maintain brand consistency | Same creator workflow in V1; membership model supports future editors |
| Platform administrator | Monitor failed jobs, manage built-in templates | Separate admin role; metadata access only by default; audited operations |

A workspace is the tenant boundary. No cross-workspace asset, project, export or brand access. Workspace membership changes and invitations are deferred; API roles may reserve `editor` and `viewer`, but do not expose unimplemented role workflows.

### 2.2 Primary journey: create from template

1. Sign in → dashboard → browse templates.
2. Select template → preview animation, dimensions and required slots → Use template.
3. Enter project title and selected aspect ratio → create project with a cloned composition and pinned template version.
4. Upload product images/logo/video/music or select from workspace assets → fill template slots.
5. Enter headline, description, offer, price and CTA. Apply a saved brand kit or customize values.
6. Preview full timeline → adjust layouts, timing, effects, text and audio.
7. Run export preflight → resolve errors and optionally acknowledge safe-zone warnings.
8. Start export → background queue renders immutable saved version → progress and cancellation supported.
9. Watch completed MP4, download, duplicate project for other product/format.

### 2.3 Alternate journeys

- **Blank project:** create → select format and duration → add scenes/tracks/assets/text → animate → export.
- **Brand campaign:** create brand kit → choose template → apply kit → save as a personal template → duplicate for next campaign.
- **Variant:** duplicate project → select target ratio → recompute anchored layout → review cropping/overflow → export variant independently.
- **Recovery:** return after network failure → restore local unsaved draft when appropriate → compare with saved revision → resolve conflict.
- **Failed export:** inspect friendly reason → correct project or retry transient failure → retain prior successful exports.

---

## 3. Release scope and requirements

Priority: **P0** essential for first usable vertical slice, **P1** required for full V1 public beta, **P2** subsequent release. All P0/P1 items need acceptance evidence before their corresponding release gates.

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Registration/login/logout/password reset; workspace creation | P0 |
| FR-02 | Project CRUD, rename, duplicate, soft delete, restore | P0/P1 restore |
| FR-03 | Media upload, validation, thumbnails, proxy processing and reuse | P0 |
| FR-04 | Template browser, preview, slot replacement, five initial templates | P0 one / P1 five |
| FR-05 | Canvas selection, position, resize, rotation, crop, alignment and layers | P0/P1 |
| FR-06 | Timeline play/pause/scrub, move, trim, split, duplicate, snapping | P0/P1 |
| FR-07 | Text styles, shapes, logo, image and video elements | P0/P1 video |
| FR-08 | Frame-evaluated transforms, keyframes and easing | P0 |
| FR-09 | Twenty transitions, twenty text animation presets, ten effects | P1 |
| FR-10 | Audio import, waveform, trimming, gain, fade and mute | P1 |
| FR-11 | Brand kit, theme tokens and editable template slot constraints | P1 |
| FR-12 | Autosave, revision history, undo/redo, local draft recovery | P0/P1 history |
| FR-13 | Aspect ratio variants, safe-zone overlays, 720/1080 export presets | P0 portrait / P1 all |
| FR-14 | Server MP4 export, progress, cancel, retry, download and export history | P0/P1 |
| FR-15 | Personal templates: save, duplicate, rename, archive | P1 |
| FR-16 | Admin job inspection, publish built-in template versions, quotas and audit | P1 |
| FR-17 | Project data export/import through validated portable manifest | P2 |
| FR-18 | Advanced 3D, shader effects, WebCodecs client export, 4K/60 | P2 |

Nonfunctional requirements and quantitative targets are in sections 19–20. Scope is not approved until stakeholders review this table.

---

## 4. Technology decisions

### 4.1 Recommended stack

| Area | Baseline technology | Reason / responsibility |
|---|---|---|
| Language | TypeScript (strict mode), modern JavaScript, PHP 8.4 | Typed document/engine contracts; PHP API |
| Web framework | React 19.x + Vite (compatible stable version) | Component-based editor, fast local iteration |
| UI | CSS variables, CSS modules, accessible Radix primitives where needed, Lucide icons | Consistent responsive UI; no component framework required in renderer |
| Routing | React Router | Dashboard/editor/admin routes |
| State | Zustand + Immer or explicit patch commands; TanStack Query for server data | Separate document state, transient editor state, cached API responses |
| Validation | JSON Schema Draft 2020-12 + Ajv in JS; compatible PHP validator (e.g. Opis JSON Schema) | Shared versioned schema at client, API and render boundary |
| Canvas | Native Canvas 2D for scene rendering; DOM overlay for editor controls | Single drawing path with no library-specific persisted state |
| Motion | Pure frame-based interpolation functions and easing catalog | Random access and reproducible exports |
| Timeline | React virtualized rows + pointer events; custom time ruler | Precise clip interactions; avoid heavy unneeded editor SDK |
| Audio | Web Audio API / HTML media preview; FFmpeg final mixing | Browser interaction and controlled final encoding |
| Backend | Laravel 13.x, PHP 8.4, Composer 2 | REST API, validation, authorization, persistence and orchestration |
| Authentication | Laravel Sanctum first-party SPA session cookies | CSRF-protected same-origin sessions |
| Database | MySQL 8.4 LTS, InnoDB, utf8mb4 | Workspace, assets, versions, exports; JSON snapshots |
| Cache/queue | Redis-compatible managed service or Redis/Valkey after license/compatibility review | Laravel queues, locks, progress cache, rate limiting |
| Worker | Node.js 24 LTS + TypeScript + Playwright Chromium | Run shared canvas bundle in isolated headless browser |
| Media processing | FFmpeg + ffprobe, pinned supported build | Proxies, image/video metadata, PCM/AAC audio, H.264 MP4 |
| Object storage | S3-compatible private storage; local MinIO-compatible dev service or filesystem adapter | Original assets, derivatives, export artifacts |
| Upload | Signed PUT for bounded files; multipart/resume later | Direct browser upload without routing large bytes through PHP |
| Testing | Vitest, React Testing Library, Playwright, PHPUnit/Pest, FFmpeg/ffprobe assertions | Unit, UI, API, integration, media regression |
| Local/infra | Docker Compose, Nginx, Linux containers, GitHub Actions | Reproducible setup and deployment |
| Monitoring | Structured logs, OpenTelemetry-compatible traces, metrics; Sentry optional | Render duration, queues, errors and auditability |

**Compatibility:** Laravel 13 requires PHP 8.3 or newer; PHP 8.4 is the proposed baseline. Do not build the new product on an old PHP 8.0/8.1 XAMPP installation. Existing XAMPP projects may remain unchanged; use Docker or a separate PHP runtime. Pin exact patch versions and image digests during repository bootstrap, including the matching Playwright package/browser build. This document intentionally does not claim a verified full dependency lockfile.

### 4.2 Why not rely on a single video SDK?

| Candidate | Decision |
|---|---|
| CSS animations | Use for UI, not as the video clock; DOM time and browser scheduling can diverge |
| GSAP | Optional preset-authoring experiment only; explicit seek and reset needed; review license for editor use. Core engine uses pure functions |
| Fabric.js / Konva | Useful for editor interaction; not needed for initial shared renderer. Do not introduce a second composition source of truth |
| Remotion | Capable alternative renderer; evaluate if development speed warrants it. Commercial automated-editor licensing and pricing need approval. Not required in baseline |
| WebCodecs | Optional later client export and precise decode; codec support, muxer, memory and device constraints require proof |
| FFmpeg.wasm | Not default for long videos; client memory/CPU limits. Native server FFmpeg is baseline |
| Three.js / WebGL | Later shader and true 3D product effects; V1 is 2D with procedural lighting/parallax |
| MediaRecorder | Useful for quick prototype recording, not canonical frame-accurate MP4 export |

No React component, PHP service or animation SDK may independently reinterpret timeline timing. Introduce an adapter only if it passes the same frame fixtures.

---

## 5. System architecture

### 5.1 Container-level design

```mermaid
flowchart TD
    U[Creator browser] --> GW[Nginx / HTTPS same-origin gateway]
    GW --> WEB[React editor and shared engine]
    GW --> API[Laravel API and auth]
    API --> DB[(MySQL)]
    API --> REDIS[(Redis queue/cache)]
    API --> OBJ[(Private object storage)]
    U -->|Signed upload / read| OBJ
    REDIS --> LQ[Laravel queue supervisor]
    LQ -->|Authenticated internal HTTP, idempotent submit| W[Node render and media worker]
    W --> CH[Isolated Chromium + shared engine]
    W --> FF[Native FFmpeg / ffprobe]
    W --> OBJ
    W -->|Signed progress and completion callbacks| API
    U -->|Poll export status| API
```

Use one public origin (`https://studio.example.com`) for editor and `/api/v1`; signed object URLs may use separate approved storage origin with restrictive CORS. Worker endpoints are internal-only, unavailable to the public. Laravel owns authoritative job state; Node owns execution and local attempt state. Redis is not the primary record of project or export status.

### 5.2 Component responsibilities

| Component | Responsibilities | Must not do |
|---|---|---|
| Editor shell | Navigation, panels, user interactions, save status | Encode final video or use DOM as project data |
| Document store | Commands, validation, dirty state, undo/redo, immutable snapshots | Persist decoded bitmaps or DOM refs |
| Motion engine | Frame evaluation, draw order, transitions, effect registry, text layout | Fetch arbitrary URLs, call APIs, use wall-clock time or store editor selection |
| Asset resolver | Map asset IDs to loaded bitmap/media/font resources; cleanup | Change document structure |
| Preview controller | Clock, scrub, render scheduling, audio/video synchronization | Claim exact export parity for unvalidated proxy decode |
| Laravel API | Auth, workspace policies, CRUD, quotas, snapshots, signed URLs, job lifecycle | Render every frame in PHP or trust client asset metadata |
| Laravel queue | Dispatch durable tasks; retry idempotently; reconcile stalled jobs | Block on long rendering HTTP response |
| Node worker | Fetch snapshot/assets, normalize input, render, encode, upload, report | Modify project JSON or accept arbitrary code |
| Object storage | Durable bytes and checksums, lifecycle policies | Publicly expose originals or project outputs |

### 5.3 Export sequence

```mermaid
sequenceDiagram
    participant E as Editor
    participant A as Laravel API
    participant D as DB/Outbox
    participant Q as Dispatcher
    participant W as Render Worker
    participant S as Object Storage
    E->>A: Save revision with If-Match
    A->>D: Commit immutable version + head
    E->>A: POST export(versionId,preset,idempotencyKey)
    A->>D: Validate and reserve quota; insert job + outbox
    A-->>E: 202 jobId, queued
    Q->>W: Submit job manifest (idempotent)
    W-->>Q: 202 accepted attempt
    W->>S: Download immutable inputs
    W->>W: Normalize, evaluate frames, mix audio, encode, verify
    W->>A: Progress/heartbeat callbacks
    E->>A: Poll job status
    W->>S: Upload temporary verified output
    W->>A: Completion callback (attempt ID, checksum, metadata)
    A->>D: Atomically mark success and settle quota
    E->>A: Request authorized short-lived download URL
    A-->>E: Signed URL
```

### 5.4 Architectural boundaries for later expansion

Future automation can generate or modify the same validated composition and command contracts; no implementation, service, placeholder UI or dependencies are necessary now. Keep provider adapters for storage, job transport, renderer, decoder, encoder and font loading. Version the canonical document, effects and templates independently. No microservice split beyond Laravel and media worker until justified.

---

## 6. Repository and development setup

### 6.1 Monorepo layout

```text
motionad-studio/
├── apps/
│   ├── web/                       # React + Vite
│   │   └── src/
│   │       ├── app/               # router, providers, error boundaries
│   │       ├── features/
│   │       │   ├── auth/
│   │       │   ├── dashboard/
│   │       │   ├── projects/
│   │       │   ├── editor/
│   │       │   │   ├── canvas/    # viewport, hit tests, handles
│   │       │   │   ├── timeline/  # ruler, tracks, clips, playhead
│   │       │   │   ├── inspector/ # property and keyframe controls
│   │       │   │   ├── commands/  # undoable document operations
│   │       │   │   ├── playback/
│   │       │   │   └── persistence/
│   │       │   ├── assets/
│   │       │   ├── templates/
│   │       │   ├── brand-kits/
│   │       │   └── exports/
│   │       ├── components/
│   │       └── lib/               # typed API, auth, query config
│   ├── api/                       # Laravel
│   │   ├── app/Http/Controllers/Api/V1/
│   │   ├── app/Http/Requests/
│   │   ├── app/Http/Resources/
│   │   ├── app/Models/
│   │   ├── app/Policies/
│   │   ├── app/Services/
│   │   ├── app/Repositories/      # complex persistence only
│   │   ├── app/Jobs/
│   │   ├── app/Enums/
│   │   ├── database/migrations/
│   │   ├── database/seeders/
│   │   ├── routes/
│   │   └── tests/
│   └── worker/
│       └── src/
│           ├── transport/         # internal submit/cancel/callbacks
│           ├── jobs/              # bounded attempt executor
│           ├── ingest/            # probe, sanitize, proxy, waveform
│           ├── render/            # Chromium harness, frame pipeline
│           ├── encode/            # FFmpeg arguments, audio graph
│           ├── storage/
│           └── telemetry/
├── packages/
│   ├── composition-schema/        # JSON Schema, TS types, validators, fixtures
│   ├── motion-engine/              # shared, framework-independent pure modules
│   │   └── src/{evaluate,math,layout,draw,media,text,effects,transitions}/
│   ├── template-library/           # manifests and licensed assets
│   ├── render-harness/             # minimal Chromium page using motion-engine
│   └── ui/                         # shared UI tokens/components
├── infra/{compose,nginx,docker,scripts}/
├── docs/{adr,api,ux,runbooks,licenses}/
├── tests/{e2e,fixtures,golden-frames,media}/
├── .github/workflows/
├── package.json                    # npm workspaces
├── package-lock.json
├── compose.yaml
├── .env.example
└── README.md
```

Laravel flow: Controller → FormRequest/Policy → domain service → repository or Eloquent → Resource. Use transactions for invariants. Avoid generic CRUD repositories that merely wrap Eloquent. Use domain enums for state transitions and dependency injection for storage/job adapters.

### 6.2 Bootstrap procedure (commands to execute during development)

Install Git, Docker with Compose, Node 24 LTS, PHP 8.4 and Composer 2 (host PHP optional if running all commands in containers). Install a supported FFmpeg build and Chromium dependencies in worker image. Verify `node -v`, `php -v`, `composer --version`, `docker compose version`, `ffmpeg -version`, `ffprobe -version`.

```bash
mkdir motionad-studio && cd motionad-studio
git init
npm init -y
mkdir -p apps packages infra docs tests
npm create vite@latest apps/web -- --template react-ts
composer create-project laravel/laravel apps/api '^13.0'
cd apps/api
php artisan install:api
composer require opis/json-schema
cd ../..
mkdir -p apps/worker/src packages/composition-schema/src packages/motion-engine/src packages/render-harness/src packages/template-library/src
```

Next, define root `private: true`, `workspaces: ["apps/web", "apps/worker", "packages/*"]`, create package manifests for workspace modules and set consistent TypeScript configs. Install editor dependencies `zustand`, `immer`, `@tanstack/react-query`, `react-router-dom`, `lucide-react`, `ajv`, `ajv-formats`; worker `playwright`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` if needed; test dependencies `vitest`, `@testing-library/react`, `@playwright/test`, `eslint`, `prettier`, `typescript`. Prefer exact resolved lockfile and `npm ci` for CI. Add Laravel S3 adapter `league/flysystem-aws-s3-v3` if using S3. Use PHP Redis extension or compatible client. Verify package license and peer versions before merging.

Create Dockerfiles and Compose service definitions before invoking the following target commands (these are intended repository interfaces, not existing executable scripts):

```bash
cp .env.example .env
docker compose up -d mysql redis storage api web worker gateway queue
# API container must have writable storage and generated key in local env.
docker compose exec api php artisan key:generate
docker compose exec api php artisan migrate --seed
# Separate queue container runs php artisan queue:work with configured timeout.
npm run lint
npm run typecheck
npm run test
npm run test:e2e
```

### 6.3 Local environment contract

| Variable | Example / meaning |
|---|---|
| APP_ENV / APP_DEBUG | local / true locally only |
| APP_URL | http://localhost:8080 (gateway) |
| APP_KEY | Generated per environment; never commit |
| DB_HOST / DB_PORT / DB_DATABASE | mysql / 3306 / motionad |
| DB_USERNAME / DB_PASSWORD | Dedicated application account, secret |
| REDIS_HOST / QUEUE_CONNECTION | redis / redis |
| SESSION_DRIVER / SESSION_DOMAIN | redis / unset for host-only local cookie |
| SANCTUM_STATEFUL_DOMAINS | localhost:8080 for local configuration |
| FILESYSTEM_DISK | s3 (or local adapter in tests) |
| AWS_BUCKET / AWS_REGION / AWS_ENDPOINT | Private configured bucket, region, internal endpoint |
| STORAGE_PUBLIC_ENDPOINT | Browser-reachable signed URL endpoint; sign for actual host, do not rewrite signed URLs |
| WORKER_INTERNAL_URL | http://worker:8090 |
| WORKER_HMAC_SECRET | Secret shared with worker (rotatable) |
| RENDER_CONCURRENCY | 1 initially per worker |
| RENDER_TIMEOUT_SECONDS | 1800 proposed hard limit per attempt |
| RENDER_MAX_TEMP_BYTES | 10 GiB proposed; enforce actual free-space checks |
| VITE_API_BASE_URL | /api/v1 (public non-secret config) |
| MEDIA_MAX_IMAGE_BYTES | 20971520 (20 MiB) |
| MEDIA_MAX_VIDEO_BYTES | 209715200 (200 MiB) |
| MEDIA_MAX_AUDIO_BYTES | 52428800 (50 MiB) |

Gateway serves React assets, forwards `/api`, `/sanctum/csrf-cookie` and auth routes to Laravel, supports upload CORS/range reads and uses production HTTPS. Only expose gateway publicly; local ports may be published for debugging. Secrets must not appear in `VITE_*`. Implement a storage bucket initialization script and healthchecks; wait for ready DB/Redis/storage before migrations. Start with Linux x86_64 renderer in CI; Apple Silicon/Windows development via Docker/WSL2 may differ in speed and rasterization. Validate before claiming cross-platform frame parity.

---
## 7. UX design and screen inventory

### 7.1 Design system

Use a professional desktop editing workspace, not a generic CRUD dashboard. The creative output is the focal point. Default dark editor; dashboard may support a light theme later. UI colors must never silently change the exported creative.

| Token | Proposed value |
|---|---|
| Background / panel / raised | `#101218` / `#181B23` / `#222631` |
| Border / primary text / secondary text | `#303542` / `#F2F4F8` / `#A9B1C0` |
| Primary action | `#8D80FF` with contrast-tested foreground |
| Success / warning / error | `#37C78A` / `#F4B85A` / `#F36D78` |
| Font | Inter or equivalent licensed UI font, fallback system sans-serif |
| Spacing | 4, 8, 12, 16, 24, 32 px |
| Corner radius | 6 px controls, 10 px panels, 12 px dialogs |
| Editor typography | 12–14 px control labels; 14–16 px primary content; 20–28 px dashboard headings |
| Motion | 120–200 ms interface transitions, reduced-motion support; independent of video motion |

Provide visible focus outlines, tooltips with shortcuts, keyboard-operable controls, descriptive labels, contrast WCAG 2.2 AA target, progress announcements and errors that do not rely on color alone. No empty placeholder icons as controls. Dialogs trap focus and return focus to opener. The canvas needs a keyboard-accessible layer list/inspector as an equivalent editing path.

### 7.2 Navigation and page inventory

| ID / route | Screen | Required content and actions | Empty/error/edge states |
|---|---|---|---|
| S01 `/` | Landing | Value proposition, examples using licensed demo assets, sign in, create account | Static fallback; no fake pricing or unsupported feature claims |
| S02 `/login` | Login | Email, password, show password, remember, reset link | Invalid credentials, throttle, expired session |
| S03 `/register` | Registration | Name, email, password, consent, workspace name | Duplicate email, field validation, email verification |
| S04 `/forgot-password`, `/reset-password`, `/verify-email` | Account recovery | Send link, reset, resend verification | Expired link, invalid token, generic email response |
| S05 `/app` | Dashboard | New project, recent projects, template categories, latest exports, usage | First-run walkthrough, no projects, service error |
| S06 `/app/projects` | Projects | Grid/list, search, filter ratio/status, sort, open, rename, duplicate, archive | Empty/filter no results, pagination, permission failure |
| S07 `/app/projects/trash` | Trash | Restore, permanent delete confirmation, retention info | Empty trash, referenced assets retained |
| S08 `/app/templates` | Template gallery | Category, ratio, duration filters, animated preview thumbnails, personal/built-in tabs | Missing preview, unavailable version, no result |
| S09 `/app/templates/:id` | Template details | Playback, required slots, palette, sample duration, Use template | Version archived; missing preview fallback |
| S10 `/app/projects/new` | Create project | Blank/template, name, format, duration, optional brand kit | Unsupported ratio/duration, storage/quota exceeded |
| S11 `/app/projects/:id/edit` | Full editor | All panels described below, keyboard shortcuts, preflight and export | Loading, missing assets, conflict, offline, no selection, renderer error |
| S12 `/app/assets` | Asset library | Upload, grid/list, filters, metadata, preview, replace via new asset, archive | Upload rejected, progress, processing, in-use delete blocked |
| S13 `/app/brand-kits` | Brand kit list | Create, select, duplicate, delete | First kit CTA, dependency warning |
| S14 `/app/brand-kits/:id` | Brand kit editor | Logos, palettes, heading/body fonts, CTA style, preview | Missing font/logo, invalid color, duplicate token |
| S15 `/app/exports` | Export history | Project, version, format, duration, status, progress, retry/cancel/download/delete | Failed, expired, queued, cancelled, no outputs |
| S16 `/app/exports/:id` | Export detail | Video player, job phase, metadata, error summary, download | Deleted/expired output, signed URL refresh, failed verification |
| S17 `/app/settings` | Account/workspace | Profile, password, workspace title, quotas, privacy/delete requests | Validation, current password failure, usage unavailable |
| S18 `/app/help` | Help | Shortcuts, supported formats, limits, troubleshooting, contact route | Static fallback |
| S19 `/admin/jobs` | Admin jobs | Queue and attempts, filters, sanitized errors, requeue/cancel with audit | Unauthorized, stale heartbeat, no jobs |
| S20 `/admin/templates` | Template management | Draft manifests from controlled registry, preview, validate, publish/retire | Invalid slots, missing rights, version conflict |
| S21 `/admin/workspaces` | Admin workspace usage | Quota/status, audited suspension and adjustment, no raw media by default | Unauthorized, last-owner safeguard |
| S22 global | Error routes | 403, 404, 500, session expired, unsupported browser | Safe return to dashboard, preserve local draft when appropriate |

The admin template screen manages validated JSON manifests and versions, not a general-purpose arbitrary-code editor. Admin roles must be granted through a controlled operational process, not self-registration.

### 7.3 Editor desktop wireframe

```text
┌────────────────────────────────────────────────────────────────────────────────────┐
│ Logo / Back   Project title ▼   Saved ✓   Undo Redo   Format ▼   Preview   EXPORT  │
├───────────┬──────────────────┬────────────────────────────────┬────────────────────┤
│ Media     │ Library / preset │        PREVIEW VIEWPORT         │ INSPECTOR          │
│ Templates │ search/filter    │       ┌──────────────┐          │ Transform          │
│ Text      │                  │       │ Brand / logo │          │ X Y W H rotation   │
│ Shapes    │ Thumbnails       │       │              │          │ Opacity / blend    │
│ Audio     │ + Upload         │       │ Product image│          │ Typography / crop  │
│ Motion    │                  │       │              │          │ Animation/keyframe │
│ Effects   │ Drag or Add      │       │ Headline CTA │          │ Effects / audio    │
│ Brand     │                  │       └──────────────┘          │ Layer controls     │
│ Layers    │                  │    Fit ▾  50%  Safe area ▾     │                    │
├───────────┴──────────────────┴────────────────────────────────┴────────────────────┤
│ ◀  ▶/Ⅱ  ▶│ 00:05:12 / 00:15:00   Split  Snap  Add track  Zoom − ━━━ +          │
│ Track headers             0s         5s          10s          15s                  │
│ V3  Text     👁 🔒       [Headline──────][Offer──────────][CTA───]                │
│ V2  Product  👁 🔒       [Image / video─────────────────────────]                │
│ V1  BG       👁 🔒       [Background────────────────────────────]               │
│ A1  Music    ♪  🔒       [~ waveform ~~~~~~~~~~~~~~~~~~~~~~~~~~~]               │
│                                        │ playhead                                 │
└────────────────────────────────────────────────────────────────────────────────────┘
```

Desktop reference 1440 × 900 CSS px. Top bar 56 px; tool rail 64–76 px; library 260–300 px; inspector 300–340 px; timeline 220–360 px resizable; viewport takes remaining space. Min editor editing width 1024 px: collapse library, inspector as drawer, avoid overlap. On mobile show dashboard, asset library, project preview and export management; clearly indicate full editing needs desktop. Do not expose unusable tiny controls. Persist UI layout preferences locally, not inside composition JSON.

### 7.4 Editor panels and dialogs

| Surface | Controls and behavior |
|---|---|
| Project header | Back, editable title, save status, undo/redo, project ratio, preview full-screen, export |
| Media tab | Workspace/project tabs, upload drop zone, processing indicators, type filter, search, add at playhead, replace selected slot, preview asset |
| Template tab | Browse previews, select a template only through confirm-replace or add predefined scene; prevent accidental overwrite |
| Text tab | Heading, subheading, body, price, CTA, logo text; presets as editable text layers |
| Shapes tab | Rectangle, rounded rectangle, ellipse, line; solid/gradient fill; stroke; optional shadow |
| Audio tab | Upload track, preview, duration, waveform, add, volume/mute/fade; only owned/cleared assets |
| Motion tab | Entrance, emphasis, exit; preset preview, duration, easing, apply/reset |
| Effects tab | Preview compatible effects, enable/disable, intensity, order, reset; show render-cost warning if relevant |
| Brand tab | Apply kit with field-level preview; choose overwrite existing tokens or only bound slots |
| Layers tab | Hierarchy/track list, visibility, lock, reorder, rename, delete, selection; no unsupported groups in V1 |
| Inspector | Contextual tabs: Transform, Style/Text, Crop/Media, Motion/Keyframes, Effects, Audio; numeric controls and reset |
| Timeline | Play, pause, start/end, step frame, ruler, zoom, snap, split, trim, move, track add/delete/reorder, duplicate; selected clip properties |
| Project settings | Ratio, canvas background, duration, FPS shown read-only after creation; shorten with explicit trim confirmation |
| Slot replacement dialog | Original preview, replacement, contain/cover/crop options, validate required slots and media type |
| Export dialog | Preset, estimated size range (only if calculable), preflight errors/warnings, output filename, submit |
| Job progress panel | Phase, percent, elapsed time, cancel, return to editor; no fabricated ETA |
| Save conflict dialog | Local/server revision comparison, reload server, duplicate local as new project, retry when appropriate |
| Delete confirmation | Name and scope, undo/restore information; explicit confirmation for irreversible actions |
| Keyboard help | Searchable list, platform modifiers, focus/typing behavior |

### 7.5 Key properties per element

| Element | Inspector fields |
|---|---|
| Image/logo | Asset, x/y, width/height, anchor, scale, rotation, opacity, fit, crop rectangle, border radius, stroke, shadow, mask, filters |
| Video | Same transform/fit fields, source in/out, mute, volume, preview proxy status; source speed fixed at 1× in V1 |
| Text | Content, font family/weight, size, color, line height, alignment, wrapping, max lines, letter spacing where supported, stroke/shadow, text animation |
| Shape | Type, size, fill/gradient stops, stroke width/color, radius, transform, opacity |
| Audio | Source trim, duration, gain dB, mute, fade-in/out, waveform |
| Transition | Type, start/end, duration, ease, direction, preview, remove |
| Effect | Registry name, scope, ordered parameters, strength, enable/disable |

Unsupported fields must be hidden or disabled with explanation. Enforce range constraints in UI and authoritative validator.

---

## 8. Editor interaction specification

### 8.1 Selection and transforms

- Single click selects topmost visible, unlocked clip at current frame. Shift-click toggles multi-selection for move/delete only initially; no arbitrary grouping.
- Empty canvas click deselects. Clicking a timeline clip selects it and seeks to start only if current playhead is outside its interval.
- Pointer hit testing: inverse-transform pointer into local geometry; check bounds and clipping. Alpha-accurate image hit tests deferred.
- Drag to move, corner handle to resize, rotate handle to rotate. Shift constrains aspect or angle; Alt/Option can scale about center where implemented. Provide numeric alternatives.
- Editor DOM overlay handles, grid, guides and safe zones never enter render output. Use same evaluated matrices as the draw engine.
- Lock prevents editing, not rendering. Hide suppresses rendering and preview audio for relevant track. Track ordering is authoritative; top visible track renders last.
- Snap to canvas center/edges, guides, other clip bounds and timeline boundaries; configurable 6 CSS px interaction threshold converted to logical coordinates/frames. Allow temporary snap override.

### 8.2 Timeline behavior

- Frame index is integer, zero-based. Display `HH:MM:SS:FF` or `MM:SS:FF` for short projects. Playback uses FPS, not milliseconds rounded separately for every clip.
- Clip interval is `[startFrame, startFrame + durationFrames)`; no zero-length clips. Playhead may show end marker at total frames but renders final valid frame when paused at end.
- Each track is single-lane: no overlap except a validated explicit linked transition on a visual track. Audio overlaps require separate tracks; no V1 audio crossfade on a single lane.
- Trim modifies source in/out for video/audio at 1×, constrained by normalized asset length. Still/text clips may extend within project. Split preserves total duration, source offset and visual continuity using rebased curves. Delete or split inside linked transitions requires removal of affected transition with confirmation.
- Linked transition endpoints must be same-track adjacent clips with explicit overlap; adding a transition shifts the right clip earlier by transition duration (and following track clips by the same amount when ripple enabled). Require source handles already available via existing overlap, or shorten effective sequence. No implicit duplicate source handles. Reject invalid edits or ask before removing transition.
- Default move/trim is non-ripple; collision blocks the command with visible feedback. Optional track-local ripple is atomic; no global all-track ripple in V1. Do not auto-shift unrelated audio.
- Drag during playback pauses playback. During pointer drag render temporary values; on release commit one undoable command. Escape cancels drag. Delete does not destroy asset bytes.
- Zoom timeline from fit to frame-level; use virtualization and lazy thumbnail strips. Scroll playhead into view optionally. Keep seconds ruler and clip geometry based on same `pixelsPerFrame`.

### 8.3 Keyboard shortcuts

| Action | Shortcut (Windows/Linux; macOS uses Cmd where appropriate) |
|---|---|
| Play/pause | Space |
| Previous/next frame | Left/Right |
| Seek start/end | Home/End |
| Undo/redo | Ctrl+Z / Ctrl+Shift+Z |
| Save now | Ctrl+S |
| Duplicate selected | Ctrl+D |
| Split selected at playhead | S |
| Delete | Delete / Backspace (when timeline/canvas focused) |
| Nudge selected element | Arrows when canvas focused; Shift = 10 logical px |
| Cancel interaction | Escape |
| Shortcut help | ? |

Do not intercept shortcuts in text inputs, contentEditable or modal dialogs except explicitly safe commands. Scope arrow behavior by focused panel and announce selection changes.

### 8.4 State, commands and save model

Separate stores:

- `documentStore`: canonical composition, saved head version, dirty generation, undo/redo patches. All mutations through validated commands (AddClip, MoveClip, TrimClip, SplitClip, SetProperty, SetKeyframe, ApplyPreset, AddTransition, ReplaceAsset, ApplyBrand, ChangeFormat).
- `editorStore`: selection, active tab, playhead, zoom, scroll, guides, snap, dialog, playback status. No dirty project state for playhead change.
- `assetCache`: loaded image bitmaps, media elements, font resources, waveform buffers. Explicit release and LRU; never serialize.
- `serverCache`: project lists, templates, assets, job status, quota. Invalidate after mutation.

Undo/redo: 100 commands proposed, bounded memory; coalesce continuous slider/drag edits into a single transaction. Undo/redo produces a new dirty document; cannot change already exported snapshot. Server history is separate, immutable. Restoring history creates a new head version with original as provenance.

Autosave: debounce 1.5 seconds after committed edit, max wait 5 seconds; only one save in flight; new edits remain dirty until acknowledged. Save sends full validated JSON plus base revision and a mutation id. A successful response advances the head for the exact saved generation, not blindly current state. Flush before export. Retry transient failures with backoff. Save conflict (`412`) stops automatic overwrite, offers reload or duplicate. IndexedDB local draft contains workspace/user/project id, base version, JSON, timestamp; never persist credentials or signed URLs. Clear on explicit logout (warn if dirty), expire after 7 days, show recovery prompt only for matching authenticated owner. No guaranteed offline media access. Warn on navigation if unsaved; do not rely on unload requests.

---

## 9. Composition and timeline data model

### 9.1 Canonical rules

- JSON Schema version `1`, independent engine and preset version pinning. Store UTF-8 JSON; validate maximum nesting, counts, string lengths, finite numbers, allowed properties and cross-references.
- Composition coordinates are logical pixels at `canvas.width/height`; origin top left; x right, y down; degrees clockwise, normalized anchor `[0,1]`. `x/y` denote anchor position. Width/height positive, scale positive except explicit flip flags if later introduced. Rotation allowed ±3600°; opacity 0–1.
- FPS fixed to 30 for V1. `durationFrames` 30–1800; source offsets in frames for video/audio normalized to timeline FPS. Output preset dimensions must have same ratio as canvas and even width/height; render via global scaling, not changing authored positions.
- IDs are immutable UUIDs (example below uses valid UUID-shaped constants). Asset references are workspace-owned immutable asset versions, not temporary URLs or file paths. Version includes exact `engineVersion`, preset IDs and pinned asset derivative revisions in server export manifest. Use SHA-256 of canonical serialized snapshot for reproducibility/cache keys.
- Track order array is bottom to top within visual tracks; audio tracks do not draw. Clip IDs globally unique; transition IDs unique. Track `hidden`/`muted` participate in playback/export; editor-only lock must not influence pixels.
- Static properties have base values; keyframes override an allowed property at a clip-local frame. Presets produce a documented transform/opacity modifier, not undisclosed changes to base keys.
- V1 visual clips: `image`, `video`, `text`, `shape`; audio clips: `audio`. Logo is image with semantic role; price/CTA are text or text+shape slots. Solid backgrounds are canvas background or shape clips.

### 9.2 Example complete minimal composition

A 5-second portrait ad, image and title on separate tracks. The image asset must exist in the owning workspace; an actual fixture will include image bytes and font manifest. Sample shows contract shape, not a standalone executable schema.

```json
{
  "schemaVersion": 1,
  "engineVersion": "1.0.0",
  "canvas": {"width": 1080, "height": 1920, "background": "#101218"},
  "fps": 30,
  "durationFrames": 150,
  "seed": 314159,
  "tracks": [
    {
      "id": "00000000-0000-4000-8000-000000000001",
      "kind": "visual", "name": "Product", "hidden": false, "locked": false,
      "clips": [
        {
          "id": "00000000-0000-4000-8000-000000000002",
          "type": "image", "name": "Hero product",
          "startFrame": 0, "durationFrames": 150,
          "assetId": "00000000-0000-4000-8000-000000000003",
          "transform": {"x": 540, "y": 900, "width": 780, "height": 900, "anchorX": 0.5, "anchorY": 0.5, "scaleX": 1, "scaleY": 1, "rotation": 0, "opacity": 1},
          "style": {"fit": "contain"},
          "keyframes": [
            {"property": "transform.scaleX", "points": [{"frame": 0, "value": 0.9, "easeToNext": "easeOutCubic"}, {"frame": 149, "value": 1.05}]},
            {"property": "transform.scaleY", "points": [{"frame": 0, "value": 0.9, "easeToNext": "easeOutCubic"}, {"frame": 149, "value": 1.05}]}
          ],
          "motions": [], "effects": []
        }
      ]
    },
    {
      "id": "00000000-0000-4000-8000-000000000004",
      "kind": "visual", "name": "Headline", "hidden": false, "locked": false,
      "clips": [
        {
          "id": "00000000-0000-4000-8000-000000000005",
          "type": "text", "name": "Headline", "startFrame": 15, "durationFrames": 135,
          "text": "Beyond Ordinary.",
          "transform": {"x": 540, "y": 1510, "width": 900, "height": 180, "anchorX": 0.5, "anchorY": 0.5, "scaleX": 1, "scaleY": 1, "rotation": 0, "opacity": 1},
          "style": {"fontId": "builtin:inter-regular@1", "fontSize": 72, "fill": "#F5E4C4", "align": "center", "lineHeight": 1.2, "maxLines": 2, "overflow": "warn"},
          "keyframes": [],
          "motions": [{"presetId": "text.fade-up@1", "phase": "enter", "durationFrames": 18, "params": {"distance": 50}}],
          "effects": []
        }
      ]
    }
  ],
  "transitions": [],
  "masterAudio": {"gainDb": 0, "muted": false}
}
```

### 9.3 Type contracts (illustrative TypeScript)

```ts
type UUID = string;
type Frame = number; // integer validated at boundary
type Ease = 'linear' | 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic' | 'hold';
interface Transform {
  x: number; y: number; width: number; height: number;
  anchorX: number; anchorY: number; scaleX: number; scaleY: number;
  rotation: number; opacity: number;
}
interface KeyframeTrack {
  property: string; // registry whitelist; no arbitrary object path evaluation
  points: { frame: Frame; value: number; easeToNext?: Ease }[];
}
interface BaseClip { id: UUID; name: string; startFrame: Frame; durationFrames: Frame; }
interface Motion { presetId: string; phase: 'enter' | 'emphasis' | 'exit'; durationFrames: Frame; params: Record<string, unknown>; }
interface Effect { id: UUID; presetId: string; enabled: boolean; params: Record<string, unknown>; }
interface VisualBase extends BaseClip { transform: Transform; keyframes: KeyframeTrack[]; motions: Motion[]; effects: Effect[]; }
interface ImageClip extends VisualBase { type: 'image'; assetId: UUID; style: ImageStyle; }
interface VideoClip extends VisualBase { type: 'video'; assetId: UUID; sourceInFrame: Frame; style: ImageStyle; gainDb: number; muted: boolean; }
interface TextClip extends VisualBase { type: 'text'; text: string; style: TextStyle; }
interface ShapeClip extends VisualBase { type: 'shape'; style: ShapeStyle; }
interface AudioClip extends BaseClip { type: 'audio'; assetId: UUID; sourceInFrame: Frame; gainDb: number; muted: boolean; fadeInFrames: Frame; fadeOutFrames: Frame; }
type VisualClip = ImageClip | VideoClip | TextClip | ShapeClip;
type Track = {id: UUID; name: string; locked: boolean} & (
  {kind: 'visual'; hidden: boolean; clips: VisualClip[]} |
  {kind: 'audio'; muted: boolean; gainDb: number; clips: AudioClip[]}
);
interface Transition { id: UUID; trackId: UUID; fromClipId: UUID; toClipId: UUID; presetId: string; durationFrames: Frame; params: Record<string, unknown>; }
interface Composition { schemaVersion: 1; engineVersion: string; canvas: {width: number; height: number; background: string}; fps: 30; durationFrames: Frame; seed: number; tracks: Track[]; transitions: Transition[]; masterAudio: {gainDb: number; muted: boolean}; }
```

Define `ImageStyle`, `TextStyle`, `ShapeStyle` as discriminated schema types using section 7.5 fields: allow only `contain|cover|stretch` for fit, normalized crop x/y/width/height inside source, color `#RRGGBB` or `#RRGGBBAA`, typed gradient stops sorted 0–1, text align `left|center|right`, finite line-height 0.8–3, font size 8–500 logical px, max lines 1–20, overflow `warn|shrink|clip`. Shapes `rect|ellipse|line`; max 8 gradient stops, max 5 enabled effects per clip. Define clip `style` defaults centrally and materialize when creating a snapshot. `warn` displays editor warning and blocks export if actual text clipping remains; `shrink` reduces to configured minimum; `clip` deliberate explicit crop. No hidden fallback font at export. Optional template layout bindings live in validated project-version metadata (section 12), not unvalidated arbitrary style properties.

### 9.4 Validation and migrations

JSON Schema structural validation is insufficient by itself. Implement semantic rules in both the API and engine: unique IDs, workspace asset access, media type, ready state for export (pending allowed in draft), supported preset versions, source trim bounds, keyframe order/unique points and valid local time, clip intervals, transition overlap exactness, text/font coverage, dimensions, resource caps, no cyclic dependencies. One shared JSON fixture corpus tests PHP and TS validators. Reject unknown future schema version with readable migration error. Preserve old snapshot bytes; migrate to new schema only by creating a new revision. Pin old renderer bundle/registry or explicitly mark old exports unavailable with migration path; never silently reinterpret a historical template.

---
## 10. Animation and rendering engine

### 10.1 Engine contracts

Keep rendering independent from React, network and application authentication. Core packages expose:

```ts
interface FrameResourceProvider {
  prepare(document: Composition): Promise<void>;
  image(assetId: UUID): CanvasImageSource;
  videoFrame(assetId: UUID, sourceFrame: Frame): Promise<CanvasImageSource>;
  dispose(): void;
}
interface EvaluatedScene { frame: Frame; draws: DrawOperation[]; }
function evaluateFrame(doc: Composition, frame: Frame): EvaluatedScene;
async function renderFrame(ctx: CanvasRenderingContext2D, scene: EvaluatedScene,
  resources: FrameResourceProvider, output: {width: number; height: number}): Promise<void>;
```

`DrawOperation` is a typed render instruction describing resolved transform, clip geometry, source or text, effect stack and transition group; define variants for image, video, text, shape and composited transition. Evaluation is pure and does not decode media. Drawing resolves asynchronous resources before committing the frame. Avoid partial draw visible to user: use an offscreen buffer and swap after all awaited draws complete. Use generation IDs or abort signals to discard stale preview frames when scrubbing. Export must await every frame; never skip a frame on timeout.

### 10.2 Frame evaluation algorithm

1. Validate document once when loading/committing; compile clip intervals, animation property tracks, asset lookup and transition links. Rebuild only affected cache entries after edits.
2. At frame `f`, find visible clips with `startFrame <= f < startFrame + durationFrames`. Compute local frame `l = f - startFrame`; source frame for media is `sourceInFrame + l`.
3. Evaluate numeric keyframes with binary search. Before first point hold first value; after last point hold last value; absent track uses base value. Interpolate between keys using easing defined on outgoing point. Disallow duplicate key times. Use direct interpolation for rotation (not shortest-path unless preset specifies it).
4. Apply clip-local motion presets: entrance first, emphasis second, exit last. Sum translations and rotations, multiply scales and opacity, apply masks as intersections. Clamp opacity to 0–1. Entrance and exit windows cannot overlap; emphasis may overlap if compatible. For an animation of N frames, normalized progress is `i/(N-1)` with N=1 defined as final state. Exit begins at `durationFrames - N`.
5. Resolve transform matrix `T(x,y) · R(rotation) · S(scaleX,scaleY) · T(-anchorX*width,-anchorY*height)`. Crop in source coordinates before destination geometry, then rounded clipping. Use a consistent reference coordinate system for all effect parameters.
6. Draw each visible track bottom-to-top. For active linked transitions, draw each endpoint into isolated transparent full-canvas buffers, combine at transition progress into one track contribution; do not draw endpoints twice. For cross-dissolve use linear weighted premultiplied RGBA blend (test translucent content), not two independently alpha-faded layers over background. Cuts have zero overlap and no transition record.
7. Apply ordered per-layer effects with scratch canvases and explicit blend rules. Shadow is part of style; enforce clipping order; reset canvas filter, alpha, composite mode and transforms through `save/restore` around operations.
8. Draw canvas background opaque; compose tracks using source-over by default. Output color convention SDR; no HDR or wide-gamut rendering promise. Scale by output/logical dimensions, never editor zoom. Add no editor UI.

### 10.3 Interpolation starter code

```ts
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easing = {
  linear: (t: number) => t,
  easeInCubic: (t: number) => t ** 3,
  easeOutCubic: (t: number) => 1 - (1 - t) ** 3,
  easeInOutCubic: (t: number) => t < .5 ? 4*t**3 : 1 - (-2*t+2)**3/2,
  hold: (t: number) => t === 1 ? 1 : 0,
};
function interpolate(a: number, b: number, t: number, ease: keyof typeof easing) {
  return a + (b - a) * easing[ease](clamp01(t));
}
function localProgress(frame: number, start: number, length: number) {
  return length <= 1 ? Number(frame >= start) : clamp01((frame-start)/(length-1));
}
```

Add deterministic seeded noise from hash(project seed, clip ID, preset ID, particle index); never use `Math.random()`, `Date.now()`, CSS animation time, external API response or playback history in frame evaluation. Particle positions derive analytically from seed and local time; no simulation state dependency. Test forward, reverse and random seek. For blur and glow specify a bounded kernel and scale radius relative to output resolution; assess Chrome Canvas implementation support during spike, use a tested software fallback or omit preset until validated.

### 10.4 Text layout and fonts

Use explicit licensed font files and versioned font registry, load via FontFace and await `document.fonts.ready` plus individual font checks before drawing. Define line-break and whitespace handling, newline, wrapping by measured width, horizontal alignment, vertical baseline and max lines. Use `measureText` and cache layout by text/style/font/version. Prefer whole-line native shaping for Tamil, Arabic and other complex scripts; avoid per-character positioning that breaks shaping. Typewriter/letter effects require grapheme segmentation (`Intl.Segmenter`) and script-appropriate fallback to whole-word or mask reveal. Test Tamil, English, emoji and unsupported glyphs. Limit supported fonts/scripts to tested corpus; no silent font replacement. Export preflight reports unsupported glyphs or overflow. Font coverage metadata may require font parser; visual fixtures validate complex shaping. Keep font loading same version in preview and Chromium worker. User font upload deferred; only curated licensed fonts.

### 10.5 Playback implementation

- `requestAnimationFrame` drives visual updates; on play capture start frame and monotonic timestamp. Derive target frame from elapsed time, or AudioContext clock when active audio is master. Drop preview frames to catch up; do not slow the logical clock during CPU overload.
- Pause on hidden tab, stop audio nodes, retain frame; restart explicitly. Browser autoplay restrictions require user gesture to activate audio. Use playback generation token to ignore stale decodes.
- Image resource loads once; decode with `createImageBitmap` where supported. Video preview uses normalized proxy media elements; for playback use synchronized source time, drift threshold initially 2 frames and throttled resync; for scrubbing seek and await `seeked` / decoded frame. Avoid treating approximate browser seeks as final-frame ground truth.
- Preview quality `Auto|Full|Half|Quarter`, default Auto. Scale drawing buffer only, keep logical geometry. Limit simultaneous video elements (proposed 4), prefetch nearby clips, cancel stale requests, evict with LRU and revoke object URLs. Display buffering indicator instead of stale media without notice.
- Worker uses sequential frame provider with normalized exact source frames; no reliance on `requestAnimationFrame` or HTML playback wall clock. Same composition semantics; browser proxy and rasterization variation is documented and regression-tested.

---

## 11. Effect, transition and text animation catalog

All presets have versioned IDs (e.g. `transition.cross-dissolve@1`), deterministic implementation, thumbnail/preview, category, parameter schema/defaults/ranges, eligible clip types, duration bounds, cost class and test fixtures. Default easing cubic-in-out unless stated. Typical duration 12–30 frames (0.4–1.0 seconds), range 2–60 frames and always constrained by clip/transition availability. Preserve endpoint states; no flashes by default. P1 includes exactly the following catalog; cut is an additional non-effect editing operation.

### 11.1 Twenty transitions

| # | ID suffix | Rendering behavior | Key controls |
|---:|---|---|---|
| 01 | cross-dissolve | Weighted outgoing/incoming blend | Duration, ease |
| 02 | dip-black | Fade outgoing to black then reveal incoming | Midpoint, ease |
| 03 | dip-white | Fade through white, restrained luminance | Midpoint, ease |
| 04 | slide-left | Outgoing translates left; incoming enters right | Distance, ease |
| 05 | slide-right | Reverse of slide-left | Distance, ease |
| 06 | slide-up | Vertical upward exchange | Distance, ease |
| 07 | slide-down | Vertical downward exchange | Distance, ease |
| 08 | push-zoom | Outgoing enlarges while incoming scales into place | Scale 1–1.5, ease |
| 09 | zoom-out | Incoming emerges from enlarged crop | Scale 1–1.5, ease |
| 10 | wipe-horizontal | Moving hard/soft rectangular reveal | Direction, feather 0–30 px |
| 11 | wipe-vertical | Vertical rectangular reveal | Direction, feather |
| 12 | wipe-diagonal | Clipped polygon sweeps across canvas | Angle, feather |
| 13 | circle-reveal | Expanding circular mask | Center, feather |
| 14 | iris-close-open | Mask closes to color then opens | Center, color |
| 15 | split-vertical | Two rectangular halves reveal incoming | Direction, ease |
| 16 | split-horizontal | Horizontal halves reveal incoming | Direction, ease |
| 17 | blur-dissolve | Bounded blur around midpoint plus dissolve | Radius 0–24 logical px |
| 18 | whip-pan | Fast directional displacement + bounded blur | Direction, distance |
| 19 | light-sweep | Procedural gradient band across dissolve | Color, angle, intensity |
| 20 | shutter-bars | Staggered strip masks uncover next clip | Bars 2–12, direction |

All transition durations use actual overlap. Validate exactly one active pair per track at a time; forbid three-way overlap. Masks/gradient buffers operate at canvas dimensions. For a dip transition on a transparent overlay, color may cover full canvas track; communicate this in inspector. Accessibility: rapid bright flash/glitch transitions are not included by default.

### 11.2 Twenty text motion presets

| # | ID suffix | Phase | Behavior / controls |
|---:|---|---|---|
| 01 | fade-in | Enter | Alpha 0→1 |
| 02 | fade-up | Enter | Alpha + translate from below; distance |
| 03 | fade-down | Enter | Alpha + translate from above |
| 04 | slide-left-in | Enter | Translate from right with clipping option |
| 05 | slide-right-in | Enter | Translate from left |
| 06 | scale-in | Enter | Scale 0.85→1, alpha |
| 07 | pop-in | Enter | Bounded overshoot scale; amplitude ≤1.15 |
| 08 | rotate-in | Enter | Rotation from ±12° + opacity |
| 09 | mask-up | Enter | Bottom-to-top box reveal |
| 10 | mask-left | Enter | Directional line reveal |
| 11 | typewriter | Enter | Grapheme-safe reveal; word/mask fallback for shaping |
| 12 | word-stagger | Enter | Word stagger; whole-line mask fallback for complex scripts |
| 13 | line-stagger | Enter | Lines reveal sequentially; delay |
| 14 | blur-in | Enter | Bounded blur to sharp + opacity |
| 15 | tracking-reveal | Enter | Tracking settles for tested Latin glyphs; mask fallback otherwise |
| 16 | pulse | Emphasis | Smooth scale 1→1.06→1; bounded repetitions |
| 17 | shimmer | Emphasis | Masked highlight sweeps across glyphs |
| 18 | float | Emphasis | Low-amplitude analytic vertical oscillation |
| 19 | fade-out | Exit | Opacity 1→0 |
| 20 | slide-out | Exit | Translate out + fade, direction parameter |

Preset variants are not free-form scripts. Word/line staggering must end with the original fully shaped layout. Add general image/shape motion presets: `fade`, `pan`, `zoom`, `rotate`, `float`, `bounce`, `parallax` (independent layer distances, not true 3D), `reveal-mask`; they use the same modifier framework and keyframe primitives. Provide editable keyframe controls for transform, opacity and approved effect parameters (initially effect parameters static; add registry-controlled animation only after tests).

### 11.3 Ten cinematic effects

| # | ID suffix | Algorithm | Parameters / bounds |
|---:|---|---|---|
| 01 | soft-glow | Brightness-weighted or tinted blurred layer, composited | Radius 0–24, intensity 0–1 |
| 02 | vignette | Radial gradient darkens edges of selected layer | Strength 0–0.8, radius, center |
| 03 | film-grain | Seeded procedural noise texture | Opacity 0–0.2, size 1–4 px |
| 04 | color-tint | Controlled color overlay, explicit blend | Color, opacity 0–0.5 |
| 05 | monochrome | Luminance-derived grayscale mix | Strength 0–1 |
| 06 | grade-basic | Brightness/contrast/saturation adjustment | Brightness 0.5–1.5, contrast 0.5–1.5, saturation 0–2 |
| 07 | soft-focus | Bounded Gaussian-like blur | Radius 0–24 logical px |
| 08 | light-leak | Animated gradient overlay | Color, angle, opacity ≤0.5 |
| 09 | particles | Seeded analytic particles; no physics history | Count 0–150, size 1–8, speed, color |
| 10 | reflection-sweep | Clipped moving specular gradient over layer | Angle, band width, opacity ≤0.6 |

These are stylized 2D effects, not genuine optical reflections or AI-generated realism. Limit effects to five per visual clip and initially two expensive blur passes per active composition; warnings or validation enforce performance budget. Full-scene effects can be built as explicitly supported transparent shape/overlay layers, not arbitrary post-processing code. Each effect defines identity when strength is zero and ordering tests (grade before glow differs from after). No unlicensed LUT packs.

---

## 12. Premium template and brand system

### 12.1 Five initial production templates

Use actual licensed/owned demonstration media and typography; fictional sample brands, no unauthorized real logos. Build templates on a common 15-second (450-frame) structure. Example scene ranges below are end-exclusive; linked transitions are authored inside boundaries with explicit overlap. Product content must be replaceable without losing motion.

| Template | Creative direction | Timeline (seconds) | Required slots | Motion/effect emphasis |
|---|---|---|---|---|
| Luxury Noir | Black/gold, restrained editorial typography | 0–3 logo/hook; 3–9 hero product; 9–12 benefit; 12–15 CTA | Logo, product image, headline, CTA; optional subtitle/price | Slow zoom, glow, particles, sweep, dissolve |
| Tech Launch | Cool blue/black, precision grid | 0–3 teaser; 3–7 hero; 7–11 two feature cards; 11–15 CTA | Product, logo, 2 feature strings, headline, CTA | Mask reveal, light sweep, parallax, slide |
| Food Crave | Warm rich color, bold readable type | 0–3 hook; 3–8 hero dish; 8–12 offer/price; 12–15 order CTA | Dish image, name, price/offer, logo, CTA | Push zoom, pop-in, gentle particles, fade-up |
| Fashion Drop | Editorial collage, clean contrast | 0–3 title; 3–7 image A; 7–11 image B; 11–15 collection CTA | 2 product photos, brand, collection, CTA | Split, diagonal wipe, line-stagger, monochrome optional |
| Property Showcase | Elegant warm neutral, wide interior imagery | 0–3 location; 3–7 exterior; 7–11 interior; 11–15 enquiry | 2 photos, property name, location, feature, CTA | Ken Burns pan/zoom, blur-dissolve, minimal titles |

Default content hierarchy: brand mark → hook → product hero → benefit/offer → clear action. Maintain adequate CTA reading time (target ≥2.5 s), consistent padding, avoid competing motion and excessive effects. Prefer one hero movement plus one secondary motion per scene. Preview every ratio. No deceptive sample pricing or hard-coded claims. User is responsible for truthful ad content.

### 12.2 Template manifest and slot binding

A published template version is immutable; it includes composition JSON, media/font rights, preview video and thumbnail, supported ratios, minimum engine version, tags, slots and layout metadata. Example manifest excerpt:

```json
{
  "templateKey": "luxury-noir",
  "version": 1,
  "engineVersion": "1.0.0",
  "supportedRatios": ["9:16", "1:1", "4:5", "16:9"],
  "slots": [
    {"key": "hero", "type": "image", "required": true, "clipIds": ["00000000-0000-4000-8000-000000000002"], "fit": "contain"},
    {"key": "headline", "type": "text", "required": true, "clipIds": ["00000000-0000-4000-8000-000000000005"], "maxGraphemes": 60}
  ],
  "layout": {"strategy": "per-ratio-overrides", "requiredReviewOnResize": true}
}
```

Use template-defined allowlisted property bindings, not eval or arbitrary JSON paths. On instantiation allocate new clip/track/transition IDs and remap all references, copy authorized built-in media into workspace asset references, preserve template source version, and persist slot-to-new-ID mapping. Replacement changes assetId/text while preserving transform/animation unless user explicitly resets. Validate missing required slot, grapheme count, asset type and cropping. Built-in sample assets may be placeholders only if explicitly flagged; require replacement before export where appropriate. Save as personal template creates a new immutable version and captures rights-compatible asset references; no public sharing in V1.

### 12.3 Brand kit

Brand fields: name, primary/secondary/accent/background/text colors, light/dark logos, curated heading/body font IDs, optional CTA default text, CTA fill/text colors, optional default website display text. Store versioned snapshot when applied to project. Track binding semantics `brand.primary`, `brand.headingFont`, `brand.logoLight` etc in version metadata. Preview diff; update bound properties atomically in one undo command; literal user overrides remain unchanged unless explicitly selected. Future changes to brand kit do not silently alter saved projects or old exports.

### 12.4 Aspect ratio and safe-zone adaptation

| Ratio | Logical and 1080-class output | Draft output |
|---|---|---|
| 9:16 | 1080 × 1920 | 720 × 1280 |
| 1:1 | 1080 × 1080 | 720 × 720 |
| 4:5 | 1080 × 1350 | 720 × 900 |
| 16:9 | 1920 × 1080 | 1280 × 720 |

For templates author per-ratio position/size/font overrides and optional asset crop defaults. For arbitrary project duplicate, map normalized anchor positions to target canvas; use uniform scale `min(newW/oldW,newH/oldH)` for geometry/font, retain source crop; scale translations and pixel-valued effects/keyframes consistently. Warn about text overflow, product crop and placement; require manual review before variant export. No guarantee of intelligent automatic re-layout. Safe-zone overlay is configurable; initial generic 9:16 guides reserve 10% left/right, 12% top, 20% bottom as conservative design assumptions, not official platform requirements. Platform-specific guides need versioned verified specifications. Guides never render into output.

---

## 13. Media ingestion and asset management

### 13.1 Supported inputs and limits (proposed)

| Media | Input types | Limits | Derivatives |
|---|---|---|---|
| Images/logo | JPEG, PNG, WebP; raster only | 20 MiB, max 6000×6000 and 24 MP decoded | Normalized PNG/JPEG or WebP, thumbnail 320 px, preview max 1920 px |
| Video | MP4/MOV/WebM containers with supported codecs | 200 MiB, 60 s, ≤3840×2160 or portrait equivalent, max 8.3 MP/frame | SDR 30 fps CFR intermediate, 720-class proxy, thumbnail strip, optional audio PCM |
| Audio | MP3, WAV, M4A/AAC | 50 MiB, 180 s, ≤2 channels in V1 | PCM 48 kHz stereo, waveform peaks, preview AAC |
| Fonts | Built-in curated TTF/OTF/WOFF2 | Admin-only curated asset registry | Bundled immutable fonts and license metadata |

Reject SVG, GIF, HEIC, RAW, executables, archives, corrupted media, animated WebP, unsupported codecs, DRM-protected media, HDR input until supported conversion is proven. Do not trust extensions or client MIME. Normalize EXIF orientation, strip unnecessary metadata/location, convert known input profiles to SDR sRGB where supported; reject or warn on ambiguous unsupported color profiles. Preserve PNG alpha; video alpha unsupported initially. Audio-only extraction from video available through clip audio controls, not a separate editable derivative unless user creates an audio clip from supported audio asset.

### 13.2 Upload flow

1. Editor requests upload intent with filename, byte count, claimed MIME/type. API authorizes workspace, validates size/type, reserves quota transactionally, creates `pending_upload` asset and unique private storage key.
2. Return signed PUT URL, required headers and expiry (10 minutes proposed); restrict key and expected metadata. Browser displays actual byte progress using XHR or equivalent and can cancel. Signed URL alone is not sufficient enforcement of size; check object metadata and stream limits before processing.
3. Client calls complete endpoint; server HEAD verifies key, size and checksum when provided; independently compute SHA-256 during bounded processing. Do not treat multipart ETag as SHA-256. Lock asset state, enqueue ingest once.
4. Ingest worker streams into private temp directory with byte caps, uses magic bytes and ffprobe with timeout; check dimensions, stream count, duration, codec, frame rate, channels, decoder limits and malware scanning policy. Run media decoder as low-privileged isolated process with no external network.
5. Generate normalized media, proxies, thumbnails and waveform, verify outputs, upload immutable object keys, update metadata, mark ready. Failure marks rejected or failed with user-safe code and releases reservations appropriately.
6. Editor polls asset state. Pending assets appear in library with progress; only ready assets export. A missing referenced asset shows placeholder in editor and blocks export.

### 13.3 Storage structure and asset retention

```text
workspaces/{workspaceId}/assets/{assetId}/original/{uuid}.{ext}
workspaces/{workspaceId}/assets/{assetId}/derived/v1/normalized.mp4
workspaces/{workspaceId}/assets/{assetId}/derived/v1/proxy.mp4
workspaces/{workspaceId}/assets/{assetId}/derived/v1/thumbnail.webp
workspaces/{workspaceId}/assets/{assetId}/derived/v1/waveform.json
workspaces/{workspaceId}/exports/{exportId}/attempts/{attemptId}/output.mp4
system/templates/{templateKey}/{version}/preview.mp4
system/fonts/{fontKey}/{version}/font.woff2
```

Original display filename is metadata only. Never construct filesystem path from user filename. Asset content immutable; replacement creates new asset ID. Optional same-workspace SHA-256 dedup later; no cross-tenant dedup visibility. Maintain asset reference edges from all retained project/template versions and active jobs; deletion of an in-use asset is blocked or archives from library while retaining bytes. Expired abandoned uploads removed after 24 h; soft-deleted projects restorable 30 days; export retention 30 days default; version history retention 100 versions or 30 days except head, pinned active/success references and required recovery snapshots. Final policy subject to product/privacy approval. Cleanup is two-stage mark/recheck/delete with race protection and audit; never delete active render inputs. Account deletion handles all retained data, backups and applicable retention obligations.

---

## 14. Audio, synchronization and mixing

Audio is a first-class timeline, not a background HTML element. Use 48 kHz stereo as canonical mix rate. At 30 fps, each timeline frame corresponds to exactly 1600 samples per channel. Normalize source audio to 48 kHz with clear start-time mapping relative to normalized video; preserve intentional leading silence and A/V offsets when normalizing. Pad short audio streams with silence as needed. Source frame trim converts to integer samples. No speed changes, beat detection or voice generation in V1.

### 14.1 Editor preview

For music/short audio use decoded AudioBuffer with AudioContext scheduling, or HTMLMediaElement for large proxy media with a shared clock. Set gain by `10^(gainDb/20)`; UI range -60 to +6 dB, mute is separate boolean. Track gain multiplies clip gain and master gain. Audio clips fade with documented linear-amplitude ramps, fade-in/out total ≤ clip duration. Video clip audio uses same normalized source time and gain/mute fields. Hidden video tracks suppress audio. On seek, stop previous buffer sources and schedule remaining clips relative to new playhead; never reuse stopped buffer source. Preview audio can differ slightly from final limiter; show clipping warning where feasible. Generate waveform min/max peak buckets (e.g. 50 per second), not full PCM JSON.

### 14.2 Final audio graph

For every visible/unmuted clip with audio: decode normalized source to PCM 48k stereo → trim by source sample range → reset PTS → apply clip gain, fades → track gain → delay to timeline start in samples → mix with other tracks using non-normalizing sum → master gain → limiter → pad/trim to total project samples. Silent projects receive silent AAC track for consistent social playback. Use FFmpeg filter script constructed only from validated numeric fields and controlled paths; no user-provided filter strings.

Illustrative filter graph for one music clip starting at frame 30, duration 90 frames, source offset 0, -6 dB gain, 15-frame fade each end, 5-second project:

```text
[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,
atrim=start_sample=0:end_sample=144000,asetpts=PTS-STARTPTS,
volume=-6dB,afade=t=in:ss=0:ns=24000,
afade=t=out:ss=120000:ns=24000,adelay=48000S:all=1[music];
[music]apad,atrim=end_sample=240000,asetpts=PTS-STARTPTS[mix]
```

The implementation must generate valid FFmpeg syntax without formatting line breaks inside individual filter tokens. For multiple clips use `amix=inputs=N:normalize=0`, then `alimiter=limit=0.95:level=false:latency=true` after master volume; verify option availability for pinned build and trim/pad exactly. Hard limit clipping; target -14 to -16 LUFS integrated only as optional measured creative guidance, not guaranteed platform normalization or automatic loudness processing in V1. Test silence, impulse onset, trim, fades, overlapping clips, muted master and video/audio sync. AAC encoder delay and container edit lists require decoded-duration and impulse tests, not naive packet timestamp comparisons.

---
## 15. Export and rendering pipeline

### 15.1 Output presets

| Setting | Standard V1 | Draft V1 | Later, not promised |
|---|---|---|---|
| Container | MP4, fast start | MP4, fast start | WebM, alpha, professional formats |
| Video | H.264, yuv420p, SDR Rec.709 signaling and verified conversion | Same | HEVC/AV1 subject to compatibility/licensing |
| Resolution | 1080-class ratio-specific (section 12) | 720-class | 4K |
| Frame rate | 30 CFR | 30 CFR | 24/25/60 FPS |
| Encoding | CRF 19–21, preset fast or medium after benchmark | CRF 24, fast | Hardware acceleration after tests |
| Audio | AAC-LC, 48 kHz stereo, 192 kbps | 128 kbps | Other audio codecs |
| Duration | Exact requested frame count; 1–60 s | Same | Longer projects |

CRF is quality-based; output size varies with motion and complexity. Provide size range only from measured representative samples or user-selected bitrate. Do not describe all outputs as guaranteed accepted by every social platform. Before release, test uploaded outputs against current intended platforms and publish a supported preset matrix. H.264 encoder availability and legal approval are a release gate, not implicit in installing FFmpeg.

### 15.2 Preflight and immutable manifest

Preflight in editor and API: valid document; all required slots filled; no unsupported version, missing asset or font; no invalid trim/overlap; valid ratio/duration; text overflow resolution; allowed output preset; quota and account status. Safe-zone warnings may be acknowledged, missing assets cannot. API repeats validation independent of client. After save acknowledgement, create job referencing specific `projectVersionId`, composition hash, exact engine bundle digest, preset version, font checksums, per-asset normalized derivative key and hash, output dimensions, fps, requested file display name and immutable rights references. Do not include expiring signed URLs in saved project JSON. Grant worker short-lived scoped access at dispatch; refresh under internal authorization if needed.

### 15.3 Worker execution plan

1. Claim attempt with server-issued attempt ID and lease. Create private job directory; verify manifest signature, hashes and resource limits. Check disk, memory and cancellation.
2. Download exact pinned assets and fonts, using checksums and bounded streams. Use private local HTTP server restricted to job routes, no network access for Chromium except controlled loopback. Do not serve user HTML/SVG/scripts. Load trusted render harness bundle once per attempt.
3. For each used video source, decode normalized 30 fps intermediate sequentially using FFmpeg. For MVP materialize only required union of source ranges to per-job JPEG/PNG frames (PNG for lossless fixtures; production choice benchmarked). Store mapping `sourceFrame → path`; use chunk windows when full range exceeds temp budget. Reused asset frames share files within job. Verify exact frame count; do not seek arbitrary timestamps in headless video element for canonical export. Handle missing frame as failure. Normalize VFR/rotation at ingestion; define frame sampling against media timestamp zero and test with numbered frames.
4. Start Chromium with matching pinned Playwright build, software rendering baseline, fixed viewport/scale factor, bundled fonts, no UI or animation clock. Load immutable snapshot, wait for engine/font/image readiness. Do not disable browser sandbox in production; use compatible container profile and least privilege.
5. For frame `0...durationFrames-1`, await `renderFrame(f)`, capture exact canvas buffer as PNG (base64 or controlled element screenshot proven pixel-correct); write ordered frames to FFmpeg stdin as PNG image pipe with backpressure. Simpler initial spike uses numbered PNG files and the reference command below. No browser `MediaRecorder` in canonical path. Reuse canvas/bitmaps, release video frame resources. Never render giant all-frames array in JS memory. Check cancellation between frames, record progress after encoder accepts input. Fail on lost/duplicate frames.
6. Build final audio PCM using graph from section 14, exact sample count; use silence if no active audio. Encode video and mux AAC, using pinned encoding options. Avoid double lossy encoding: either feed video frame stream and ready audio PCM to one encoder, or encode video once and remux with `-c:v copy`.
7. Verify with ffprobe and decode sampling/full validation as configured: exact dimensions, CFR 30, expected video frames, supported codecs, no rotation metadata, expected color tags, audio channels/rate, playable file and duration tolerance; inspect first/mid/last frames. A file existing is not enough to mark success.
8. Upload to unique attempt object key, verify checksum/size, callback completion. API accepts only current active attempt and atomically attaches output. Delete failed/orphaned attempt objects via cleanup. Release job directory, browser, subprocesses, lease and resource reservations in `finally`.

### 15.4 Reference FFmpeg commands (local trusted files)

These are developer examples; production must generate argument arrays using trusted absolute paths, check build-specific options and enforce timeouts. Do not concatenate a shell command from user input.

```bash
# Probe input streams, format and metadata
ffprobe -v error -show_streams -show_format -of json input.mp4

# Example SDR normalized video-only intermediate; input rotation/color and A/V timing
# must be validated separately. Do not relabel HDR as SDR.
ffmpeg -nostdin -v error -i input.mp4 -map 0:v:0 -an \
  -vf 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1' \
  -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p normalized.mp4

# Reference 5-second, 150-frame test; frames named 00000000.png etc.
# This example assumes RGB canvas frames, 1080x1920, and an exact 5s PCM mix.
ffmpeg -nostdin -v error -framerate 30 -start_number 0 -i frames/%08d.png \
  -i mix.wav -map 0:v:0 -map 1:a:0 -frames:v 150 \
  -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
  -c:v libx264 -preset fast -crf 20 \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a aac -ar 48000 -ac 2 -b:a 192k -movflags +faststart output.mp4

# Streaming variant: the worker pipes PNG bytes in strict frame order.
# Use same map, audio, colors and encode arguments as above in production.
ffmpeg -nostdin -v error -f image2pipe -framerate 30 -c:v png -i pipe:0 \
  -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -pix_fmt yuv420p \
  -c:a aac -movflags +faststart output.mp4

# Count decoded video frames for acceptance
ffprobe -v error -select_streams v:0 -count_frames \
  -show_entries stream=width,height,r_frame_rate,avg_frame_rate,nb_read_frames,pix_fmt,codec_name,duration \
  -of json output.mp4
```

Color handling caveat: sample scale filter sets matrix/range conversion and tags output; complete sRGB transfer/primaries handling requires a validated color conversion path and known test patterns. Do not claim exact Rec.709 color accuracy from tags alone. Use compatible licensed encoder build and run reference commands during spike. For production `spawn(binary, args, {shell:false})`, drain stderr and stdin, bound logs, propagate nonzero exit, kill process tree on cancellation/timeouts; restrict protocols/decoders and use local files only.

### 15.5 Job lifecycle and progress

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> preparing
    preparing --> rendering
    rendering --> encoding
    encoding --> uploading
    uploading --> succeeded
    queued --> cancel_requested
    preparing --> cancel_requested
    rendering --> cancel_requested
    encoding --> cancel_requested
    uploading --> cancel_requested
    cancel_requested --> cancelled
    preparing --> failed
    rendering --> failed
    encoding --> failed
    uploading --> failed
    queued --> failed
    failed --> [*]
    cancelled --> [*]
    succeeded --> expired
```

`retry` creates a new export row with `retry_of_id`, same immutable inputs unless user explicitly exports a newer version. Automatic recovery may create additional attempt rows within the same nonterminal job. Before a new attempt, invalidate prior lease and reset phase/progress for that attempt; show attempt number, not silently regress a single attempt's progress. States are guarded by DB transaction and current attempt ID. A cancel vs success race resolves by committed state: if cancellation already accepted, discard late success; if success already committed, cancellation returns conflict. Job heartbeats every 15 s, stale after 90 s proposed. Reconcile before retry; duplicate execution can occur, but exactly one output is committed and quota settled. Maximum two automatic transient retries with exponential backoff; no retry for invalid document, unsupported media, deterministic render failure or explicit cancel.

Progress phases: preparation 0–10%, rendering 10–80%, encoding/verification 80–95%, upload 95–99%, success 100%. Streaming encoding may overlap rendering; labels reflect actual phase and weights are estimates, not ETA. Progress monotonic within attempt. Persist state and throttled progress every ~2 s; heartbeat separate. API polling 2 s while active, back off to 10 s when hidden, stop terminal. SSE/WebSocket later. Worker restart reconciliation consults leases and committed attempt records. Use timeout per frame plus job limit; never rely on queue timeout alone for subprocess cancellation.

---

## 16. Database design

### 16.1 Schema conventions

MySQL 8.4 InnoDB, UTC timestamps (microseconds optional), `utf8mb4`, UUIDs stored consistently as `CHAR(36)` in V1 for simplicity (binary optimization later), `BIGINT UNSIGNED` byte/sample counts, `INT UNSIGNED` frames/dimensions, decimal values for quotas/usage where needed. Laravel migrations use explicit indexes, foreign keys, nullable rules and unique constraints. All tenant-owned tables carry workspace ID or derive it via a constrained parent. For cross-tenant references use composite `(workspace_id,id)` foreign keys wherever feasible plus application policy and transactional validation. Never use cascade delete on durable media history without explicit cleanup orchestration. `status` fields use bounded strings plus enum validation/check constraints where practical. Encrypt sensitive data at rest and keep passwords hashed using Laravel supported algorithms.

### 16.2 Table inventory and key columns

All tables include appropriate `created_at`, `updated_at` except immutable event/version records, which need `created_at` only. `id` means UUID PK unless specified. `FK` indicates foreign key; `UQ` unique; optional fields are marked `?`.

| Table | Key columns | Constraints and purpose |
|---|---|---|
| `users` | id, name, email, password, email_verified_at?, remember_token?, status | UQ email; use Laravel auth; platform admin role separately controlled |
| `workspaces` | id, owner_user_id FK, name, status, storage_limit_bytes, render_limit_frames, deleted_at? | Index owner/status; quota tenant |
| `workspace_members` | workspace_id FK, user_id FK, role | Composite PK; owner membership created transactionally |
| `projects` | id, workspace_id FK, created_by FK, title, head_version_id?, status, thumbnail_key?, deleted_at? | UQ(workspace_id,id); index(workspace_id,deleted_at,updated_at); head FK added after versions |
| `project_versions` | id, workspace_id, project_id FK, revision, schema_version, engine_version, document_json JSON, binding_json JSON?, document_sha256, created_by FK, base_version_id?, template_version_id?, mutation_id?, reason | UQ(project_id,revision), UQ(project_id,mutation_id); index project/date; immutable |
| `assets` | id, workspace_id FK, uploaded_by FK, display_name, type, status, original_key, original_bytes, sha256?, mime?, width?, height?, duration_ms?, normalized_frames?, has_audio?, metadata_json?, rights_json?, error_code?, deleted_at? | Index workspace/type/status/date, workspace/hash; unique original key |
| `asset_derivatives` | id, workspace_id, asset_id FK, kind, generation, storage_key, bytes, sha256, metadata_json, status | UQ(asset_id,kind,generation); unique storage key; immutable ready bytes |
| `project_version_assets` | workspace_id, version_id FK, asset_id FK | Composite PK(version_id,asset_id); reverse asset index; reference tracking |
| `templates` | id, workspace_id? (null system), template_key, name, category, visibility, status, head_version_id?, archived_at? | Unique system key via explicit scope key; workspace personal index; no public personal templates |
| `template_versions` | id, template_id FK, version_no, schema_version, engine_version, manifest_json, composition_json, preview_key?, thumbnail_key?, checksum, published_at?, created_by FK | UQ(template_id,version_no); immutable published version |
| `template_version_assets` | template_version_id FK, asset_id FK | Composite PK; system asset registry references managed separately or owned in reserved system workspace |
| `brand_kits` | id, workspace_id FK, name, revision, tokens_json, deleted_at? | Index workspace/name; version snapshot copied into project binding metadata |
| `brand_kit_assets` | brand_kit_id FK, asset_id FK | Composite PK; protects logo references |
| `exports` | id, workspace_id, project_id FK, project_version_id FK, requested_by FK, preset_key, status, progress, current_attempt_id?, manifest_json, idempotency_key, request_hash, retry_of_id?, output_key?, output_bytes?, output_sha256?, output_metadata_json?, error_code?, started_at?, finished_at?, expires_at?, cancel_requested_at? | UQ(workspace_id,requested_by,idempotency_key); index(workspace_id,status,created_at); immutable request, mutable job state |
| `export_attempts` | id, export_id FK, attempt_no, worker_id?, lease_token_hash, lease_expires_at?, heartbeat_at?, phase, progress, temp_output_key?, error_code?, started_at?, finished_at? | UQ(export_id,attempt_no); index lease expiry/phase |
| `export_asset_derivatives` | export_id FK, derivative_id FK | Composite PK; pin exact bytes until expiry/cleanup |
| `media_jobs` | id, workspace_id, asset_id FK, job_kind, generation, status, attempts, lease_expires_at?, error_code? | UQ(asset_id,job_kind,generation); ingest retry reconciliation |
| `upload_intents` | id, workspace_id, asset_id FK, reserved_bytes, expires_at, status, checksum? | UQ(asset_id); expiry/status index |
| `usage_periods` | workspace_id FK, period_start, period_end, stored_bytes, reserved_bytes, rendered_frames, reserved_frames | Composite PK(workspace_id,period_start); storage counters reconcile with durable objects |
| `usage_ledger` | id, workspace_id FK, event_type, reference_type, reference_id, bytes_delta, frames_delta, event_key | UQ(event_key); idempotent quota accounting; index workspace/date |
| `outbox_events` | id, topic, aggregate_id, payload_json, state, available_at, attempts, processed_at? | Index(state,available_at); durable dispatch after transaction |
| `audit_logs` | id, workspace_id?, actor_user_id?, action, target_type, target_id?, request_id, details_json, outcome | Index workspace/date, actor/date; append-only; no passwords/raw signed URLs |
| `password_reset_tokens` / `sessions` | Laravel-standard schema when configured | Sessions may use Redis; do not create unused table dependencies |
| `failed_jobs` / queue support | Laravel-standard migrations/config | Operational failures; sanitize payloads and retention |

Use system template assets owned by a dedicated system workspace inaccessible to creators except through template instantiation; create authorized per-workspace reference/copy before adding to a project. Do not directly authorize arbitrary references to system assets. A project head pointer must reference a version of that project; enforce in transaction and composite FK where practical. Define current attempt FK after attempt table. Add migrations in dependency order: users → workspace → membership → assets/derivatives → templates and versions → brands → projects and versions → references → exports/attempts → usage/outbox/audit → circular pointer FKs. Seed only controlled fixture/template records; no production default passwords.

### 16.3 Transaction patterns

**Save project:** lock project row; authorize; check idempotent mutation before revision comparison; compare base version; validate composition and asset refs; allocate revision; insert immutable version/reference edges; update head and project timestamp; commit. On duplicate mutation key with differing payload return conflict. If no changes, may return existing head for matching base/content hash; define behavior consistently.

**Create export:** lock quota period and project/version; verify ownership and manifest; check idempotency key+request hash; reserve frames/storage estimate; create export and derivative reference rows + outbox atomically. Return job only after commit. On terminal outcome settle/release exactly once via unique ledger events. Failed compute may still consume internal resources; billing not implemented.

**Deletion:** lock target and verify dependency references; archive if still referenced; create cleanup outbox; worker rechecks active leases/refs before deleting bytes and updating ledger. Reconcile object store inventory with DB and alert discrepancies. Never rely on JSON searching as the only reference index.

---

## 17. API contracts and background jobs

### 17.1 API standards

Base `/api/v1`; JSON request/response except direct object upload/download. Same-origin SPA session cookies, CSRF protection, verified email before expensive actions. Use `Accept: application/json`, `Content-Type: application/json`, request ID and opaque cursor pagination (default 25, max 100). Active workspace selected in session or explicit URL segment; proposed V1 API uses `/workspaces/{workspaceId}/...` for tenant resources. Every endpoint checks membership/policy and nested resource scope. Never trust workspace ID alone. Unauthorized cross-tenant resource should return 404 or 403 consistently without leaking existence. Public auth endpoints throttled separately.

Response success `{ "data": { ... }, "meta": { "requestId": "..." } }`; list adds `nextCursor`. Error:

```json
{
  "error": {
    "code": "PROJECT_VERSION_CONFLICT",
    "message": "The project changed in another session.",
    "fields": {},
    "details": {"currentVersionId": "server-version-uuid", "currentRevision": 8},
    "requestId": "req-123"
  }
}
```

Codes: 400 malformed, 401 unauthenticated, 403 forbidden, 404 not found, 409 state/idempotency/quota conflict, 412 stale `If-Match`, 413 payload too large, 422 field/semantic validation, 429 throttled with retry header, 500 sanitized unexpected, 503 transient unavailable. `202` asynchronous, `201` created, `204` deletion/logout as appropriate. Use stable error codes for UI localization; no exception stack or FFmpeg raw command in response.

### 17.2 Endpoint inventory

`W` below is `/api/v1/workspaces/{workspaceId}`. Routes listed are planned contracts, not implemented endpoints. Public auth routes may live under gateway `/login` etc as required by Laravel; configure JSON SPA requests separately from frontend page GET routes.

| Method / path | Purpose / essential request | Success |
|---|---|---|
| GET `/sanctum/csrf-cookie` | Initialize CSRF | 204 |
| POST `/register`, `/login` | Account/workspace create or session auth | 201/200 |
| POST `/logout` | End session | 204 |
| POST `/forgot-password`, `/reset-password` | Auth recovery | 200 |
| POST `/email/verification-notification` | Resend verification | 202/200 |
| GET `/email/verify/{id}/{hash}` | Signed verification flow | redirect/200 |
| GET `/api/v1/me` | Profile, workspace memberships, permissions | 200 |
| PATCH `/api/v1/me` | Profile settings | 200 |
| PUT `/api/v1/me/password` | Current/new password | 204 |
| GET/PATCH `W` | Workspace info/update | 200 |
| GET `W/usage` | Storage/render caps and usage | 200 |
| GET `W/projects` | Search/filter/cursor/trash flag | 200 |
| POST `W/projects` | title, ratio, durationFrames, optional templateVersionId/brandKitId | 201 |
| GET/PATCH `W/projects/{id}` | Read head metadata or rename/status | 200 |
| DELETE `W/projects/{id}` | Soft delete | 204 |
| POST `W/projects/{id}/restore` | Restore soft-deleted project | 200 |
| DELETE `W/projects/{id}/permanent` | Confirmed trash purge, asynchronous cleanup | 202 |
| POST `W/projects/{id}/duplicate` | Optional target ratio/title | 201 |
| GET `W/projects/{id}/versions` | History metadata cursor | 200 |
| GET `W/projects/{id}/versions/{versionId}` | Immutable composition/bindings | 200 |
| PUT `W/projects/{id}/composition` | Full snapshot + base version + mutation ID + If-Match | 200 |
| POST `W/projects/{id}/versions/{versionId}/restore` | Create new head from old version, If-Match | 201 |
| GET `W/assets` | Filter type/status/search/cursor | 200 |
| POST `W/assets/upload-intents` | filename/type/size/checksum optional | 201 |
| POST `W/assets/{id}/complete` | Confirm upload, enqueue processing | 202 |
| GET `W/assets/{id}` | Metadata/processing state | 200 |
| GET `W/assets/{id}/read-url?kind=proxy` | Authorized derivative URL | 200 |
| PATCH `W/assets/{id}` | Display name/rights metadata | 200 |
| DELETE `W/assets/{id}` | Archive/delete if safe | 204/409 |
| GET `W/templates` | Published built-in + own templates | 200 |
| GET `W/templates/{id}/versions/{versionId}` | Manifest + preview authorization | 200 |
| POST `W/templates` | Save from project version + slot definitions | 201 |
| PATCH/DELETE `W/templates/{id}` | Own template metadata/archive | 200/204 |
| POST `W/templates/{id}/versions` | New personal immutable version | 201 |
| GET/POST `W/brand-kits` | List/create | 200/201 |
| GET/PATCH/DELETE `W/brand-kits/{id}` | Read/update/delete with revision checks | 200/204 |
| POST `W/projects/{id}/preflight` | versionId, preset; errors/warnings | 200 |
| POST `W/projects/{id}/exports` | versionId, preset, warning acknowledgements, Idempotency-Key | 202 |
| GET `W/exports` | Status/project/cursor filters | 200 |
| GET `W/exports/{id}` | Job, phase, attempt, output metadata | 200 |
| POST `W/exports/{id}/cancel` | Request cancellation | 202/409 |
| POST `W/exports/{id}/retry` | New job for same version + new idempotency key | 202 |
| GET `W/exports/{id}/download-url` | Short-lived authorized URL | 200 |
| DELETE `W/exports/{id}` | Delete terminal output; cleanup | 202/409 |
| POST `/api/v1/me/deletion-request` | Reauthenticated privacy request | 202 |
| GET `/api/v1/admin/jobs` | Sanitized job list/filter | 200 |
| POST `/api/v1/admin/jobs/{id}/retry` | Audited retry | 202 |
| POST `/api/v1/admin/jobs/{id}/cancel` | Audited cancel | 202 |
| GET/POST `/api/v1/admin/templates` | Built-in registry listing/create draft | 200/201 |
| POST `/api/v1/admin/templates/{id}/versions/{v}/publish` | Validate and publish | 200 |
| POST `/api/v1/admin/templates/{id}/retire` | Retire from new instantiation | 200 |
| GET/PATCH `/api/v1/admin/workspaces/{id}` | Usage/status/quota update with audit | 200 |

### 17.3 Example payloads

**Create project** (`POST W/projects`):

```json
{"title":"Luxury Launch","ratio":"9:16","durationFrames":450,"templateVersionId":null,"brandKitId":null}
```

Returns project ID, head version ID, revision 1, `ETag: "rev-1"` and links or composition. **Save composition** sends `If-Match: "rev-1"` and `{ "baseVersionId": "...", "mutationId": "...", "document": { ... }, "bindings": { ... } }` with complete schema-validated document, not arbitrary patch. Successful response includes `versionId`, `revision`, `savedAt`, `documentSha256`, updated ETag. Limit body to 2 MiB proposed; no base64 media.

**Upload intent** request `{ "filename":"hero.png", "type":"image", "mime":"image/png", "sizeBytes":123456 }`. Response includes `assetId`, `uploadUrl`, `requiredHeaders`, `expiresAt`. Signed upload URL is temporary secret; never log it. Complete endpoint is idempotent; client cannot mark ready itself.

**Export request** header `Idempotency-Key: <client-generated UUID>` and body:

```json
{"projectVersionId":"00000000-0000-4000-8000-000000000010","presetKey":"mp4-1080@1","acknowledgedWarnings":["SAFE_ZONE_MARGIN"],"displayFilename":"luxury-launch.mp4"}
```

```json
{"data":{"id":"00000000-0000-4000-8000-000000000011","status":"queued","progress":0,"attempt":0,"projectVersionId":"00000000-0000-4000-8000-000000000010"},"meta":{"requestId":"req-456"}}
```

Status returns phase, attempt, progress, timestamps, safe error code/message, `canCancel`, `canRetry`, `downloadAvailable` and output metadata (width, height, fps, frame count, bytes, duration, codec) when verified. Download URL returns expiry and sanitized content disposition; regenerate on expiry after authorization.

### 17.4 Internal worker API and jobs

Private transport: `POST /internal/v1/jobs` accepts signed manifest and attempt ID, returns `202` quickly; duplicate same attempt returns same acceptance, differing manifest rejected. `POST /internal/v1/jobs/{attemptId}/cancel` signals cancellation. `GET /health/live`, `/health/ready` report process/dependency readiness without secrets. Worker calls Laravel internal endpoints `POST /internal/v1/attempts/{id}/heartbeat`, `/progress`, `/complete`, `/fail`, `/cancelled`; media jobs use equivalent bounded route contracts. Use TLS/mTLS or private encrypted network plus HMAC signature of method/path/timestamp/nonce/body hash; reject stale/replayed requests; scoped lease tokens, rotate secrets; completion checks expected object key, checksum, attempt and valid transition. Do not expose these routes to browser.

Laravel jobs: `DispatchOutboxJob`, `DispatchIngestJob`, `DispatchExportJob`, `ReconcileStaleAttemptsJob`, `ExpireUploadIntentsJob`, `ExpireExportsJob`, `PruneProjectVersionsJob`, `CleanupOrphanObjectsJob`, `ReconcileUsageJob`. Use separate queues `critical`, `media`, `render-dispatch`, `maintenance`; dispatch timeout short and less than queue retry-after. Long rendering runs in Node, not a Laravel HTTP/queue wait. Outbox dispatcher uses DB locks and retry; on crash after internal acceptance, repeat idempotent submit. Worker capacity full returns 429/503 with retry; no unbounded in-memory queue. Laravel retries with backoff. Scheduled reconciler handles lost callbacks and stale leases; active attempt state and output commit remain DB-authoritative. Ingest terminal states: `pending_upload → processing → ready|rejected|failed`; expire abandoned uploads, retry only transient failures. Store safe codes: `ASSET_UNSUPPORTED_CODEC`, `ASSET_TOO_LARGE`, `ASSET_CORRUPT`, `FONT_MISSING`, `DOCUMENT_INVALID`, `RENDER_TIMEOUT`, `RENDER_RESOURCE_LIMIT`, `ENCODER_FAILED`, `UPLOAD_FAILED`, `OUTPUT_VALIDATION_FAILED`, `QUOTA_EXCEEDED`, `VERSION_UNAVAILABLE`, `CANCELLED`.

---
## 18. Security, privacy and commercial licensing

### 18.1 Threat model and controls

| Risk | Required mitigation |
|---|---|
| Cross-tenant access / IDOR | Policy and workspace-scoped lookup on every project, asset, version, export, brand and URL request; composite constraints; integration tests with two tenants |
| Account takeover | Strong password policy, Laravel hashing/session rotation, verification, reset throttling, secure cookies, optional MFA before broad rollout |
| CSRF / XSS | Sanctum CSRF, SameSite/HttpOnly/Secure cookies as appropriate, CSP, render user text as text, no unsanitized HTML, no arbitrary SVG/scripts, escape metadata |
| SQL injection | Eloquent/parameter binding, whitelist sort/filter keys, no raw concatenation |
| Command / filter injection | FFmpeg argument arrays, shell disabled, generated paths, enum/numeric allowlists, controlled filter graph, no user arguments or expressions |
| SSRF / remote file access | No arbitrary remote URL imports; worker egress allowlist; local render harness routes only; restrict FFmpeg protocols and isolate decoders |
| Media parser exploit | Patched FFmpeg/Chromium, low privileges, read-only root where feasible, sandbox/seccomp, resource limits, isolated work dir, no privileged containers |
| Oversized/malicious uploads | Intent caps, signed short-lived keys, object size/checksum checks, magic bytes/ffprobe, decoded pixel/frame/duration limits, streaming byte caps, scan policy |
| Storage exposure | Private buckets, block public access, scoped service credentials, short-lived signed URLs, authorized range reads, encryption at rest, separate environment keys |
| Canvas CORS taint | Set approved CORS origins, use correct crossOrigin before media source assignment, verify canvas readback, never accept unapproved origins |
| Replay / duplicate requests | CSRF, idempotency keys, worker HMAC nonce/timestamp, attempt lease, atomic state transitions |
| Resource exhaustion | Per-account/IP/workspace limits, render quotas/concurrency, bounded queue, memory/disk/CPU/time caps, upload reservation and cleanup |
| Data leak through logs | Redact auth cookies, tokens, signed URLs, raw user text, media metadata and credentials; support-safe error codes; limited retention |
| Supply-chain compromise | Lockfiles, image digests, SBOM, dependency scanning, reviewed updates, secret scanning, protected branches and signed release artifacts where supported |
| Admin abuse | Least privilege, audited actions, separate role grants, no default raw media browsing; privileged access procedure |

### 18.2 Privacy and retention

Publish clear terms and privacy notice before public signups; specify upload storage, processing locations, retention, account deletion and support access. Store minimum necessary profile information; do not collect social credentials. Never publish media by default. Provide export/download and deletion-request workflows. Encrypt transit and storage. Configure regional hosting only after reviewing target users and applicable law; no assertion of compliance based solely on architecture. For India or other markets, obtain privacy/legal review as appropriate. Backups follow documented expiry and deletion restoration controls; support logs and audit data have separately justified retention. A proposed retention policy is in section 13. No analytics that captures raw creative content; optional analytics should be limited and consent-aware as required.

### 18.3 Commercial content and dependency licensing

- Users must have rights to photos, footage, logos, music, voice and text they upload. Confirm commercial advertising use, not just personal listening or viewing rights. Maintain asset source/license/attribution/expiry metadata and a rights acknowledgment at upload/export. Provide a complaint/takedown process before public launch.
- Curated template demo assets, fonts and soundtracks require documented commercial redistribution and rendering rights. Maintain `docs/licenses/` with evidence, author, license, scope and version; restrict unclear assets. No bundled popular commercial songs by default.
- Review FFmpeg build configuration: many components are LGPL; enabling GPL components such as libx264 changes applicable build licensing. Codec patent obligations may be separate. Obtain legal review of H.264/AAC use, distribution, hosting model and notices before launch; do not assume open source removes codec licensing obligations.
- Remotion is optional and may impose commercial automated-render licensing; review actual use, current pricing/terms and alternatives before selecting. GSAP optional use likewise needs terms review for editor/template distribution. Audit all npm/Composer/Docker dependencies and transitive licenses. No assumed blanket right to redistribute libraries, fonts or templates.
- No arbitrary user-authored plugins or templates containing executable code. Premium template manifest is data only; effect implementations are trusted reviewed source code shipped with renderer.

---

## 19. Performance, reliability and scalability

### 19.1 Initial engineering targets (not measured results)

Benchmark using fixed fixture sets and a recorded machine specification. Reference desktop: recent 4+ core CPU, 16 GB RAM, Chromium current supported release; worker starting size: 4 vCPU / 8 GiB RAM, 30 GiB temp volume, concurrency 1. Use comparable Linux environment for CI. All targets may be revised by documented performance spike, not silently weakened.

| Metric | Target / method |
|---|---|
| Dashboard API latency | p95 <500 ms for metadata requests under initial load; exclude upload/render bytes |
| Editor interactive commands | p95 <100 ms input-to-visible selection/transform for standard project |
| Preview | 30 fps target at 720-class proxy with simple 3–5 layers; graceful drop to ≥20 fps for typical premium fixture; measure frame times |
| Still-image scrub | p95 <150 ms after assets loaded; video seek target <500 ms after proxy load; show buffering beyond threshold |
| Save | p95 <1 s for typical snapshot, no data loss on retries; excluding offline network |
| Export | 15 s / 450-frame 1080-class still-heavy template target <120 s on reference worker; complex 60 s benchmark separately, no guarantee |
| A/V sync | Within one video frame (33.3 ms) after decoding test fixture, accounting for AAC delay |
| Output integrity | 100% accepted exports pass structural and media validation; no silent missing frames |
| Resource limits | Worker ≤ configured memory/temp disk/CPU; no OOM cascades; terminate safely on breach |
| Availability | Private beta target 99.5% monthly API availability; export queue tracked independently |
| Recovery | Proposed RPO ≤24 h, RTO ≤4 h for metadata and durable objects; prove with restore drill |

### 19.2 Browser optimization

React should not reconcile all controls at 30 fps. Keep playhead/animation scheduling in preview controller with narrow subscriptions; throttle display time and timeline DOM updates where safe. Memoize static components, virtualize track/asset lists, use thumbnail derivatives, reuse buffers, avoid forced layout and unnecessary pixel reads. Debounce inspectors and save operations; offload waveform generation to worker ingestion. Web Workers/OffscreenCanvas are later optimization if compatibility and shared rendering tests pass. Use `requestVideoFrameCallback` when available for proxy sync, feature-detect fallback. Release AudioContext resources and media elements on project change. Implement resource-budget telemetry and explicit preview quality control.

### 19.3 Render optimization and capacity planning

Keep one attempt per worker initially. Do not render all frames in memory: one 1080×1920 RGBA frame is ~7.9 MiB; 450 uncompressed frames would exceed 3.4 GiB without overhead. A 60 s full-resolution job can exceed 13 GiB raw output; stream PNGs with backpressure, cap source frame extraction and use chunks/compressed intermediates. Measure scratch volume based on actual overlapping source footage and frame representation, not only output duration. Cache normalized assets by exact derivative checksum inside a bounded private worker cache; purge across tenant boundaries or isolate directory/authorization, no shared public cache. Stop prefetch if disk/memory budget is near limit. Use native encoding threads bounded to worker CPU allocation. Concurrency increases only after load tests and p95 memory evidence.

Queue fairness: proposed one active export per workspace, global max queued per workspace 5; limit new submissions when overloaded with readable message and retry. Scale worker count by queue depth/oldest job age, not uncontrolled process spawning. Separate ingest/render worker pools once contention warrants. Use object storage for durable bytes, not shared local filesystem between workers. Retry uses fresh attempt workspace. Track duration by preset, media mix, resolution, effects and failure reason. Keep preview and render engine version in telemetry for regressions.

### 19.4 Failure and recovery matrix

| Failure | User experience | System response |
|---|---|---|
| Upload interrupted | Retry with progress; asset stays pending | Reuse intent only if valid; verify object; expire reservation |
| Corrupt or unsupported input | Specific asset rejection; replace media | Do not retry deterministic decoder failure; cleanup bytes per policy |
| Asset/font missing | Placeholder and preflight error | Prevent export, never silently omit |
| Browser crash | Recovery prompt with local draft | Restore local saved generation; release resources |
| Concurrent save | Conflict dialog, no silent overwrite | Optimistic concurrency, preserve both versions via duplicate |
| Worker crash | Job remains recoverable, attempt indicator | Lease expiry, reconcile and bounded retry |
| Encoder/disk failure | Error and retry if transient | Kill subprocess, clean temp, release reservation once |
| Object upload fails | Progress/error with retry | Attempt-specific key; idempotent completion; orphan cleanup |
| API down during callback | Status may temporarily lag | Retry signed callback; reconcile manifest and object |
| User cancels | Cancel requested then cancelled | Invalidate/stop attempt; discard late output |
| Download URL expired | Refresh link on authorized request | Re-sign only if output retained and access valid |
| Old engine missing | Explain unsupported revision/migration | Do not reinterpret historical version |

---

## 20. Testing and acceptance criteria

### 20.1 Test strategy

| Layer | Tools | Coverage |
|---|---|---|
| Pure engine | Vitest | Frame intervals, easing, transforms, keys, seed, random seek, transition endpoints, effect identity, text layout rules |
| Schema contracts | Ajv + PHP validator fixtures | Identical valid/invalid outcomes, migrations, bounds, cross-refs, unknown fields |
| UI component | React Testing Library | Inspector validation, keyboard, dialog states, command dispatch, accessibility |
| API unit/integration | PHPUnit/Pest + real MySQL/Redis test services | Policies, auth, CRUD, save conflict, quota/idempotency, state machine, outbox |
| Render integration | Playwright Chromium + FFmpeg | Full real export, frame count, audio, known source frame IDs, crop and color tests |
| Visual regression | Pinned Chromium golden frames | First/mid/last, transition boundaries, fonts, text masks, all ratios and templates |
| E2E | Playwright | Sign in, upload, template, edit, save/reopen, export, download, retry/cancel, conflict |
| Security | Automated dependency/SAST/DAST and manual tests | Tenant isolation, injection, signed URL abuse, malicious media, resource limits |
| Load/resilience | k6 or equivalent + fault injection | API p95, worker capacity, queue fairness, crash recovery and disk exhaustion |
| Accessibility | axe + manual keyboard/screen-reader tests | Dashboard, inspector, timeline/layer alternative, focus and status |

### 20.2 Required fixture library

Create or obtain rights-cleared synthetic fixture media: colored corner PNG with alpha, orientation JPEG, grayscale and color patches, numbered 30 fps video frames with known timecode, variable-frame-rate clip, rotated portrait video, silent clip, audio impulse and sine WAV, multiple overlapping audio clips, very long words, Tamil/English/emoji sample text, missing font, malformed JSON, truncated MP4 and oversized decoded image within safe test environment. No real customer media in test repository. Store source/generation commands and checksums. Golden frame baseline updates require human review and changelog.

For preview-vs-export, compare lossless canvas capture and worker pre-encode PNG using same document/frame/font/resource version in pinned Chromium. For pure shapes/still fixtures target exact pixels under same environment where possible; define antialiasing tolerance using measured pixel difference and perceptual metric (e.g. SSIM ≥0.995 initial candidate), review thresholds in spike. For encoded MP4 use codec-tolerant visual comparison and color patches, not raw byte equality. Browser/OS differences must be documented; do not promise pixel-identical results on every device. For video validate exact frame mapping with numbered source fixture and decoded output. Verify source clips trimmed near boundaries and transitions at first/last overlap frames. Audio impulse test detects sync and padding.

### 20.3 Acceptance / traceability matrix

| Test ID | Requirement | Given / when / then (release evidence) |
|---|---|---|
| AC-01 | FR-01 | Register/login verified account; session rotates; invalid reset rejected; logout prevents protected access |
| AC-02 | FR-02 | Create/rename/duplicate/archive/restore; duplicate IDs distinct and original unchanged |
| AC-03 | FR-03 | Upload supported image/video/audio; ready metadata and thumbnails valid; corrupt/oversized rejected and quota reconciled |
| AC-04 | FR-04 | Instantiate each of five templates; all required slots editable; previews and manifest versions consistent |
| AC-05 | FR-05 | Move/resize/rotate/crop/select/reorder/lock/hide; undo restores exact previous document; no editor guides in output |
| AC-06 | FR-06 | Trim/split/move with source bounds; no unintended overlap; seek each boundary; correct undo/redo |
| AC-07 | FR-07 | Add and edit each clip type; fonts wrap and align; missing glyph/overflow reported; exact source-frame test passes |
| AC-08 | FR-08 | Keyframes at start/end and eased midpoint match expected numeric values; forward/reverse/random seek deterministic |
| AC-09 | FR-09 | Every 20 transition + 20 text + 10 effect preset has parameter validation, preview, endpoint/identity and golden tests |
| AC-10 | FR-10 | Music trim/gain/fade/mute and video audio mix; impulse sync within one frame; no clipped/overlong track |
| AC-11 | FR-11 | Apply brand kit updates only selected bindings; prior project versions unaffected by later kit edits |
| AC-12 | FR-12 | Autosave during rapid edits, network interruption, recovery, stale-tab conflict and version restore; no acknowledged data loss |
| AC-13 | FR-13 | Four ratios × two presets; dimensions correct; safe-zone guide absent from pixels; overflow review required |
| AC-14 | FR-14 | Save 15 s project, export exactly 450 decoded frames with valid H.264/AAC; progress reflects real state; download plays |
| AC-15 | FR-14 | Cancel queued and running job, retry transient error; duplicate dispatch and callback cannot commit twice |
| AC-16 | FR-14 | Edit project while prior version exports; exported snapshot unchanged; valid old export retained |
| AC-17 | FR-15 | Save as personal template, instantiate independent copy, archive original without invalidating project |
| AC-18 | FR-16 | Admin inspect/retry/cancel and publish; unauthorized creator gets denied; all actions audited |
| AC-19 | Security | Tenant B cannot read/update/download any Tenant A object via ID manipulation or expired URL |
| AC-20 | Reliability | Kill worker during render and upload; recovery produces at most one committed output and reconciled quota |
| AC-21 | Performance | Reference fixture suite reports section 19 targets or approved exceptions; no unbounded memory/temp disk growth |
| AC-22 | Accessibility | Keyboard-only creation/edit/export workflow and layer alternative; contrast and focus checks pass |
| AC-23 | Retention | Expired upload/output/version cleanup honors active references and restore window; deletion and backup process documented |
| AC-24 | Commercial | Dependency/license inventory and content rights approved; actual output playback and intended social-platform upload tests recorded |

### 20.4 Definition of done

A feature is done only after code review, typed contracts, automated positive/negative tests, user-visible loading/empty/error/disabled states, authorization checks, accessibility checks, logging without sensitive data, documentation and migration/rollback implications. Renderer feature needs golden frames and end-to-end export evidence. P0 vertical slice cannot pass on animation preview alone. No acceptance based on mocked encoder or fake download. Release requires no open critical security/data-loss/media-corruption bugs; other risks documented and approved.

---

## 21. Deployment, operations and cost controls

### 21.1 Environments and services

| Environment | Purpose | Setup |
|---|---|---|
| Local | Individual development | Compose: web, API, queue, MySQL, Redis, storage emulator, worker, gateway; synthetic assets |
| CI | Automated checks | Ephemeral database/cache, pinned Chromium/FFmpeg, no customer credentials |
| Staging | Integration and UAT | Production-like containers, private storage, separate secrets, limited fixture media and test accounts |
| Production/private beta | Real usage | TLS gateway/CDN for static assets, Laravel API replicas as needed, durable MySQL, Redis, private object storage, isolated worker pool, scheduler |

Keep worker separate from web request CPU; no requirement for Kubernetes at first. Start on managed containers or Linux VMs with managed DB/storage if budget permits. API replicas stateless with shared session storage. Laravel queue worker and scheduler each have dedicated process/container; use single scheduler leader lock. Docker image for worker includes pinned native FFmpeg, Chromium dependencies and trusted fonts; run nonroot, constrained CPU/memory/pids, restricted egress and per-attempt temp directories. API and worker images versioned together with supported engine compatibility matrix. Store release manifest with git commit, schema version, image digest and build time.

### 21.2 CI/CD workflow

1. Pull request: formatting, ESLint/PHP lint, TypeScript typecheck, unit/API tests, schema fixture parity, migrations on fresh DB, dependency/security scans and license inventory.
2. Build immutable web/API/worker images and render harness; SBOM and signed attestations where supported. No secrets in image layers.
3. Run Playwright editor E2E and real FFmpeg render fixture in pinned worker container. Compare golden frames and verify media metadata.
4. Deploy staging, execute backward-compatible migrations, smoke auth/upload/save/export/download, run performance and security checks.
5. Manual release approval after acceptance matrix; production deploy rolling or controlled maintenance. Expand/contract migrations, backup before destructive change, stop new dispatch during incompatible engine update, drain old attempts or keep old worker image available.
6. Observe errors/queue age and rollback if thresholds exceeded. Application rollback must be compatible with DB changes; destructive migrations cannot be undone by merely switching image. Keep prior engine versions for pinned exports.

### 21.3 Observability and operational runbooks

Use structured JSON logs with requestId, workspace opaque ID, project/version ID, job/attempt ID, engine/preset version, phase, elapsed ms, error code. Do not log composition content, media URLs, credentials or uploaded filenames unnecessarily. Metrics: request count/latency/5xx, DB connections, Redis queue depth/age, active worker leases, render frames/s, durations by preset, failure/cancel/retry rates, CPU/memory/temp space, upload bytes, object storage usage, quota reconciliation mismatch. Alerts initial: API 5xx >2% over 5 min, oldest queued job >10 min, worker disk >80%, stale attempts >0 beyond grace, backup failure, output validation failure spike. Tune from baseline; not contractual SLA. Health checks distinguish liveness/readiness; failing dependency should not create restart loops. Trace request → outbox → dispatch → attempt → callback.

Runbooks must cover stuck job (inspect lease, cancel/retry safely), storage outage (pause dispatch, protect refs), DB recovery (restore backup and reconcile object inventory), worker disk cleanup (only inactive attempts), signing key rotation (dual key transition), malicious upload incident (isolate, audit), rollback (drain and pin renderer), privacy deletion, quota mismatch. Admin actions should never directly edit job status in SQL except documented emergency procedure with audit/reconciliation.

### 21.4 Backup and disaster recovery

Daily encrypted DB backups with restore verification; enable point-in-time recovery where feasible. Object versioning or separate backup policy for essential originals and templates; exported outputs may be regenerable but retention/rights and engine version must be considered. Preserve template and engine artifact registry and license evidence. Redis is rebuildable operational state; restore DB/outbox and reconcile active leases rather than treating cached progress as truth. Schedule staging restore drills and verify actual RPO/RTO. Backups must be access-controlled and follow privacy retention policy.

### 21.5 Capacity and operating cost model

No vendor pricing or budget was provided. Estimate from measured variables rather than promise fixed cost:

- `render_compute_cost = sum(attempt_worker_seconds / 3600 × worker_hourly_rate)`; include retries, ingest and idle worker capacity.
- `storage_cost = average_GB_month × storage_rate + request_charges`; count originals, proxies, derivatives, retained exports, backups.
- `transfer_cost = downloaded_GB × applicable_egress_rate` plus inter-region traffic if any.
- `monthly_cost = compute + storage + egress + database + cache + monitoring + email + licensing + backup + taxes/overhead`.
- `cost_per_successful_export = attributable_total_cost / successful_exports` (define fixed-cost allocation separately).

Proposed beta limits: 2 GiB workspace stored media (all retained originals/derivatives/outputs counted), 18,000 rendered frames per month (10 minutes at 30 fps), one active and five queued jobs per workspace, max 60 seconds/project. Reserve estimated export bytes and enforce actual output cap; avoid quota races. Reconcile reservations after cancellation/failure/expiry. Adjust caps after benchmark and business model review. Never expose unlimited exports with unbounded render cost. Scaling decision should use measured average and p95 worker time and memory, not assumptions about browser speed. No AI or third-party generation costs in V1.

---

## 22. Implementation roadmap and backlog

Use milestone exit criteria rather than date commitments. Build thin end-to-end functionality before investing in dozens of presets. Each milestone is independently testable; dependencies shown below. Initial roles: one frontend/engine engineer, one backend/infra engineer, QA and motion design/content ownership (people may cover multiple roles). Team size and estimates remain unapproved.

| Milestone | Deliverables / tasks | Depends on | Exit criterion |
|---|---|---|---|
| M0 Architecture spike | ADRs; runtime lockfiles; repo/CI; Canvas frame evaluation; numbered video decode; font and audio fixture; FFmpeg 5 s export; resource benchmark; license review | None | Real 150-frame portrait MP4 with known visual/audio content; measured speed/disk/memory, chosen codec path |
| M1 Core prototype | Pure TypeScript engine; image/text/shape, basic transforms, keyframes, fade/zoom, timeline clock and scrub; local JSON fixture | M0 | Same frames when seeking randomly; basic 15 s preview and export harness |
| M2 Platform foundation | Laravel auth/workspace, MySQL migrations, storage, asset upload/ingest, React shell, dashboard/projects, policies, schema validation | M0 | Authorized upload → ready → project save/reopen; tenant isolation tests |
| M3 First integrated editor (P0) | Canvas selection/inspector, tracks/clips, basic commands, autosave/undo, one luxury template, preflight, server export, progress/download | M1/M2 | Creator can sign in, upload product image, edit headline, preview, save, export and play actual MP4 |
| M4 Full timeline/media | Video proxy and exact render frames, source trim/split, transitions, audio waveform/mix, drag/snapping, history/recovery | M3 | Numbered video and audio sync fixtures pass; editing and export stable |
| M5 Premium creative system | 20 transitions, 20 text presets, 10 effects, five templates, brand kit, ratio variants, personal templates | M4 | All catalog fixtures and four-ratio previews pass; designer reviews creative quality |
| M6 Production hardening (P1) | Admin, cancellation/retries, cleanup, quota, security, accessibility, load tests, deployment, backup, docs and rights review | M3–M5 | Acceptance matrix P0/P1 passed, legal and operational release gates approved |
| M7 Future extension | Evaluate 4K/60, true 3D/WebGL, client export, collaboration, billing, additional templates and optional future capabilities | V1 stable | Separate specification and approval; none required now |

### 22.1 Detailed initial engineering tickets (execution order)

| Ticket | Task and deliverable | Acceptance / dependency |
|---|---|---|
| ENG-001 | Initialize monorepo, package manifests, Docker baseline, lint/typecheck/CI | Reproducible clean build; M0 |
| ENG-002 | Author schema v1, TS types, validators and valid/invalid fixtures | PHP/TS parity; M0 |
| ENG-003 | Implement frame math, easing, matrix, keyframe evaluator | Unit tests for boundaries/random seek; ENG-002 |
| ENG-004 | Canvas image/shape/text drawing, font readiness and offscreen buffers | Golden frames; ENG-003 |
| ENG-005 | Node render harness and reference PNG → MP4 encoder | 150 frames verified; ENG-004 |
| ENG-006 | Media decode spike and audio impulse mix | Correct numbered frames and A/V sync; ENG-005 |
| ENG-007 | Laravel auth, workspace policies, migrations, seed and API error format | Two-tenant tests; ENG-001 |
| ENG-008 | Private storage adapter, upload intent, ingest job, asset library | Valid/invalid media and quota tests; ENG-007 |
| ENG-009 | Project CRUD, revision transaction, asset edges and optimistic concurrency | Save/reopen/conflict tests; ENG-002/007 |
| ENG-010 | React routing, auth, dashboard and project screens | Empty/error states; ENG-007 |
| ENG-011 | Editor shell, canvas preview controller, selection and inspector | Responsive keyboard and transform tests; ENG-004/010 |
| ENG-012 | Timeline ruler, tracks, clips, seek/play, add/delete/move/trim | Boundary and snapping tests; ENG-011 |
| ENG-013 | Command store, undo/redo, autosave, recovery | Conflict/network tests; ENG-009/012 |
| ENG-014 | Template manifest registry and luxury-noir instantiation | Slot remapping and required-field tests; ENG-009/013 |
| ENG-015 | Export manifest, outbox, leases, worker API, status endpoints | Duplicate/retry/cancel race tests; ENG-005/009 |
| ENG-016 | End-to-end export and download UI; verify output before commit | Actual MP4 from saved version; ENG-014/015 |
| ENG-017 | Video proxy/exact source-frame provider, trim and split | Numbered media acceptance; ENG-006/012 |
| ENG-018 | Audio preview, waveform, trim/gain/fades, FFmpeg mix | Impulse and mute acceptance; ENG-006/017 |
| ENG-019 | Transition registry and overlap engine | Twenty endpoints and invalid overlap tests; ENG-017 |
| ENG-020 | Text preset registry and typography/complex-script QA | Twenty presets, glyph/overflow tests; ENG-004 |
| ENG-021 | Effects registry and resource caps | Ten presets, determinism and perf fixtures; ENG-004 |
| ENG-022 | Four additional templates and licensed assets | All slot/ratio tests and design approval; ENG-019–021 |
| ENG-023 | Brand kits, ratio variants, personal templates, history | Reference retention and variant review; ENG-022 |
| ENG-024 | Admin tools, usage ledger, cleanup and reconciliation | Audited state transitions; ENG-015/023 |
| ENG-025 | Security, accessibility, load and fault tests, deployment/rollback | Full release checklist; all prior tickets |

### 22.2 First vertical slice — what developers should implement first

1. Build a pure HTML/Canvas render harness in the TypeScript package (no UI framework dependency) containing one static product image, one headline, one background and deterministic 5-second fade/zoom.
2. Draw frame 0, 75, 149 and reverse seek. Write golden fixtures. Build worker export using numbered PNG files and FFmpeg. Verify actual 150-frame MP4. Add known audio impulse to prove synchronization. Measure time/memory/disk; decide whether streaming and frame chunking are mandatory before next milestone.
3. Wrap the same engine in React preview with play/pause/scrub and minimal inspector. Do not rewrite motion as CSS or create another timing engine.
4. Add Laravel account/project/asset persistence; load saved JSON and replace image/title. Add protected export job and download path. Demonstrate full user journey.
5. Only after P0 passes add complex video, audio, effects and production templates. Do not spend early sprint building billing, marketing landing polish or optional integrations.

### 22.3 Suggested work division

Frontend/engine: schema co-ownership, canvas, editor, timeline, presets, typography and performance. Backend: API, migrations, auth/policies, uploads, project versions, quotas/outbox. Media/infra: FFmpeg/Chromium pipeline, storage, deployment, observability and recovery. Motion designer: curated templates, design tokens, typography, media rights and golden review. QA: fixture corpus, traceability, accessibility, cross-browser and stress tests. All changes affecting schema or renderer require cross-team review to avoid divergent interpretations.

---

## 23. Developer handoff, decisions and release gates

### 23.1 Architecture decision records to create

| ADR | Decision baseline | Verification / approval required |
|---|---|---|
| ADR-001 | Single canonical versioned JSON, pure frame engine | Schema parity and deterministic fixtures |
| ADR-002 | Canvas 2D shared renderer, React UI, DOM handles | Benchmark and visual quality; reconsider only if insufficient |
| ADR-003 | Laravel API / Node isolated worker / FFmpeg native | Dependency compatibility, legal review, real MP4 spike |
| ADR-004 | Server export default, client export deferred | Worker cost and preview parity |
| ADR-005 | MySQL immutable snapshots, Redis queue, durable outbox | Save concurrency, crash/retry and retention tests |
| ADR-006 | Workspace tenant boundary and private signed storage | Threat model and tenant penetration tests |
| ADR-007 | 30 fps SDR 1080-class limits; 4K/60 deferred | Performance and actual platform compatibility |
| ADR-008 | Data-only templates, curated assets and fonts | Rights/license evidence and text shaping QA |

### 23.2 Decisions requiring product owner confirmation

Working name and branding; intended launch countries and privacy requirements; desktop support matrix; UI language and scripts/fonts; exact project duration/media/storage limits; hosting provider/region; target social platforms and current safe-zone/export rules; licensing/codec distribution strategy; paid-vs-private-beta model; membership/agency scope; retention/deletion policy; template content and rights; expected user volume/budget; performance and availability targets. Defaults in this document allow development to begin without blocking the foundational spike. They are not user-approved commitments.

### 23.3 Launch checklist

- [ ] Architecture spike successfully produces real, verified MP4 and audio; measured resource profile documented.
- [ ] Dependency lockfile, Docker digests, FFmpeg codec/license and Chromium sandbox verified.
- [ ] Schema v1 complete; shared TS/PHP validation and migrations tested.
- [ ] All P0/P1 requirements and acceptance cases passed or explicitly scope-adjusted with approval.
- [ ] Five templates, 20 transitions, 20 text animations and 10 effects implemented with previews, parameter validation and golden tests.
- [ ] Four ratios and 720/1080 presets verified; platform upload tests completed; safe-zone claims accurate.
- [ ] Auth/workspace isolation, quotas, upload validation, private storage and worker controls tested.
- [ ] Autosave/recovery, concurrency, cancellation/retry and data cleanup proven.
- [ ] Accessibility, browser support and measured performance report approved.
- [ ] Backup/restore, observability, on-call/runbooks and rollback rehearsal complete.
- [ ] Commercial content rights, dependency/codec licenses, privacy policy and terms approved.
- [ ] No AI modules, screens, services, secrets or runtime dependencies in V1.

### 23.4 Handoff note for coding tools and development team

Treat this document as the implementation baseline. Start with ENG-001 through ENG-006 and prove a deterministic 5-second MP4 before expanding scope. For each ticket, inspect existing repository first, preserve unrelated behavior, propose migrations/contracts when needed, implement one vertical slice, write real tests and record commands/results in the ticket. Do not create placeholder exports or fake progress, duplicate rendering logic, introduce unapproved paid SDKs, or add AI integrations. Update ADRs and this spec when implementation findings require changes. Never commit secrets or copyrighted media without documented rights.

### 23.5 Known limitations of this specification

This is a comprehensive planning and technical design artifact, not a finished codebase. Wireframes are textual, not pixel-perfect Figma screens. TypeScript interfaces and FFmpeg examples are reference designs; the complete executable JSON Schema, migrations, OpenAPI file, UI mockups, template assets, Dockerfiles and source code are implementation deliverables, not included as separate finished artifacts. Dependency combinations, browser behavior, visual fidelity, encoding performance and social upload compatibility have not been executed/benchmarked for this product. The exact source-video normalization, text shaping, premultiplied transition blending, color conversion and audio delay handling are mandatory M0/M4 validation tasks. Legal and content licensing review, infrastructure budget and product choices remain open. Do not present targets as measured results or guarantee professional quality from effects alone; source media and motion design quality matter.

---

## 24. Official technical references

Selected official references checked during preparation on 10 December 2026; versions, commercial terms and platform requirements should be rechecked at implementation/release. Architecture and numeric limits above are proposed design choices, not claims from these sources.

| Topic | Reference |
|---|---|
| Laravel supported PHP versions | [Laravel 13 release notes](https://laravel.com/php/docs/13.x/releases) |
| Laravel installation | [Laravel installation documentation](https://laravel.com/php/docs/13.x) |
| SPA authentication | [Laravel Sanctum](https://laravel.com/php/docs/13.x/sanctum) |
| Queue behavior | [Laravel queues](https://laravel.com/php/docs/13.x/queues) |
| Storage and temporary upload URLs | [Laravel filesystem](https://laravel.com/php/docs/13.x/filesystem) |
| Node runtime lifecycle | [Node.js releases](https://nodejs.org/en/about/previous-releases) |
| Node 24 LTS | [Node.js 24 LTS release](https://nodejs.org/en/blog/release/v24.24.0/) |
| Matching browser/container versions | [Playwright Docker](https://playwright.dev/docs/docker) |
| Canvas cross-origin restrictions | [MDN: Cross-origin images in canvas](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image) |
| Canvas pixel manipulation | [MDN: Canvas pixel manipulation](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Pixel_manipulation_with_canvas) |
| WebCodecs and containers | [MDN: WebCodecs API](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API) / [Using WebCodecs](https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API/Using_the_WebCodecs_API) |
| GSAP timeline alternative | [GSAP Timeline documentation](https://gsap.com/docs/v3/GSAP/Timeline/) |
| Konva alternative | [Konva documentation](https://konvajs.org/docs/) |
| Remotion commercial evaluation | [Remotion license and pricing](https://www.remotion.dev/docs/license/pricing) / [Terms](https://www.remotion.dev/docs/terms) |
| FFmpeg licensing | [FFmpeg legal and license considerations](https://ffmpeg.org/legal.html) |
| Additional implementation references | [FFmpeg documentation](https://ffmpeg.org/documentation.html), [React documentation](https://react.dev/), [JSON Schema](https://json-schema.org/), [MySQL documentation](https://dev.mysql.com/doc/), [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |

---

**End of specification — MotionAd Studio V1.**
