/**
 * Build src/assets/geo-labels.json: named water bodies, lakes, mountain ranges
 * and peaks around Alaska, from Natural Earth 1:10m (public domain).
 * Polygons are simplified; names are used exactly as Natural Earth gives them.
 *
 *   npx tsx scripts/build-geo-labels.ts [--dir <folder with downloaded .geojson files>]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arg, p, today } from "./lib/paths.ts";

const BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const FILES = {
  marine: "ne_10m_geography_marine_polys",
  regions: "ne_10m_geography_regions_polys",
  peaks: "ne_10m_geography_regions_elevation_points",
  lakes: "ne_10m_lakes",
};
const dir = arg("dir");

async function load(name: string): Promise<GeoJSON.FeatureCollection> {
  if (dir && existsSync(join(dir, `${name}.geojson`))) return JSON.parse(readFileSync(join(dir, `${name}.geojson`), "utf8"));
  const r = await fetch(`${BASE}${name}.geojson`);
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return r.json() as Promise<GeoJSON.FeatureCollection>;
}

type Ring = [number, number][];
const inFrame = ([lon, lat]: number[]) => lat > 50 && lat < 73 && (lon < -125 || lon > 168);
const rings = (g: GeoJSON.Geometry): Ring[] =>
  g.type === "Polygon" ? (g.coordinates as Ring[]) : g.type === "MultiPolygon" ? (g.coordinates as Ring[][]).flat() : [];

/** Douglas–Peucker in degrees. */
function simplify(r: Ring, tol: number): Ring {
  if (r.length < 4) return r;
  const keep = new Uint8Array(r.length); keep[0] = keep[r.length - 1] = 1;
  // Closed ring: first and last points coincide, so split at the point farthest from the start.
  let far = 1;
  for (let i = 1; i < r.length - 1; i++) if (Math.hypot(r[i][0] - r[0][0], r[i][1] - r[0][1]) > Math.hypot(r[far][0] - r[0][0], r[far][1] - r[0][1])) far = i;
  keep[far] = 1;
  const stack: [number, number][] = [[0, far], [far, r.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let max = 0, idx = -1;
    const [x1, y1] = r[a], [x2, y2] = r[b];
    const L = Math.hypot(x2 - x1, y2 - y1) || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((y2 - y1) * r[i][0] - (x2 - x1) * r[i][1] + x2 * y1 - y2 * x1) / L;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return r.filter((_, i) => keep[i]).map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
}

function polyFeature(f: GeoJSON.Feature, kind: string, tol: number) {
  const rs = rings(f.geometry).filter((r) => r.some(inFrame)).map((r) => simplify(r, tol)).filter((r) => r.length >= 4);
  if (!rs.length) return null;
  const props = f.properties ?? {};
  return { name: String(props.name ?? props.NAME), kind, rank: Number(props.scalerank ?? props.SCALERANK ?? 9), rings: rs };
}

const out: unknown[] = [];
for (const f of (await load(FILES.marine)).features) {
  if (!f.properties?.name || /Ocean$/.test(f.properties.name)) continue; // oceans are too large to label usefully
  const x = polyFeature(f, "water", 0.02); if (x) out.push(x);
}
for (const f of (await load(FILES.lakes)).features) {
  if (!f.properties?.name) continue;
  const x = polyFeature(f, "lake", 0.005); if (x) out.push(x);
}
for (const f of (await load(FILES.regions)).features) {
  if (f.properties?.FEATURECLA !== "Range/mtn") continue;
  const x = polyFeature(f, "range", 0.03);
  if (x) out.push({ ...x, name: x.name.replace(/\b([A-Z])([A-Z]+)\b/g, (_m, a, b) => a + b.toLowerCase()) });
}
for (const f of (await load(FILES.peaks)).features) {
  const pr = f.properties ?? {};
  const c = (f.geometry as GeoJSON.Point).coordinates;
  if (pr.featurecla !== "mountain" || !pr.name || !inFrame(c)) continue;
  out.push({ name: pr.name, kind: "peak", rank: Number(pr.scalerank ?? 9), point: [Math.round(c[0] * 1000) / 1000, Math.round(c[1] * 1000) / 1000] });
}

const doc = {
  source: "Natural Earth 1:10m physical labels (public domain), naturalearthdata.com, via github.com/nvkelso/natural-earth-vector",
  url: BASE,
  checked_on: today(),
  features: out,
};
writeFileSync(p("src/assets/geo-labels.json"), JSON.stringify(doc));
const kinds = out.reduce<Record<string, number>>((t, f) => ((t[(f as { kind: string }).kind] = (t[(f as { kind: string }).kind] ?? 0) + 1), t), {});
console.log(`Geo labels: ${out.length} features`, kinds, `${(JSON.stringify(doc).length / 1024).toFixed(0)} KB`);
