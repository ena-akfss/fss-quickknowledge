/** Content rules shared by the validator, the build and the site. */

/** A cue must not contain the location's full name or either code (owner decision: word overlap is fine). */
export function cueRevealsAnswer(cue: string, loc: { name: string; faa_id: string | null; icao_id: string | null }): boolean {
  const c = ` ${cue.toUpperCase().replace(/[^A-Z0-9]+/g, " ")} `;
  const name = loc.name.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  if (name && c.includes(` ${name} `)) return true;
  return [loc.faa_id, loc.icao_id].some((code) => code && c.includes(` ${code.toUpperCase()} `));
}

/** Keys that must never appear in study data (content rules 5 and 6). */
export const FORBIDDEN_KEY = /(^|_)(freq|frequency|frequencies|phone|tel|telephone|dial|fax)(_|$)/i;

export type ChartState = "current" | "expiring" | "expired" | "not_yet_effective";

/** Chart Supplement edition state on a given date (ISO yyyy-mm-dd). */
export function chartState(edition: { effective: string; expires: string }, onDate: string): ChartState {
  if (onDate < edition.effective) return "not_yet_effective";
  if (onDate >= edition.expires) return "expired";
  const days = (Date.parse(edition.expires) - Date.parse(onDate)) / 86_400_000;
  return days <= 7 ? "expiring" : "current";
}

/** Title-case an FAA name for display, keeping common FAA abbreviations upper-case. */
const KEEP_UPPER = new Set(["AAF", "AFB", "AS", "CGS", "LRRS", "RCO", "ASOS", "AWOS", "SPB", "II", "III"]);
export function displayCase(faaName: string): string {
  return faaName
    .toLowerCase()
    .replace(/[a-z0-9'’]+/g, (w) => (KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
}

/** Longitudes east of 180° are shifted by -360 so Aleutian points form one continuous group on the map. */
export function continuousLon(lon: number): number {
  return lon > 0 ? lon - 360 : lon;
}
