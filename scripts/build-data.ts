/**
 * Merge hand-maintained and generated data into the site's data file.
 *
 *   QK_BUILD=public  (default) only approved records with no blocking flags
 *   QK_BUILD=preview          every record, with its status (drafts get a badge)
 *
 * The input list (data/input) is never read here: it is not a source.
 */
import { p, readJson, today, writeJson } from "./lib/paths.ts";
import { displayCase } from "../src/lib/rules.ts";
import { buildAreaOutlines } from "./lib/area-outlines.ts";
import type { CueFile, FaaLocation, ManualLocation, MatchResult, SiteLocation } from "../src/data/types.ts";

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
// Approximate study-area outlines from the locations in this build (not official AAWU boundaries).
const envelope = readJson<{ ring: [number, number][] }>(p("data/manual/forecast-envelope.json")).ring;
writeJson(p("public/data/area-outlines.json"), buildAreaOutlines(
  out.filter((l) => l.study_area).map((l) => ({ lat: l.lat, lon: l.lon, area: l.study_area! })),
  envelope,
  Object.fromEntries(areas.areas.map((a) => [a.code, a.name])),
));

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
});
console.log(`Built ${mode} data: ${out.length} locations${withheld.length ? `, ${withheld.length} withheld (unmatched)` : ""}.`);
