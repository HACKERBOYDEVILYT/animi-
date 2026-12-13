import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function POST(req: NextRequest) {
  try {
    const { malId, episode } = await req.json();
    const m = Number(malId), e = Number(episode);
    if (!Number.isSafeInteger(m) || m <= 0 || !Number.isSafeInteger(e) || e <= 0)
      return NextResponse.json({ error: "invalid report" }, { status: 400 });
    await db.report.create({ data: { malId: m, episode: e } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch { return NextResponse.json({ error: "could not save report" }, { status: 500 }); }
}
