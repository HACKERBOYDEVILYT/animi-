# AniBox

A self-hosted **movie / series streaming front-end** with a full admin panel, background
import workers and a signed media proxy.

AniBox does **not** host any video. It indexes catalogue metadata from a public MovieBox
API, stores it in PostgreSQL, and streams playback through a signed proxy that talks to the
original CDN — MP4 with HTTP `Range`, HLS with rewritten manifests.

---

## Table of contents

1. [Stack](#1-stack)
2. [Features](#2-features)
3. [File map](#3-file-map)
4. [Quick start (Docker)](#4-quick-start-docker)
5. [Local development](#5-local-development)
6. [Environment variables](#6-environment-variables)
7. [How the data source works](#7-how-the-data-source-works)
8. [How the media proxy works](#8-how-the-media-proxy-works)
9. [Background workers](#9-background-workers)
10. [Admin panel](#10-admin-panel)
11. [Database schema](#11-database-schema)
12. [API reference](#12-api-reference)
13. [Search (Meilisearch)](#13-search-meilisearch)
14. [Deployment notes](#14-deployment-notes)
15. [Troubleshooting](#15-troubleshooting)
16. [Legal](#16-legal)

---

## 1. Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, React 19, Server Components) |
| Language | TypeScript 5.7 (strict) |
| Styling | Tailwind CSS 3.4 + custom design tokens |
| Database | PostgreSQL 16 + Prisma 6 |
| Cache / rate limit | Redis 7 (ioredis) |
| Queue | BullMQ 5 (separate worker process) |
| Auth | NextAuth v5 (Auth.js) — credentials + Prisma adapter |
| Search | Meilisearch v1.11 |
| Player | hls.js 1.5 + native HLS fallback |
| Edge | Nginx (Range pass-through, no buffering on media) |
| Packaging | Docker Compose (web / worker / postgres / redis / meilisearch / nginx) |

---

## 2. Features

### Public site
- **Home** — hero carousel + auto-generated rails from the upstream home feed.
- **Latest** — cursor-paginated newest releases.
- **Genres** — genre grid, per-genre listings.
- **Search** — full-text search (Meilisearch first, upstream fallback).
- **Title page** — backdrop, poster, rating, synopsis, genre chips, season tabs, episode list.
- **Season / episode** — season selector with deep links (`/title/slug?season=2`).
- **Watch page** — the player plus the episode rail.
- **Watchlist** — per-user saved titles (auth required).
- **18+ gate** — cookie-based age confirmation; adult titles are flagged at import time.
- **Comments** — per title, threaded one level deep, moderated.
- **Dark theme**, mobile-first, 2-column poster grid on phones, zero horizontal overflow.

### Player
- HLS via `hls.js` with Safari native fallback.
- **Source switch** — every mirror the crawler found, ordered by quality.
- **Quality menu** — driven by the HLS level list (`Auto` + every rendition).
- **Subtitles** — WebVTT tracks from the source, on/off per language.
- **Resume** — server-side progress for signed-in users, `localStorage` for guests.
- **Next episode** — one click, keeps season/episode in the URL.
- **Failover** — a fatal HLS error switches to the next mirror automatically; after all
  mirrors fail the overlay offers "Switch mirror" and "Open in player" (direct URL).
- Keyboard: `Space`/`K` play-pause, `←`/`→` ±10s, `M` mute, `F` fullscreen.

### Admin panel (`/admin`)
Dashboard, sources & mirrors (with health checks), import queue, review queue, title editor,
users (roles/bans), comment moderation, ads, settings, audit log.

### Automation
- Incremental import every 30 minutes (repeatable BullMQ job).
- Source health check every 15 minutes.
- Dead-link scan every 6 hours.
- Full search re-index nightly at 04:00.

---

## 3. File map

```
anibox/
├── docker-compose.yml
├── Dockerfile                     # Next.js standalone image
├── Dockerfile.worker              # BullMQ worker image
├── nginx/nginx.conf               # Range-aware edge config
├── .env.example
├── prisma/
│   ├── schema.prisma              # 18 models
│   └── seed.ts                    # admin user, source, mirrors, settings, genres
├── scripts/
│   └── index-search.ts            # one-shot Meilisearch reindex
└── src/
    ├── app/
    │   ├── layout.tsx  globals.css  page.tsx  not-found.tsx
    │   ├── latest/  genres/  genre/[slug]/  search/
    │   ├── title/[slug]/  title/[slug]/season/[season]/
    │   ├── watch/[slug]/  watchlist/  18plus/  login/
    │   ├── robots.ts  sitemap.ts
    │   ├── admin/                 # layout + 10 pages
    │   └── api/
    │       ├── auth/[...nextauth]/
    │       ├── home/ latest/ search/ genres/ genre/[slug]/
    │       ├── titles/[slug]/ play/ watchlist/ progress/ comments/
    │       ├── proxy/hls/  proxy/file/
    │       └── admin/{stats,sources,mirrors,imports,review,titles,users,comments,ads,settings,logs}
    ├── components/
    │   ├── SiteHeader  SiteFooter  SearchBox  SessionProvider
    │   ├── Hero  SectionRow  PosterCard  PosterGrid  Pagination
    │   ├── Player  EpisodeList  WatchlistButton  Comments  AdultGate
    │   └── admin/{AdminShell,ui}
    ├── lib/
    │   ├── env  prisma  redis  cache  ratelimit  logger  utils  client
    │   ├── auth  meili  sign  api  audit
    │   ├── catalog.ts             # DB <-> upstream sync + read models
    │   ├── media/proxy.ts         # HLS rewrite + Range streaming
    │   └── source/{types,moviebox,registry}.ts
    └── worker/
        ├── index.ts  queues.ts
        └── jobs/{import,enrich,health,deadlink,search}.ts
```

---

## 4. Quick start (Docker)

```bash
git clone <your-repo> anibox && cd anibox
cp .env.example .env

# generate two secrets
sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^PROXY_SIGNING_SECRET=.*|PROXY_SIGNING_SECRET=$(openssl rand -hex 32)|" .env
sed -i "s|^MEILISEARCH_KEY=.*|MEILISEARCH_KEY=$(openssl rand -hex 16)|" .env

docker compose up -d --build
docker compose logs -f web
```

Then open <http://localhost> and sign in at `/login` with:

```
email:    admin@anibox.local
password: admin12345
```

> Change these in `.env` **before** the first `up`. The seed only runs once.

Kick off the first crawl: **Admin → Import queue → Full catalogue** (start with 5 pages).

---

## 5. Local development

```bash
# 1. infrastructure only
docker compose up -d postgres redis meilisearch

# 2. app
cp .env.example .env
# point DATABASE_URL/REDIS_URL/MEILISEARCH_HOST at localhost
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts

# 3. two terminals
npm run dev          # http://localhost:3000
npm run worker       # BullMQ worker
```

Useful scripts:

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server on :3000 |
| `npm run worker` | BullMQ worker (tsx) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | `prisma generate && next build` |
| `npm run db:push` | Push schema without migrations |
| `npm run db:migrate` | `prisma migrate deploy` |
| `npm run db:seed` | Seed admin/source/genres |
| `npm run search:index` | Reindex every published title |

---

## 6. Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `APP_URL` | `http://localhost:3000` | Canonical URL (sitemap, callbacks) |
| `AUTH_SECRET` | — | **Required.** NextAuth JWT signing secret (32+ chars) |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `REDIS_URL` | — | Redis connection string |
| `MEILISEARCH_HOST` | `http://localhost:7700` | Search engine |
| `MEILISEARCH_KEY` | — | Master key |
| `MOVIEBOX_MIRRORS` | `h5-api.aoneroom.com,…` | Comma-separated upstream hosts, tried in order |
| `MOVIEBOX_API_PREFIX` | `/wefeed-h5api-bff` | API path prefix |
| `MOVIEBOX_LANG` | `en` | Sent as `X-Request-Lang` |
| `MOVIEBOX_TIMEZONE` | `Asia/Dhaka` | Sent inside `X-Client-Info` |
| `MOVIEBOX_RATE_LIMIT` | `8` | Upstream requests per second per host |
| `MOVIEBOX_TOKEN_TTL` | `604800` | Bearer-token cache TTL (seconds) |
| `PROXY_SIGNING_SECRET` | — | **Required.** HMAC for `/api/proxy/*` links |
| `PROXY_MAX_REDIRECTS` | `3` | Redirect hops followed upstream |
| `POSTGRES_USER/PASSWORD/DB` | `anibox` | Compose database credentials |

Everything is validated at boot by `src/lib/env.ts` (Zod). A bad value fails loudly instead
of silently serving a half-broken site.

---

## 7. How the data source works

MovieBox exposes a JSON BFF, not HTML — so there is no scraping, no headless browser and no
CSS selectors to break.

### 7.1 Authentication

The API issues a JWT in the **response header** `x-user`:

```json
{ "token": "eyJhbGciOi...", "userId": "8291...", "userType": 0, "appType": 3 }
```

AniBox caches it in Redis under `mb:token:<host>` (default 7 days) and sends it back as:

```
Authorization: Bearer <token>
X-Client-Info: {"timezone":"Asia/Dhaka"}
X-Request-Lang: en
X-No-High-Risk-Restrict: 0
```

Anonymous requests fall back to `X-Client-Token: <epoch>,<md5(reverse(epoch))>` — the same
scheme the web client uses.

**Invalid token** (`code: 400`, `reason: PARAMS_ERROR`, `message: invalid token`) is handled
transparently: drop the cached token, mint a new one, replay the request once. This is in
`MovieBoxClient.request()`.

### 7.2 Endpoints used

| Purpose | Call |
|---|---|
| Token bootstrap + home rails | `GET /home` |
| Newest releases | `GET /subject/recently-updated?page=&perPage=` |
| Browse / catalogue | `GET /filter` |
| Search | `POST /subject/search` `{keyword,page,perPage,subjectType}` |
| Title detail + seasons | `GET /detail?subjectId=&detailPath=` |
| Episode streams | `GET /subject/play?subjectId=&se=&ep=&streamSignType=1&supportCodecs[h264]=1` |
| Playback CDN domain | `GET /media-player/get-domain` |

`/subject/play` returns `{ streams[], hls[], dash[], hasResource }`. `normalizeStreams()`
detects the format from the URL (`.m3u8` → HLS, `.mp4` → progressive, `.mpd` → DASH) and
sorts by quality.

### 7.3 The play domain → `Referer`

The CDN rejects requests without the right `Referer`. AniBox calls
`/media-player/get-domain` (cached 6 h in Redis, mirrored to `Source.playDomain`) and sends
that value as `Referer` on **every** manifest and segment fetch.

### 7.4 Mirrors & failover

`Source` holds the primary host, `Mirror` holds alternates. `withFailover()`:

1. builds the candidate list (primary first, then mirrors that aren't `DOWN`),
2. tries each in order,
3. records `UP` + latency on success, `DOWN` + `failCount++` on failure,
4. throws only when every candidate failed.

So one dead host never takes the site down — the next request skips it.

### 7.5 Rate limiting & caching

- Token-bucket per host (`MOVIEBOX_RATE_LIMIT`, default 8 req/s) — stays polite, avoids 429.
- Read-through cache: in-process → Redis → upstream, with per-endpoint TTLs
  (home 300 s, latest 180 s, detail 300 s, search 120 s, play 60 s).
- Redis outage degrades to memory cache instead of failing the request.

---

## 8. How the media proxy works

The browser never sees the upstream host.

```
Browser ──▶ /api/proxy/hls?t=<signed>   ──▶ upstream .m3u8  (rewritten)
        └─▶ /api/proxy/file?t=<signed>  ──▶ upstream .mp4/.ts (Range pass-through)
```

### 8.1 Signed URLs

A `<video>` element cannot send an `Authorization` header, so the proxy would otherwise be
an open relay. Every URL is HMAC-signed:

```
t = base64url(url) + "." + exp + "." + HMAC-SHA256(url|exp, PROXY_SIGNING_SECRET)
```

Expired or tampered tokens get `403`. Default TTL: 6 hours (`signUrl`).

### 8.2 HLS rewriting

`rewriteManifest()` walks the playlist line by line:

- `#EXT-X-KEY`, `#EXT-X-MAP`, `#EXT-X-MEDIA` → rewrite the `URI="…"` attribute;
- every non-comment line (segments, variant playlists) → resolve against the manifest URL,
  then proxy it;
- `.m3u8` targets stay on `/api/proxy/hls`, everything else goes to `/api/proxy/file`.

Relative URLs (`seg-1.ts`, `../keys/k1`) are resolved with `new URL(uri, base)` first, so
nested playlists keep working.

### 8.3 MP4 / TS with Range

`proxyMedia()` forwards the client's `Range` header upstream and mirrors back
`206`, `Content-Range`, `Content-Length`, `Accept-Ranges`. The body is streamed, never
buffered — a 4K episode is multiple gigabytes.

Nginx is configured with `proxy_buffering off` and `proxy_request_buffering off` for both
proxy locations (`nginx/nginx.conf`), so seeks are instant.

### 8.4 Redirects

Upstream 3xx responses are followed manually up to `PROXY_MAX_REDIRECTS` (default 3), which
matters because CDNs frequently bounce to a signed edge host.

---

## 9. Background workers

`src/worker/index.ts` boots five BullMQ workers on one Redis connection.

| Queue | Job | Trigger | What it does |
|---|---|---|---|
| `import` | `import` | Admin "Full/Incremental" | Pages the catalogue, upserts titles, deep-syncs the first few, flags adult titles into the review queue |
| `enrich` | `enrich` | On demand | Re-fetches `/detail`, fills seasons/episodes/metadata |
| `health` | `health` | `*/15 * * * *` | Pings every mirror, updates `Source.health` / `Mirror.latencyMs` |
| `deadlink` | `deadlink` | `0 */6 * * *` | Range-probes stored streams, marks `DEAD` after failure |
| `search` | `search` | `0 4 * * *` | Reindexes every published title into Meilisearch |

Progress is written back to `ImportJob` (`processed`, `failed`, `page`, `status`), so the
admin UI can show a live bar and allow cancellation (`status = CANCELLED` is checked between
pages).

Retries: 3 attempts with exponential backoff; completed jobs are pruned after 24 h.

---

## 10. Admin panel

| Page | Route | Capability |
|---|---|---|
| Dashboard | `/admin` | Counts + recent import jobs + source health |
| Sources | `/admin/sources` | Add/enable sources, add/remove mirrors, run health check |
| Import queue | `/admin/imports` | Enqueue incremental/full crawls, watch progress, cancel |
| Review queue | `/admin/review` | Approve/hide flagged (adult/ambiguous) titles |
| Titles | `/admin/titles` | Search, paginate, open editor |
| Title editor | `/admin/titles/[id]` | Name, synopsis, poster, backdrop, year, rating, status, genre, delete |
| Users | `/admin/users` | Search, change role, ban/unban |
| Comments | `/admin/comments` | Filter by status, approve, delete |
| Ads | `/admin/ads` | CRUD for `header / sidebar / pre-roll / footer` slots |
| Settings | `/admin/settings` | Site name, tagline, comments, registration, intervals |
| Audit log | `/admin/logs` | Every destructive action, filtered by action |

Guarded by `app/admin/layout.tsx` (session + role) **and** each route handler calls
`requireAdminApi()` — the UI guard alone is never trusted.

Roles: `USER` < `MODERATOR` < `ADMIN`. Editing roles/bans requires `ADMIN`.

---

## 11. Database schema

18 models:

- **Auth** — `User`, `Account`, `Session`, `VerificationToken`
- **Source** — `Source`, `Mirror`
- **Catalogue** — `Genre`, `Title`, `Season`, `Episode`, `Stream`, `Subtitle`
- **User activity** — `Watchlist`, `WatchProgress`, `Comment`
- **Ops** — `Ad`, `Setting`, `AuditLog`, `ImportJob`, `ReviewItem`

Key constraints:

- `Title @@unique([sourceId, remoteId])` — idempotent upserts.
- `Title.slug` is unique and **stable** (generated once as `name-<id6>`, then frozen).
- `Season @@unique([titleId, number])`, `Episode @@unique([seasonId, number])`.
- `WatchProgress @@unique([userId, episodeId])` — one resume point per episode.
- `Mirror @@unique([sourceId, url])`.

---

## 12. API reference

### Public

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/home` | Hero + rails |
| `GET` | `/api/latest?page=` | Newest releases |
| `GET` | `/api/search?q=&page=` | Search |
| `GET` | `/api/genres` | Genre list with counts |
| `GET` | `/api/genre/:slug?page=` | Titles in a genre |
| `GET` | `/api/titles/:slug` | Title + seasons + episodes |
| `GET` | `/api/play?slug=&season=&episode=` | Resolved, signed playback bundle |
| `GET` | `/api/proxy/hls?t=` | Rewritten HLS manifest |
| `GET/HEAD` | `/api/proxy/file?t=` | Range-aware media stream |
| `GET` | `/api/comments?slug=` | Approved comments |
| `POST` | `/api/comments` | Create comment (auth) |
| `GET/POST/DELETE` | `/api/watchlist` | Watchlist (auth) |
| `GET/POST` | `/api/progress` | Resume point (auth) |

All JSON routes return `{ ok: boolean, data?: T, error?: string }`.

### Admin (`requireAdminApi`)

`/api/admin/{stats,sources,mirrors,imports,review,titles,titles/:id,users,comments,ads,settings,logs}`

### Auth

`/api/auth/[...nextauth]` — NextAuth handlers.

---

## 13. Search (Meilisearch)

- Index: `titles`, primary key `id`.
- Searchable: `name`, `originalName`, `overview`, `genres`.
- Filterable: `isAdult`, `genres`, `type`, `year`.
- Sortable: `popularity`, `year`, `rating`.

Settings are applied lazily (`ensureIndex()`), documents are pushed on import
(`indexTitles()`), and `npm run search:index` rebuilds everything from Postgres.

If Meilisearch is unreachable the site still works — `searchRemote()` falls back to the
upstream API.

---

## 14. Deployment notes

### Behind Nginx (recommended)

`nginx/nginx.conf` already handles the two things that break video sites:

1. **No buffering** on `/api/proxy/*` — otherwise Range requests stall.
2. **`Range` / `If-Range` forwarded** and `Content-Range` exposed via CORS.

Set `APP_URL` to the public origin so `sitemap.xml` and auth callbacks are correct, and
terminate TLS in front (Certbot / Cloudflare / your load balancer).

### Scale-out

- `web` is stateless → run as many replicas as you like.
- `worker` is safe to run multiple instances (BullMQ locks jobs).
- Redis is the only shared coordination point.

### Backups

```bash
docker compose exec postgres pg_dump -U anibox anibox | gzip > anibox-$(date +%F).sql.gz
```

Posters live on the upstream CDN, so a database dump is a complete backup.

### Resource guidance

| Users | CPU | RAM |
|---|---|---|
| < 1k | 2 vCPU | 2 GB |
| 1–10k | 4 vCPU | 4 GB |
| 10k+ | 8 vCPU | 8 GB + Redis replica |

Bandwidth is the real cost: every streamed byte flows through the proxy.

---

## 15. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Home page shows "Catalogue is warming up" | Upstream unreachable / all mirrors down | `docker compose logs worker`, check Admin → Sources → Health check |
| `invalid token` in worker logs | Cached token expired early | Automatic — the client refreshes and retries. Persistent? Wipe `mb:token:*` in Redis |
| Player shows "No playable source" | `/subject/play` returned `hasResource: false` | Upstream gates streams behind a login/ad-unlock for anonymous tokens. Set `MOVIEBOX_TOKEN` to a token from an entitled session, then restart `web` |
| Video 403s in console | Missing/incorrect `Referer` | Check `/media-player/get-domain` response; `PROXY_*` secrets must be stable |
| Seeking is slow | Nginx buffering | Confirm `proxy_buffering off` is active for `/api/proxy/file` |
| Search returns nothing | Index not built | `npm run search:index` |
| `prisma` errors on boot | Migration not applied | `docker compose run --rm migrate` |
| Login loops | `AUTH_SECRET` changed | Clear cookies, sign in again |

---

## 16. Legal

AniBox is a **self-hosted indexing front-end**. It stores no media files; playback is proxied
from third-party CDNs.

The operator of an instance is solely responsible for:

- the content it indexes,
- the jurisdiction it runs in,
- honouring takedown requests (set `DMCA_EMAIL` and add it to the footer).

The software is provided as-is, without warranty. Don't run it somewhere that makes you a
copyright infringer.
