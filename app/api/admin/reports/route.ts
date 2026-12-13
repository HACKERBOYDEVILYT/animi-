import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await db.report.findMany({ where: { done: false }, orderBy: { createdAt: "desc" }, take: 100 }), { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "could not load reports" }, { status: 500 }); }
}
