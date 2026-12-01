/**
 * Light shaded relief for printable maps, from AWS Terrain Tiles (Terrarium PNG).
 * Tiles are fetched in the browser (the bucket allows cross-origin reads),
 * reprojected into the sheet's projection and coloured with a pale elevation
 * tint plus soft hillshade, so labels and handwriting stay readable.
 */
import type { GeoProjection } from "d3-geo";
import type { Rect } from "./layout.ts";

export const TERRAIN_ATTRIBUTION =
  "Elevation: AWS Terrain Tiles. 3DEP, GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey; ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736; Canada terrain data contains information licensed under the Open Government Licence – Canada.";

const TILE_URL = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const MAX_TILES = 64;

/** Pale hypsometric tint: [metres, r, g, b]. */
const RAMP: [number, number, number, number][] = [
  [0, 236, 243, 225], [200, 230, 239, 214], [600, 238, 233, 208], [1200, 235, 224, 200],
  [2000, 231, 220, 208], [3000, 240, 237, 234], [5000, 255, 255, 255],
];
const WATER: [number, number, number] = [221, 234, 243];

function tint(e: number): [number, number, number] {
  if (e <= RAMP[0][0]) return [RAMP[0][1], RAMP[0][2], RAMP[0][3]];
  for (let i = 1; i < RAMP.length; i++) {
    if (e <= RAMP[i][0]) {
      const [e0, r0, g0, b0] = RAMP[i - 1], [e1, r1, g1, b1] = RAMP[i];
      const t = (e - e0) / (e1 - e0);
      return [r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t];
    }
  }
  const l = RAMP[RAMP.length - 1];
  return [l[1], l[2], l[3]];
}

const lonToX = (lon: number, z: number) => ((((lon + 180) % 360) + 360) % 360) / 360 * 256 * 2 ** z;
const latToY = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z;
};

function loadTile(z: number, x: number, y: number): Promise<Float32Array> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, 256, 256).data;
      const out = new Float32Array(256 * 256);
      for (let i = 0; i < out.length; i++) out[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
      resolve(out);
    };
    img.onerror = () => reject(new Error(`terrain tile ${z}/${x}/${y} failed`));
    img.src = TILE_URL(z, x, y);
  });
}

const cache = new Map<string, Promise<string | null>>();

/** Render relief for a sheet frame; resolves to a JPEG data URL, or null if tiles are unavailable. */
export function renderRelief(projection: GeoProjection, frame: Rect, key: string, pxPerPt = 1.6): Promise<string | null> {
  if (!cache.has(key)) cache.set(key, build(projection, frame, pxPerPt).catch(() => null));
  return cache.get(key)!;
}

async function build(projection: GeoProjection, frame: Rect, k: number): Promise<string | null> {
  const W = Math.round(frame.w * k), H = Math.round(frame.h * k);
  const lon = new Float64Array(W * H), lat = new Float64Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ll = projection.invert!([frame.x + (i + 0.5) / k, frame.y + (j + 0.5) / k]);
    lon[j * W + i] = ll ? ll[0] : NaN;
    lat[j * W + i] = ll ? ll[1] : NaN;
  }
  // Zoom so a tile pixel is about one output pixel, within the tile budget.
  const mid = (H >> 1) * W + (W >> 1);
  const degPerPx = Math.abs(lat[mid + W] - lat[mid]) || 0.01;
  let z = Math.max(4, Math.min(12, Math.ceil(Math.log2(360 / (256 * degPerPx * 1.4)))));
  let tiles: Set<string>;
  for (;;) {
    tiles = new Set();
    for (let j = 0; j < H; j += 6) for (let i = 0; i < W; i += 6) {
      const p = j * W + i;
      if (Number.isNaN(lon[p])) continue;
      tiles.add(`${Math.floor(lonToX(lon[p], z) / 256)}/${Math.floor(latToY(lat[p], z) / 256)}`);
    }
    if (tiles.size <= MAX_TILES || z <= 4) break;
    z--;
  }
  const data = new Map<string, Float32Array>();
  await Promise.all([...tiles].map(async (t) => {
    const [x, y] = t.split("/").map(Number);
    data.set(t, await loadTile(z, x, y));
  }));
  const n = 2 ** z * 256;
  const at = (gx: number, gy: number): number => {
    gx = ((gx % n) + n) % n;
    const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256);
    const t = data.get(`${tx}/${ty}`);
    if (!t) return 0;
    return t[Math.min(255, Math.floor(gy - ty * 256)) * 256 + Math.min(255, Math.floor(gx - tx * 256))];
  };
  const E = new Float32Array(W * H);
  for (let p = 0; p < E.length; p++) {
    if (Number.isNaN(lon[p])) continue;
    const gx = lonToX(lon[p], z) - 0.5, gy = latToY(lat[p], z) - 0.5;
    const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    E[p] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  }
  // Metres per output pixel (at the centre), for slope.
  const dy = Math.abs(lat[mid + W] - lat[mid]) * 111_320 || 100;
  const az = (315 * Math.PI) / 180, alt = (45 * Math.PI) / 180;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i, e = E[p];
    let rgb: [number, number, number];
    if (e <= 0) rgb = WATER;
    else {
      const ex = (E[j * W + Math.min(W - 1, i + 1)] - E[j * W + Math.max(0, i - 1)]) / (2 * dy);
      const ey = (E[Math.min(H - 1, j + 1) * W + i] - E[Math.max(0, j - 1) * W + i]) / (2 * dy);
      const slope = Math.atan(Math.hypot(ex, ey) * 1.5);
      const aspect = Math.atan2(ey, -ex);
      const shade = Math.max(0, Math.cos(Math.PI / 2 - alt) * Math.cos(slope) + Math.sin(Math.PI / 2 - alt) * Math.sin(slope) * Math.cos(az - Math.PI / 2 - aspect));
      const f = 0.8 + 0.27 * shade;
      const t = tint(e);
      rgb = [Math.min(255, t[0] * f), Math.min(255, t[1] * f), Math.min(255, t[2] * f)];
    }
    img.data[p * 4] = rgb[0]; img.data[p * 4 + 1] = rgb[1]; img.data[p * 4 + 2] = rgb[2]; img.data[p * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL("image/jpeg", 0.86);
}
