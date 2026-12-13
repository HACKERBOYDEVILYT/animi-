import { NextRequest, NextResponse } from "next/server";
import { safeFetch } from "@/lib/safe-fetch";
export const runtime = "nodejs";
const MAX_PL = 2_000_000;
export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u");
  if (!u) return new NextResponse("missing u", { status: 400 });
  let r: Response;
  try { r = await safeFetch(u); } catch { return new NextResponse("upstream URL rejected", { status: 400 }); }
  if (!r.ok) return new NextResponse("upstream error", { status: 502 });
  const ct = r.headers.get("content-type") || "";
  if (!ct.toLowerCase().includes("mpegurl"))
    return new NextResponse(r.body, { status: 200, headers: { "content-type": ct || "application/octet-stream", "cache-control": "no-store" } });
  const txt = await r.text();
  if (txt.length > MAX_PL) return new NextResponse("playlist too big", { status: 413 });
  const base = new URL(r.url || u);
  const proxy = (s: string) => `/api/hls?u=${encodeURIComponent(new URL(s, base).href)}`;
  const out = txt.split("\n").map(l => {
    const line = l.trim(); if (!line) return "";
    if (line.startsWith("#")) return line.replace(/URI="([^"]+)"/g, (_m, p) => `URI="${proxy(p)}"`);
    return proxy(line);
  }).join("\n");
  return new NextResponse(out, { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "no-store" } });
}
