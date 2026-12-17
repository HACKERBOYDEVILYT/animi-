import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { runMetadataImport } from "@/lib/catalog-import";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const provider = body.provider;
    const mediaKind = body.mediaKind;
    const page = Number(body.page ?? 1);
    if (!["anilist", "tmdb"].includes(provider) || !["anime", "movie", "tv"].includes(mediaKind) ||
        !Number.isSafeInteger(page) || page < 1 || page > 500) {
      return NextResponse.json({ error: "invalid import parameters" }, { status: 400 });
    }
    const result = await runMetadataImport(provider, mediaKind, page);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "import failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [jobs, counts] = await Promise.all([
    db.importJob.findMany({ orderBy: { startedAt: "desc" }, take: 20 }),
    db.content.groupBy({ by: ["provider", "kind"], _count: { _all: true } }),
  ]);
  return NextResponse.json({ jobs, counts });
}
