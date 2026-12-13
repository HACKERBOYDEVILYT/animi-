const B = "https://api.jikan.moe/v4";
async function j<T>(p: string): Promise<T> {
  const r = await fetch(B + p, { next: { revalidate: 3600 } });
  if (!r.ok) throw new Error("jikan " + r.status);
  return r.json() as Promise<T>;
}
export const nowSeason = () => j<any>("/seasons/now?limit=24");
export const topAnime = () => j<any>("/top/anime?limit=24");
export const anime = (id: number) => j<any>(`/anime/${id}/full`);
export const episodes = (id: number) => j<any>(`/anime/${id}/episodes?page=1`);
export const search = (q: string) => j<any>(`/anime?q=${encodeURIComponent(q)}&limit=24`);
