import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // We generate PDFs server-side with Playwright; no client-side browser needed.
  eslint: { ignoreDuringBuilds: false },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.cloudflarestorage.com" },
    ],
  },
  // The PDF worker runs in-process in dev; in prod it may be a separate service.
  output: "standalone",
};

export default nextConfig;
