/**
 * Mark records approved after review. Skips anything with an open blocking question.
 *
 *   npm run approve -- --area AB [--dry-run]
 *   npm run approve -- --ids homer,seward
 *   npm run approve -- --all-clean     every record with no open blocking question
 *   npm run approve -- --cues --area AB   approve the draft cue texts and cue assignments for an area (or --ids)
 *   npm run approve -- --terrain --all-clean   every resolved terrain feature (or --ids rainy-pass,denali)
 *   npm run approve -- --airways              the airways map layer
 */
import { arg, p, readJson, writeJson } from "./lib/paths.ts";
import type { CueFile, ManualLocation, MatchResult } from "../src/data/types.ts";

if (process.argv.includes("--airways")) {
  const f = p("data/manual/terrain-layers.json");
  const l = readJson<{ airways: { status: string } }>(f);
  if (!process.argv.includes("--dry-run")) { l.airways.status = "approved"; writeJson(f, l); }
  console.log("Airways layer approved.");
  process.exit(0);
}
if (process.argv.includes("--terrain")) {
  const f = p("data/manual/terrain.json");
  const list = readJson<{ id: string; status: string }[]>(f);
  const gen = readJson<{ features: Record<string, unknown> }>(p("data/generated/terrain/features.json"));
  const ids = arg("ids")?.split(",").map((s) => s.trim());
  const all = process.argv.includes("--all-clean");
  if (!ids && !all) { console.error("Pass --ids a,b or --all-clean"); process.exit(1); }
  const done: string[] = [], skip: string[] = [];
  for (const t of list) {
    if (t.status === "excluded" || t.status === "approved" || (!all && !ids!.includes(t.id))) continue;
    if (!gen.features[t.id]) { skip.push(t.id); continue; }
    done.push(t.id);
    if (!process.argv.includes("--dry-run")) t.status = "approved";
  }
  if (!process.argv.includes("--dry-run")) writeJson(f, list);
  console.log(`Approved ${done.length} terrain features.${skip.length ? ` Skipped (unresolved): ${skip.join(", ")}` : ""}`);
  process.exit(0);
}
const area = arg("area");
const allClean = process.argv.includes("--all-clean");
const idList = arg("ids")?.split(",").map((s) => s.trim());
const dry = process.argv.includes("--dry-run");
if (!area && !idList && !allClean) { console.error("Pass --area <code>, --ids a,b,c or --all-clean"); process.exit(1); }

const cuesMode = process.argv.includes("--cues");
const file = p("data/manual/locations.json");
const manual = readJson<ManualLocation[]>(file);
const report = readJson<{ results: MatchResult[] }>(p("data/generated/match-report.json")).results;
const approved: string[] = [], skipped: string[] = [];
if (cuesMode) {
  const cueFile = p("data/manual/cues.json");
  const cues = readJson<CueFile>(cueFile);
  const ids = manual.filter((m) => allClean || (area ? m.study_area === area : idList!.includes(m.id))).map((m) => m.id);
  const texts = new Set<string>();
  let n = 0;
  for (const id of ids) {
    const a = cues.assignments[id];
    if (!a) continue;
    texts.add(a.cue_id);
    if (a.status !== "approved") { n++; if (!dry) a.status = "approved"; }
  }
  for (const c of cues.cues) if (texts.has(c.id) && c.status !== "approved") { console.log(`${dry ? "Would approve" : "Approved"} cue text: "${c.text}"`); if (!dry) c.status = "approved"; }
  if (!dry) writeJson(cueFile, cues);
  console.log(`${dry ? "Would approve" : "Approved"} ${n} cue assignments.`);
  process.exit(0);
}
for (const m of manual) {
  if (m.status === "excluded") continue;
  if (!allClean && (area ? m.study_area !== area : !idList!.includes(m.id))) continue;
  const open = report.find((r) => r.id === m.id)?.flags.filter((f) => f.blocking) ?? [];
  if (!m.match || open.length) { skipped.push(`${m.id}: ${open.map((f) => f.code).join(", ") || "no match"}`); continue; }
  if (m.status !== "approved") { approved.push(m.id); if (!dry) m.status = "approved"; }
}
if (!dry) writeJson(file, manual);
console.log(`${dry ? "Would approve" : "Approved"} ${approved.length}. Skipped ${skipped.length}:`);
for (const s of skipped) console.log(`  - ${s}`);
