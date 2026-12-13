import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { remotePatterns: [
    { protocol: "https", hostname: "cdn.myanimelist.net" },
    { protocol: "https", hostname: "api-cdn.myanimelist.net" },
    { protocol: "https", hostname: "img.youtube.com" }
  ] },
  async headers() { return [{ source: "/(.*)", headers: [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" }
  ] }]; }
};
export default nextConfig;
