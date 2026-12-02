/**
 * Add manually downloaded Commons drawings to data/aircraft/source.
 * Only files listed in data/aircraft/source/candidates.json are taken (their license, author and page
 * were read from the Commons file page); anything else in the folder is ignored.
 *
 *   npm run aircraft:import -- --dir <folder with downloaded files>
 */
import { copyFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { arg, p, readJson, today, writeJson } from "./lib/paths.ts";

interface Candidate { aircraft: string; commons_title: string; page: string; original_url: string; license: string; author: string; original_size: [number, number]; downloaded: boolean }
interface Entry { aircraft: string; file: string; commons_title: string; page: string; original_url: string; downloaded_url: string; license: string; author: string; original_size: [number, number]; checked_on: string }

const dir = arg("dir");
if (!dir) { console.error("Usage: npm run aircraft:import -- --dir <folder>"); process.exit(1); }
const candFile = p("data/aircraft/source/candidates.json");
const cands = readJson<{ _note: string; candidates: Candidate[] }>(candFile);
const manifestFile = p("data/aircraft/source/manifest.json");
const manifest = readJson<Entry[]>(manifestFile, []);
// Browsers save Commons files with spaces or underscores; compare without either.
const norm = (s: string) => s.replace(/^File:/, "").replace(/[\s_]+/g, "").toLowerCase();
const files = new Map(readdirSync(dir).map((f) => [norm(f), f]));
let added = 0;
for (const c of cands.candidates) {
  if (manifest.some((m) => m.commons_title === c.commons_title)) { c.downloaded = true; continue; }
  const f = files.get(norm(c.commons_title));
  if (!f) continue;
  const n = manifest.filter((m) => m.aircraft === c.aircraft).length + 1;
  const file = `data/aircraft/source/${c.aircraft}--${n}${extname(f).toLowerCase()}`;
  copyFileSync(join(dir, f), p(file));
  manifest.push({ aircraft: c.aircraft, file, commons_title: c.commons_title, page: c.page, original_url: c.original_url, downloaded_url: c.original_url,
    license: c.license, author: c.author, original_size: c.original_size, checked_on: today() });
  c.downloaded = true; added++;
  console.log(`${f} → ${file} (${c.license})`);
}
writeJson(manifestFile, manifest);
writeJson(candFile, cands);
const missing = cands.candidates.filter((c) => !c.downloaded);
console.log(`Added ${added}. Still to download: ${missing.length}`);
for (const c of missing) console.log(`  ${c.page}`);
