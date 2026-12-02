/**
 * Water and mountain names for the interactive maps (Natural Earth, public domain),
 * drawn as HTML labels so no font server is needed.
 */
import geo from "../assets/geo-labels.json";
import zones from "../../data/manual/forecast-zones.json";
import { continuousLon } from "./rules.ts";

export interface GeoName { name: string; kind: "water" | "lake" | "range" | "peak"; lon: number; lat: number; rank: number }

/** A point well inside a polygon: the grid point farthest from any edge (lon squashed by latitude). */
function labelPoint(rings: [number, number][][]): [number, number] {
  const ring = [...rings].sort((a, b) => area(b) - area(a))[0];
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
  const k = Math.cos(((Math.min(...ys) + Math.max(...ys)) / 2) * (Math.PI / 180));
  let best: [number, number] = [ring[0][0], ring[0][1]], bestD = -1;
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const x = Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / 30;
    const y = Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * j) / 30;
    if (!inside(x, y, ring)) continue;
    let d = Infinity;
    for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) d = Math.min(d, segDist(x * k, y, ring[b][0] * k, ring[b][1], ring[a][0] * k, ring[a][1]));
    if (d > bestD) { bestD = d; best = [x, y]; }
  }
  return best;
}
function area(r: [number, number][]) { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); }
function inside(x: number, y: number, r: [number, number][]) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}
function segDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const L = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = L ? Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / L)) : 0;
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

const zoneRings = (zones.features as unknown as { geometry: { coordinates: [number, number][][][] } }[]).flatMap((f) => f.geometry.coordinates.map((poly) => poly[0]));

let cached: GeoName[] | null = null;
export function geoNames(): GeoName[] {
  if (cached) return cached;
  cached = (geo.features as { name: string; kind: GeoName["kind"]; rank: number; rings?: [number, number][][]; point?: [number, number] }[])
    .map((f) => {
      const rings = f.rings?.map((r) => r.map(([x, y]) => [continuousLon(x), y] as [number, number]));
      const [lon, lat] = f.point ? [continuousLon(f.point[0]), f.point[1]] : labelPoint(rings!);
      return { name: f.name, kind: f.kind, rank: f.rank, lon, lat };
    })
    // Keep to Alaska and its waters: inside the forecast zones.
    .filter((g) => zoneRings.some((r) => inside(g.lon, g.lat, r)));
  return cached;
}
