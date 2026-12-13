import { anime, episodes } from "@/lib/jikan";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [a, e] = await Promise.all([anime(Number(id)), episodes(Number(id))]);
  const d = a.data, eps = e.data || [];
  return <main><div className="hero">
    <img src={d.images?.jpg?.large_image_url || ""} alt={d.title || ""} />
    <div><h1>{d.title_english || d.title}</h1>
      <p className="meta">{d.type} · {d.status} · ★ {d.score ?? "—"} · {d.episodes || eps.length} ep</p>
      <p className="syn">{d.synopsis}</p>
      <p className="tags">{d.genres?.map((g: any) => g.name).join(" · ")}</p>
    </div></div><h2>episodes</h2>
    <div className="eps">{eps.length ? eps.map((x: any) => <a key={x.mal_id} href={`/watch/${id}/${x.mal_id}`}>{x.mal_id}</a>) :
      Array.from({ length: Math.min(d.episodes || 12, 200) }, (_, i) => <a key={i} href={`/watch/${id}/${i + 1}`}>{i + 1}</a>)}</div>
  </main>;
}
