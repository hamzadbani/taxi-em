import type { NextConfig } from "next";

const apiUpstream =
  process.env.API_UPSTREAM_URL || "http://127.0.0.1:9090";

const nextConfig: NextConfig = {
  basePath: "/dashboard",
  turbopack: {
    root: process.cwd(),
  },
  /** Next-only :3001/ without basePath 404s; public dev entry is Vite on :3000. */
  async redirects() {
    return [
      {
        source: "/",
        destination: "/dashboard",
        permanent: false,
        basePath: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUpstream.replace(/\/$/, "")}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
