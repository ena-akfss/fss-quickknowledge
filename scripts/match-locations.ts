/**
 * Match core-location hints (data/input/core-locations.csv) against the
 * extracted NASR data. Proposes matches; it never approves anything.
 *
 *   npm run data:match            # Phase 1 sample scope
 *   npm run data:match -- --all   # every row in the input list
 *
 * Writes:
 *   data/manual/locations.json       adds new records only; existing manual fields are kept
 *   data/generated/locations-faa.json FAA fields for matched records
 *   data/generated/match-report.json  flags and candidates for review
 */
import { readFileSync } from "node:fs";
import { parseCsv } from "./lib/csv.ts";
import { distanceNm, inAlaska } from "./lib/geo.ts";
import { nameScore, normalizeName, slugify } from "./lib/names.ts";

const normName = (s: string) => normalizeName(s.replace(/\(.*?\)/g, ""));
import { p, readJson, today, writeJson } from "./lib/paths.ts";
import type {
  Candidate, Dataset, FacilityType, FaaLocation, Flag, ManualLocation, MatchResult,
} from "../src/data/types.ts";

// ---- Scope -----------------------------------------------------------------
/** Phase 1 sample: all of AB, the requested edge cases, and Aleutian points either side of 180°. */
export const PHASE1_AREAS = ["AB"];
export const PHASE1_CODES = ["26AK", "ANN", "CLP", "16A", "ANI", "HNE", "LKK", "SWD", "TTW", "MYU", "POR"];
export const PHASE1_MAP_TEST_CODES = ["ADK", "ATU", "SYA"];

// ---- Load ------------------------------------------------------------------
interface Airport { site_no: string; faa_id: string; icao_id: string | null; name: string; city: string; site_type: string; ownership: string; status: string; lat: number; lon: number }
interface Ident { loc_id: string; group: string; fac_type: string; fac_name: string; city: string }
interface Nav { nav_id: string; nav_type: string; name: string; city: string; status: string; lat: number; lon: number }
interface Wx { wx_id: string; wx_type: string; city: string; site_no: string | null; lat: number; lon: number }
interface Com { comm_id: string; comm_type: string; name: string; city: string; lat: number; lon: number }

const G = (f: string) => p("data/generated/nasr", f);
const meta = readJson<{ cycle: string; source_url: string; checked_on: string }>(G("meta.json"));
const airports = readJson<Airport[]>(G("airports.json"));
const idents = readJson<Ident[]>(G("identifiers.json"));
const navs = readJson<Nav[]>(G("navaids.json"));
const wxs = readJson<Wx[]>(G("weather.json"));
const comms = readJson<Com[]>(G("comms.json"));
const wxls = readJson<Wx[]>(G("wxl.json"));

const MILITARY = new Set(["MA", "MR", "MN", "CG"]);
function aptType(a: Airport): FacilityType {
  if (MILITARY.has(a.ownership) && a.site_type === "airport") return "military_airfield";
  if (a.site_type === "seaplane_base") return "seaplane_base";
  if (a.site_type === "heliport") return "heliport";
  if (a.site_type === "airport") return "airport";
  return "other";
}
const aptCandidate = (a: Airport, score: number): Candidate => ({
  dataset: "APT", key: a.site_no, code: a.faa_id, name: a.name, city: a.city,
  facility_type: aptType(a), score: round(score), lat: a.lat, lon: a.lon,
});
const round = (n: number) => Math.round(n * 100) / 100;

/** Facility-type words in a hint ("Seaplane", "Heliport") describe the type, not the name. */
function stripTypeWords(hint: string, type: FacilityType): string {
  let h = hint.replace(/\(anchorage\)/i, "").replace(/\bseaplane base and strip\b/i, "");
  h = h.replace(/\s*&\s*(seaplane( base)?|heliport)\b/gi, ""); // co-located facilities
  if (type === "seaplane_base") h = h.replace(/\b(seaplane( base)?|spb)\b/gi, "");
  if (type === "heliport") h = h.replace(/\bheliport\b/gi, "");
  return h.replace(/\s+/g, " ").trim();
}

/**
 * Score a hint against a candidate: the best of the whole hint and each
 * "/"-separated part (hints are often "City/Facility").
 * `nameOnly` scores against the FAA facility name alone (no city).
 */
function hintScore(hint: string, name: string, city: string, type: FacilityType) {
  const h = stripTypeWords(hint, type);
  const parts = [h, ...h.split("/").map((x) => x.trim()).filter(Boolean)];
  const full = Math.max(...parts.map((x) => nameScore(x, name, city)));
  const nameOnly = Math.max(...parts.map((x) => nameScore(x, name)));
  return { full, nameOnly, whole: nameScore(h, name, city) };
}

const rows = parseCsv(readFileSync(p("data/input/core-locations.csv"), "utf8"));
const all = process.argv.includes("--all");
const inScope = (r: Record<string, string>) =>
  all ||
  r.study_area.split("|").some((a) => PHASE1_AREAS.includes(a)) ||
  PHASE1_CODES.includes(r.lookup_code) ||
  PHASE1_MAP_TEST_CODES.includes(r.lookup_code);

// ---- Manual records: add new, never overwrite ------------------------------
const manualPath = p("data/manual/locations.json");
const manual = readJson<ManualLocation[]>(manualPath, []);
const byRow = new Map(manual.map((m) => [m.input_row, m]));
const usedIds = new Set(manual.map((m) => m.id));

function newId(name: string): string {
  const base = slugify(name.replace(/\(.*?\)/g, " ")) || "location";
  let id = base;
  for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
  usedIds.add(id);
  return id;
}

// ---- Matching ----------------------------------------------------------------
const checked = today();
const nasrSource = (title: string) => ({ title, url: meta.source_url, checked_on: checked });
const faaOut: FaaLocation[] = [];
const report: MatchResult[] = [];

rows.forEach((r, i) => {
  if (!inScope(r)) return;
  const rowNo = i + 1;
  let rec = byRow.get(rowNo);
  if (!rec) {
    const areas = r.study_area ? r.study_area.split("|") : [];
    rec = {
      id: newId(r.name),
      input_row: rowNo,
      input: { name: r.name, lookup_code: r.lookup_code, study_area: r.study_area, review_note: r.review_note },
      display_name: null,
      study_area: areas.length === 1 ? areas[0] : null,
      tier: "primary",
      notes: "",
      status: "draft",
      match: null,
      related: [],
      review_notes: [],
    };
    manual.push(rec);
    byRow.set(rowNo, rec);
  }

  if (rec.status === "excluded") return; // removed by the owner; id kept so it is never reused
  const flags: Flag[] = [];
  const candidates: Candidate[] = [];
  const code = r.lookup_code.trim().toUpperCase();
  const hint = r.name;

  // Study area hints (a study area set by hand resolves the input's conflict)
  if (rec.study_area && (r.study_area.includes("|") || !r.study_area)) { /* resolved in data/manual */ }
  else if (r.study_area.includes("|"))
    flags.push({ code: "study_area_conflict", blocking: true, detail: `Input lists ${r.study_area.replace("|", " or ")}.` });
  else if (!r.study_area)
    flags.push({ code: "study_area_unassigned", blocking: true, detail: "No study area in input list." });

  // Name search across all Alaska airports (independent of the code), whole hint only
  const byName = airports
    .map((a) => ({ a, s: hintScore(hint, a.name, a.city, aptType(a)).whole }))
    .filter((x) => x.s >= 0.75)
    .sort((x, y) => y.s - x.s)
    .slice(0, 6);

  let chosen: { dataset: Dataset; key: string } | null = null;
  let nameScoreVal: number | null = null;

  const apt = airports.find((a) => a.faa_id === code);
  if (apt) {
    const { full: s, nameOnly } = hintScore(hint, apt.name, apt.city, aptType(apt));
    nameScoreVal = round(s);
    candidates.push(aptCandidate(apt, s));
    if (s >= 0.6) {
      chosen = { dataset: "APT", key: apt.site_no };
      if (normName(hint) !== normName(apt.name))
        flags.push({
          code: "name_differs",
          // Blocking when only the city matched and the facility name shares no words with the hint.
          blocking: nameOnly === 0,
          detail: `Input "${hint}" vs FAA "${apt.name}" (${apt.city}, ${aptType(apt).replace("_", " ")}).`,
        });
    } else {
      flags.push({ code: "code_name_mismatch", blocking: true, detail: `${code} is FAA "${apt.name}" (${apt.city}); input name is "${hint}".` });
    }
    const better = byName.find((x) => x.a.faa_id !== code && x.s > s && x.s >= 0.99);
    if (better) {
      candidates.push(aptCandidate(better.a, better.s));
      flags.push({
        code: "better_name_match", blocking: true,
        detail: `Name matches ${better.a.faa_id} "${better.a.name}" better than ${code}.`,
      });
      if (chosen && s < 0.99) chosen = null;
    }
    if (apt.status !== "O")
      flags.push({ code: "not_operational", blocking: true, detail: `NASR status ${apt.status}.` });
  } else {
    // Not an airport: look in identifier, navaid, weather and comm datasets
    const lids = idents.filter((l) => l.loc_id === code);
    const wx = wxs.find((w) => w.wx_id === code) ?? wxls.find((w) => w.wx_id === code);
    const nav = navs.find((n) => n.nav_id === code);
    const com = comms.find((c) => c.comm_id === code);
    const pick: Candidate | null = wx
      ? { dataset: "AWOS", key: wx.wx_id, code, name: wx.wx_type === "WXL" ? `${wx.city} weather reporting location` : `${wx.wx_type} ${wx.city}`, city: wx.city, facility_type: "weather_station", score: 0, lat: wx.lat, lon: wx.lon }
      : nav
        ? { dataset: "NAV", key: `${nav.nav_id}:${nav.nav_type}`, code, name: `${nav.name} ${nav.nav_type}`, city: nav.city, facility_type: "navaid", score: 0, lat: nav.lat, lon: nav.lon }
        : com
          ? { dataset: "COM", key: `${com.comm_id}:${com.comm_type}`, code, name: `${com.name} ${com.comm_type}`, city: com.city, facility_type: "comm_outlet", score: 0, lat: com.lat, lon: com.lon }
          : null;
    if (pick) {
      const s = nameScore(hint, pick.name, pick.city, ...lids.map((l) => l.fac_name));
      pick.score = round(s);
      nameScoreVal = pick.score;
      candidates.push(pick);
      flags.push({
        code: "non_airport", blocking: false,
        detail: `Not in the airport dataset. NASR lists ${code} as: ${lids.map((l) => `${l.fac_type}${l.fac_name ? ` (${l.fac_name})` : ""}`).join("; ")}.`,
      });
      if (s >= 0.5) chosen = { dataset: pick.dataset, key: pick.key };
      else flags.push({ code: "code_name_mismatch", blocking: true, detail: `${code} is "${pick.name}" in NASR; input name is "${hint}".` });
    } else {
      flags.push({
        code: "code_not_found", blocking: true,
        detail: lids.length
          ? `${code} appears only in the identifier list (${lids.map((l) => l.fac_type).join(", ")}), with no position data.`
          : `${code} is not in the current NASR airport, navaid, weather, communications or identifier data.`,
      });
    }
    for (const x of byName) if (!candidates.some((c) => c.key === x.a.site_no)) candidates.push(aptCandidate(x.a, x.s));
  }

  // Keep an existing manual match; otherwise record the proposal.
  if (!rec.match && chosen) rec.match = { ...chosen, method: "auto", proposed_on: checked };
  // A match the owner confirmed by hand resolves code and name questions.
  if (rec.match?.method === "manual") {
    for (let i = flags.length - 1; i >= 0; i--)
      if (["code_not_found", "code_name_mismatch", "better_name_match", "name_differs"].includes(flags[i].code)) flags.splice(i, 1);
    flags.push({ code: "owner_confirmed", blocking: false, detail: `Match confirmed by the owner on ${rec.match.proposed_on}.` });
  }
  if (!rec.match) {
    report.push({ id: rec.id, result: "unmatched", name_score: nameScoreVal, flags, candidates });
    if (rec.status === "draft") rec.status = "needs_review";
    return;
  }

  // Resolve the match into FAA fields
  const m = rec.match;
  let faa: FaaLocation | null = null;
  if (m.dataset === "APT") {
    const a = airports.find((x) => x.site_no === m.key);
    if (a) {
      // Co-located facilities: same city, within 3 nm, different site
      const near = airports.filter(
        (o) => o.site_no !== a.site_no && o.city === a.city && distanceNm(a.lat, a.lon, o.lat, o.lon) <= 3,
      );
      const related = near.filter((o) => /&|seaplane|spb|heliport/i.test(hint) && (
        (/seaplane|spb/i.test(hint) && o.site_type === "seaplane_base") ||
        (/heliport/i.test(hint) && o.site_type === "heliport")));
      if (near.length && /&|seaplane|heliport/i.test(hint) && aptType(a) === "airport")
        flags.push({
          code: "colocated_candidates", blocking: false,
          detail: `Nearby in NASR: ${near.map((o) => `${o.faa_id} ${o.name} (${aptType(o)})`).join("; ")}. Confirm which belong to this study location.`,
        });
      faa = {
        id: rec.id, faa_id: a.faa_id, icao_id: a.icao_id, faa_name: a.name, city: a.city,
        facility_type: aptType(a), lat: a.lat, lon: a.lon,
        related: related.map((o) => ({ faa_id: o.faa_id, faa_name: o.name, facility_type: aptType(o) })),
        nasr_cycle: meta.cycle, sources: [nasrSource(`FAA NASR ${meta.cycle}, APT_BASE (site ${a.site_no})`)], checked_on: checked,
      };
    }
  } else {
    const c = candidates.find((x) => x.dataset === m.dataset && x.key === m.key);
    if (c && c.lat != null && c.lon != null) {
      faa = {
        id: rec.id, faa_id: c.code, icao_id: null, faa_name: c.name, city: c.city,
        facility_type: c.facility_type, lat: c.lat, lon: c.lon, related: [],
        nasr_cycle: meta.cycle,
        sources: [nasrSource(`FAA NASR ${meta.cycle}, ${m.dataset === "AWOS" ? (/weather reporting location/.test(c.name) ? "WXL_BASE" : "AWOS") : m.dataset === "NAV" ? "NAV_BASE" : "COM"} (${c.code}) and LID`)],
        checked_on: checked,
      };
    }
  }
  if (!faa) {
    flags.push({ code: "code_not_found", blocking: true, detail: `Stored match ${m.dataset}:${m.key} is no longer in NASR ${meta.cycle}.` });
    report.push({ id: rec.id, result: "unmatched", name_score: nameScoreVal, flags, candidates });
    return;
  }
  if (!inAlaska(faa.lat, faa.lon))
    flags.push({ code: "outside_alaska", blocking: true, detail: `${faa.lat}, ${faa.lon} is outside the Alaska envelope.` });
  if (!faa.faa_id && !faa.icao_id)
    flags.push({ code: "no_codes", blocking: false, detail: "No FAA or ICAO identifier; leave out of flash card decks." });

  faaOut.push(faa);
  report.push({
    id: rec.id,
    result: flags.some((f) => f.blocking) ? "matched_with_notes" : "matched",
    name_score: nameScoreVal, flags, candidates,
  });
  if (rec.status === "draft" && flags.some((f) => f.blocking)) rec.status = "needs_review";
});

// Study-area sanity check: flag locations unusually far from the rest of their area,
// relative to how spread out that area is (long areas like the Aleutians stretch far).
const median = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
for (const code of new Set(manual.map((m) => m.study_area).filter(Boolean) as string[])) {
  const members = manual.filter((m) => m.study_area === code && m.status !== "excluded").map((m) => ({ m, f: faaOut.find((x) => x.id === m.id) })).filter((x) => x.f);
  if (members.length < 5) continue;
  const cLat = median(members.map((x) => x.f!.lat)), cLon = median(members.map((x) => x.f!.lon));
  const dists = members.map(({ f }) => distanceNm(cLat, cLon, f!.lat, f!.lon));
  const limit = Math.max(150, 3 * median(dists));
  members.forEach(({ m }, i) => {
    if (dists[i] > limit && !m.area_confirmed) report.find((r) => r.id === m.id)?.flags.push({
      code: "study_area_far", blocking: true,
      detail: `${Math.round(dists[i])} nm from the middle of the other ${code} locations (most are within ${Math.round(median(dists))} nm). Confirm the study area.`,
    });
  });
}

manual.sort((a, b) => a.input_row - b.input_row);
writeJson(manualPath, manual);
writeJson(p("data/generated/locations-faa.json"), { nasr_cycle: meta.cycle, records: faaOut });
writeJson(p("data/generated/match-report.json"), {
  nasr_cycle: meta.cycle, generated_on: checked, scope: all ? "all" : "phase1-sample", results: report,
});
const tally = report.reduce<Record<string, number>>((t, r) => ((t[r.result] = (t[r.result] ?? 0) + 1), t), {});
console.log(`Matched ${report.length} rows against NASR ${meta.cycle}:`, tally);
