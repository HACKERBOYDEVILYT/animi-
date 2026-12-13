import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const b = await req.json();
    if (b.action === "source") {
      const malId = Number(b.malId), episode = Number(b.episode), embed = String(b.embed || "");
      if (!Number.isSafeInteger(malId) || malId <= 0 || !Number.isSafeInteger(episode) || episode <= 0 || embed.length > 4096)
        return NextResponse.json({ error: "invalid source data" }, { status: 400 });
      let u: URL; try { u = new URL(embed); } catch { return NextResponse.json({ error: "invalid URL" }, { status: 400 }); }
      if (!["https:", "http:"].includes(u.protocol)) return NextResponse.json({ error: "bad scheme" }, { status: 400 });
      await db.source.upsert({ where: { malId_episode: { malId, episode } }, update: { embed: u.href }, create: { malId, episode, embed: u.href } });
      return NextResponse.json({ ok: true });
    }
    if (b.action === "del") {
      const malId = Number(b.malId), episode = Number(b.episode);
      if (!Number.isSafeInteger(malId) || malId <= 0 || !Number.isSafeInteger(episode) || episode <= 0) return NextResponse.json({ error: "invalid key" }, { status: 400 });
      await db.source.deleteMany({ where: { malId, episode } }); return NextResponse.json({ ok: true });
    }
    if (b.action === "done") {
      const id = Number(b.id); if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "invalid id" }, { status: 400 });
      await db.report.updateMany({ where: { id }, data: { done: true } }); return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "bad action" }, { status: 400 });
  } catch { return NextResponse.json({ error: "admin action failed" }, { status: 500 }); }
}
