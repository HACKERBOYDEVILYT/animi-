import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
const COOKIE = "av_admin";
export function tokenOk(value?: string | null) {
  const expected = process.env.ADMIN_TOKEN || "";
  if (!value || !expected) return false;
  const a = Buffer.from(value), b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
export async function requireAdmin() {
  return tokenOk((await cookies()).get(COOKIE)?.value);
}
export const isAdmin = requireAdmin;
export async function setAdmin(value: string) {
  const store = await cookies();
  if (!value) { store.delete(COOKIE); return; }
  store.set(COOKIE, process.env.ADMIN_TOKEN || "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14,
  });
}
