import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async headers() {
    return ["/assets/:path*", "/fonts/:path*", "/sounds/:path*"].map(source => ({
      source,
      headers: [{key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800"}],
    }));
  },
};

export default nextConfig;
