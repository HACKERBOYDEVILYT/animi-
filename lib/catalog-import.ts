import { db } from "@/lib/db";

type Normalized = {
  provider: string; externalId: string; kind: string; title: string;
  originalTitle?: string | null; overview?: string | null; poster?: string | null;
  backdrop?: string | null; releaseDate?: Date | null; status?: string | null;
  rating?: number | null; popularity?: number | null; language?: string | null;
  adult?: boolean; externalUrl?: string | null; genres: string[];
};

const ANILIST = String.raw\`query ($page: Int!, $perPage: Int!) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, sort: POPULARITY_DESC) {
      id title { romaji english native } description(asHtml: false)
      coverImage { extraLarge large } bannerImage genres averageScore
      popularity status startDate { year month day } seasonYear format isAdult siteUrl
    }
  }
}\`;

function dateOf(y?: number, m?: number, d?: number): Date | null {
  if (!y || !m || !d) return null;
  const value = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(value.getTime()) ? null : value;
}
function clean(value: unknown, max = 12000): string | null {
  if (typeof value !== "string") return null;
  const v = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return v ? v.slice(0, max) : null;
}
async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("metadata provider returned " + response.status);
  return response.json();
}
async function anilistPage(page: number): Promise<Normalized[]> {
  const body = await requestJson("https://graphql.anilist.co", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query: ANILIST, variables: { page, perPage: 50 } }),
  });
  if (body.errors?.length) throw new Error("AniList GraphQL error");
  return (body.data?.Page?.media || []).map((m: any) => ({
    provider: "anilist", externalId: String(m.id), kind: "ANIME",
    title: clean(m.title?.english) || clean(m.title?.romaji) || "Untitled",
    originalTitle: clean(m.title?.native), overview: clean(m.description),
    poster: m.coverImage?.extraLarge || m.coverImage?.large || null,
    backdrop: m.bannerImage || null,
    releaseDate: dateOf(m.startDate?.year, m.startDate?.month, m.startDate?.day),
    status: m.status || null,
    rating: typeof m.averageScore === "number" ? m.averageScore / 10 : null,
    popularity: typeof m.popularity === "number" ? m.popularity : null,
    language: "ja", adult: Boolean(m.isAdult), externalUrl: m.siteUrl || null,
    genres: Array.isArray(m.genres) ? m.genres.filter((x: unknown) => typeof x === "string") : [],
  }));
}
async function tmdbPage(page: number, media: "movie" | "tv"): Promise<Normalized[]> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error("TMDB_READ_ACCESS_TOKEN is not configured");
  const headers = { Authorization: "Bearer " + token, accept: "application/json" };
  const [items, genreData] = await Promise.all([
    requestJson("https://api.themoviedb.org/3/discover/" + media + "?include_adult=false&include_video=false&language=en-US&page=" + page + "&sort_by=popularity.desc", { headers }),
    requestJson("https://api.themoviedb.org/3/genre/" + media + "/list?language=en", { headers }),
  ]);
  const names = new Map<number, string>((genreData.genres || []).map((g: any) => [Number(g.id), String(g.name)]));
  return (items.results || []).map((m: any) => ({
    provider: "tmdb", externalId: String(m.id), kind: media.toUpperCase(),
    title: clean(media === "movie" ? m.title : m.name) || "Untitled",
    originalTitle: clean(media === "movie" ? m.original_title : m.original_name),
    overview: clean(m.overview), poster: m.poster_path ? "https://image.tmdb.org/t/p/w500" + m.poster_path : null,
    backdrop: m.backdrop_path ? "https://image.tmdb.org/t/p/w1280" + m.backdrop_path : null,
    releaseDate: m.release_date || m.first_air_date ? new Date((m.release_date || m.first_air_date) + "T00:00:00.000Z") : null,
    status: null, rating: typeof m.vote_average === "number" ? m.vote_average : null,
    popularity: typeof m.popularity === "number" ? m.popularity : null,
    language: m.original_language || null, adult: false,
    externalUrl: "https://www.themoviedb.org/" + media + "/" + m.id,
    genres: (m.genre_ids || []).map((id: number) => names.get(Number(id))).filter(Boolean) as string[],
  }));
}
async function saveItems(items: Normalized[]) {
  let imported = 0, failed = 0;
  for (const item of items) {
    try {
      await db.$transaction(async (tx) => {
        const content = await tx.content.upsert({
          where: { provider_externalId: { provider: item.provider, externalId: item.externalId } },
          update: {
            kind: item.kind, title: item.title, originalTitle: item.originalTitle,
            overview: item.overview, poster: item.poster, backdrop: item.backdrop,
            releaseDate: item.releaseDate, status: item.status, rating: item.rating,
            popularity: item.popularity, language: item.language, adult: item.adult ?? false,
            externalUrl: item.externalUrl,
          },
          create: {
            provider: item.provider, externalId: item.externalId, kind: item.kind,
            title: item.title, originalTitle: item.originalTitle, overview: item.overview,
            poster: item.poster, backdrop: item.backdrop, releaseDate: item.releaseDate,
            status: item.status, rating: item.rating, popularity: item.popularity,
            language: item.language, adult: item.adult ?? false, externalUrl: item.externalUrl,
          },
        });
        await tx.contentGenre.deleteMany({ where: { contentId: content.id } });
        for (const rawName of item.genres) {
          const name = clean(rawName, 80);
          if (!name) continue;
          const genre = await tx.genre.upsert({ where: { name }, update: {}, create: { name } });
          await tx.contentGenre.create({ data: { contentId: content.id, genreId: genre.id } });
        }
      });
      imported++;
    } catch { failed++; }
  }
  return { imported, failed };
}

export async function runMetadataImport(provider: "anilist" | "tmdb", mediaKind: "anime" | "movie" | "tv", page: number) {
  if (!Number.isInteger(page) || page < 1 || page > 500) throw new Error("page must be between 1 and 500");
  if (provider === "anilist" && mediaKind !== "anime") throw new Error("AniList import supports anime only");
  const job = await db.importJob.create({ data: { provider, mediaKind, page, status: "running" } });
  try {
    const items = provider === "anilist" ? await anilistPage(page) : await tmdbPage(page, mediaKind as "movie" | "tv");
    const result = await saveItems(items);
    await db.importJob.update({ where: { id: job.id }, data: { ...result, status: "completed", finishedAt: new Date() } });
    return { jobId: job.id, ...result, received: items.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : "import failed";
    await db.importJob.update({ where: { id: job.id }, data: { status: "failed", error: message.slice(0, 500), finishedAt: new Date() } });
    throw error;
  }
}
