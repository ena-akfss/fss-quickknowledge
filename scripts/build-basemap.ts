/**
 * Build the map basemap (src/assets/basemap.json) from Natural Earth 1:10m
 * country polygons (public domain), via the world-atlas npm package.
 * Polygons are moved to a continuous longitude range across 180° and clipped
 * to an Alaska frame. Run only when the basemap needs rebuilding.
 *
 *   npx tsx scripts/build-basemap.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { p } from "./lib/paths.ts";

type Ring = [number, number][];
const FRAME = { w: -212, e: -108, s: 44, n: 78 }; // continuous longitudes (east of 180° shifted by -360)
const KEEP = new Set(["United States of America", "Canada", "Russia"]);

const topo = JSON.parse(readFileSync(p("node_modules/world-atlas/countries-10m.json"), "utf8"));
const fc = feature(topo, topo.objects.countries) as unknown as GeoJSON.FeatureCollection;

function shift(ring: Ring): Ring {
  // Rings that lie mostly in the eastern hemisphere move west by 360°. Natural Earth
  // closes some of them along -180, which already equals 180 - 360, so those points stay.
  const east = ring.filter(([x]) => x > 0).length;
  return east > ring.length / 2 ? ring.map(([x, y]) => [x > 0 ? x - 360 : x, y]) : ring;
}

/** Sutherland–Hodgman clip of a ring to the frame. */
function clip(ring: Ring): Ring {
  const edges: [(p: [number, number]) => boolean, (a: [number, number], b: [number, number]) => [number, number]][] = [
    [([x]) => x >= FRAME.w, (a, b) => [FRAME.w, a[1] + ((b[1] - a[1]) * (FRAME.w - a[0])) / (b[0] - a[0])]],
    [([x]) => x <= FRAME.e, (a, b) => [FRAME.e, a[1] + ((b[1] - a[1]) * (FRAME.e - a[0])) / (b[0] - a[0])]],
    [([, y]) => y >= FRAME.s, (a, b) => [a[0] + ((b[0] - a[0]) * (FRAME.s - a[1])) / (b[1] - a[1]), FRAME.s]],
    [([, y]) => y <= FRAME.n, (a, b) => [a[0] + ((b[0] - a[0]) * (FRAME.n - a[1])) / (b[1] - a[1]), FRAME.n]],
  ];
  let out = ring;
  for (const [inside, cross] of edges) {
    const input = out;
    out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i], prev = input[(i + input.length - 1) % input.length];
      if (inside(cur)) { if (!inside(prev)) out.push(cross(prev, cur)); out.push(cur); }
      else if (inside(prev)) out.push(cross(prev, cur));
    }
    if (!out.length) break;
  }
  return out;
}

const r = (n: number) => Math.round(n * 1000) / 1000;
const features: GeoJSON.Feature[] = [];
for (const f of fc.features) {
  const name = f.properties?.name as string;
  if (!KEEP.has(name)) continue;
  const g = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const kept: Ring[][] = [];
  for (const poly of polys) {
    const outer = clip(shift(poly[0] as Ring));
    if (outer.length < 4) continue;
    const ring = outer.map(([x, y]) => [r(x), r(y)] as [number, number]);
    ring.push(ring[0]);
    kept.push([ring]);
  }
  if (kept.length) features.push({ type: "Feature", properties: { name, alaska: name === "United States of America" }, geometry: { type: "MultiPolygon", coordinates: kept } });
}

const out = {
  type: "FeatureCollection",
  attribution: "Made with Natural Earth (public domain), via world-atlas 2.0.2",
  features,
};
writeFileSync(p("src/assets/basemap.json"), JSON.stringify(out));
console.log(`Basemap: ${features.length} features, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
