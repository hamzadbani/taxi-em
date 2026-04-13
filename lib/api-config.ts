/**
 * Base URL for the PHP API (no trailing slash).
 * Next.js: set `NEXT_PUBLIC_API_BASE_URL` (e.g. https://yourdomain.com) in production.
 * Leave empty to use same-origin `/api` (Next rewrites → PHP, see `next.config.ts`).
 */
export function getApiBaseUrl(): string {
  const v =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_API_BASE_URL || ""
      : "";
  return v.replace(/\/$/, "");
}

/** Absolute URL for API paths (e.g. `/api/drivers`) — required for fetch + blob images under Next `basePath`. */
export function getApiRequestUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (base !== "") {
    return `${base}${p}`;
  }
  if (typeof window !== "undefined") {
    return `${window.location.origin}/dashboard${p}`;
  }
  return `/dashboard${p}`;
}
