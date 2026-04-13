import type { NextConfig } from "next";

/**
 * Static export for Hostinger (Apache): CI uploads `out/` → `public_html/dashboard/`.
 * Set NEXT_PUBLIC_API_BASE_URL at build (e.g. https://em-taxi.com) so fetches hit PHP /api.
 * Local `next dev`: use .env.local with NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:9090
 * (Vite on :3000 still proxies /dashboard → Next :3001 for combined dev).
 */
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/dashboard",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
