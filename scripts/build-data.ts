/**
 * Merge hand-maintained and generated data into the site's data file.
 *
 *   QK_BUILD=public  (default) only approved records with no blocking flags
 *   QK_BUILD=preview          every record, with its status (drafts get a badge)
 *
 * The input list (data/input) is never read here: it is not a source.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { basename } from "node:path";
import { p, readJson, today, writeJson } from "./lib/paths.ts";
import { displayCase } from "../src/lib/rules.ts";
import type { CueFile, FaaLocation, ManualAircraft, ManualLocation, ManualTerrain, SiteAircraft, MatchResult, SiteLocation, SiteTerrain } from "../src/data/types.ts";

const mode = process.env.QK_BUILD === "preview" ? "preview" : "public";
const manual = readJson<ManualLocation[]>(p("data/manual/locations.json"));
const faa = readJson<{ nasr_cycle: string; records: FaaLocation[] }>(p("data/generated/locations-faa.json"));
const report = readJson<{ results: MatchResult[] }>(p("data/generated/match-report.json"));
const charts = readJson<{ edition: { effective: string; expires: string; source_url: string; checked_on: string }; entries: Record<string, { pages: number }> }>(
  p("data/generated/chart-supplement/index.json"),
);
const cueFile = readJson<CueFile>(p("data/manual/cues.json"));
const areas = readJson<{ status: string; suggested_order: string[]; areas: { code: string; name: string }[]; source?: { title: string; url: string; checked_on: string } }>(p("data/manual/study-areas.json"));
const nasrMeta = readJson<{ cycle: string; source_url: string; checked_on: string }>(p("data/generated/nasr/meta.json"));

const blocking = new Set(report.results.filter((r) => r.flags.some((f) => f.blocking)).map((r) => r.id));
const out: SiteLocation[] = [];
const withheld: string[] = [];

for (const m of manual) {
  if (m.status === "excluded") continue;
  const f = faa.records.find((x) => x.id === m.id);
  if (!f) { if (mode === "preview") withheld.push(`${m.id} (no FAA match yet)`); continue; }
  const approved = m.status === "approved" && !blocking.has(m.id);
  if (mode === "public" && !approved) continue;
  // A cue shows publicly only when its text AND its assignment to this location are approved.
  const asg = cueFile.assignments[m.id];
  const cueText = asg && cueFile.cues.find((c) => c.id === asg.cue_id);
  const cue = cueText && (mode === "preview" || (cueText.status === "approved" && asg.status === "approved")) ? cueText : undefined;
  const chart = charts.entries[m.id];
  out.push({
    id: m.id,
    name: m.display_name ?? displayCase(f.faa_name),
    label: "", // filled in below
    city: displayCase(f.city),
    faa_name: f.faa_name,
    facility_type: f.facility_type,
    faa_id: f.faa_id,
    icao_id: f.icao_id,
    lat: f.lat,
    lon: f.lon,
    // Approving a record approves its study area assignment (the owner's grouping).
    study_area: m.study_area,
    tier: m.tier,
    cue: cue?.text ?? null,
    status: m.status === "approved" && blocking.has(m.id) ? "needs_review" : m.status,
    chart: chart ? { path: `charts/${m.id}.pdf`, pages: chart.pages, edition: charts.edition.effective } : null,
    sources: [
      ...f.sources,
      ...(chart ? [{ title: `FAA Chart Supplement Alaska, effective ${charts.edition.effective}`, url: charts.edition.source_url, checked_on: charts.edition.checked_on }] : []),
    ],
    checked_on: f.checked_on,
  });
}

// Same display name twice (e.g. two "Island Lake" seaplane bases): add the town so prompts are unambiguous.
const counts = new Map<string, number>();
for (const l of out) counts.set(l.name, (counts.get(l.name) ?? 0) + 1);
for (const l of out) l.label = (counts.get(l.name) ?? 0) > 1 ? `${l.name} (${l.city})` : l.name;
writeJson(p("public/data/locations.json"), out);
// Forecast-zone outlines (traced from the AAWU AIRMET map; approximate), with study area names.
const zones = readJson<GeoJSON.FeatureCollection>(p("data/manual/forecast-zones.json"));
writeJson(p("public/data/area-outlines.json"), {
  type: "FeatureCollection",
  approximate: true,
  features: zones.features.map((f) => ({ ...f, properties: { code: f.properties?.code, name: areas.areas.find((a) => a.code === f.properties?.code)?.name ?? null } })),
});

// ---- Terrain features (positions from GNIS / NASR; see scripts/build-terrain.ts) ----
type Ring = [number, number][];
const zoneRings = zones.features.flatMap((f) => (f.geometry as GeoJSON.MultiPolygon).coordinates.map((poly) => ({ code: String(f.properties?.code), ring: poly[0] as Ring })));
const insideRing = (x: number, y: number, r: Ring) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
const AAWU_SOURCE = { title: "NWS Alaska Aviation Weather Unit, Area Forecast and AIRMET reference maps", url: "https://www.weather.gov/media/aawu/aawu_reference_maps.pdf", checked_on: areas.source?.checked_on ?? today() };
const terrainManual = readJson<ManualTerrain[]>(p("data/manual/terrain.json"));
const terrainGen = readJson<{ features: Record<string, { lat: number; lon: number; line?: Ring[]; elevation_ft?: number; elevation_source?: SiteTerrain["elevation_source"]; sources: SiteTerrain["sources"] }> }>(
  p("data/generated/terrain/features.json"), { features: {} },
);
const terrain: SiteTerrain[] = [];
for (const m of terrainManual) {
  const g = terrainGen.features[m.id];
  if (m.status === "excluded" || !g) continue;
  if (mode === "public" && m.status !== "approved") continue;
  terrain.push({
    id: m.id, kind: m.kind, name: m.name, aawu_name: m.aawu_name ?? null,
    lat: g.lat, lon: g.lon, line: g.line ?? null,
    elevation_ft: g.elevation_ft ?? null, elevation_source: g.elevation_source ?? null,
    // Approximate: the traced forecast zones.
    study_area: zoneRings.find((z) => insideRing(g.lon, g.lat, z.ring))?.code ?? null,
    status: m.status,
    sources: [...g.sources, ...(m.aawu_name ? [AAWU_SOURCE] : [])],
  });
}
writeJson(p("public/data/terrain.json"), terrain);

// ---- Aircraft (source drawings copied next to the data) ----
// Owner decision 2026-12-02: the public build also shows draft aircraft once they have a traced
// drawing (with a Draft badge and the unverified-designator mark). Other drafts stay preview-only.
const aircraftManual = readJson<ManualAircraft[]>(p("data/manual/aircraft.json"), []);
const drawingManifest = readJson<{ file: string; commons_title: string; page: string; license: string; author: string; checked_on: string }[]>(p("data/aircraft/source/manifest.json"), []);
const aircraft: SiteAircraft[] = [];
mkdirSync(p("public/aircraft"), { recursive: true });
for (const a of aircraftManual) {
  if (a.status === "excluded") continue;
  const d = a.drawing ? drawingManifest.find((x) => x.file === a.drawing) : undefined;
  // Traced views (scripts/trace-aircraft.ts), when they exist for this drawing.
  const traced = d ? (["side", "top", "front"] as const)
    .map((v) => [v, `data/aircraft/traced/${basename(d.file).replace(/\.[a-z]+$/, "")}--${v}.svg`] as const)
    .filter(([, t]) => existsSync(p(t))) : [];
  if (mode === "public" && a.status !== "approved" && !(a.status === "draft" && traced.length)) continue;
  if (d) copyFileSync(p(d.file), p("public/aircraft", basename(d.file)));
  const views: Record<string, string> = {};
  for (const [v, t] of traced) { copyFileSync(p(t), p("public/aircraft", basename(t))); views[v] = `aircraft/${basename(t)}`; }
  aircraft.push({
    id: a.id, name: a.name, designator: a.designator, designator_status: a.designator_status, status: a.status,
    tags: a.tags ?? {}, tag_sources: a.tag_sources ?? {}, notes: mode === "preview" ? a.notes : null, variant: a.variant ?? null, // owner: unchecked variant notes are public as drafts, with a Draft badge
    drawing: d ? { path: `aircraft/${basename(d.file)}`, title: d.commons_title.replace(/^File:/, ""), page: d.page, license: d.license, author: d.author, checked_on: d.checked_on, traced: Object.keys(views).length > 0, views } : null,
  });
}
writeJson(p("public/data/aircraft.json"), aircraft);

// Outside map layers (data/manual/map-layers.json). Owner decision 2026-12-03: the sectional layer is
// public as a draft (Draft badge) before its service address is confirmed; "excluded" hides a layer.
type MapLayer = { status: string; title: string; tiles: string; service: string; page: string; attribution: string; maxzoom: number; checked_on: string | null };
const mapLayers = readJson<{ sectional?: MapLayer }>(p("data/manual/map-layers.json"), {});
const showLayer = (l?: MapLayer) => !!l && l.status !== "excluded";
const sectional = mapLayers.sectional;

writeJson(p("public/data/meta.json"), {
  build: mode,
  generated_on: today(),
  nasr: { cycle: nasrMeta.cycle, source_url: nasrMeta.source_url, checked_on: nasrMeta.checked_on },
  chart_supplement: charts.edition,
  // Area names are unverified against a public weather reference until approved: codes only in the public build.
  study_areas: areas.areas.map((a) => ({ code: a.code, name: mode === "preview" || areas.status === "approved" ? a.name : null })),
  study_areas_status: areas.status,
  study_areas_source: areas.status === "approved" ? areas.source ?? null : null,
  suggested_order: areas.suggested_order,
  map_layers: {
    sectional: sectional && showLayer(sectional)
      ? { status: sectional.status, title: sectional.title, tiles: sectional.tiles, page: sectional.page, attribution: sectional.attribution, maxzoom: sectional.maxzoom, checked_on: sectional.checked_on }
      : null,
  },
});
console.log(`Built ${mode} data: ${out.length} locations, ${terrain.length} terrain features, ${aircraft.length} aircraft${withheld.length ? `, ${withheld.length} withheld (unmatched)` : ""}.`);
