import type { NextConfig } from "next";

/**
 * Static export for Hostinger (Apache): CI uploads `out/` → `public_html/dashboard/`.
 * Set NEXT_PUBLIC_API_BASE_URL at build (e.g. https://em-taxi.com) so fetches hit PHP /api.
 * Local `next dev` on :3001: `getApiRequestUrl` defaults PHP to :9090 when env is unset; override with NEXT_PUBLIC_API_BASE_URL if needed.
 * (Vite on :5173 still proxies /dashboard → Next :3001 for combined dev).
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
