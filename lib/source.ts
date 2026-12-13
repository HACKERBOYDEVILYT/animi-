import { db } from "./db";
const BASE = process.env.HIANIME_BASE || "https://hianime.to";
const TPL = process.env.EMBED_TEMPLATE || "";
const H = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
  "x-requested-with": "XMLHttpRequest",
  referer: BASE + "/",
};
export type Resolved = { url: string; kind: "hls" | "iframe"; server: string };
async function ajax(path: string) {
  const r = await fetch(BASE + path, { headers: H, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("src " + r.status);
  return r.json();
}
async function manual(malId: number, ep: number): Promise<Resolved | null> {
  const m = await db.source.findUnique({ where: { malId_episode: { malId, episode: ep } } });
  if (!m?.embed) return null;
  const u = new URL(m.embed);
  if (!["http:", "https:"].includes(u.protocol)) return null;
  return u.pathname.includes(".m3u8")
    ? { url: u.href, kind: "hls", server: "manual" }
    : { url: u.href, kind: "iframe", server: "manual" };
}
export async function resolve(malId: number, title: string, ep: number): Promise<Resolved | null> {
  try { const m = await manual(malId, ep); if (m) return m; } catch {}
  try {
    const s = await ajax(`/ajax/v2/search?keyword=${encodeURIComponent(title)}`);
    const hit = s?.data?.animes?.[0];
    if (hit) {
      const e = await ajax(`/ajax/v2/anime/${hit.id}/episodes`);
      const list = e?.data?.episodes || [];
      const epId = list.find((x: any) => Number(x.number) === ep)?.episodeId ?? list[ep - 1]?.episodeId;
      if (epId) {
        const srv = await ajax(`/ajax/v2/episode/servers?episodeId=${encodeURIComponent(epId)}`);
        for (const x of [...(srv?.data?.sub || []), ...(srv?.data?.dub || [])]) {
          try {
            const src = await ajax(`/ajax/v2/episode/sources?id=${encodeURIComponent(x.serverId)}`);
            const link: string = src?.link || "";
            if (!link) continue;
            const u = new URL(link);
            if (!["http:", "https:"].includes(u.protocol)) continue;
            return { url: u.href, kind: u.pathname.includes(".m3u8") ? "hls" : "iframe", server: x.serverName || "HiAnime" };
          } catch { continue; }
        }
      }
      return { url: `${BASE}/watch/${hit.slug}?ep=${ep}`, kind: "iframe", server: "hianime" };
    }
  } catch {}
  if (TPL) {
    try {
      const u = new URL(TPL.replace("{mal}", String(malId)).replace("{ep}", String(ep)));
      if (["http:", "https:"].includes(u.protocol)) return { url: u.href, kind: "iframe", server: "template" };
    } catch {}
  }
  return { url: `${BASE}/search?keyword=${encodeURIComponent(title)}`, kind: "iframe", server: "search" };
}
