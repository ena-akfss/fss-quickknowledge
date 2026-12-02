/**
 * Extract the Alaska subset of an FAA NASR 28-day CSV subscription into
 * data/generated/nasr/. Only identification and position fields are kept:
 * no frequencies, phone numbers or procedures (content rules 5 and 6).
 *
 *   npm run data:nasr -- --dir <unzipped CSV folder> [--source-url <url>]
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "./lib/csv.ts";
import { arg, p, today, writeJson } from "./lib/paths.ts";

const dir = arg("dir");
if (!dir || !existsSync(join(dir, "APT_BASE.csv"))) {
  console.error("Usage: npm run data:nasr -- --dir <folder containing APT_BASE.csv>");
  process.exit(1);
}
const read = (f: string) => parseCsv(readFileSync(join(dir, f), "latin1"));
const num = (s: string) => (s === "" ? null : Number(s));

const apt = read("APT_BASE.csv").filter((r) => r.STATE_CODE === "AK");
const effRaw = apt[0]?.EFF_DATE; // "2026/11/26"
if (!effRaw) throw new Error("No Alaska rows in APT_BASE.csv");
const cycle = effRaw.replaceAll("/", "-");
const sourceUrl =
  arg("source-url") ??
  `https://www.faa.gov/air_traffic/flight_info/aeronav/aero_data/NASR_Subscription/${cycle}`;
const checked = today();

const SITE_TYPE: Record<string, string> = {
  A: "airport", B: "balloonport", C: "seaplane_base", G: "gliderport", H: "heliport", U: "ultralight",
};

const airports = apt.map((r) => ({
  site_no: r.SITE_NO,
  faa_id: r.ARPT_ID,
  icao_id: r.ICAO_ID || null,
  name: r.ARPT_NAME,
  city: r.CITY,
  site_type: SITE_TYPE[r.SITE_TYPE_CODE] ?? r.SITE_TYPE_CODE,
  ownership: r.OWNERSHIP_TYPE_CODE, // PU, PR, MA (AF), MR (Army), MN (Navy), CG
  facility_use: r.FACILITY_USE_CODE, // PU public, PR private
  status: r.ARPT_STATUS, // O operational, CI closed indefinitely, CP closed permanently
  lat: num(r.LAT_DECIMAL),
  lon: num(r.LONG_DECIMAL),
}));

const lid = read("LID.csv")
  .filter((r) => r.STATE === "AK")
  .map((r) => ({ loc_id: r.LOC_ID, group: r.LID_GROUP, fac_type: r.FAC_TYPE, fac_name: r.FAC_NAME, city: r.CITY }));

const navaids = read("NAV_BASE.csv")
  .filter((r) => r.STATE_CODE === "AK")
  .map((r) => ({
    nav_id: r.NAV_ID, nav_type: r.NAV_TYPE, name: r.NAME, city: r.CITY, status: r.NAV_STATUS,
    lat: num(r.LAT_DECIMAL), lon: num(r.LONG_DECIMAL),
  }));

const weather = read("AWOS.csv")
  .filter((r) => r.STATE_CODE === "AK")
  .map((r) => ({
    wx_id: r.ASOS_AWOS_ID, wx_type: r.ASOS_AWOS_TYPE, city: r.CITY, site_no: r.SITE_NO || null,
    lat: num(r.LAT_DECIMAL), lon: num(r.LONG_DECIMAL),
  }));

// Weather reporting locations (WXL): identifier and position only.
const wxl = read("WXL_BASE.csv")
  .filter((r) => r.STATE_CODE === "AK")
  .map((r) => ({ wx_id: r.WEA_ID, wx_type: "WXL", city: r.CITY, site_no: null, lat: num(r.LAT_DECIMAL), lon: num(r.LONG_DECIMAL) }));

const comms = read("COM.csv")
  .filter((r) => r.STATE_CODE === "AK")
  .map((r) => ({
    comm_id: r.COMM_LOC_ID, comm_type: r.COMM_TYPE, name: r.COMM_OUTLET_NAME, city: r.CITY,
    lat: num(r.LAT_DECIMAL), lon: num(r.LONG_DECIMAL),
  }));

// Low-altitude airways in Alaska (Victor, T-routes and colored airways): identifier and the
// positions of their points only. No altitudes, courses or other en-route data.
const LOW_AIRWAY = /^(V|T|A|B|G|R)\d{1,3}$/;
const fixPos = new Map<string, [number, number]>();
for (const r of read("FIX_BASE.csv")) if (r.LAT_DECIMAL) {
  const k = r.FIX_ID; if (!fixPos.has(k) || r.STATE_CODE === "AK") fixPos.set(k, [Number(r.LONG_DECIMAL), Number(r.LAT_DECIMAL)]);
}
const navPos = new Map<string, [number, number]>();
for (const r of read("NAV_BASE.csv")) if (r.LAT_DECIMAL) {
  const k = r.NAV_ID; if (!navPos.has(k) || r.STATE_CODE === "AK") navPos.set(k, [Number(r.LONG_DECIMAL), Number(r.LAT_DECIMAL)]);
}
const segRows = read("AWY_SEG_ALT.csv").filter((r) => r.AWY_LOCATION === "A" && LOW_AIRWAY.test(r.AWY_ID));
const airwayMap = new Map<string, { seq: number; point: string; gap: boolean; pos: [number, number] | null }[]>();
for (const r of segRows) {
  const t = r.FROM_PT_TYPE.trim();
  const pos = (t === "WP" || t === "RP" || t === "CN" ? fixPos.get(r.FROM_POINT) ?? navPos.get(r.FROM_POINT) : navPos.get(r.FROM_POINT) ?? fixPos.get(r.FROM_POINT)) ?? null;
  const list = airwayMap.get(r.AWY_ID) ?? [];
  list.push({ seq: Number(r.POINT_SEQ), point: r.FROM_POINT, gap: r.AWY_SEG_GAP_FLAG === "Y", pos });
  airwayMap.set(r.AWY_ID, list);
}
const airways = [...airwayMap].map(([id, pts]) => {
  pts.sort((a, b) => a.seq - b.seq);
  // Split into drawable parts at published gaps and at points without a position.
  const parts: [number, number][][] = [[]];
  for (const pt of pts) {
    if (!pt.pos) { parts.push([]); continue; }
    parts[parts.length - 1].push([Math.round(pt.pos[0] * 1e4) / 1e4, Math.round(pt.pos[1] * 1e4) / 1e4]);
    if (pt.gap) parts.push([]);
  }
  return { id, points: pts.map((x) => x.point), parts: parts.filter((x) => x.length > 1), unresolved: pts.filter((x) => !x.pos).map((x) => x.point) };
}).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));

const meta = {
  dataset: "FAA NASR 28-day subscription (CSV)",
  cycle,
  source_url: sourceUrl,
  checked_on: checked,
  files: ["APT_BASE.csv", "LID.csv", "NAV_BASE.csv", "AWOS.csv", "COM.csv", "WXL_BASE.csv", "AWY_SEG_ALT.csv", "FIX_BASE.csv"],
  counts: { airports: airports.length, identifiers: lid.length, navaids: navaids.length, weather: weather.length, wxl: wxl.length, comms: comms.length, airways: airways.length },
};

const out = p("data/generated/nasr");
writeJson(join(out, "airports.json"), airports);
writeJson(join(out, "identifiers.json"), lid);
writeJson(join(out, "navaids.json"), navaids);
writeJson(join(out, "weather.json"), weather);
writeJson(join(out, "comms.json"), comms);
writeJson(join(out, "wxl.json"), wxl);
writeJson(join(out, "airways.json"), airways);
writeJson(join(out, "meta.json"), meta); // written last: marks the set complete
console.log(`NASR cycle ${cycle}:`, meta.counts);
