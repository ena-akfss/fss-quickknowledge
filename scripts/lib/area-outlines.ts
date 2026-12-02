/**
 * Approximate study-area outlines for the map. Each area is the part of the
 * forecast-zone envelope (data/manual/forecast-envelope.json, traced from the AAWU
 * AIRMET map) nearest to that area's study locations, so areas reach out over the
 * water as the official zones do. These are general areas, NOT the official
 * boundaries; the site labels them approximate.
 */
import { Delaunay } from "d3-delaunay";
import polygonClipping, { type Polygon } from "polygon-clipping";
import { continuousLon } from "../../src/lib/rules.ts";

const K = Math.cos((61 * Math.PI) / 180); // squash longitude so distances are roughly true

export interface OutlinePoint { lat: number; lon: number; area: string }

export function buildAreaOutlines(points: OutlinePoint[], envelope: [number, number][], names: Record<string, string>) {
  const env: Polygon = [envelope];
  const xs = envelope.map(([x]) => x), ys = envelope.map(([, y]) => y);
  const pts = points.map((p) => [continuousLon(p.lon) * K, p.lat] as [number, number]);
  const voronoi = Delaunay.from(pts).voronoi([(Math.min(...xs) - 2) * K, Math.min(...ys) - 2, (Math.max(...xs) + 2) * K, Math.max(...ys) + 2]);
  const byArea = new Map<string, Polygon[]>();
  points.forEach((p, i) => {
    const cell = voronoi.cellPolygon(i);
    if (cell) byArea.set(p.area, [...(byArea.get(p.area) ?? []), [cell.map(([x, y]) => [x / K, y] as [number, number])]]);
  });
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const features: GeoJSON.Feature[] = [];
  for (const [area, cells] of [...byArea].sort(([a], [b]) => a.localeCompare(b))) {
    const shape = polygonClipping.intersection(polygonClipping.union(...(cells as [Polygon, ...Polygon[]])), env);
    if (!shape.length) continue;
    features.push({
      type: "Feature",
      properties: { code: area, name: names[area] ?? null },
      geometry: { type: "MultiPolygon", coordinates: shape.map((poly) => poly.map((r) => r.map(([x, y]) => [round(x), round(y)]))) },
    });
  }
  return { type: "FeatureCollection" as const, approximate: true, features };
}
