import type { SiteLocation } from "../data/types.ts";

export type Direction = "forward" | "reverse";
export const cardKey = (id: string, d: Direction) => `${id}|${d === "forward" ? "f" : "r"}`;
export const quizKey = (id: string, mode: "find" | "name") => `${id}|map-${mode}`;

/** Flash cards: only locations with at least one code; locations with neither stay on maps and printouts. */
export function deckLocations(all: SiteLocation[], areas: string[], includeSecondary = false): SiteLocation[] {
  return locationsInAreas(all, areas, includeSecondary).filter((l) => l.faa_id || l.icao_id);
}

/** Secondary locations (owner's list) are left out unless asked for. */
export function locationsInAreas(all: SiteLocation[], areas: string[], includeSecondary = false): SiteLocation[] {
  return all.filter((l) => l.study_area && areas.includes(l.study_area) && (includeSecondary || l.tier !== "secondary"));
}

/** Seeded shuffle so tests are repeatable. */
export function shuffle<T>(items: T[], seed = Date.now()): T[] {
  const a = [...items];
  let s = seed >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
