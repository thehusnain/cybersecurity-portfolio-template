import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  async redirects() {
    // Keep the sign-in form and its path-scoped session on the same URL.
    return [{ source: "/sh3%21ff-c0ntr0l", destination: "/sh3!ff-c0ntr0l", permanent: false }];
  },
  async headers() {
    return ["/assets/:path*", "/fonts/:path*", "/sounds/:path*"].map(source => ({
      source,
      headers: [{key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800"}],
    }));
  },
};

export default nextConfig;
