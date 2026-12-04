/** Web Mercator tiles covering a lon/lat box, for zooms 0..maxZoom. Longitudes may run past -180 (western Aleutians). */
export function tilesInBounds(bounds: [[number, number], [number, number]], maxZoom: number): { z: number; x: number; y: number }[] {
  const [[w, s], [e, n]] = bounds;
  const out: { z: number; x: number; y: number }[] = [];
  const ty = (lat: number, z: number) => {
    const r = (lat * Math.PI) / 180;
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
  };
  for (let z = 0; z <= maxZoom; z++) {
    const size = 2 ** z;
    const x0 = Math.floor(((w + 180) / 360) * size);
    const x1 = Math.floor(((e + 180) / 360) * size);
    const xs = new Set<number>();
    for (let x = x0; x <= x1; x++) xs.add(((x % size) + size) % size);
    const y0 = Math.max(0, ty(n, z));
    const y1 = Math.min(size - 1, ty(s, z));
    for (const x of xs) for (let y = y0; y <= y1; y++) out.push({ z, x, y });
  }
  return out;
}

/** AWS Terrain Tiles (Terrarium PNG, public, CORS-enabled). The service worker matches this address too. */
export const DEM_TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

/** CARTO key for label-free street tiles, set at build time (VITE_CARTO_KEY; the deploy uses the CARTO_API_KEY secret). */
export const CARTO_KEY: string = import.meta.env.VITE_CARTO_KEY ?? "";
export const STREETS_NO_LABELS = CARTO_KEY !== "";
