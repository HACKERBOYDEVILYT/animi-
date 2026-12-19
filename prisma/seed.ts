import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const MIRRORS = (process.env.MOVIEBOX_MIRRORS ?? "https://h5-api.aoneroom.com,https://h5-api-test.aoneroom.com")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const DEFAULT_SETTINGS: Record<string, unknown> = {
  siteName: "AniBox",
  tagline: "Stream everything. Own nothing.",
  adultEnabled: true,
  adultPasswordProtected: false,
  commentsEnabled: true,
  registrationOpen: true,
  importIntervalMinutes: 30,
  healthCheckIntervalMinutes: 15,
  deadlinkIntervalMinutes: 360,
  autoPublish: true,
  posterCdn: ""
};

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@anibox.local").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";

  const admin = await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: {
      email,
      name: "Administrator",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(password, 12),
      emailVerified: new Date()
    }
  });

  const source = await prisma.source.upsert({
    where: { slug: "moviebox" },
    update: {},
    create: {
      name: "MovieBox",
      slug: "moviebox",
      baseUrl: MIRRORS[0] ?? "https://h5-api.aoneroom.com",
      apiPrefix: process.env.MOVIEBOX_API_PREFIX ?? "/wefeed-h5api-bff",
      lang: process.env.MOVIEBOX_LANG ?? "en",
      timezone: process.env.MOVIEBOX_TIMEZONE ?? "Asia/Dhaka",
      priority: 0
    }
  });

  for (const [index, url] of MIRRORS.entries()) {
    await prisma.mirror.upsert({
      where: { sourceId_url: { sourceId: source.id, url } },
      update: {},
      create: {
        sourceId: source.id,
        url,
        label: index === 0 ? "primary" : `mirror-${index}`,
        sort: index
      }
    });
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value: value as never }
    });
  }

  const genres = [
    "Action",
    "Adventure",
    "Animation",
    "Anime",
    "Comedy",
    "Crime",
    "Documentary",
    "Drama",
    "Fantasy",
    "Horror",
    "Mystery",
    "Romance",
    "Sci-Fi",
    "Thriller",
    "Adult"
  ];

  for (const [index, name] of genres.entries()) {
    await prisma.genre.upsert({
      where: { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
      create: {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        isAdult: name === "Adult",
        sort: index,
        sourceId: source.id
      }
    });
  }

  console.log(`[seed] admin=${admin.email} source=${source.slug} mirrors=${MIRRORS.length}`);
}

main()
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
