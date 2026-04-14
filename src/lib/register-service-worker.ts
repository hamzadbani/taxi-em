const SW_URL = "/service-worker.js";

function isSecureContext(): boolean {
  if (typeof window === "undefined") return false;
  const { protocol, hostname } = window.location;
  return protocol === "https:" || hostname === "localhost" || hostname === "127.0.0.1";
}

/**
 * Registers the app shell service worker (production only by default).
 * Set `VITE_PWA_SW_DEV=1` to test SW on Vite dev server (same-origin :5173).
 */
export function registerServiceWorker(): void {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (!isSecureContext()) return;
  if (!import.meta.env.PROD && import.meta.env.VITE_PWA_SW_DEV !== "1") return;

  const run = () => {
    navigator.serviceWorker
      .register(SW_URL, { scope: "/", type: "classic", updateViaCache: "none" })
      .then((reg) => {
        reg.addEventListener("updatefound", () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener("statechange", () => {
            if (next.state === "installed" && navigator.serviceWorker.controller) {
              /* New version available; could dispatch event for in-app toast */
            }
          });
        });
      })
      .catch((err) => {
        console.warn("[em-taxi] Service worker registration failed:", err);
      });
  };

  if (document.readyState === "complete") {
    window.setTimeout(run, 0);
  } else {
    window.addEventListener("load", () => window.setTimeout(run, 0), { once: true });
  }
}
