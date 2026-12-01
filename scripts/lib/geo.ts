/** Great-circle distance in nautical miles. */
export function distanceNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Rough Alaska envelope check, including the western Aleutians east of 180°. */
export function inAlaska(lat: number, lon: number): boolean {
  if (lat < 50 || lat > 72) return false;
  return (lon >= -180 && lon <= -129) || (lon >= 170 && lon <= 180);
}

/** Parse "N61º10.45´" style degrees/decimal-minutes (Chart Supplement). */
export function parseDegMin(hemi: string, deg: string, min: string): number {
  const v = Number(deg) + Number(min) / 60;
  return hemi === "S" || hemi === "W" ? -v : v;
}
