import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async headers() {
    return ["/assets/desktop/:path*", "/assets/spider/:path*", "/assets/ctfs/:path*", "/assets/achievements/:path*", "/fonts/:path*", "/sounds/:path*"].map(source => ({
      source,
      headers: [{key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800"}],
    }));
  },
};

export default nextConfig;
