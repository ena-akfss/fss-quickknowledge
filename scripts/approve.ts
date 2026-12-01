/**
 * Mark records approved after review. Skips anything with an open blocking question.
 *
 *   npm run approve -- --area AB [--dry-run]
 *   npm run approve -- --ids homer,seward
 *   npm run approve -- --all-clean     every record with no open blocking question
 */
import { arg, p, readJson, writeJson } from "./lib/paths.ts";
import type { ManualLocation, MatchResult } from "../src/data/types.ts";

const area = arg("area");
const allClean = process.argv.includes("--all-clean");
const idList = arg("ids")?.split(",").map((s) => s.trim());
const dry = process.argv.includes("--dry-run");
if (!area && !idList && !allClean) { console.error("Pass --area <code>, --ids a,b,c or --all-clean"); process.exit(1); }

const file = p("data/manual/locations.json");
const manual = readJson<ManualLocation[]>(file);
const report = readJson<{ results: MatchResult[] }>(p("data/generated/match-report.json")).results;
const approved: string[] = [], skipped: string[] = [];
for (const m of manual) {
  if (!allClean && (area ? m.study_area !== area : !idList!.includes(m.id))) continue;
  const open = report.find((r) => r.id === m.id)?.flags.filter((f) => f.blocking) ?? [];
  if (!m.match || open.length) { skipped.push(`${m.id}: ${open.map((f) => f.code).join(", ") || "no match"}`); continue; }
  if (m.status !== "approved") { approved.push(m.id); if (!dry) m.status = "approved"; }
}
if (!dry) writeJson(file, manual);
console.log(`${dry ? "Would approve" : "Approved"} ${approved.length}. Skipped ${skipped.length}:`);
for (const s of skipped) console.log(`  - ${s}`);
