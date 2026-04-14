/**
 * Base URL for the PHP API (no trailing slash).
 * Production static export: set `NEXT_PUBLIC_API_BASE_URL` at build (e.g. https://em-taxi.com).
 * Local Next dev: set in `.env.local` (e.g. http://127.0.0.1:9090) or rely on same-origin if you proxy /api.
 */
export function getApiBaseUrl(): string {
  const v =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_API_BASE_URL || ""
      : "";
  return v.replace(/\/$/, "");
}

/**
 * Absolute URL for API paths (e.g. `/api/drivers`) — always hits site-root `/api` (PHP), not `/dashboard/api`.
 * Next `next dev` on :3001 has no `/api` route; PHP is usually Docker :9090 — use that when env is unset.
 */
export function getApiRequestUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  if (base !== "") {
    return `${base}${p}`;
  }
  if (typeof window !== "undefined") {
    const { protocol, hostname, port } = window.location;
    if (port === "3001") {
      return `${protocol}//${hostname}:9090${p}`;
    }
    return `${window.location.origin}${p}`;
  }
  return p;
}
