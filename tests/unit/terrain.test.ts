/** Terrain data, facts and the PNG decoder used for terrain-model elevations. */
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodePng } from "../../scripts/lib/png.ts";
import { bearingDeg, compass } from "../../src/lib/geo.ts";
import { terrainDistractors, terrainFacts } from "../../src/lib/terrainFacts.ts";
import type { SiteLocation, SiteTerrain } from "../../src/data/types.ts";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"));
const manual = load("data/manual/terrain.json") as { id: string; kind: string; status: string }[];
const gen = load("data/generated/terrain/features.json") as { features: Record<string, { lat: number; lon: number; sources: { url: string; checked_on: string }[]; line?: number[][][] }>; problems: { id: string }[] };

describe("terrain data", () => {
  it("every resolved feature has a public source and check date, and sits in Alaska", () => {
    for (const [id, f] of Object.entries(gen.features)) {
      expect(f.sources.length, id).toBeGreaterThan(0);
      for (const s of f.sources) { expect(s.url, id).toMatch(/^https:\/\//); expect(s.checked_on, id).toMatch(/^\d{4}-\d{2}-\d{2}$/); }
      expect(f.lat, id).toBeGreaterThan(51); expect(f.lat, id).toBeLessThan(72);
      expect(f.lon, id).toBeLessThan(-129); expect(f.lon, id).toBeGreaterThan(-190);
    }
  });
  it("unresolved features are on the review list, never guessed", () => {
    for (const m of manual) {
      if (m.status === "excluded") continue;
      const problem = gen.problems.some((p) => p.id === m.id);
      expect(!!gen.features[m.id] !== problem, m.id).toBe(true);
      if (problem) expect(m.status, m.id).toBe("needs_review");
    }
  });
  it("key passes resolve to the right part of the state", () => {
    const rainy = gen.features["rainy-pass"], isabel = gen.features["isabel-pass"], atigun = gen.features["atigun-pass"];
    expect(rainy.lat).toBeCloseTo(62.1, 0); expect(rainy.lon).toBeCloseTo(-152.7, 0);
    expect(isabel.lat).toBeCloseTo(63.2, 0);
    expect(atigun.lat).toBeCloseTo(68.1, 0);
  });
  it("the Yukon has a river line", () => { expect(gen.features["yukon-river"].line?.length).toBeGreaterThan(0); });
});

describe("facts", () => {
  const f: SiteTerrain = { id: "x", kind: "pass", name: "Test Pass", aawu_name: "TEST PASS", lat: 62, lon: -150, line: null, elevation_ft: 3500, elevation_source: "terrain_model", study_area: "AB", status: "draft", sources: [] };
  const loc = (id: string, lat: number, lon: number) => ({ id, label: id, faa_id: id.toUpperCase(), lat, lon }) as unknown as SiteLocation;
  it("states elevation as approximate, the AAWU name, and direction from nearby locations", () => {
    const facts = terrainFacts(f, [loc("south", 61.8, -150), loc("far", 55, -160)]);
    expect(facts.map((x) => x.kind)).toEqual(["elevation", "aawu", "nearby"]);
    expect(facts[0].text).toContain("about 3,500 ft");
    expect(facts[2].text).toBe("About 12 nm N of south (SOUTH).");
  });
  it("compass directions", () => {
    expect(compass(bearingDeg(60, -150, 61, -150))).toBe("N");
    expect(compass(bearingDeg(60, -150, 60, -148))).toBe("E");
    expect(compass(bearingDeg(60, -150, 59, -151))).toBe("SW");
  });
  it("distractors prefer the same kind", () => {
    const mk = (id: string, kind: SiteTerrain["kind"], lat: number) => ({ ...f, id, name: id, kind, lat });
    const out = terrainDistractors(f, [f, mk("a", "peak", 62.01), mk("b", "pass", 63), mk("c", "pass", 64), mk("d", "pass", 65)]);
    expect(out.map((x) => x.id)).toEqual(["b", "c", "d"]);
  });
});

describe("PNG decoder", () => {
  it("decodes RGB with sub, up, average and Paeth filters", () => {
    const w = 2, h = 4, px = [[10, 20, 30, 40, 50, 60], [11, 21, 31, 41, 51, 61], [5, 6, 7, 200, 201, 202], [9, 9, 9, 1, 2, 3]];
    const raw: number[] = [];
    // Row 0: sub filter, row 1: up, row 2: average, row 3: Paeth.
    const paeth = (a: number, b: number, c: number) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
    px.forEach((row, y) => {
      raw.push(y + 1);
      row.forEach((v, x) => {
        const a = x >= 3 ? row[x - 3] : 0, b = y ? px[y - 1][x] : 0, c = x >= 3 && y ? px[y - 1][x - 3] : 0;
        const pred = y === 0 ? a : y === 1 ? b : y === 2 ? (a + b) >> 1 : paeth(a, b, c);
        raw.push((v - pred + 256) & 255);
      });
    });
    const chunk = (type: string, body: Buffer) => {
      const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
      return Buffer.concat([len, Buffer.from(type), body, Buffer.alloc(4)]);
    };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.from(raw))), chunk("IEND", Buffer.alloc(0))]);
    const out = decodePng(new Uint8Array(png));
    expect([...out.data]).toEqual(px.flat());
  });
});
