/**
 * Generate the review report (reports/review-report.md and .html).
 * Organised so Liam can review and approve one study area at a time.
 *
 *   npm run report
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { parseCsv } from "./lib/csv.ts";
import { p, readJson, today } from "./lib/paths.ts";
import { displayCase } from "../src/lib/rules.ts";
import type { CueFile, FaaLocation, ManualLocation, MatchResult } from "../src/data/types.ts";

const manual = readJson<ManualLocation[]>(p("data/manual/locations.json"));
const faa = readJson<{ records: FaaLocation[] }>(p("data/generated/locations-faa.json")).records;
const match = readJson<{ nasr_cycle: string; scope: string; results: MatchResult[] }>(p("data/generated/match-report.json"));
const charts = readJson<{
  edition: { effective: string; expires: string; source_file: string; page_count: number; directory_entries: number };
  entries: Record<string, { start_page: number; end_page: number; pages: number; coord_diff_nm: number | null; methods_agree: boolean }>;
  missing: { id: string; faa_id: string | null; reason: string }[];
}>(p("data/generated/chart-supplement/index.json"));
const areas = readJson<{ status: string; areas: { code: string; name: string }[] }>(p("data/manual/study-areas.json"));
const nasr = readJson<{ cycle: string; source_url: string }>(p("data/generated/nasr/meta.json"));
const inputRows = parseCsv(readFileSync(p("data/input/core-locations.csv"), "utf8")).length;

const EDGE = ["26AK", "ANN", "CLP", "16A", "ANI", "HNE", "LKK", "SWD", "TTW", "MYU", "POR", "ADK", "ATU", "SYA"];
const areaName = (c: string | null) => areas.areas.find((a) => a.code === c)?.name ?? "Unassigned";
const esc = (s: string) => s.replace(/\|/g, "\\|");
const fmt = (n: number) => n.toFixed(5);

interface Row { m: ManualLocation; f?: FaaLocation; r?: MatchResult; blocking: boolean }
const excluded = manual.filter((m) => m.status === "excluded");
const rows: Row[] = manual.filter((m) => m.status !== "excluded").map((m) => {
  const r = match.results.find((x) => x.id === m.id);
  return { m, f: faa.find((x) => x.id === m.id), r, blocking: !!r?.flags.some((x) => x.blocking) };
});

const md: string[] = [];
md.push(`# Quick Knowledge review report`, ``);
md.push(`Generated ${today()}. Unofficial study aid. Not for operational use.`, ``);
md.push(`| Data | Version |`, `| --- | --- |`);
md.push(`| FAA NASR | Cycle ${nasr.cycle} ([source](${nasr.source_url})) |`);
md.push(`| Chart Supplement Alaska | ${charts.edition.effective} to ${charts.edition.expires}, ${charts.edition.page_count} pages, ${charts.edition.directory_entries} directory entries |`);
md.push(`| Scope | ${match.scope === "all" ? "All input rows" : `Phase 1 sample: ${manual.length} of ${inputRows} input rows`} |`, ``);

const tally = (s: string) => rows.filter((x) => x.m.status === s).length;
md.push(`**Status:** ${tally("approved")} approved, ${tally("draft")} draft, ${tally("needs_review")} needs review. Study area names: ${areas.status}.`, ``);

md.push(`## How to approve`, ``);
md.push(`1. Read an area's table below. Rows marked **Needs review** have an open question listed under "Review list".`);
md.push(`2. Approve a whole area: \`npm run approve -- --area AB\`. Rows with blocking questions are skipped and listed.`);
md.push(`3. Or approve single records: \`npm run approve -- --ids homer,kenai-muni-and-seaplane\`.`);
md.push(`4. To resolve a question, edit \`data/manual/locations.json\` (for example set \`match\`, \`study_area\` or \`display_name\`), then run \`npm run data:match && npm run report\`.`, ``);

md.push(`## Review list (blocking)`, ``);
const blockers = rows.filter((x) => x.blocking);
if (!blockers.length) md.push(`Nothing blocking.`, ``);
else {
  md.push(`| Input hint | Question | Candidates from NASR |`, `| --- | --- | --- |`);
  for (const x of blockers) {
    const q = x.r!.flags.filter((f) => f.blocking).map((f) => f.detail).join(" ");
    const c = x.r!.candidates.slice(0, 3).map((c) => `${c.code} ${c.name} (${c.city}, ${c.facility_type.replace("_", " ")}, score ${c.score})`).join("; ") || "none";
    md.push(`| ${esc(x.m.input.name)} (${x.m.input.lookup_code}) | ${esc(q)} | ${esc(c)} |`);
  }
  md.push(``);
}

md.push(`## Edge cases requested for Phase 1`, ``);
md.push(`| Hint | FAA name | FAA ID | ICAO | Type | Chart Supplement | Notes |`, `| --- | --- | --- | --- | --- | --- | --- |`);
for (const code of EDGE) {
  const x = rows.find((y) => y.m.input.lookup_code === code);
  if (!x) continue;
  const c = charts.entries[x.m.id];
  const notes = x.r?.flags.map((f) => `${f.code.replace(/_/g, " ")}${f.blocking ? " (blocking)" : ""}`).join(", ") || "none";
  md.push(`| ${esc(x.m.input.name)} (${code}) | ${x.f?.faa_name ?? "—"} | ${x.f?.faa_id ?? "—"} | ${x.f?.icao_id ?? "—"} | ${x.f?.facility_type.replace("_", " ") ?? "—"} | ${c ? `p. ${c.start_page}${c.pages > 1 ? `–${c.end_page}` : ""}` : "no entry"} | ${esc(notes)} |`);
}
md.push(``);

md.push(`## Chart Supplement`, ``);
md.push(`Each location's pages are published at \`charts/<location id>.pdf\`. The path stays the same across editions.`, ``);
const multi = Object.entries(charts.entries).filter(([, v]) => v.pages > 1);
md.push(`- Multi-page entries in the sample: ${multi.map(([id, v]) => `${id} (${v.pages})`).join(", ") || "none"}.`);
md.push(`- Page-range cross-check (continuation markers vs next header) disagreed for ${Object.values(charts.entries).filter((v) => !v.methods_agree).length} entries.`);
const far = Object.entries(charts.entries).filter(([, v]) => v.coord_diff_nm == null || v.coord_diff_nm > 0.1);
md.push(`- Coordinates differing from NASR by more than 0.1 nm: ${far.map(([id, v]) => `${id} (${v.coord_diff_nm ?? "unreadable"})`).join(", ") || "none"}.`);
md.push(`- No directory entry: ${charts.missing.map((m) => `${m.id}${m.faa_id ? ` (${m.faa_id})` : ""}: ${m.reason.replace(/\.$/, "")}`).join("; ") || "none"}.`, ``);

const byArea = new Map<string, Row[]>();
for (const x of rows) {
  const k = x.m.study_area ?? (x.m.input.study_area || "Unassigned");
  byArea.set(k, [...(byArea.get(k) ?? []), x]);
}
const cueFile = readJson<CueFile>(p("data/manual/cues.json"));
md.push(`## Approximate-location cues`, ``);
md.push(`Drafted from map position. A cue shows on the public site only when both its text and its assignment are approved. Approve with \`npm run approve -- --cues --area AB\`, or edit \`data/manual/cues.json\`.`, ``);
md.push(`| Cue | Status | Assigned locations |`, `| --- | --- | --- |`);
for (const c of cueFile.cues) {
  const who = Object.entries(cueFile.assignments).filter(([, a]) => a.cue_id === c.id)
    .map(([id, a]) => `${x(id)}${a.status === "approved" ? "" : " (draft)"}`);
  md.push(`| ${esc(c.text)} | ${c.status} | ${who.join(", ") || "none"} |`);
}
function x(id: string) { const f = faa.find((r) => r.id === id); const m = manual.find((r) => r.id === id); return f ? `${m?.display_name ?? displayCase(f.faa_name)} (${f.faa_id})` : id; }
const noCue = manual.filter((m) => m.study_area === "AB" && !cueFile.assignments[m.id]).map((m) => m.id);
md.push(``, `AB locations without a cue: ${noCue.join(", ") || "none"}.`, ``);

md.push(`## Locations by study area`, ``);
for (const [code, list] of [...byArea].sort((a, b) => b[1].length - a[1].length)) {
  md.push(`### ${code}: ${code.includes("|") ? "Conflicting area" : areaName(code)} (${list.length})`, ``);
  md.push(`| Status | Input hint | FAA name → display | FAA ID | ICAO | Type | Lat, Lon | Chart pages | Notes |`, `| --- | --- | --- | --- | --- | --- | --- | --- | --- |`);
  for (const x of list) {
    const c = charts.entries[x.m.id];
    const notes = x.r?.flags.map((f) => `${f.blocking ? "**" : ""}${f.code.replace(/_/g, " ")}${f.blocking ? "**" : ""}`).join(", ") ?? "";
    const status = x.m.status === "needs_review" ? "**Needs review**" : x.m.status === "approved" ? "Approved" : "Draft";
    md.push(`| ${status} | ${esc(x.m.input.name)} (${x.m.input.lookup_code}) | ${x.f ? `${esc(x.f.faa_name)} → ${esc(x.m.display_name ?? displayCase(x.f.faa_name))}` : "—"} | ${x.f?.faa_id ?? "—"} | ${x.f?.icao_id ?? "—"} | ${x.f?.facility_type.replace("_", " ") ?? "—"} | ${x.f ? `${fmt(x.f.lat)}, ${fmt(x.f.lon)}` : "—"} | ${c ? `${c.start_page}${c.pages > 1 ? `–${c.end_page}` : ""}` : "—"} | ${notes} |`);
  }
  md.push(``);
}
md.push(`## Excluded by the owner`, ``);
md.push(excluded.length ? excluded.map((m) => `- ${m.input.name} (${m.input.lookup_code}): ${m.review_notes.at(-1) ?? "removed"}`).join("\n") : "None.", ``);
md.push(`## Not yet processed`, ``, `${inputRows - manual.length} input rows are outside the Phase 1 sample and will be matched in Phase 3.`, ``);

mkdirSync(p("reports"), { recursive: true });
writeFileSync(p("reports/review-report.md"), md.join("\n"));

// Minimal self-contained HTML rendering of the same Markdown (tables, headings, lists, bold, code, links).
const inline = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\\\|/g, "|")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/\[(.+?)\]\((https:[^)]+)\)/g, '<a href="$2">$1</a>');
const html: string[] = [];
let inTable = false, inList: "ul" | "ol" | null = null;
for (const line of md) {
  const cells = line.startsWith("|") ? line.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim()) : null;
  if (cells) {
    if (cells.every((c) => /^-+$/.test(c))) continue;
    if (!inTable) { html.push("<div class=t><table><thead><tr>" + cells.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>"); inTable = true; continue; }
    html.push("<tr>" + cells.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
    continue;
  }
  if (inTable) { html.push("</tbody></table></div>"); inTable = false; }
  const li = /^(\d+\.|-) (.*)/.exec(line);
  if (li) {
    const t = li[1] === "-" ? "ul" : "ol";
    if (inList !== t) { if (inList) html.push(`</${inList}>`); html.push(`<${t}>`); inList = t; }
    html.push(`<li>${inline(li[2])}</li>`);
    continue;
  }
  if (inList) { html.push(`</${inList}>`); inList = null; }
  const h = /^(#{1,3}) (.*)/.exec(line);
  if (h) html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
  else if (line.trim()) html.push(`<p>${inline(line)}</p>`);
}
if (inTable) html.push("</tbody></table></div>");
writeFileSync(
  p("reports/review-report.html"),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Review report</title>
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#2F2E2B;--line:#E6E4DF;--muted:#F7F6F3}
@media (prefers-color-scheme:dark){:root{--bg:#191919;--fg:#E8E6E1;--line:#373737;--muted:#232323}}
body{margin:0 auto;max-width:1200px;padding:16px;background:var(--bg);color:var(--fg);font:14px/1.5 system-ui,sans-serif}
.t{overflow-x:auto;border:1px solid var(--line);border-radius:12px;margin:8px 0 16px}
table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-bottom:1px solid var(--line)}
th{background:var(--muted);position:sticky;top:0}code{font-family:"IBM Plex Mono",ui-monospace,monospace}
a{color:#3B6EA8}
</style>${html.join("\n")}</html>`,
);
console.log(`Review report: ${rows.length} records, ${blockers.length} on the review list → reports/review-report.md, .html`);
