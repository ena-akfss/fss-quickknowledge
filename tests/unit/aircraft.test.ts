import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { featureRows, tagLabels } from "../../src/pages/AircraftPage.tsx";

const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));

describe("aircraft", () => {
  it("labels tags in plain language", () => {
    expect(tagLabels({ wing: "high", strut_braced: true, engines: 2, gear: "tailwheel", tail: "t-tail" }).map((t) => t.label))
      .toEqual(["High wing", "Strut-braced wing", "Twin engine", "Tailwheel (tail dragger)", "T-tail"]);
  });

  it("groups features into compact rows", () => {
    expect(featureRows({ category: "airplane", wing: "high", strut_braced: true, engines: 2, gear: "tailwheel", retractable: false, tail: "t-tail" }))
      .toEqual([
        { name: "Wing", value: "High, strut-braced" },
        { name: "Engines", value: "Twin" },
        { name: "Landing gear", value: "Tailwheel (tail dragger), fixed" },
        { name: "Tail", value: "T-tail" },
      ]);
  });

  it("every drawing in use is downloaded, reuse-licensed and credited", () => {
    const manifest = read("data/aircraft/source/manifest.json") as { file: string; license: string; author: string; page: string }[];
    for (const a of read("data/manual/aircraft.json") as { drawing: string | null }[]) {
      if (!a.drawing) continue;
      const m = manifest.find((x) => x.file === a.drawing)!;
      expect(m, a.drawing).toBeTruthy();
      expect(m.license).toMatch(/^(Public domain|CC0|CC BY(-SA)? [0-9.]+)$/);
      expect(m.author).toBeTruthy();
      expect(m.page).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(existsSync(m.file)).toBe(true);
    }
  });

  it("owner's designators that look wrong are flagged, not silently changed", () => {
    const list = read("data/manual/aircraft.json") as { id: string; designator_status: string; notes: string | null }[];
    for (const id of ["cessna-185-skywagon", "piper-pa22-tri-pacer"]) {
      const a = list.find((x) => x.id === id)!;
      expect(a.designator_status).toBe("unverified");
      expect(a.notes).toBeTruthy();
    }
  });
});
