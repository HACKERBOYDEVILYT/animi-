import { nowSeason, topAnime } from "@/lib/jikan";
import Card from "@/components/Card";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [s, t] = await Promise.all([nowSeason(), topAnime()]);
  return <main><h2>ei season e</h2>
    <div className="grid">{s.data.map((a: any) => <Card key={a.mal_id} a={a} />)}</div>
    <h2>top rated</h2>
    <div className="grid">{t.data.map((a: any) => <Card key={a.mal_id} a={a} />)}</div>
  </main>;
}
