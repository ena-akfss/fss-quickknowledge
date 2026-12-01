/** Plan printable sheets for a study area: an overview plus inset sheets for crowded places. */
import { geoConicEqualArea, geoPath, type GeoProjection } from "d3-geo";
import type { SiteLocation } from "../data/types.ts";
import { distanceNm } from "../lib/geo.ts";
import { layoutLabels, type LayoutResult, type Pt, type Rect } from "./layout.ts";

export type Paper = "letter" | "tabloid";
export type Version = "blank" | "numbered" | "key";
export const PAPER: Record<Paper, { w: number; h: number; label: string }> = {
  letter: { w: 612, h: 792, label: "Letter (8.5 × 11 in)" },
  tabloid: { w: 792, h: 1224, label: "Tabloid (11 × 17 in)" },
};
/** Label boxes: about 1.45 × 0.36 in, big enough to write a name and code by hand. */
export const LABEL = { w: 104, h: 26 };
export const BADGE = { w: 18, h: 14 };
export const MARGIN = 24, HEADER = 40, FOOTER = 54, ANSWER_ROW = 19;

export interface Inset { id: string; title: string; box: [number, number, number, number] }
export interface AreaLayout { insets: Inset[]; adjustments: Record<string, [number, number]> }

export interface SheetPlan {
  id: string;
  title: string;
  frame: Rect;
  locs: SiteLocation[];           // labelled on this sheet
  context: SiteLocation[];        // pins drawn without labels (covered by an inset)
  projection: GeoProjection;
  layout: LayoutResult;
  points: Pt[];
  obstacles: Pt[];
  label: { w: number; h: number };
  insetOutlines: { id: string; title: string; sheet: number; d: string }[];
  answerRows: number;
}

const inBox = (l: SiteLocation, [w, s, e, n]: Inset["box"]) => l.lon >= w && l.lon <= e && l.lat >= s && l.lat <= n;

function projectionFor(frame: Rect, geo: GeoJSON.GeoJSON, pad: number): GeoProjection {
  return geoConicEqualArea().parallels([55, 65]).rotate([154, 0])
    .fitExtent([[frame.x + pad, frame.y + pad], [frame.x + frame.w - pad, frame.y + frame.h - pad]], geo)
    .clipExtent([[frame.x, frame.y], [frame.x + frame.w, frame.y + frame.h]]);
}

function boxPolygon([w, s, e, n]: Inset["box"]): GeoJSON.Polygon {
  const ring: [number, number][] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) ring.push([w + ((e - w) * i) / steps, s]);
  for (let i = 0; i <= steps; i++) ring.push([e, s + ((n - s) * i) / steps]);
  for (let i = 0; i <= steps; i++) ring.push([e - ((e - w) * i) / steps, n]);
  for (let i = 0; i <= steps; i++) ring.push([w, n - ((n - s) * i) / steps]);
  // d3-geo treats counter-clockwise rings as "everything except this box": reverse to clockwise.
  return { type: "Polygon", coordinates: [ring.reverse()] };
}

/** Points to fit the overview to; a tiny area (one location) gets a margin so the map has a sensible scale. */
function spreadPoints(area: SiteLocation[]): GeoJSON.MultiPoint {
  const pts = area.map((l) => [l.lon, l.lat]);
  const lons = pts.map((p) => p[0]), lats = pts.map((p) => p[1]);
  const span = Math.max(Math.max(...lons) - Math.min(...lons), (Math.max(...lats) - Math.min(...lats)) * 2);
  if (span < 1) {
    const cx = (Math.max(...lons) + Math.min(...lons)) / 2, cy = (Math.max(...lats) + Math.min(...lats)) / 2;
    pts.push([cx - 1, cy - 0.5], [cx + 1, cy + 0.5]);
  }
  return { type: "MultiPoint", coordinates: pts };
}

/** Number every location once, sheet by sheet, north to south then west to east. */
export function numbering(sheets: { locs: SiteLocation[] }[]): Map<string, number> {
  const m = new Map<string, number>();
  let n = 1;
  for (const s of sheets) for (const l of [...s.locs].sort((a, b) => b.lat - a.lat || a.lon - b.lon)) if (!m.has(l.id)) m.set(l.id, n++);
  return m;
}

/** Locations far (> 150 nm) from the middle of their area: left off the sheets and listed instead. */
export function outliers(area: SiteLocation[]): SiteLocation[] {
  if (area.length < 5) return [];
  const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const lat = mid(area.map((l) => l.lat)), lon = mid(area.map((l) => l.lon));
  return area.filter((l) => distanceNm(lat, lon, l.lat, l.lon) > 150);
}

export function planSheets(allInArea: SiteLocation[], layout: AreaLayout, paper: Paper, version: Version): SheetPlan[] {
  const P = PAPER[paper];
  const far = new Set(outliers(allInArea).map((l) => l.id));
  const area = allInArea.filter((l) => !far.has(l.id));
  const used = new Set<string>();
  type Group = { id: string; title: string; locs: SiteLocation[]; box?: Inset["box"] };
  const groups: Group[] = [];
  for (const inset of layout.insets) {
    const locs = area.filter((l) => !used.has(l.id) && inBox(l, inset.box));
    if (locs.length === 0) continue;
    locs.forEach((l) => used.add(l.id));
    groups.push({ id: inset.id, title: inset.title, locs, box: inset.box });
  }
  const overview: Group = { id: "overview", title: "Overview", locs: area.filter((l) => !used.has(l.id)) };
  const ordered: Group[] = [overview, ...groups];

  const label = version === "numbered" ? BADGE : LABEL;
  const cols = paper === "letter" ? 3 : 4;
  return ordered.map((g, i) => {
    const answerRows = version === "numbered" ? Math.ceil(g.locs.length / cols) : 0;
    const answerH = answerRows ? answerRows * ANSWER_ROW + 18 : 0;
    const frame = { x: MARGIN, y: MARGIN + HEADER, w: P.w - MARGIN * 2, h: P.h - MARGIN * 2 - HEADER - FOOTER - answerH };
    const fitGeo: GeoJSON.GeoJSON = g.box
      ? boxPolygon(g.box)
      : spreadPoints(area);
    const projection = projectionFor(frame, fitGeo, g.box ? 8 : label.w * 0.55);
    const pts = g.locs.map((l) => { const [x, y] = projection([l.lon, l.lat])!; return { id: l.id, x, y }; });
    const context = i === 0 ? area.filter((l) => used.has(l.id)) : area.filter((l) => !g.locs.includes(l)).filter((l) => {
      const p = projection([l.lon, l.lat]);
      return p && p[0] >= frame.x && p[0] <= frame.x + frame.w && p[1] >= frame.y && p[1] <= frame.y + frame.h;
    });
    const contextPts = context.map((l) => { const [x, y] = projection([l.lon, l.lat])!; return { id: l.id, x, y }; });
    const adjustments = Object.fromEntries(
      Object.entries(layout.adjustments).filter(([k]) => k.startsWith(`${g.id}/`)).map(([k, v]) => [k.slice(g.id.length + 1), v]),
    );
    // Context pins are obstacles too: labels must not cover them.
    const layoutRes = layoutLabels(pts, { frame, label, adjustments, pinRadius: 4, obstacles: contextPts });
    const path = geoPath(projection);
    const insetOutlines = i === 0 ? groups.map((gr, j) => ({ id: gr.id, title: gr.title, sheet: j + 2, d: path(boxPolygon(gr.box!)) ?? "" })) : [];
    return { id: g.id, title: g.title, frame, locs: g.locs, context, projection, layout: layoutRes, points: pts, obstacles: contextPts, label, insetOutlines, answerRows };
  });
}
