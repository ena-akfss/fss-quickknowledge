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

/** Initial true bearing from point 1 to point 2, in degrees 0–360. */
export function bearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const t = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * t) * Math.cos(lat2 * t);
  const x = Math.cos(lat1 * t) * Math.sin(lat2 * t) - Math.sin(lat1 * t) * Math.cos(lat2 * t) * Math.cos((lon2 - lon1) * t);
  return ((Math.atan2(y, x) / t) + 360) % 360;
}
const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export const compass = (deg: number) => POINTS[Math.round(deg / 45) % 8];

/** Is the point inside a GeoJSON Polygon or MultiPolygon (even-odd rule, so holes count as outside)? */
export function pointInGeometry(lon: number, lat: number, g: GeoJSON.Geometry): boolean {
  const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  let inside = false;
  for (const poly of polys) {
    for (const ring of poly) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}

/** Points along the great circle from a to b ([lon, lat]), with longitudes kept continuous with a's. */
export function greatCircle(a: [number, number], b: [number, number], steps = 48): [number, number][] {
  const t = Math.PI / 180;
  const v = ([lon, lat]: [number, number]) => [Math.cos(lat * t) * Math.cos(lon * t), Math.cos(lat * t) * Math.sin(lon * t), Math.sin(lat * t)];
  const p = v(a), q = v(b);
  const omega = Math.acos(Math.min(1, Math.max(-1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
  if (omega < 1e-9) return [a, b];
  const out: [number, number][] = [];
  let prev = a[0];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const s1 = Math.sin((1 - f) * omega) / Math.sin(omega), s2 = Math.sin(f * omega) / Math.sin(omega);
    const x = s1 * p[0] + s2 * q[0], y = s1 * p[1] + s2 * q[1], z = s1 * p[2] + s2 * q[2];
    let lon = Math.atan2(y, x) / t;
    while (lon - prev > 180) lon -= 360;
    while (lon - prev < -180) lon += 360;
    prev = lon;
    out.push([lon, Math.atan2(z, Math.hypot(x, y)) / t]);
  }
  return out;
}
