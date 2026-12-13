import { NextRequest, NextResponse } from "next/server";
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const token = process.env.ADMIN_TOKEN || "";
  if (token && req.cookies.get("av_admin")?.value === token) return NextResponse.next();
  const u = new URL("/admin/login", req.url);
  u.searchParams.set("next", pathname);
  return NextResponse.redirect(u);
}
export const config = { matcher: ["/admin", "/admin/((?!login).*)"] };
