/* Shikhya service worker. Hand-written, no dependencies.
 * - Precache the app shell routes and the static assets their HTML references.
 * - /_next/static/* and fonts: cache-first (file names are content-hashed).
 * - Icons, manifest, same-origin .json: stale-while-revalidate.
 * - Page navigations: network-first (4 s timeout when a cached copy exists), cache fallback.
 * - /api/* (AI calls) and RSC payload fetches: never intercepted, never cached.
 */
const VERSION = "shikhya-v1";
const SHELL = VERSION + "-shell";
const RUNTIME = VERSION + "-runtime";
const ROUTES = ["/", "/visit", "/practice", "/ask", "/proof"];
const EXTRA = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];
const RUNTIME_MAX = 150;
const NAV_TIMEOUT_MS = 4000;

const OFFLINE_HTML =
  '<!doctype html><html lang="or"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  "<title>Offline · Shikhya</title><body style=\"font-family:sans-serif;padding:2rem;color:#1c2b2a;background:#f7f5f0\">" +
  "<h1>Offline · ଅଫଲାଇନ</h1><p>This page was not saved for offline use. Open the home-visit checklist or practice instead.</p>" +
  '<p><a href="/visit">Visit checklist</a> · <a href="/practice">Practice</a></p></body></html>';

// A redirected response cannot be served for a navigation; copy it into a plain one.
async function clean(res) {
  if (!res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

function assetUrls(html) {
  const out = new Set();
  const re = /(?:src|href)="(\/_next\/static\/[^"]+)"/g;
  let m;
  while ((m = re.exec(html))) out.add(m[1].replace(/&amp;/g, "&"));
  return [...out];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const shell = await caches.open(SHELL);
      const runtime = await caches.open(RUNTIME);
      const assets = new Set();
      await Promise.allSettled(
        ROUTES.map(async (route) => {
          const res = await fetch(route, { cache: "reload", credentials: "same-origin" });
          if (!res.ok) return;
          const html = await res.clone().text();
          await shell.put(route, await clean(res));
          assetUrls(html).forEach((u) => assets.add(u));
        }),
      );
      await Promise.allSettled([...assets, ...EXTRA].map((u) => runtime.add(u)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("shikhya-") && !k.startsWith(VERSION + "-")).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - RUNTIME_MAX; i++) await cache.delete(keys[i]);
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") {
    const cache = await caches.open(RUNTIME);
    await cache.put(req, res.clone());
    trim(RUNTIME);
  }
  return res;
}

async function staleWhileRevalidate(event) {
  const req = event.request;
  const hit = await caches.match(req, { ignoreVary: true });
  const net = fetch(req)
    .then(async (res) => {
      if (res.ok && res.type === "basic") {
        const cache = await caches.open(RUNTIME);
        await cache.put(req, res.clone());
      }
      return res;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(net);
    return hit;
  }
  return (await net) || Response.error();
}

async function navigate(event, url) {
  const key = url.pathname;
  const cached = (await caches.match(key, { ignoreVary: true })) || undefined;
  const net = fetch(event.request)
    .then(async (res) => {
      // Store only plain page URLs (no query: /ask?q=... must not replace /ask).
      if (res.ok && res.type === "basic" && !url.search) {
        const cache = await caches.open(SHELL);
        await cache.put(key, await clean(res.clone()));
      }
      return res;
    });
  event.waitUntil(net.catch(() => undefined));
  try {
    if (!cached) return await net;
    const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS));
    return await Promise.race([net, timeout]);
  } catch {
    if (cached) return cached;
    return new Response(OFFLINE_HTML, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Network-only: AI calls and anything under /api.
  if (url.pathname.startsWith("/api/")) return;
  // RSC payloads for client-side navigation: network-only. Offline, Next falls back to a
  // full page load, which the navigation handler below serves from cache.
  if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (req.mode === "navigate") {
    event.respondWith(navigate(event, url));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || /\.(woff2?|ttf|otf)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest" || url.pathname.endsWith(".json")) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
