/**
 * Vectorize the forecast-zone label raster (traced from the owner's screenshot of the
 * AAWU AIRMET map) into straight-edged polygons with shared borders.
 *
 *   npx tsx scripts/trace-forecast-zones.ts --raster <zones.u8> --meta <zones-meta.json> [--weight 120] [--pixels-out <file>]
 *
 * Pipeline: per-zone mask -> marching squares (d3-contour) -> TopoJSON (shared arcs)
 * -> topology-preserving simplification -> pixel to lon/lat (Web Mercator georeference).
 * The screenshot itself is not stored (its basemap is third-party); only the zone shapes are.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { contours } from "d3-contour";
import { topology } from "topojson-server";
import { presimplify, simplify, quantile } from "topojson-simplify";
import { feature } from "topojson-client";
import { arg, p, today } from "./lib/paths.ts";

const meta = JSON.parse(readFileSync(arg("meta")!, "utf8")) as { w: number; h: number; codes: string[] };
const raster = readFileSync(arg("raster")!);
const { w: W, h: H } = meta;
const weight = Number(arg("weight") ?? 12);

// Georeference of the screenshot (Web Mercator), anchored on the 141°W border and the Arctic Circle.
const X0 = 959, Y0 = 330, LON0 = -141, LAT0 = 66.5636, PXDEG = 17.1; // fitted so the most study locations fall in their own zone
const SC = (PXDEG * 180) / Math.PI;
const M0 = Math.log(Math.tan(Math.PI / 4 + (LAT0 * Math.PI) / 360));
const toLonLat = ([x, y]: number[]) => {
  const lon = LON0 + (x - X0) / PXDEG;
  const m = M0 - (y - Y0) / SC;
  const lat = ((2 * Math.atan(Math.exp(m)) - Math.PI / 2) * 180) / Math.PI;
  return [Math.round(lon * 1000) / 1000, Math.round(lat * 1000) / 1000];
};

const gen = contours().size([W, H]).thresholds([0.5]).smooth(false);
const features: GeoJSON.Feature[] = meta.codes.map((code, i) => {
  const mask = new Float64Array(W * H);
  for (let k = 0; k < W * H; k++) mask[k] = raster[k] === i + 1 ? 1 : 0;
  const [mp] = gen(Array.from(mask));
  return { type: "Feature", properties: { code }, geometry: { type: "MultiPolygon", coordinates: mp.coordinates } };
});
const topo = presimplify(topology({ zones: { type: "FeatureCollection", features } as never }) as never);
const simple = simplify(topo, weight);
const out = feature(simple, simple.objects.zones as never) as unknown as GeoJSON.FeatureCollection;
if (arg("pixels-out")) writeFileSync(arg("pixels-out")!, JSON.stringify(out)); // for checking against the screenshot
for (const f of out.features) {
  const g = f.geometry as GeoJSON.MultiPolygon | GeoJSON.Polygon;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  f.geometry = { type: "MultiPolygon", coordinates: polys.map((poly) => poly.map((ring) => ring.map(toLonLat))) };
}
writeFileSync(p("data/manual/forecast-zones.json"), JSON.stringify({
  _note: "Alaska area forecast / AIRMET zones, traced by Claude from the owner's screenshot of the AAWU AIRMET map (weather.gov/aawu): boundary lines detected in the image, regions labelled by the study locations inside them, edges simplified with shared borders. Approximate: georeferenced on the 141°W border and the Arctic Circle and fitted to the study locations; accurate to a fraction of a degree. Longitudes west of 180° are continuous (below -180). Replace with the official zone file if one becomes available.",
  source: "AAWU AIRMET map, screenshot supplied by the owner",
  traced_on: today(),
  type: "FeatureCollection",
  features: out.features,
}));
const verts = out.features.reduce((n, f) => n + (f.geometry as GeoJSON.MultiPolygon).coordinates.flat(2).length, 0);
console.log(`Zones: ${out.features.length}, vertices: ${verts}`);
void quantile;
