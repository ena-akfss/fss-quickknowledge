/**
 * Place Natural Earth feature names (water bodies, lakes, ranges, peaks) on a sheet,
 * after the location labels, without covering pins, location labels, leaders or each other.
 * Works in projected sheet coordinates, so polygon winding never matters.
 */
import type { GeoProjection } from "d3-geo";
import type { Placed, Pt, Rect } from "./layout.ts";
import { rectsOverlap } from "./layout.ts";

export interface GeoFeature { name: string; kind: "water" | "lake" | "range" | "peak"; rank: number; rings?: [number, number][][]; point?: [number, number] }
export interface GeoLabel { name: string; kind: GeoFeature["kind"]; x: number; y: number; size: number; box: Rect; anchor: "start" | "middle" }
export interface LakeShape { name: string; d: string }

const STYLE = {
  water: { size: 9, char: 0.5 },
  lake: { size: 7.5, char: 0.5 },
  range: { size: 7.5, char: 0.78 }, // upper case, letter-spaced
  peak: { size: 7, char: 0.52 },
};

function pointInRing(x: number, y: number, r: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distToRing(x: number, y: number, r: [number, number][]): number {
  let best = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [x1, y1] = r[j], [x2, y2] = r[i];
    const L = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    const t = L ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L)) : 0;
    best = Math.min(best, Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))));
  }
  return best;
}
function segHitsRect(s: number[], R: Rect): boolean {
  // Sample along the leader: precise enough for a text box.
  for (let t = 0; t <= 1; t += 0.05) {
    const x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t;
    if (x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h) return true;
  }
  return false;
}

export function projectRings(f: GeoFeature, projection: GeoProjection): [number, number][][] {
  return (f.rings ?? []).map((r) => r.map(([lon, lat]) => projection([lon, lat]) ?? [NaN, NaN]).filter(([x]) => !Number.isNaN(x)) as [number, number][]);
}

export function lakeShapes(features: GeoFeature[], projection: GeoProjection, frame: Rect): LakeShape[] {
  return features.filter((f) => f.kind === "lake").map((f) => {
    const rings = projectRings(f, projection).filter((r) => r.some(([x, y]) => x > frame.x - 50 && x < frame.x + frame.w + 50 && y > frame.y - 50 && y < frame.y + frame.h + 50));
    return { name: f.name, d: rings.map((r) => `M${r.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`).join("") };
  }).filter((l) => l.d);
}

export function placeGeoLabels(features: GeoFeature[], projection: GeoProjection, frame: Rect, taken: { placed: Placed[]; pins: Pt[] }): GeoLabel[] {
  const out: GeoLabel[] = [];
  const blocked = (b: Rect) =>
    b.x < frame.x + 2 || b.y < frame.y + 2 || b.x + b.w > frame.x + frame.w - 2 || b.y + b.h > frame.y + frame.h - 2 ||
    taken.placed.some((p) => rectsOverlap(b, p.rect, 3) || segHitsRect(p.leader, b)) ||
    taken.pins.some((q) => q.x > b.x - 6 && q.x < b.x + b.w + 6 && q.y > b.y - 6 && q.y < b.y + b.h + 6) ||
    out.some((o) => rectsOverlap(b, o.box, 4));

  // Bigger, more important features first.
  const order = [...features].sort((a, b) => a.rank - b.rank || (a.kind === "peak" ? 1 : 0) - (b.kind === "peak" ? 1 : 0));
  for (const f of order) {
    const st = STYLE[f.kind];
    const text = f.kind === "range" ? f.name.toUpperCase() : f.name;
    const w = text.length * st.size * st.char, h = st.size + 2;
    if (f.kind === "peak") {
      const p = projection(f.point!);
      if (!p) continue;
      const [x, y] = p;
      for (const [dx, anchor] of [[7, "start"], [-7 - w, "start"]] as const) {
        const box = { x: x + dx, y: y - h / 2, w, h };
        const tri = { x: x - 4, y: y - 4, w: 8, h: 8 };
        if (x < frame.x || x > frame.x + frame.w || y < frame.y || y > frame.y + frame.h) break;
        if (!blocked(box) && !blocked(tri)) { out.push({ name: f.name, kind: f.kind, x: box.x, y: y + st.size / 3, size: st.size, box, anchor }); break; }
      }
      continue;
    }
    const rings = projectRings(f, projection);
    // Candidate centres on a grid inside the polygon and the frame; prefer points far from the edge.
    let best: { x: number; y: number; d: number } | null = null;
    const step = 10;
    for (let y = frame.y + h; y < frame.y + frame.h - h; y += step) {
      for (let x = frame.x + w / 2; x < frame.x + frame.w - w / 2; x += step) {
        if (!rings.some((r) => pointInRing(x, y, r))) continue;
        const box = { x: x - w / 2, y: y - h / 2, w, h };
        if (blocked(box)) continue;
        // Water names sit inside water; range names only need their centre inside the range.
        const corners: [number, number][] = [[box.x, box.y], [box.x + w, box.y], [box.x, box.y + h], [box.x + w, box.y + h]];
        if ((f.kind === "water" || f.kind === "lake") && !corners.every(([cx, cy]) => rings.some((r) => pointInRing(cx, cy, r)))) continue;
        const d = Math.min(...rings.map((r) => distToRing(x, y, r)));
        if (!best || d > best.d) best = { x, y, d };
      }
    }
    if (best) out.push({ name: text, kind: f.kind, x: best.x, y: best.y + st.size / 3, size: st.size, box: { x: best.x - w / 2, y: best.y - h / 2, w, h }, anchor: "middle" });
  }
  return out;
}
