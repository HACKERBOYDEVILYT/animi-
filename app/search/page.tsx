import Card from "@/components/Card";
import { search } from "@/lib/jikan";
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q || "";
  const r = q ? await search(q) : { data: [] };
  return <main><h2>"{q}" — {r.data.length} result</h2>
    <div className="grid">{r.data.map((a: any) => <Card key={a.mal_id} a={a} />)}</div></main>;
}
