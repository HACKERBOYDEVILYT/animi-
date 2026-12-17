# AniVerse

AniVerse is a Next.js anime discovery and metadata catalog with PostgreSQL/Prisma, an admin dashboard, and a Capacitor Android shell.

## Setup
- Node.js 20+
- PostgreSQL
- Copy `.env.example` to `.env` and configure `DATABASE_URL`, `ADMIN_PASSWORD`, and a random `ADMIN_TOKEN`.
- Optional: set `TMDB_READ_ACCESS_TOKEN` to enable movie and TV metadata imports. AniList anime metadata import does not need an API key.
- Run `npm install`, `npx prisma db push`, then `npm run dev`.

## Metadata catalog
- Open `/admin/login`, then `/admin/import` to import metadata.
- AniList imports anime; TMDB imports movies and TV/drama.
- Each page imports up to 20 records. Advance the page number to import more. Re-imports update existing records rather than creating duplicates.
- Imported titles appear at `/catalog`. Adult metadata is hidden from the public catalog by default.
- Metadata includes titles, alternate titles, synopsis, poster/backdrop, genres, ratings, popularity, release dates, and external reference links. Season and episode tables are available for later provider-specific detail sync.
- TMDB use requires following its API terms and attribution requirements. This product uses the TMDB API but is not endorsed or certified by TMDB.

## Vercel
Configure `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN`, `HIANIME_BASE`, `HLS_ALLOW_HOSTS`, `EMBED_TEMPLATE` (optional), `TMDB_READ_ACCESS_TOKEN` (optional), and `NEXT_PUBLIC_SITE_NAME`. Deploy from this repository root. After adding or changing Prisma models, run `npx prisma db push` against the production database before using the new features.

## Android
Set the GitHub Actions repository secret `CAP_URL` to the HTTPS URL of the deployed AniVerse website. Run the APK workflow manually or push a `v*` tag to attach a debug APK to a GitHub Release. Without `CAP_URL`, the generated shell only displays the local placeholder page.

## Security and media
Never commit `.env` or production secrets. Admin APIs verify the admin cookie server-side. The HLS proxy is restricted to `HLS_ALLOW_HOSTS`. Use only playback sources you are authorized to access and distribute; metadata imports do not download or host video files.
