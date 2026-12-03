/** Shared data types for the build scripts and the site. */

export type Status = "draft" | "approved" | "needs_review";
/** Location records can also be excluded by the owner (kept so the id is never reused). */
export type RecordStatus = Status | "excluded";
export type Dataset = "APT" | "NAV" | "AWOS" | "COM";

export type FacilityType =
  | "airport"
  | "seaplane_base"
  | "heliport"
  | "military_airfield"
  | "weather_station"
  | "comm_outlet"
  | "navaid"
  | "other";

/** Hand-maintained record: data/manual/locations.json. FAA updates never touch these fields. */
export interface ManualLocation {
  id: string;
  input_row: number;
  input: { name: string; lookup_code: string; study_area: string; review_note: string };
  display_name: string | null;
  study_area: string | null;
  /** Owner's choice; secondary locations are hidden by default. */
  tier: "primary" | "secondary";
  /** Owner confirmed the study area (silences the far-from-area check). */
  area_confirmed?: boolean;
  notes: string;
  status: RecordStatus;
  match: { dataset: Dataset; key: string; method: "auto" | "manual"; proposed_on: string } | null;
  related: { dataset: Dataset; key: string }[];
  review_notes: string[];
}

export interface Source {
  title: string;
  url: string;
  checked_on: string;
}

/** data/manual/cues.json: shared cue list plus per-location assignments, approved separately. */
export interface CueFile {
  cues: { id: string; text: string; status: Status }[];
  assignments: Record<string, { cue_id: string; status: Status }>;
}

/** Generated FAA fields: data/generated/locations-faa.json (regenerated every NASR cycle). */
export interface FaaLocation {
  id: string;
  faa_id: string | null;
  icao_id: string | null;
  faa_name: string;
  city: string;
  facility_type: FacilityType;
  lat: number;
  lon: number;
  related: { faa_id: string; faa_name: string; facility_type: FacilityType }[];
  nasr_cycle: string;
  sources: Source[];
  checked_on: string;
}

export type FlagCode =
  | "code_not_found"
  | "code_name_mismatch"
  | "name_differs"
  | "better_name_match"
  | "non_airport"
  | "not_operational"
  | "outside_alaska"
  | "study_area_conflict"
  | "study_area_unassigned"
  | "no_codes"
  | "colocated_candidates"
  | "chart_missing"
  | "chart_coords_differ"
  | "chart_multi_page_check"
  | "study_area_far"
  | "owner_confirmed";

export interface Flag {
  code: FlagCode;
  blocking: boolean;
  detail: string;
}

export interface Candidate {
  dataset: Dataset;
  key: string;
  code: string;
  name: string;
  city: string;
  facility_type: FacilityType;
  score: number;
  lat: number | null;
  lon: number | null;
}

export interface MatchResult {
  id: string;
  result: "matched" | "matched_with_notes" | "unmatched";
  name_score: number | null;
  flags: Flag[];
  candidates: Candidate[];
}

/** Merged record published to the site. */
export interface SiteLocation {
  id: string;
  name: string;
  /** Name to show: the display name, plus the town when another location has the same name. */
  label: string;
  city: string;
  faa_name: string;
  facility_type: FacilityType;
  faa_id: string | null;
  icao_id: string | null;
  lat: number;
  lon: number;
  tier: "primary" | "secondary";
  study_area: string | null;
  cue: string | null;
  status: Status;
  chart: { path: string; pages: number; edition: string } | null;
  sources: Source[];
  checked_on: string;
}

/** Terrain study features (data/manual/terrain.json): which features to study; positions come from GNIS. */
export type TerrainKind = "pass" | "peak" | "range" | "water" | "lake" | "river" | "place";
export interface ManualTerrain {
  id: string;
  kind: TerrainKind;
  /** Display name (GNIS spelling unless the owner chooses otherwise). */
  name: string;
  /** GNIS names to search, in order. */
  gnis_names: string[];
  /** Map frame used only to narrow GNIS candidates. */
  region: string;
  /** Pin a GNIS feature when the name is ambiguous. */
  gnis_id?: string;
  /** Airstrips GNIS doesn't list: take the position from FAA NASR by identifier. */
  nasr_faa_id?: string;
  /** Spelling on the AAWU Area Forecast and AIRMET reference maps, when the feature is named there. */
  aawu_name?: string;
  status: "draft" | "approved" | "needs_review" | "excluded";
  notes?: string;
}

/** A terrain feature as the site sees it (public/data/terrain.json). */
export interface SiteTerrain {
  id: string;
  kind: TerrainKind;
  name: string;
  aawu_name: string | null;
  lat: number;
  lon: number;
  line: [number, number][][] | null;
  elevation_ft: number | null;
  elevation_source: "natural_earth" | "terrain_model" | null;
  study_area: string | null;
  status: "draft" | "approved" | "needs_review";
  sources: { title: string; url: string; checked_on: string }[];
}

/** Aircraft recognition (data/manual/aircraft.json). Every tag records where it came from. */
export interface AircraftTags {
  category: "airplane" | "helicopter" | null;
  wing: "high" | "mid" | "low" | null;
  strut_braced: boolean | null;
  engines: number | null;
  engine_type: "piston" | "turboprop" | "jet" | "turboshaft" | null;
  gear: "tricycle" | "tailwheel" | "skids" | null;
  retractable: boolean | null;
  tail: "conventional" | "t-tail" | "v-tail" | "twin" | null;
}
export type TagKey = keyof AircraftTags;
export interface ManualAircraft {
  id: string;
  name: string;
  designator: string;
  designator_status: "unverified" | "verified";
  owner_list: boolean;
  status: "draft" | "approved" | "needs_review" | "excluded";
  notes: string | null;
  /** Null until sourced. */
  tags: Partial<AircraftTags> | null;
  /** Source of each tag value, e.g. "drawing:<file>" or "jo7360". */
  tag_sources?: Partial<Record<TagKey, string>>;
  /** Which source drawing to show (path under data/aircraft/source). */
  drawing: string | null;
  /** When the drawing shows another model: how it differs structurally, with a public source. */
  variant?: AircraftVariant;
}
/** Public; shown with a Draft badge until approved. checked_on is set when the source page has been read. */
export interface AircraftVariant { note: string; source: string; checked_on: string | null; status: "needs_review" | "approved" }
export interface SiteAircraft {
  id: string;
  name: string;
  designator: string;
  designator_status: "unverified" | "verified";
  status: "draft" | "approved" | "needs_review";
  tags: Partial<AircraftTags>;
  tag_sources: Partial<Record<TagKey, string>>;
  drawing: { path: string; title: string; page: string; license: string; author: string; checked_on: string; traced: boolean; views: Partial<Record<"side" | "top" | "front", string>> } | null;
  notes: string | null;
  variant: AircraftVariant | null;
}
