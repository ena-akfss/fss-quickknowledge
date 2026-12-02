/**
 * Chart Supplement Alaska: index an edition and (optionally) split it into
 * one PDF per study location at a path that never changes between editions:
 *
 *   charts/<location id>.pdf
 *
 *   npm run data:charts -- --pdf <CS_AK_YYYYMMDD.pdf> [--source-url <url>] [--split <out dir>]
 *                          [--index <out json>] [--effective YYYY-MM-DD --expires YYYY-MM-DD]
 *
 * Requires `pdftotext` (poppler-utils).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { distanceNm } from "./lib/geo.ts";
import { parseEdition, parseEntries, splitPages } from "./lib/chart-parse.ts";
import { arg, p, readJson, today, writeJson } from "./lib/paths.ts";
import type { FaaLocation, ManualLocation } from "../src/data/types.ts";

const pdfPath = arg("pdf");
if (!pdfPath) {
  console.error("Usage: npm run data:charts -- --pdf <CS_AK_YYYYMMDD.pdf> [--split <dir>]");
  process.exit(1);
}
const indexPath = arg("index") ?? p("data/generated/chart-supplement/index.json");
const splitDir = arg("split");

const pdfBytes = readFileSync(pdfPath);
const text = execFileSync("pdftotext", ["-layout", pdfPath, "-"], { maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8");
const pages = splitPages(text);
const parsed = parseEdition(pages.slice(0, 3).join("\n"));
const effective = arg("effective") ?? parsed?.effective;
const expires = arg("expires") ?? parsed?.expires;
if (!effective || !expires) throw new Error("Could not read the edition's effective dates; pass --effective and --expires.");

const entries = parseEntries(pages);
const byId = new Map<string, typeof entries>();
for (const e of entries) byId.set(e.faa_id, [...(byId.get(e.faa_id) ?? []), e]);

const faa = readJson<{ records: FaaLocation[] }>(p("data/generated/locations-faa.json")).records;
const manual = readJson<ManualLocation[]>(p("data/manual/locations.json"));

type Out = {
  faa_id: string; cs_name: string; start_page: number; end_page: number; pages: number;
  methods_agree: boolean; cs_lat: number | null; cs_lon: number | null; coord_diff_nm: number | null;
};
const out: Record<string, Out> = {};
const missing: { id: string; faa_id: string | null; reason: string }[] = [];

for (const m of manual) {
  const f = faa.find((x) => x.id === m.id);
  if (!f) { missing.push({ id: m.id, faa_id: null, reason: "No accepted FAA match yet." }); continue; }
  if (!f.faa_id) { missing.push({ id: m.id, faa_id: null, reason: "No FAA identifier." }); continue; }
  const hits = byId.get(f.faa_id) ?? [];
  if (hits.length === 0) {
    missing.push({ id: m.id, faa_id: f.faa_id, reason: `${f.faa_id} has no airport-directory entry in this edition.` });
    continue;
  }
  const e = hits[0];
  const diff = e.lat != null && e.lon != null ? distanceNm(e.lat, e.lon, f.lat, f.lon) : null;
  out[m.id] = {
    faa_id: e.faa_id, cs_name: e.name, start_page: e.start_page, end_page: e.end_page,
    pages: e.end_page - e.start_page + 1, methods_agree: e.end_page === e.end_page_by_next_header,
    cs_lat: e.lat, cs_lon: e.lon, coord_diff_nm: diff == null ? null : Math.round(diff * 1000) / 1000,
  };
}

// The page bundle (a zip of charts/<id>.pdf on a GitHub Release) is reused when neither the
// edition nor the set of pages changed; otherwise it is cleared and CI builds a new one.
const entriesHash = createHash("sha256").update(JSON.stringify(Object.entries(out).map(([id, e]) => [id, e.start_page, e.end_page]))).digest("hex");
const pdfSha = createHash("sha256").update(pdfBytes).digest("hex");
type Bundle = { tag: string; asset: string; sha256: string };
let previous: { edition?: { sha256?: string; entries_hash?: string; bundle?: Bundle | null } } = {};
try { previous = readJson(indexPath); } catch { /* first run */ }
const keepBundle = previous.edition?.sha256 === pdfSha && previous.edition?.entries_hash === entriesHash ? previous.edition?.bundle ?? null : null;

const edition = {
  effective, expires,
  source_file: basename(pdfPath),
  source_url: arg("source-url") ?? "https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/",
  sha256: pdfSha,
  page_count: pages.length,
  directory_entries: entries.length,
  entries_hash: entriesHash,
  bundle: keepBundle as Bundle | null,
  checked_on: previous.edition?.sha256 === pdfSha ? (previous as { edition: { checked_on?: string } }).edition.checked_on ?? today() : today(),
};
writeJson(indexPath, { edition, entries: out, missing });

const multi = Object.entries(out).filter(([, v]) => v.pages > 1);
const disagree = Object.entries(out).filter(([, v]) => !v.methods_agree);
console.log(`Edition ${effective} → ${expires}: ${pages.length} pages, ${entries.length} directory entries.`);
console.log(`Sample: ${Object.keys(out).length} indexed, ${missing.length} without an entry, ${multi.length} multi-page, ${disagree.length} where page-range methods disagree.`);

if (splitDir) {
  mkdirSync(splitDir, { recursive: true });
  for (const f of readdirSync(splitDir)) if (f.endsWith(".pdf")) rmSync(join(splitDir, f));
  const src = await PDFDocument.load(pdfBytes);
  const problems: string[] = [];
  for (const [id, e] of Object.entries(out)) {
    const doc = await PDFDocument.create();
    const idx = Array.from({ length: e.pages }, (_, i) => e.start_page - 1 + i);
    for (const pg of await doc.copyPages(src, idx)) doc.addPage(pg);
    doc.setTitle(`Chart Supplement Alaska, ${e.cs_name} (${e.faa_id}), effective ${effective}`);
    const file = join(splitDir, `${id}.pdf`);
    writeFileSync(file, await doc.save({ useObjectStreams: true }));
    // Verify: the first page of the split file must carry this entry's header.
    const first = execFileSync("pdftotext", ["-layout", "-f", "1", "-l", "1", file, "-"], { stdio: ["ignore", "pipe", "ignore"] }).toString();
    if (!new RegExp(`\\(${e.faa_id}\\)`).test(first)) problems.push(`${id}: header (${e.faa_id}) not found on page 1`);
  }
  writeJson(join(splitDir, "edition.json"), { effective, expires, source_file: edition.source_file, sha256: edition.sha256 });
  console.log(`Split ${Object.keys(out).length} files into ${splitDir}. Verification problems: ${problems.length}`);
  for (const x of problems) console.log("  -", x);
  if (problems.length) process.exitCode = 1;
}
