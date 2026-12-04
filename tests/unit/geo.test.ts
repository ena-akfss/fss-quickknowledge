import { describe, expect, it } from "vitest";
import { bearingDeg, distanceNm, greatCircle, pointInGeometry } from "../../src/lib/geo.ts";
import { formatDM } from "../../src/components/MapMenu.tsx";

describe("map menu geometry", () => {
  const square: GeoJSON.Polygon = { type: "Polygon", coordinates: [[[-150, 60], [-148, 60], [-148, 62], [-150, 62], [-150, 60]], [[-149.5, 60.5], [-149, 60.5], [-149, 61], [-149.5, 61], [-149.5, 60.5]]] };

  it("finds a point inside an area, and treats a hole as outside", () => {
    expect(pointInGeometry(-148.5, 61.5, square)).toBe(true);
    expect(pointInGeometry(-151, 61, square)).toBe(false);
    expect(pointInGeometry(-149.2, 60.7, square)).toBe(false);
    expect(pointInGeometry(-148.5, 61.5, { type: "MultiPolygon", coordinates: [square.coordinates] })).toBe(true);
  });

  it("draws the great circle between two points, with continuous longitudes across 180°", () => {
    const line = greatCircle([-149.9, 61.2], [-147.9, 64.8]);
    expect(line[0][0]).toBeCloseTo(-149.9, 6);
    expect(line[0][1]).toBeCloseTo(61.2, 6);
    expect(line.at(-1)![0]).toBeCloseTo(-147.9, 6);
    expect(line.at(-1)![1]).toBeCloseTo(64.8, 6);
    // Shemya (173.9° E) from Adak: the line runs west past -180 instead of jumping to +180.
    const west = greatCircle([-176.6, 51.9], [-185.9, 52.7]);
    for (let i = 1; i < west.length; i++) expect(Math.abs(west[i][0] - west[i - 1][0])).toBeLessThan(1);
    expect(west.at(-1)![0]).toBeCloseTo(-185.9, 6);
  });

  it("gives distance and true bearing for a known pair (Anchorage to Fairbanks)", () => {
    const d = distanceNm(61.174, -149.998, 64.815, -147.856);
    expect(d).toBeGreaterThan(220);
    expect(d).toBeLessThan(230);
    const b = bearingDeg(61.174, -149.998, 64.815, -147.856);
    expect(b).toBeGreaterThan(10);
    expect(b).toBeLessThan(20);
  });

  it("formats coordinates in degrees and decimal minutes, west of 180° too", () => {
    expect(formatDM(61.2181, -149.9003)).toBe("61°13.1′ N 149°54.0′ W");
    expect(formatDM(52.7123, -185.8939)).toBe("52°42.7′ N 174°06.4′ E");
  });
});
