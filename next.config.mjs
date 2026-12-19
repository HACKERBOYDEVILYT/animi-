/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  serverExternalPackages: ["bullmq", "ioredis", "@prisma/client", "bcryptjs"],
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.aoneroom.com" },
      { protocol: "https", hostname: "pbcdn.aoneroom.com" },
      { protocol: "https", hostname: "pbcdnw.aoneroom.com" },
      { protocol: "https", hostname: "pacdn.aoneroom.com" }
    ]
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
    cpus: 2
  },
  async headers() {
    return [
      {
        source: "/api/proxy/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }]
      }
    ];
  }
};

export default nextConfig;
