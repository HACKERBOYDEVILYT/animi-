import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
const ALLOW = new Set((process.env.HLS_ALLOW_HOSTS || "hianime.to,megacloud.tv,megacloud.blog,jcloud.to,rapid-cloud.co,akamaized.net,cloudfront.net,b-cdn.net,workers.dev").split(",").map(x => x.trim().toLowerCase()).filter(Boolean));
function private4(ip: string) {
  const p = ip.split(".").map(Number);
  return p.length !== 4 || p[0] === 0 || p[0] === 10 || p[0] === 127 ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) ||
    (p[0] === 169 && p[1] === 254) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
}
function privateIp(ip: string) {
  if (isIP(ip) === 4) return private4(ip);
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) { const m = v.slice(7); if (isIP(m) === 4) return private4(m); }
    return v === "::" || v === "::1" || /^(fc|fd|fe[89ab])/i.test(v);
  }
  return true;
}
function allowed(host: string) { return ALLOW.has(host) || [...ALLOW].some(d => host.endsWith("." + d)); }
export async function assertSafe(raw: string) {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("bad url"); }
  if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) throw new Error("bad URL scheme or credentials");
  if (u.port && !["80", "443"].includes(u.port)) throw new Error("bad port");
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!allowed(host)) throw new Error("host not allowlisted");
  if (isIP(host)) { if (privateIp(host)) throw new Error("private IP"); return u; }
  const records = await lookup(host, { all: true, verbatim: true });
  if (!records.length || records.some(x => privateIp(x.address))) throw new Error("unsafe DNS");
  return u;
}
export async function safeFetch(raw: string) {
  let u = await assertSafe(raw);
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(15000), headers: { "user-agent": "Mozilla/5.0", referer: "https://hianime.to/", origin: "https://hianime.to" } });
    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.get("location");
      if (!loc) return r;
      u = await assertSafe(new URL(loc, u).href);
      continue;
    }
    return r;
  }
  throw new Error("too many redirects");
}
