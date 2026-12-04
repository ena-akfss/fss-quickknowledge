/* Quick Knowledge service worker: makes repeat visits faster and keeps saved files on this device.
 *
 * - App files under assets/ have content hashes in their names, so they are served from the cache first.
 * - Pages, data and other site files are fetched from the network first (so updates show), with the cache as a fallback.
 * - AWS Terrain Tiles (elevation) never change, so viewed tiles are kept and reused. Tiles saved with
 *   "Save map data on this device" live in their own cache and are never trimmed.
 * - OpenStreetMap and sectional tiles are left to the browser's normal HTTP cache (OSM's tile policy asks
 *   apps not to bulk-download its tiles).
 */
const APP = "qk-app";
const TILES = "qk-tiles";            // viewed elevation tiles, trimmed
const SAVED_TILES = "qk-tiles-saved"; // pre-loaded elevation tiles, kept
const CHARTS = "qk-charts";
const MAX_TILES = 1500;
const DEM = /^https:\/\/s3\.amazonaws\.com\/elevation-tiles-prod\/terrarium\//;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(Promise.all([self.clients.claim(), pruneOldAssets()])));

/** After a site update, drop app files the new build no longer lists (their names change with every build). */
async function pruneOldAssets() {
  try {
    const scope = self.registration.scope;
    const res = await fetch(new URL("precache.json", scope).href, { cache: "no-cache" });
    if (!res.ok) return;
    const keep = new Set((await res.json()).app.map((f) => new URL(f.path, scope).href));
    const cache = await caches.open(APP);
    for (const req of await cache.keys()) {
      const u = new URL(req.url);
      if (u.pathname.includes("/assets/") && !keep.has(u.origin + u.pathname)) await cache.delete(req);
    }
  } catch { /* offline: try again next time */ }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.searchParams.has("qk-save")) return; // the page's own "save on this device" download stores these itself
  if (DEM.test(req.url)) return e.respondWith(cacheFirst(req, TILES, true));
  if (url.origin !== self.location.origin) return;
  const rel = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (rel.startsWith("assets/")) return e.respondWith(cacheFirst(req, APP, false));
  if (rel.startsWith("charts/")) return e.respondWith(networkFirst(req, CHARTS));
  if (rel === "sw.js") return;
  e.respondWith(networkFirst(req, APP));
});

async function cacheFirst(req, name, trim) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    const copy = res.clone();
    caches.open(name).then(async (c) => {
      await c.put(req, copy);
      if (trim && Math.random() < 0.05) {
        const keys = await c.keys();
        for (const k of keys.slice(0, Math.max(0, keys.length - MAX_TILES))) await c.delete(k);
      }
    }).catch(() => {});
  }
  return res;
}

async function networkFirst(req, name) {
  try {
    const res = await fetch(req);
    if (res.ok && res.type === "basic") {
      const copy = res.clone();
      caches.open(name).then((c) => c.put(req, copy)).catch(() => {});
    }
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: req.mode === "navigate", ignoreVary: true })
      ?? (req.mode === "navigate" ? await caches.match(new URL("index.html", self.registration.scope).href) : undefined);
    if (hit) return hit;
    throw err;
  }
}
