# AniVerse

Next.js anime discovery and episode interface using Jikan metadata, configurable source resolution, an HLS proxy, admin tools, and a Capacitor Android shell.

## Setup
- Node.js 20+
- PostgreSQL
- Copy .env.example to .env and configure DATABASE_URL, ADMIN_PASSWORD, ADMIN_TOKEN.
- Run npm install, npx prisma db push, then npm run dev.

## Vercel
Configure DATABASE_URL, ADMIN_PASSWORD, ADMIN_TOKEN, HIANIME_BASE, HLS_ALLOW_HOSTS, EMBED_TEMPLATE (optional), and NEXT_PUBLIC_SITE_NAME. Deploy from this repository root with npx vercel --prod.

## Android
Set the GitHub Actions repository secret CAP_URL to the HTTPS URL of the deployed AniVerse site. Run the apk workflow manually for a debug APK artifact or push a v* tag to attach it to a GitHub Release.

## Security
Never commit .env or production secrets. HLS requests are restricted to HLS_ALLOW_HOSTS. Admin APIs verify the admin cookie server-side. The in-memory login throttle is best-effort only on serverless deployments; use a shared rate-limit store for production. Use only streaming sources you are authorized to access and distribute.
