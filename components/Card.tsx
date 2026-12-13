export default function Card({ a }: { a: any }) {
  return <a className="card" href={`/anime/${a.mal_id}`}>
    <img src={a.images?.jpg?.large_image_url || ""} alt={a.title || ""} loading="lazy" />
    <span>{a.title_english || a.title}</span>
    <em>{a.score ? "★ " + a.score : "—"} · {a.episodes || "?"} ep</em>
  </a>;
}
