/**
 * Download the current FAA NASR CSV subscription and Chart Supplement Alaska PDF.
 * Used by the scheduled GitHub Action. UNTESTED: the development sandbox cannot
 * reach faa.gov, so link discovery below follows the page structure described
 * in the brief and the file names the owner downloaded manually
 * (26_Nov_2026_CSV.zip, CS_AK_20261029.pdf). Confirm on the first Action run.
 *
 *   npx tsx scripts/fetch-faa.ts --out <dir>      writes nasr.zip, cs_ak.pdf and fetch.json
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arg, today } from "./lib/paths.ts";

const NASR_INDEX = "https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/";
const DCS_INDEX = "https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/";
const out = arg("out") ?? "faa-download";
mkdirSync(out, { recursive: true });
const now = today();

async function text(url: string) {
  const r = await fetch(url, { headers: { "user-agent": "quick-knowledge-data-update" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}
async function save(url: string, file: string) {
  const r = await fetch(url, { headers: { "user-agent": "quick-knowledge-data-update" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
const links = (html: string, base: string) =>
  [...html.matchAll(/href="([^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&"), base).href);

// NASR: the latest cycle page that is already effective, then its CSV zip.
const cycles = [...new Set(links(await text(NASR_INDEX), NASR_INDEX)
  .map((u) => /NASR_Subscription\/(\d{4}-\d{2}-\d{2})\/?$/.exec(u)?.[1]).filter((d): d is string => !!d && d <= now))].sort();
const cycle = cycles.at(-1);
if (!cycle) throw new Error("No current NASR cycle found on the subscription page");
const cyclePage = `${NASR_INDEX}${cycle}`;
const csvZip = links(await text(cyclePage), cyclePage).find((u) => /_CSV\.zip$/i.test(u));
if (!csvZip) throw new Error(`No CSV zip link on ${cyclePage}`);
await save(csvZip, join(out, "nasr.zip"));

// Chart Supplement Alaska: the latest edition already effective.
const csLinks = links(await text(DCS_INDEX), DCS_INDEX)
  .map((u) => ({ u, d: /CS_AK_(\d{4})(\d{2})(\d{2})\.pdf$/i.exec(u) }))
  .filter((x) => x.d)
  .map((x) => ({ url: x.u, date: `${x.d![1]}-${x.d![2]}-${x.d![3]}` }))
  .filter((x) => x.date <= now)
  .sort((a, b) => a.date.localeCompare(b.date));
const cs = csLinks.at(-1);
if (!cs) throw new Error(`No CS_AK_YYYYMMDD.pdf link on ${DCS_INDEX}`);
await save(cs.url, join(out, "cs_ak.pdf"));

writeFileSync(join(out, "fetch.json"), JSON.stringify({ nasr_cycle: cycle, nasr_url: csvZip, nasr_page: cyclePage, cs_url: cs.url, cs_date: cs.date, fetched_on: now }, null, 2));
console.log(`NASR ${cycle} and Chart Supplement ${cs.date} downloaded to ${out}`);
