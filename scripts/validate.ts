/**
 * Validate data against the schemas and the content rules (CLAUDE.md, brief section 2).
 * Exit code 1 on any error. Warnings do not fail the run.
 *
 *   npm run validate
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { p, readJson } from "./lib/paths.ts";
import { cueRevealsAnswer, FORBIDDEN_KEY, displayCase } from "../src/lib/rules.ts";
import type { CueFile, FaaLocation, ManualAircraft, ManualLocation, MatchResult, TagKey } from "../src/data/types.ts";

const errors: string[] = [];
const warnings: string[] = [];
const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

function schemaCheck(schemaFile: string, dataFile: string) {
  const validate = ajv.compile(readJson(p("data/schema", schemaFile)));
  if (!validate(readJson(p(dataFile))))
    for (const e of validate.errors ?? []) errors.push(`${dataFile}${e.instancePath}: ${e.message}`);
}
schemaCheck("manual-locations.schema.json", "data/manual/locations.json");
schemaCheck("faa-locations.schema.json", "data/generated/locations-faa.json");

// Rule 5/6: no frequency, phone or dial fields anywhere in study data.
function scanKeys(v: unknown, path: string) {
  if (Array.isArray(v)) v.forEach((x, i) => scanKeys(x, `${path}[${i}]`));
  else if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      if (FORBIDDEN_KEY.test(k)) errors.push(`${path}.${k}: forbidden field (frequencies/phone numbers are not study data)`);
      scanKeys(x, `${path}.${k}`);
    }
}
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const full = join(dir, f);
    return statSync(full).isDirectory() ? walk(full) : full.endsWith(".json") ? [full] : [];
  });
}
for (const f of [...walk(p("data/manual")), ...walk(p("data/generated"))]) scanKeys(JSON.parse(readFileSync(f, "utf8")), f.replace(p(""), ""));

const manual = readJson<ManualLocation[]>(p("data/manual/locations.json"));
const faa = readJson<{ records: FaaLocation[] }>(p("data/generated/locations-faa.json")).records;
const report = readJson<{ results: MatchResult[] }>(p("data/generated/match-report.json")).results;
const airports = readJson<{ site_no: string; faa_id: string; icao_id: string | null }[]>(p("data/generated/nasr/airports.json"));
const areaCodes = new Set(readJson<{ areas: { code: string }[] }>(p("data/manual/study-areas.json")).areas.map((a) => a.code));

// IDs: unique, and never removed once committed.
const ids = new Set<string>();
for (const m of manual) {
  if (ids.has(m.id)) errors.push(`Duplicate id ${m.id}`);
  ids.add(m.id);
  if (m.study_area && !areaCodes.has(m.study_area)) errors.push(`${m.id}: unknown study area ${m.study_area}`);
}
try {
  const prev = JSON.parse(execFileSync("git", ["show", "HEAD:data/manual/locations.json"], { stdio: ["ignore", "pipe", "ignore"] }).toString()) as ManualLocation[];
  for (const old of prev) if (!ids.has(old.id)) errors.push(`Location id ${old.id} was removed or renamed; ids are permanent.`);
} catch { /* no committed version yet */ }

// Generated FAA fields
for (const f of faa) {
  if (!ids.has(f.id)) errors.push(`Generated record ${f.id} has no manual record`);
  if (f.icao_id && f.faa_id && f.icao_id === f.faa_id) errors.push(`${f.id}: ICAO equals FAA id ${f.faa_id}`);
  // ICAO must come from FAA data: compare with the NASR airport record it was taken from.
  const m = manual.find((x) => x.id === f.id);
  if (m?.match?.dataset === "APT") {
    const a = airports.find((x) => x.site_no === m.match!.key);
    if (!a) errors.push(`${f.id}: matched NASR site ${m.match.key} not found`);
    else if ((a.icao_id ?? null) !== f.icao_id) errors.push(`${f.id}: icao_id ${f.icao_id} does not match NASR (${a.icao_id})`);
  } else if (f.icao_id) errors.push(`${f.id}: ICAO id on a non-airport record`);
}

// Approval requirements
for (const m of manual) {
  if (m.status !== "approved") continue;
  const f = faa.find((x) => x.id === m.id);
  const r = report.find((x) => x.id === m.id);
  if (!m.match || !f) errors.push(`${m.id}: approved without an FAA match`);
  if (!m.study_area) errors.push(`${m.id}: approved without a single study area`);
  if (r?.flags.some((x) => x.blocking)) warnings.push(`${m.id}: approved but has open blocking flags; withheld from the public build`);
}

// Cues: every assignment points at a known cue and never reveals the answer.
const cueFile = readJson<CueFile>(p("data/manual/cues.json"));
const cueIds = new Set(cueFile.cues.map((c) => c.id));
for (const c of cueFile.cues) if (FORBIDDEN_KEY.test(c.id)) errors.push(`cue ${c.id}: bad id`);
for (const [id, a] of Object.entries(cueFile.assignments)) {
  const m = manual.find((x) => x.id === id);
  const f = faa.find((x) => x.id === id);
  if (!m) { errors.push(`cue assignment for unknown location ${id}`); continue; }
  if (!cueIds.has(a.cue_id)) { errors.push(`${id}: unknown cue ${a.cue_id}`); continue; }
  const c = cueFile.cues.find((x) => x.id === a.cue_id)!;
  if (f && cueRevealsAnswer(c.text, { name: m.display_name ?? displayCase(f.faa_name), faa_id: f.faa_id, icao_id: f.icao_id }))
    errors.push(`${id}: cue "${c.text}" contains the name or a code`);
  if (a.status === "approved" && c.status !== "approved") warnings.push(`${id}: assignment approved but cue text "${c.text}" is not`);
}

// Terrain features: unique permanent ids, known kinds, and every feature either resolved or on the review list.
const terrain = readJson<{ id: string; kind: string; status: string; name: string }[]>(p("data/manual/terrain.json"), []);
const tGen = readJson<{ features: Record<string, unknown>; problems: { id: string; problem: string }[] }>(p("data/generated/terrain/features.json"), { features: {}, problems: [] });
const KINDS = new Set(["pass", "peak", "range", "water", "lake", "river", "place"]);
const tIds = new Set<string>();
for (const t of terrain) {
  if (tIds.has(t.id)) errors.push(`terrain: duplicate id ${t.id}`);
  tIds.add(t.id);
  if (!KINDS.has(t.kind)) errors.push(`terrain ${t.id}: unknown kind ${t.kind}`);
  if (!["draft", "approved", "needs_review", "excluded"].includes(t.status)) errors.push(`terrain ${t.id}: bad status ${t.status}`);
  if (t.status === "excluded") continue;
  const problem = tGen.problems.find((x) => x.id === t.id);
  if (!tGen.features[t.id] && !problem) errors.push(`terrain ${t.id}: not resolved and not on the review list (run npm run data:terrain)`);
  if (t.status === "approved" && problem) errors.push(`terrain ${t.id}: approved but unresolved (${problem.problem})`);
  if (problem) warnings.push(`terrain ${t.id}: ${problem.problem}`);
}
try {
  const prevT = JSON.parse(execFileSync("git", ["show", "HEAD:data/manual/terrain.json"], { stdio: ["ignore", "pipe", "ignore"] }).toString()) as { id: string }[];
  for (const old of prevT) if (!tIds.has(old.id)) errors.push(`Terrain id ${old.id} was removed or renamed; ids are permanent.`);
} catch { /* not committed yet */ }

// Aircraft: every drawing is a downloaded, reuse-licensed file with its source page; every tag has a source.
const aircraft = readJson<ManualAircraft[]>(p("data/manual/aircraft.json"), []);
const acManifest = readJson<{ file: string; page: string; license: string; author: string; checked_on: string }[]>(p("data/aircraft/source/manifest.json"), []);
const LICENSE_OK = /^(Public domain|CC0|CC BY(-SA)? [0-9.]+)$/;
for (const m of acManifest) {
  if (!LICENSE_OK.test(m.license)) errors.push(`aircraft drawing ${m.file}: license "${m.license}" is not public domain or CC BY/BY-SA`);
  if (!m.page?.startsWith("https://") || !m.author || !/^\d{4}-\d{2}-\d{2}$/.test(m.checked_on ?? "")) errors.push(`aircraft drawing ${m.file}: missing source page, author or check date`);
  if (!existsSync(p(m.file))) errors.push(`aircraft drawing ${m.file}: file missing`);
}
const acIds = new Set<string>();
for (const a of aircraft) {
  if (acIds.has(a.id)) errors.push(`aircraft: duplicate id ${a.id}`);
  acIds.add(a.id);
  if (!["draft", "approved", "needs_review", "excluded"].includes(a.status)) errors.push(`aircraft ${a.id}: bad status ${a.status}`);
  if (a.drawing && !acManifest.some((m) => m.file === a.drawing)) errors.push(`aircraft ${a.id}: drawing ${a.drawing} is not in the source manifest`);
  for (const k of Object.keys(a.tags ?? {}) as TagKey[]) {
    const src = a.tag_sources?.[k];
    if (!src) errors.push(`aircraft ${a.id}: tag ${k} has no source`);
    else if (src.startsWith("drawing:") && src.slice(8) !== a.drawing) errors.push(`aircraft ${a.id}: tag ${k} cites a drawing that is not this aircraft's`);
  }
  if (a.variant && (!a.variant.note || !a.variant.source?.startsWith("https://") || !["needs_review", "approved"].includes(a.variant.status))) errors.push(`aircraft ${a.id}: variant note needs text, a source link and a status`);
  if (a.variant?.status === "approved" && !/^\d{4}-\d{2}-\d{2}$/.test(a.variant.checked_on ?? "")) errors.push(`aircraft ${a.id}: approved variant note needs a check date`);
  if (a.variant && !a.drawing) errors.push(`aircraft ${a.id}: variant note without a drawing`);
  if (a.status === "approved" && a.designator_status !== "verified") errors.push(`aircraft ${a.id}: approved with an unverified designator`);
}
try {
  const prevA = JSON.parse(execFileSync("git", ["show", "HEAD:data/manual/aircraft.json"], { stdio: ["ignore", "pipe", "ignore"] }).toString()) as { id: string }[];
  for (const old of prevA) if (!acIds.has(old.id)) errors.push(`Aircraft id ${old.id} was removed or renamed; ids are permanent.`);
} catch { /* not committed yet */ }

// Outside map layers: an approved layer needs a check date and https links.
const mapLayers = readJson<Record<string, { status?: string; tiles?: string; page?: string; checked_on?: string | null }>>(p("data/manual/map-layers.json"), {});
for (const [k, l] of Object.entries(mapLayers)) {
  if (k.startsWith("_") || typeof l !== "object") continue;
  if (!["needs_review", "draft", "approved"].includes(l.status ?? "")) errors.push(`map layer ${k}: bad status ${l.status}`);
  if (!l.tiles?.startsWith("https://") || !l.page?.startsWith("https://")) errors.push(`map layer ${k}: needs https tile and source page links`);
  if (l.status === "approved" && !/^\d{4}-\d{2}-\d{2}$/.test(l.checked_on ?? "")) errors.push(`map layer ${k}: approved without a check date`);
}

// Public build output (if present): only approved records
try {
  const meta = readJson<{ build: string }>(p("public/data/meta.json"));
  const site = readJson<{ id: string; status: string }[]>(p("public/data/locations.json"));
  if (meta.build === "public") for (const s of site) if (s.status !== "approved") errors.push(`public build contains ${s.status} record ${s.id}`);
  const siteT = readJson<{ id: string; status: string }[]>(p("public/data/terrain.json"), []);
  const metaL = readJson<{ map_layers?: { sectional: { status: string } | null } }>(p("public/data/meta.json"));
  if (meta.build === "public" && metaL.map_layers?.sectional && metaL.map_layers.sectional.status !== "approved") errors.push("public build contains an unapproved sectional layer");
  if (meta.build === "public") for (const s of siteT) if (s.status !== "approved") errors.push(`public build contains ${s.status} terrain feature ${s.id}`);
  // Owner decision: draft aircraft with a traced drawing may be public; nothing else unapproved.
  const siteA = readJson<{ id: string; status: string; notes: string | null; drawing: { traced: boolean } | null }[]>(p("public/data/aircraft.json"), []);
  if (meta.build === "public") for (const s of siteA) {
    if (s.status !== "approved" && !(s.status === "draft" && s.drawing?.traced)) errors.push(`public build contains ${s.status} aircraft ${s.id}`);
    if (s.notes) errors.push(`public build contains review notes for aircraft ${s.id}`);
  }
} catch { /* not built yet */ }

for (const w of warnings) console.warn(`warning: ${w}`);
for (const e of errors) console.error(`error: ${e}`);
console.log(`Validation: ${errors.length} errors, ${warnings.length} warnings.`);
if (errors.length) process.exit(1);
