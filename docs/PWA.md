# Progressive Web App (EM Taxi — em-taxi.com)

This repo ships a **Vite** marketing SPA at the site root (`/`, `/login`, …) and a **Next.js** static dashboard under **`/dashboard/`** (see `next.config.ts` → `basePath`).

PWA pieces live in **`public/`** (copied verbatim to `dist/` on `npm run build`) and are registered from **`src/main.tsx`**.

## Files

| File | Role |
|------|------|
| `public/manifest.json` | Web app manifest (`start_url`: `/login`, `display: standalone`, icons, theme). |
| `public/service-worker.js` | Vanilla SW: precache shell + offline page; network-first navigations; stale-while-revalidate for static assets; **no** interception of `/api/*` or `/dashboard/*` navigations. |
| `public/offline.html` | Offline fallback (French). |
| `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon-180.png` | App icons (regenerate with `npm run pwa:icons`). |
| `index.html` | `manifest` link, Apple meta tags, `theme-color`, keywords. |
| `src/lib/register-service-worker.ts` | Registers `/service-worker.js` on **HTTPS** (or localhost). **Production** only unless `VITE_PWA_SW_DEV=1`. |
| `src/components/StickyBookCTA.tsx` | Sticky “Book / Réserver” → `#contact` (mobile-first, ≥48px). |
| `src/components/PwaInstallPrompt.tsx` | **Android / desktop Chrome:** `beforeinstallprompt` + Install button. **iPhone / iPad:** Safari does not support that API — a separate hint explains **Share → Add to Home Screen** (Apple does not allow a web “Install” button). |

## Integration (deploy)

1. **Build** the marketing site: `npm run build` — ensures `dist/` contains `manifest.json`, `service-worker.js`, `offline.html`, and `icons/`.
2. **HTTPS** is mandatory for service workers (and for “Add to Home Screen” quality) on real devices.
3. **Apache** (see `public/.htaccess`): existing SPA fallback already serves `index.html` for client routes; **do not** rewrite `/service-worker.js`, `/manifest.json`, or `/offline.html` to the SPA.
4. **Bump cache** after major UI changes: edit `STATIC_CACHE` / `SHELL_CACHE` version strings in `public/service-worker.js` so clients drop old caches.

## Security & auth

- **JWT** for the dashboard stays in **`sessionStorage`** (see `src/lib/authStorage.ts`); the service worker **does not** cache `/api/*` responses.
- **`/dashboard/`** document requests use **network-only** in the SW to avoid stale HTML/chunks after deploy.
- Do not store secrets in the manifest or precache list.

## SEO

- Default crawler-facing copy remains in **`index.html`** (`#static-wrap`) and is unchanged by the PWA.
- Runtime meta/title updates stay in **`src/components/SEO.tsx`** (includes keywords such as *taxi Rabat airport* and *transport touristique Maroc*).

## Optional env

| Variable | Effect |
|----------|--------|
| `VITE_PWA_SW_DEV=1` | Register the service worker during `vite` dev (same-origin `http://localhost:5173`). |

## iPhone checklist (Safari)

1. Open **https://em-taxi.com** (or your staging URL) over HTTPS.
2. **Safari → Share → Add to Home Screen** — confirm title **EM Taxi** and icon.
3. Launch from the home screen: app should open **standalone** (no Safari chrome) with status bar per `apple-mobile-web-app-status-bar-style`.
4. Confirm **`/login`** opens when using the installed icon (manifest `start_url`).
5. Turn on **Airplane mode**, open the installed app: you should see **`offline.html`** or the last cached shell (not a blank screen).
6. Turn network back on, open **`/login`**, sign in → redirect to **`/dashboard/`** should still hit the network (no stale shell).
7. **Réserver** sticky button scrolls to **#contact** on the landing route.

## Android (Chrome) checklist

1. Open the site; after engagement, Chrome may show **Install app** — or use the install banner when `beforeinstallprompt` fires.
2. Installed app opens with **`start_url`** `/login`.
3. Open DevTools → Application → Service Workers: **activated** and **scope** `/`.

## Regenerating icons

```bash
npm run pwa:icons
```

Requires `src/assets/logo-cropped.png` and devDependency `sharp`.
