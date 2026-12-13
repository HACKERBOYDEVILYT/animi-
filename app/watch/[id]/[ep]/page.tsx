import Player from "@/components/Player";
import { anime } from "@/lib/jikan";
export default async function Page({ params }: { params: Promise<{ id: string; ep: string }> }) {
  const { id, ep } = await params;
  const a = (await anime(Number(id))).data;
  return <main><h1 className="wt">{a.title_english || a.title} — ep {ep}</h1>
    <Player malId={Number(id)} ep={Number(ep)} />
    <div className="pnav"><a href={`/watch/${id}/${Math.max(1, Number(ep) - 1)}`}>← age</a>
      <a href={`/anime/${id}`}>sob episode</a><a href={`/watch/${id}/${Number(ep) + 1}`}>porer →</a></div>
  </main>;
}
