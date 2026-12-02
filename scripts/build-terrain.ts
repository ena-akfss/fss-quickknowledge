/**
 * Resolve the terrain study features in data/manual/terrain.json to public positions:
 *
 *   - Positions: USGS Geographic Names Information System (GNIS), Alaska domestic names
 *     (public domain). For streams, GNIS gives the mouth.
 *   - River lines: Natural Earth 1:10m river centerlines (public domain), where Natural Earth has the river.
 *   - Elevations: peaks use Natural Earth's elevation where it names the peak; otherwise
 *     (and for passes) the AWS Terrain Tiles model is sampled and rounded to 100 ft ("about").
 *
 * Names that match more than one GNIS feature are never guessed: the feature lists the
 * candidates and goes on the review list until `gnis_id` is set in the manual record.
 *
 *   npm run data:terrain -- --gnis <DomesticNames_AK.txt> [--ne-dir <folder with Natural Earth .geojson>]
 *
 * GNIS download: https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_AK_Text.zip
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { arg, p, readJson, today, writeJson } from "./lib/paths.ts";
import { decodePng } from "./lib/png.ts";
import type { ManualTerrain, TerrainKind } from "../src/data/types.ts";

const gnisFile = arg("gnis");
if (!gnisFile || !existsSync(gnisFile)) {
  console.error("Usage: npm run data:terrain -- --gnis <DomesticNames_AK.txt> [--ne-dir <dir>]");
  process.exit(1);
}
const GNIS_URL = "https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/DomesticNames_AK_Text.zip";
const NE_BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";
const TILE = (z: number, x: number, y: number) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
const checked = today();

// ---- GNIS ----
interface Gnis { id: string; name: string; cls: string; county: string; lat: number; lon: number }
const lines = readFileSync(gnisFile, "utf8").replace(/^﻿/, "").split(/\r?\n/);
const head = lines[0].split("|");
const col = (n: string) => { const i = head.indexOf(n); if (i < 0) throw new Error(`GNIS column ${n} missing`); return i; };
const [cId, cName, cCls, cCounty, cLat, cLon] = ["feature_id", "feature_name", "feature_class", "county_name", "prim_lat_dec", "prim_long_dec"].map(col);
const gnis: Gnis[] = [];
for (const l of lines.slice(1)) {
  if (!l) continue;
  const f = l.split("|");
  const lat = Number(f[cLat]), lon = Number(f[cLon]);
  if (!lat || !lon || /\(historical\)/.test(f[cName])) continue;
  gnis.push({ id: f[cId], name: f[cName], cls: f[cCls], county: f[cCounty], lat, lon });
}
const byName = new Map<string, Gnis[]>();
for (const g of gnis) { const k = g.name.toLowerCase(); byName.set(k, [...(byName.get(k) ?? []), g]); }

const CLASSES: Record<TerrainKind, string[]> = {
  pass: ["Gap"],
  peak: ["Summit", "Island"],
  range: ["Range", "Ridge"],
  water: ["Bay", "Channel", "Sea", "Gut"],
  lake: ["Lake", "Reservoir"],
  river: ["Stream"],
  place: ["Populated Place", "Cape", "Island", "Locale", "Mine", "Bay", "Lake", "Stream", "Summit", "Range", "Bridge", "Park", "Area", "Civil", "Census", "Airport", "Valley"],
};
/** Rough frames of the AAWU reference map pages (continuous longitude), used only to narrow candidates. */
const REGION: Record<string, [number, number, number, number]> = {
  ak: [-190, -129, 50, 72],
  sc: [-157, -137, 56.5, 64],
  se: [-147, -129, 54, 60.5],
  sw: [-171, -149, 53.5, 64.5],
  n: [-171, -140, 60.5, 72],
  tv: [-154, -140, 62.5, 66.5],
  sp: [-173, -156, 62, 68.5],
  al: [-190, -163, 50, 58],
};
const cont = (lon: number) => (lon > 0 ? lon - 360 : lon);
const inRegion = (g: Gnis, r: string) => { const [w, e, s, n] = REGION[r] ?? REGION.ak; const x = cont(g.lon); return x >= w && x <= e && g.lat >= s && g.lat <= n; };
const nm = (a: [number, number], b: [number, number]) => {
  const R = 3440.065, t = Math.PI / 180;
  const dLat = (b[1] - a[1]) * t, dLon = (cont(b[0]) - cont(a[0])) * t;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// ---- Natural Earth ----
const neDir = arg("ne-dir");
async function loadNe(name: string): Promise<GeoJSON.FeatureCollection> {
  if (neDir && existsSync(join(neDir, `${name}.geojson`))) return JSON.parse(readFileSync(join(neDir, `${name}.geojson`), "utf8"));
  const r = await fetch(`${NE_BASE}${name}.geojson`);
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return r.json() as Promise<GeoJSON.FeatureCollection>;
}
const neRivers = await loadNe("ne_10m_rivers_lake_centerlines");
const nePeaks = await loadNe("ne_10m_geography_regions_elevation_points");

type Line = [number, number][];
function simplify(r: Line, tol: number): Line {
  if (r.length < 3) return r;
  const keep = new Uint8Array(r.length); keep[0] = keep[r.length - 1] = 1;
  const stack: [number, number][] = [[0, r.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let max = 0, idx = -1;
    const [x1, y1] = r[a], [x2, y2] = r[b], L = Math.hypot(x2 - x1, y2 - y1) || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((y2 - y1) * r[i][0] - (x2 - x1) * r[i][1] + x2 * y1 - y2 * x1) / L;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return r.filter((_, i) => keep[i]).map(([x, y]) => [Math.round(cont(x) * 1000) / 1000, Math.round(y * 1000) / 1000]);
}
/** River line from Natural Earth: parts whose name matches, kept only near Alaska. */
function riverLine(name: string): Line[] | null {
  const base = name.replace(/ River$/, "").toLowerCase();
  const parts: Line[] = [];
  for (const f of neRivers.features) {
    const n = String(f.properties?.name ?? "").toLowerCase();
    if (n !== base && n !== name.toLowerCase()) continue;
    const g = f.geometry;
    const ls = g.type === "LineString" ? [g.coordinates as Line] : g.type === "MultiLineString" ? (g.coordinates as Line[]) : [];
    for (const l of ls) if (l.some(([x, y]) => y > 54 && cont(x) < -129)) parts.push(simplify(l, 0.01));
  }
  return parts.length ? parts : null;
}

// ---- Terrain tiles ----
const tileCache = new Map<string, ReturnType<typeof decodePng> | null>();
async function tile(z: number, x: number, y: number) {
  const k = `${z}/${x}/${y}`;
  if (!tileCache.has(k)) {
    const r = await fetch(TILE(z, x, y));
    tileCache.set(k, r.ok ? decodePng(new Uint8Array(await r.arrayBuffer())) : null);
  }
  return tileCache.get(k)!;
}
/** Elevation in metres from Terrarium tiles at zoom 12 (about 20 m pixels at Alaska latitudes). */
async function elevation(lon: number, lat: number): Promise<number | null> {
  const z = 12, n = 2 ** z;
  const lonW = lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon;
  const fx = ((lonW + 180) / 360) * n;
  const fy = ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * n;
  const t = await tile(z, Math.floor(fx), Math.floor(fy));
  if (!t) return null;
  const px = Math.min(255, Math.floor((fx % 1) * 256)), py = Math.min(255, Math.floor((fy % 1) * 256));
  const i = (py * t.width + px) * t.channels;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
}
/** Highest model elevation within ~400 m: summits fall between pixels. */
async function summitElevation(lon: number, lat: number): Promise<number | null> {
  let best: number | null = null;
  const dLat = 400 / 111_320, dLon = dLat / Math.cos((lat * Math.PI) / 180);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const e = await elevation(lon + (j * dLon) / 4, lat + (i * dLat) / 4);
    if (e != null && (best == null || e > best)) best = e;
  }
  return best;
}
const ft = (m: number) => Math.round((m * 3.28084) / 100) * 100;

// ---- Resolve ----
const nasrAirports = readJson<{ faa_id: string; name: string; lat: number; lon: number }[]>(p("data/generated/nasr/airports.json"));
const nasrMeta = readJson<{ cycle: string; source_url: string; checked_on: string }>(p("data/generated/nasr/meta.json"));
const manual = readJson<ManualTerrain[]>(p("data/manual/terrain.json"));
const features: Record<string, unknown> = {};
const problems: { id: string; problem: string; candidates?: { gnis_id: string; name: string; class: string; county: string; lat: number; lon: number }[] }[] = [];

for (const m of manual) {
  if (m.status === "excluded") continue;
  let hit: Gnis | undefined;
  let method = "";
  if (m.nasr_faa_id) {
    // Weather place names that are airstrips GNIS doesn't list: the FAA position, pinned by identifier.
    const a = nasrAirports.find((x) => x.faa_id === m.nasr_faa_id);
    if (!a) { problems.push({ id: m.id, problem: `FAA identifier ${m.nasr_faa_id} not in NASR` }); continue; }
    features[m.id] = {
      gnis_id: null, gnis_name: null, gnis_class: null, county: null, lat: a.lat, lon: cont(a.lon), match: "nasr", faa_id: a.faa_id,
      sources: [{ title: `FAA NASR ${nasrMeta.cycle}, ${a.faa_id} ${a.name}`, url: nasrMeta.source_url, checked_on: nasrMeta.checked_on }],
    };
    continue;
  }
  if (m.gnis_id) {
    hit = gnis.find((g) => g.id === m.gnis_id);
    method = "gnis_id";
    if (!hit) { problems.push({ id: m.id, problem: `GNIS feature ${m.gnis_id} not found` }); continue; }
  } else {
    let cands: Gnis[] = [];
    for (const n of m.gnis_names) {
      cands = (byName.get(n.toLowerCase()) ?? []).filter((g) => CLASSES[m.kind].includes(g.cls) && inRegion(g, m.region));
      if (cands.length) break;
    }
    // Several GNIS points for one feature (e.g. a long range) are fine if they sit together.
    const spread = cands.length > 1 ? Math.max(...cands.map((a) => Math.max(...cands.map((b) => nm([a.lon, a.lat], [b.lon, b.lat]))))) : 0;
    if (cands.length === 1 || (cands.length > 1 && spread < 3)) { hit = cands[0]; method = "name"; }
    else {
      problems.push({
        id: m.id,
        problem: cands.length ? `${cands.length} GNIS features named "${m.gnis_names.join('" or "')}" in the ${m.region} frame` : `No GNIS ${CLASSES[m.kind].join("/")} named "${m.gnis_names.join('" or "')}" in the ${m.region} frame`,
        candidates: cands.slice(0, 12).map((g) => ({ gnis_id: g.id, name: g.name, class: g.cls, county: g.county, lat: g.lat, lon: g.lon })),
      });
      continue;
    }
  }
  const rec: Record<string, unknown> = {
    gnis_id: hit.id, gnis_name: hit.name, gnis_class: hit.cls, county: hit.county, lat: hit.lat, lon: cont(hit.lon), match: method,
    sources: [{ title: "USGS Geographic Names Information System, Alaska domestic names", url: GNIS_URL, checked_on: checked }],
  };
  if (m.kind === "river") {
    const line = riverLine(hit.name);
    if (line) {
      rec.line = line;
      (rec.sources as unknown[]).push({ title: "Natural Earth 1:10m rivers and lake centerlines (public domain)", url: `${NE_BASE}ne_10m_rivers_lake_centerlines.geojson`, checked_on: checked });
    }
  }
  if (m.kind === "peak" || m.kind === "pass") {
    const ne = m.kind === "peak"
      ? nePeaks.features.find((f) => {
          const c = (f.geometry as GeoJSON.Point).coordinates;
          const n = String(f.properties?.name ?? "").toLowerCase();
          return f.properties?.elevation && m.gnis_names.some((g) => g.toLowerCase().includes(n) || n.includes(g.toLowerCase().replace(/^mount /, ""))) && nm([c[0], c[1]], [hit!.lon, hit!.lat]) < 8;
        })
      : undefined;
    if (ne) {
      rec.elevation_ft = Math.round(Number(ne.properties!.elevation) * 3.28084 / 10) * 10;
      rec.elevation_source = "natural_earth";
      (rec.sources as unknown[]).push({ title: "Natural Earth 1:10m elevation points (public domain)", url: `${NE_BASE}ne_10m_geography_regions_elevation_points.geojson`, checked_on: checked });
    } else {
      const e = m.kind === "peak" ? await summitElevation(hit.lon, hit.lat) : await elevation(hit.lon, hit.lat);
      if (e != null) {
        rec.elevation_ft = ft(e);
        rec.elevation_source = "terrain_model";
        (rec.sources as unknown[]).push({ title: "AWS Terrain Tiles (elevation model, sampled at the GNIS position)", url: "https://registry.opendata.aws/terrain-tiles/", checked_on: checked });
      }
    }
  }
  features[m.id] = rec;
}

writeJson(p("data/generated/terrain/features.json"), {
  source: { title: "USGS GNIS Alaska domestic names", url: GNIS_URL, checked_on: checked },
  generated_on: checked,
  features,
  problems,
});
console.log(`Terrain: ${Object.keys(features).length} resolved, ${problems.length} on the review list.`);
for (const pr of problems) console.log(`  ${pr.id}: ${pr.problem}`);
