import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 100);
  const type = ["ANIME", "MOVIE", "TV"].includes((params.type || "").toUpperCase()) ? (params.type || "").toUpperCase() : undefined;
  const items = await db.content.findMany({
    where: { adult: false, ...(q ? { title: { contains: q, mode: "insensitive" as const } } : {}), ...(type ? { kind: type } : {}) },
    orderBy: [{ popularity: "desc" }, { updatedAt: "desc" }], take: 60,
    include: { genres: { include: { genre: true } } },
  });
  return <main>
    <h1>Catalog</h1>
    <form action="/catalog" className="sf"><input name="q" defaultValue={q} placeholder="Search imported titles…" /><button>Search</button></form>
    <nav className="tabs"><Link href="/catalog">All</Link><Link href="/catalog?type=ANIME">Anime</Link><Link href="/catalog?type=MOVIE">Movies</Link><Link href="/catalog?type=TV">TV / Drama</Link></nav>
    <p>{items.length} titles shown</p><small>This product uses the TMDB API but is not endorsed or certified by TMDB.</small>
    <div className="grid">{items.map(item => <article className="card" key={item.id}>
      {item.poster ? <img src={item.poster} alt="" loading="lazy" /> : <div className="poster-placeholder">No poster</div>}
      <h3>{item.title}</h3><p>{item.kind} · {item.releaseDate?.getUTCFullYear() || "—"} · {item.provider}</p>
      <p>{item.genres.map(x => x.genre.name).join(" · ")}</p>
      {item.overview && <p>{item.overview.slice(0, 180)}{item.overview.length > 180 ? "…" : ""}</p>}
    </article>)}</div>
  </main>;
}
