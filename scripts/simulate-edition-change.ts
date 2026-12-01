/**
 * Edition-change test for stable chart paths, using a SYNTHETIC second edition.
 * Only one real Chart Supplement edition was available, so edition B is
 * derived from edition A by:
 *   - removing two front-matter pages (every directory page shifts by -2)
 *   - removing the page that holds one sample entry (simulates a dropped entry)
 *   - labelling it effective 2026-12-24 to 2027-02-18
 * The synthetic PDF is written to a scratch folder and never published.
 *
 *   npx tsx scripts/simulate-edition-change.ts --pdf <CS_AK_YYYYMMDD.pdf> --work <scratch dir> [--drop-id <location id>]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { arg, readJson } from "./lib/paths.ts";

const pdf = arg("pdf");
const work = arg("work");
const dropId = arg("drop-id") ?? "kulik-lake";
if (!pdf || !work) throw new Error("--pdf and --work are required");
mkdirSync(work, { recursive: true });

const run = (args: string[]) =>
  execFileSync("npx", ["tsx", "scripts/chart-supplement.ts", ...args], { stdio: ["ignore", "pipe", "inherit"] }).toString();

type Idx = { edition: { effective: string; expires: string }; entries: Record<string, { faa_id: string; start_page: number; end_page: number }>; missing: { id: string }[] };

// Edition A (real)
const idxA = join(work, "index-A.json");
console.log(run(["--pdf", pdf, "--index", idxA, "--split", join(work, "charts-A")]));
const A = readJson<Idx>(idxA);
const drop = A.entries[dropId];
if (!drop) throw new Error(`${dropId} is not indexed in edition A`);

// Build synthetic edition B
const src = await PDFDocument.load(readFileSync(pdf));
const remove = new Set([3, 4, drop.start_page]); // 1-based
const keep = src.getPageIndices().filter((i) => !remove.has(i + 1));
const B = await PDFDocument.create();
for (const pg of await B.copyPages(src, keep)) B.addPage(pg);
const pdfB = join(work, "CS_AK_20261224-SYNTHETIC.pdf");
writeFileSync(pdfB, await B.save());

const idxB = join(work, "index-B.json");
console.log(run(["--pdf", pdfB, "--index", idxB, "--split", join(work, "charts-B"), "--effective", "2026-12-24", "--expires", "2027-02-18"]));
const Bi = readJson<Idx>(idxB);

// Compare
const lines: string[] = [];
let same = 0, moved = 0;
for (const [id, a] of Object.entries(A.entries)) {
  const b = Bi.entries[id];
  if (!b) { lines.push(`- ${id}: present in A (pages ${a.start_page}-${a.end_page}), MISSING in B → flagged`); continue; }
  if (a.start_page === b.start_page) same++; else moved++;
}
const lostInB = Bi.missing.filter((m) => !A.missing.some((x) => x.id === m.id)).map((m) => m.id);
console.log(`\nEdition A ${A.edition.effective} → B ${Bi.edition.effective} (synthetic)`);
console.log(`Same path charts/<id>.pdf for ${Object.keys(Bi.entries).length} ids; pages moved for ${moved}, unchanged for ${same}.`);
console.log(`Newly missing in B: ${lostInB.join(", ") || "none"}`);
console.log(lines.join("\n"));
