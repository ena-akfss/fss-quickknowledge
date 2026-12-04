/**
 * "Save map data on this device": pre-downloads the app files, low-zoom elevation tiles for Alaska and,
 * optionally, the Chart Supplement pages into the Cache API, where the service worker (public/sw.js) serves them.
 * Browser storage (localStorage) is far too small for this; it only remembers when the save was made.
 */
import { assetUrl } from "./data.ts";
import { storage } from "./storage.ts";
import { DEM_TILES, tilesInBounds } from "./tiles.ts";

export const APP_CACHE = "qk-app";
export const SAVED_TILES_CACHE = "qk-tiles-saved";
export const CHARTS_CACHE = "qk-charts";
const ALL_CACHES = ["qk-app", "qk-tiles", "qk-tiles-saved", "qk-charts"];

/** Same box as ALASKA_MAX_BOUNDS in map.ts (kept here so this module doesn't load MapLibre). */
const ALASKA_BOX: [[number, number], [number, number]] = [[-196, 47.5], [-122, 74.5]];
/** Elevation tiles up to this zoom: 253 tiles. Closer zooms are cached as you view them. */
export const SAVED_TILE_ZOOM = 6;

export interface SavedState { savedOn: string; version: string; charts: boolean; tiles: number }
interface Precache { version: string; app: { path: string; size: number }[]; charts: { path: string; size: number }[] }

export const offlineSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "caches" in window;

/** Registers the service worker in built sites (not the dev server). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !offlineSupported()) return;
  window.addEventListener("load", () => { navigator.serviceWorker.register(assetUrl("sw.js")).catch(() => { /* site works without it */ }); });
}

export function savedState(): SavedState | null {
  try { return JSON.parse(storage.get("offline") ?? "null"); } catch { return null; }
}

export async function loadPrecache(): Promise<Precache | null> {
  try {
    const res = await fetch(assetUrl("precache.json"), { cache: "no-cache" });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

/** Approximate download sizes in bytes (tiles average about 60 KB). */
export function estimate(p: Precache) {
  return {
    app: p.app.reduce((n, f) => n + f.size, 0),
    tiles: tilesInBounds(ALASKA_BOX, SAVED_TILE_ZOOM).length * 60_000,
    charts: p.charts.reduce((n, f) => n + f.size, 0),
  };
}

export const formatMB = (bytes: number) => `${Math.max(1, Math.round(bytes / 1e6))} MB`;

/** Downloads everything into the caches. Reports progress as done/total files; resolves with the saved state. */
export async function saveForFaster(opts: { charts: boolean; onProgress?: (done: number, total: number) => void; signal?: AbortSignal }): Promise<SavedState> {
  const p = await loadPrecache();
  if (!p) throw new Error("The file list isn't available.");
  // Ask the browser not to clear these files under storage pressure (it may say no).
  try { await navigator.storage?.persist?.(); } catch { /* optional */ }
  const tiles = tilesInBounds(ALASKA_BOX, SAVED_TILE_ZOOM).map(({ z, x, y }) => DEM_TILES.replace("{z}", `${z}`).replace("{x}", `${x}`).replace("{y}", `${y}`));
  const jobs: { url: string; cache: string; cors?: boolean }[] = [
    ...p.app.map((f) => ({ url: new URL(assetUrl(f.path), location.href).href, cache: APP_CACHE })),
    ...tiles.map((url) => ({ url, cache: SAVED_TILES_CACHE, cors: true })),
    ...(opts.charts ? p.charts.map((f) => ({ url: new URL(assetUrl(f.path), location.href).href, cache: CHARTS_CACHE })) : []),
  ];
  const caches_ = new Map<string, Cache>();
  for (const name of new Set(jobs.map((j) => j.cache))) caches_.set(name, await caches.open(name));
  let done = 0, failed = 0, next = 0;
  opts.onProgress?.(0, jobs.length);
  const worker = async () => {
    while (next < jobs.length) {
      if (opts.signal?.aborted) throw new DOMException("Stopped", "AbortError");
      const job = jobs[next++];
      try {
        const cache = caches_.get(job.cache)!;
        if (!(await cache.match(job.url)) || job.cache !== SAVED_TILES_CACHE) {
          // The marker tells the service worker to let this request through, so it is stored once, here.
          const res = await fetch(`${job.url}${job.url.includes("?") ? "&" : "?"}qk-save=1`, { mode: job.cors ? "cors" : "same-origin", cache: "no-cache", signal: opts.signal });
          if (res.ok) await cache.put(job.url, res); else failed++;
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") throw e;
        failed++;
      }
      opts.onProgress?.(++done, jobs.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (failed > jobs.length / 10) throw new Error(`${failed} of ${jobs.length} files couldn't be downloaded. Check the connection and try again.`);
  // Drop chart pages if they're no longer wanted.
  if (!opts.charts) await caches.delete(CHARTS_CACHE);
  const state: SavedState = { savedOn: new Date().toISOString().slice(0, 10), version: p.version, charts: opts.charts, tiles: tiles.length };
  storage.set("offline", JSON.stringify(state));
  return state;
}

/** Removes every cached file (saved and viewed). */
export async function clearSaved() {
  await Promise.all(ALL_CACHES.map((n) => caches.delete(n)));
  storage.remove("offline");
}

/** Space used by this site's storage, if the browser says. */
export async function usage(): Promise<number | null> {
  try { return (await navigator.storage?.estimate?.())?.usage ?? null; } catch { return null; }
}

/**
 * One save at a time for the whole app. It lives outside any page, so it keeps going while the viewer moves
 * between pages (the site never reloads between them); closing or reloading the tab stops it.
 */
export interface SaveJob { running: boolean; done: number; total: number; error: string | null; saved: SavedState | null }
let job: SaveJob = { running: false, done: 0, total: 0, error: null, saved: savedState() };
let controller: AbortController | null = null;
const listeners = new Set<(j: SaveJob) => void>();
const emit = (patch: Partial<SaveJob>) => { job = { ...job, ...patch }; for (const l of listeners) l(job); };
const warnOnLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };

export const saveJob = () => job;
export function onSaveJob(fn: (j: SaveJob) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export async function startSave(charts: boolean) {
  if (job.running) return;
  controller = new AbortController();
  emit({ running: true, done: 0, total: 0, error: null });
  window.addEventListener("beforeunload", warnOnLeave);
  try {
    const saved = await saveForFaster({ charts, signal: controller.signal, onProgress: (done, total) => emit({ done, total }) });
    emit({ saved });
  } catch (e) {
    if ((e as Error).name !== "AbortError") emit({ error: (e as Error).message || "Saving failed. Try again." });
  } finally {
    window.removeEventListener("beforeunload", warnOnLeave);
    controller = null;
    emit({ running: false });
  }
}
export function stopSave() { controller?.abort(); }
export async function removeSaved() { await clearSaved(); emit({ saved: null }); }
