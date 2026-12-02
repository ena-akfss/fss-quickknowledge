import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { layoutLabels, layoutProblems } from "../../src/print/layout.ts";
import { planSheets, numbering, type Paper, type Version } from "../../src/print/sheets.ts";
import type { SiteLocation } from "../../src/data/types.ts";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"));

describe("label layout", () => {
  it("places crowded labels without overlaps or crossings", () => {
    const pts = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, x: 300 + (i % 4) * 14, y: 300 + Math.floor(i / 4) * 14 }));
    const o = { frame: { x: 0, y: 0, w: 600, h: 600 }, label: { w: 104, h: 26 } };
    const r = layoutLabels(pts, o);
    expect(r.unplaced).toEqual([]);
    expect(layoutProblems(pts, r, o)).toEqual([]);
  });
  it("uses a hand-set adjustment exactly", () => {
    const r = layoutLabels([{ id: "a", x: 100, y: 100 }], { frame: { x: 0, y: 0, w: 400, h: 400 }, label: { w: 20, h: 10 }, adjustments: { a: [50, 0] } });
    expect(r.placed[0].rect).toEqual({ x: 140, y: 95, w: 20, h: 10 });
  });
});

describe("AB printable sheets (committed data)", () => {
  // Rebuild what the site sees for approved AB records from the committed data.
  const manual = load("data/manual/locations.json") as { id: string; study_area: string; status: string }[];
  const faa = load("data/generated/locations-faa.json").records as { id: string; lat: number; lon: number; faa_id: string; facility_type: string; faa_name: string }[];
  const layouts = load("data/manual/print-layouts.json").areas;
  const ab = manual.filter((m) => m.study_area === "AB" && m.status === "approved")
    .map((m) => ({ ...faa.find((f) => f.id === m.id)!, id: m.id, name: m.id, study_area: "AB" })) as unknown as SiteLocation[];

  for (const paper of ["letter", "tabloid"] as Paper[]) for (const version of ["blank", "numbered", "key"] as Version[]) {
    it(`${paper} ${version}: every label placed, nothing overlaps, nothing leaves the frame`, () => {
      const sheets = planSheets(ab, layouts.AB, paper, version);
      const labelled = sheets.flatMap((s) => s.locs.map((l) => l.id));
      expect(new Set(labelled).size).toBe(ab.length);
      for (const s of sheets) {
        expect(s.layout.unplaced, `${s.id} unplaced`).toEqual([]);
        expect(layoutProblems(s.points, s.layout, { frame: s.frame, label: s.label, obstacles: s.obstacles }), s.id).toEqual([]);
      }
      expect(numbering(sheets).size).toBe(ab.length);
    });
  }
});

describe("water and mountain names on AB sheets", async () => {
  const { placeGeoLabels } = await import("../../src/print/geoLabels.ts");
  const { rectsOverlap } = await import("../../src/print/layout.ts");
  const geo = load("src/assets/geo-labels.json");
  const manual = load("data/manual/locations.json") as { id: string; study_area: string; status: string }[];
  const faa = load("data/generated/locations-faa.json").records as { id: string; lat: number; lon: number }[];
  const ab = manual.filter((m) => m.study_area === "AB" && m.status === "approved")
    .map((m) => ({ ...faa.find((f) => f.id === m.id)!, id: m.id, name: m.id, study_area: "AB", facility_type: "airport" })) as unknown as SiteLocation[];
  it("never cover location labels, leaders or pins, and name Cook Inlet", () => {
    const sheets = planSheets(ab, load("data/manual/print-layouts.json").areas.AB, "letter", "key");
    const names: string[] = [];
    for (const s of sheets) {
      const labels = placeGeoLabels(geo.features, s.projection, s.frame, { placed: s.layout.placed, pins: [...s.points, ...s.obstacles] });
      for (const g of labels) {
        names.push(g.name);
        for (const p of s.layout.placed) expect(rectsOverlap(g.box, p.rect), `${g.name} vs ${p.id}`).toBe(false);
        for (const q of [...s.points, ...s.obstacles]) expect(q.x > g.box.x && q.x < g.box.x + g.box.w && q.y > g.box.y && q.y < g.box.y + g.box.h, `${g.name} covers ${q.id}`).toBe(false);
      }
    }
    expect(names).toContain("Cook Inlet");
    expect(names.some((n) => /ALASKA RANGE|CHUGACH/.test(n))).toBe(true);
  });
});

describe("every study area prints cleanly (all matched records)", () => {
  const manual = load("data/manual/locations.json") as { id: string; study_area: string | null; status: string }[];
  const faa = load("data/generated/locations-faa.json").records as { id: string; lat: number; lon: number }[];
  const layouts = load("data/manual/print-layouts.json").areas;
  const areas = [...new Set(manual.map((m) => m.study_area).filter(Boolean))] as string[];
  for (const a of areas.sort()) {
    it(`${a}: all labels placed without problems`, () => {
      const locs = manual.filter((m) => m.study_area === a && m.status !== "excluded" && faa.some((f) => f.id === m.id))
        .map((m) => ({ ...faa.find((f) => f.id === m.id)!, id: m.id, name: m.id, study_area: a })) as unknown as SiteLocation[];
      for (const paper of ["letter", "tabloid"] as Paper[]) for (const version of ["blank", "numbered"] as Version[]) {
        for (const s of planSheets(locs, layouts[a] ?? { insets: [], adjustments: {} }, paper, version)) {
          expect(s.layout.unplaced, `${a} ${paper} ${version} ${s.id}`).toEqual([]);
          expect(layoutProblems(s.points, s.layout, { frame: s.frame, label: s.label, obstacles: s.obstacles })).toEqual([]);
        }
      }
    });
  }
});

describe("approximate study-area outlines", async () => {
  const { buildAreaOutlines } = await import("../../scripts/lib/area-outlines.ts");
  const envelope = load("data/manual/forecast-envelope.json").ring as [number, number][];
  it("covers each area out over the water, inside the traced forecast-zone envelope", () => {
    const pts = [
      { lat: 61.17, lon: -150.0, area: "AB" }, { lat: 61.6, lon: -149.1, area: "AB" },
      { lat: 64.8, lon: -147.9, area: "FC" }, { lat: 64.0, lon: -145.7, area: "FC" },
      { lat: 57.75, lon: -152.5, area: "AE" },
    ];
    const g = buildAreaOutlines(pts, envelope, { AB: "Cook Inlet and Susitna Valley" });
    expect(g.features.map((f) => f.properties?.code)).toEqual(["AB", "AE", "FC"]);
    expect(g.features[0].properties?.name).toBe("Cook Inlet and Susitna Valley");
    // Kodiak's area reaches well offshore into the Gulf of Alaska (south and east of the island).
    const ae = (g.features[1].geometry as GeoJSON.MultiPolygon).coordinates.flat(2);
    expect(Math.min(...ae.map(([, lat]) => lat))).toBeLessThan(56);
    // Nothing leaves the envelope.
    const lats = envelope.map(([, y]) => y);
    for (const f of g.features) for (const [, lat] of (f.geometry as GeoJSON.MultiPolygon).coordinates.flat(2)) {
      expect(lat).toBeLessThanOrEqual(Math.max(...lats) + 1e-6);
      expect(lat).toBeGreaterThanOrEqual(Math.min(...lats) - 1e-6);
    }
  });
});
