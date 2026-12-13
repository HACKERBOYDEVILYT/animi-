import { NextRequest, NextResponse } from "next/server";
import { anime } from "@/lib/jikan";
import { resolve } from "@/lib/source";
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const malId = Number(p.get("malId")), ep = Number(p.get("ep"));
  if (!Number.isSafeInteger(malId) || malId <= 0 || !Number.isSafeInteger(ep) || ep <= 0)
    return NextResponse.json({ error: "bad params" }, { status: 400 });
  try {
    const a = await anime(malId);
    const r = await resolve(malId, a.data.title_english || a.data.title, ep);
    if (!r) return NextResponse.json({ error: "no source" }, { status: 404 });
    return NextResponse.json(r, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "source lookup failed" }, { status: 502 }); }
}
