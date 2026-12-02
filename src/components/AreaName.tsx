import type { SiteMeta } from "../lib/data.ts";

/** Study area shown by name, with its two-letter code faded beside it as a reference. */
export function AreaName({ code, meta }: { code: string; meta: SiteMeta | null | undefined }) {
  const name = meta?.study_areas.find((a) => a.code === code)?.name;
  if (!name) return <span class="mono">{code}</span>;
  return <span class="area-name">{name} <span class="area-code">({code})</span></span>;
}

export const areaLabel = (code: string, meta: SiteMeta | null | undefined): string => {
  const name = meta?.study_areas.find((a) => a.code === code)?.name;
  return name ? `${name} (${code})` : code;
};

/** Area codes ordered by area name. */
export const byAreaName = (meta: SiteMeta | null | undefined) => (a: string, b: string) => areaLabel(a, meta).localeCompare(areaLabel(b, meta));
