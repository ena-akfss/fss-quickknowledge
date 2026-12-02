/**
 * Explore facts for a terrain feature. Every fact is computed from sourced data
 * (GNIS / NASR positions, elevation sources, the AAWU reference maps, the site's own
 * study locations); no descriptive text is invented here (content rules 7 and 9).
 */
import type { SiteLocation, SiteTerrain } from "../data/types.ts";
import { continuousLon } from "./rules.ts";
import { bearingDeg, compass, distanceNm } from "./geo.ts";
import { anchorOf } from "./terrainLayers.ts";

export interface Fact { kind: "elevation" | "aawu" | "area" | "nearby" | "mouth"; text: string }

const fmt = (n: number) => n.toLocaleString("en-US");

/** Nearest study locations, with the direction from each location to the feature. */
export function nearestLocations(f: SiteTerrain, locs: SiteLocation[], n = 2) {
  const [lon, lat] = anchorOf(f);
  return locs
    .map((l) => ({ l, d: distanceNm(lat, lon, l.lat, continuousLon(l.lon)) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map(({ l, d }) => ({ label: l.label, code: l.faa_id, nm: Math.round(d), dir: compass(bearingDeg(l.lat, continuousLon(l.lon), lat, lon)) }));
}

export function terrainFacts(f: SiteTerrain, locs: SiteLocation[]): Fact[] {
  const out: Fact[] = [];
  if (f.elevation_ft != null) {
    const what = f.kind === "pass" ? "Pass elevation" : "Summit elevation";
    out.push({ kind: "elevation", text: f.elevation_source === "natural_earth" ? `${what}: ${fmt(f.elevation_ft)} ft (Natural Earth).` : `${what}: about ${fmt(f.elevation_ft)} ft (terrain model, rounded).` });
  }
  if (f.aawu_name) out.push({ kind: "aawu", text: `Named “${f.aawu_name}” on the AAWU reference maps: a place name used in area forecasts and AIRMETs.` });
  if (f.kind === "river" && !f.line) out.push({ kind: "mouth", text: "The marker shows the river’s mouth (GNIS position)." });
  const near = nearestLocations(f, locs).filter((x) => x.nm > 0 && x.nm <= 60);
  if (near.length) out.push({ kind: "nearby", text: `About ${near.map((x) => `${x.nm} nm ${x.dir} of ${x.label}${x.code ? ` (${x.code})` : ""}`).join(" and ")}.` });
  return out;
}

/** Plausible wrong answers for "Name it": the nearest features of the same kind, then any kind. */
export function terrainDistractors(target: SiteTerrain, pool: SiteTerrain[], n = 3): SiteTerrain[] {
  const [lon, lat] = anchorOf(target);
  const byDist = (list: SiteTerrain[]) => list
    .filter((x) => x.id !== target.id && x.name !== target.name)
    .map((x) => { const [xl, yl] = anchorOf(x); return { x, d: distanceNm(lat, lon, yl, xl) }; })
    .sort((a, b) => a.d - b.d).map((a) => a.x);
  const same = byDist(pool.filter((x) => x.kind === target.kind));
  const rest = byDist(pool.filter((x) => x.kind !== target.kind));
  return [...same, ...rest].slice(0, n);
}
