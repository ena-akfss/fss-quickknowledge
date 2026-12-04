import type { SiteLocation } from "../data/types.ts";

export interface SiteMeta {
  build: "public" | "preview";
  generated_on: string;
  nasr: { cycle: string; source_url: string; checked_on: string };
  chart_supplement: { effective: string; expires: string; source_url: string; checked_on: string; source_file: string };
  study_areas: { code: string; name: string | null }[];
  study_areas_status: string;
  study_areas_source: { title: string; url: string; checked_on: string } | null;
  suggested_order: string[];
  /** Outside map layers, present once approved (drafts in preview builds). */
  map_layers?: { sectional: { status: string; title: string; tiles: string; page: string; attribution: string; maxzoom: number; checked_on: string | null } | null };
}

const base = import.meta.env.BASE_URL;
let cache: Promise<{ locations: SiteLocation[]; meta: SiteMeta }> | null = null;

export function loadData() {
  cache ??= Promise.all([
    fetch(`${base}data/locations.json`).then((r) => { if (!r.ok) throw new Error(`locations ${r.status}`); return r.json(); }),
    fetch(`${base}data/meta.json`).then((r) => { if (!r.ok) throw new Error(`meta ${r.status}`); return r.json(); }),
  ]).then(([locations, meta]) => ({ locations, meta }));
  return cache;
}

export const assetUrl = (path: string) => `${base}${path}`;

export const FACILITY_LABEL: Record<SiteLocation["facility_type"], string> = {
  airport: "Airport",
  seaplane_base: "Seaplane base",
  heliport: "Heliport",
  military_airfield: "Military airfield",
  weather_station: "Weather station",
  comm_outlet: "Communications outlet",
  navaid: "Navigation aid",
  other: "Other",
};
