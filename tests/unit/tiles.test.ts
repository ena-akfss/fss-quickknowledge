import { describe, expect, it } from "vitest";
import { tilesInBounds } from "../../src/lib/tiles.ts";

// Same box as ALASKA_MAX_BOUNDS in src/lib/map.ts.
const ALASKA_MAX_BOUNDS: [[number, number], [number, number]] = [[-196, 47.5], [-122, 74.5]];

describe("tilesInBounds", () => {
  it("covers Alaska, including the Aleutians west of 180°, with no duplicates", () => {
    const t = tilesInBounds(ALASKA_MAX_BOUNDS, 6);
    expect(new Set(t.map((k) => `${k.z}/${k.x}/${k.y}`)).size).toBe(t.length);
    expect(t.length).toBe(253);
    // Anchorage's tile column is included.
    const x = Math.floor(((-149.9 + 180) / 360) * 64);
    expect(t.some((k) => k.z === 6 && k.x === x)).toBe(true);
    // Attu (173 E) wraps to the eastern end of the tile row.
    const attu = Math.floor(((173.2 + 180) / 360) * 64);
    expect(t.some((k) => k.z === 6 && k.x === attu)).toBe(true);
    for (const k of t) { expect(k.x).toBeGreaterThanOrEqual(0); expect(k.x).toBeLessThan(2 ** k.z); }
  });
});
