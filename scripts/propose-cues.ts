/**
 * Propose draft cue assignments from map position (data/manual/cue-regions.json).
 * Adds assignments only for locations that have none; never changes existing ones.
 *
 *   npm run cues:propose
 */
import { p, readJson, writeJson } from "./lib/paths.ts";
import { cueRevealsAnswer, displayCase } from "../src/lib/rules.ts";
import type { CueFile, FaaLocation, ManualLocation } from "../src/data/types.ts";

const regions = readJson<{ regions: { cue_id: string; box: [number, number, number, number] }[] }>(p("data/manual/cue-regions.json")).regions;
const file = p("data/manual/cues.json");
const cues = readJson<CueFile>(file);
const manual = readJson<ManualLocation[]>(p("data/manual/locations.json"));
const faa = readJson<{ records: FaaLocation[] }>(p("data/generated/locations-faa.json")).records;

let added = 0;
const none: string[] = [];
for (const m of manual) {
  if (cues.assignments[m.id]) continue;
  const f = faa.find((x) => x.id === m.id);
  if (!f) continue;
  const r = regions.find(({ box: [w, s, e, n] }) => f.lon >= w && f.lon <= e && f.lat >= s && f.lat <= n);
  if (!r) { none.push(`${m.id} (${f.lat.toFixed(2)}, ${f.lon.toFixed(2)})`); continue; }
  const cue = cues.cues.find((c) => c.id === r.cue_id)!;
  const name = m.display_name ?? displayCase(f.faa_name);
  if (cueRevealsAnswer(cue.text, { name, faa_id: f.faa_id, icao_id: f.icao_id })) { none.push(`${m.id} (cue would reveal the name)`); continue; }
  cues.assignments[m.id] = { cue_id: r.cue_id, status: "draft" };
  added++;
}
cues.assignments = Object.fromEntries(Object.entries(cues.assignments).sort(([a], [b]) => a.localeCompare(b)));
writeJson(file, cues);
console.log(`Proposed ${added} draft cue assignments. No region for ${none.length}:`);
for (const n of none) console.log(`  - ${n}`);
