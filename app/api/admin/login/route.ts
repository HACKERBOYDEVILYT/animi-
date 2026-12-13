import { NextRequest, NextResponse } from "next/server";
import { setAdmin, requireAdmin } from "@/lib/auth";
const hits = new Map<string, { n: number; t: number }>();
const MAX = 6, WIN = 5 * 60_000;
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const h = hits.get(ip), now = Date.now();
  if (h && now - h.t < WIN && h.n >= MAX) return NextResponse.redirect(new URL("/admin/login?e=slow", req.url));
  hits.set(ip, h && now - h.t < WIN ? { n: h.n + 1, t: h.t } : { n: 1, t: now });
  const f = await req.formData(), pw = String(f.get("password") || "");
  if (!process.env.ADMIN_PASSWORD || pw !== process.env.ADMIN_PASSWORD)
    return NextResponse.redirect(new URL("/admin/login?e=1", req.url));
  hits.delete(ip);
  await setAdmin("1");
  const next = String(f.get("next") || "/admin");
  return NextResponse.redirect(new URL(next.startsWith("/admin") ? next : "/admin", req.url));
}
export async function DELETE() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await setAdmin("");
  return NextResponse.json({ ok: true });
}
