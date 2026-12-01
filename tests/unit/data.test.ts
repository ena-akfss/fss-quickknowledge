/** Checks on the committed data itself (rules from CLAUDE.md). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"));
const faa = load("data/generated/locations-faa.json").records as { id: string; faa_id: string | null; icao_id: string | null; sources: { url: string; checked_on: string }[] }[];
const manual = load("data/manual/locations.json") as { id: string; input: { lookup_code: string } }[];
const airports = load("data/generated/nasr/airports.json") as { faa_id: string; icao_id: string | null }[];

describe("generated FAA fields", () => {
  it("never treats a four-character FAA ID as an ICAO code", () => {
    for (const f of faa) if (f.faa_id && f.faa_id.length === 4) expect(f.icao_id).not.toBe(f.faa_id);
  });
  it("only carries ICAO codes that NASR lists for that airport", () => {
    for (const f of faa) {
      if (!f.icao_id) continue;
      expect(airports.find((a) => a.faa_id === f.faa_id)?.icao_id).toBe(f.icao_id);
    }
  });
  it("has a source link and check date on every record", () => {
    for (const f of faa) {
      expect(f.sources.length).toBeGreaterThan(0);
      for (const s of f.sources) { expect(s.url).toMatch(/^https:\/\//); expect(s.checked_on).toMatch(/^\d{4}-\d{2}-\d{2}$/); }
    }
  });
  it("uses FAA 2OK (letter O), not the appendix's 20K, for Alaska Regional Hospital Heliport", () => {
    const m = manual.find((x) => x.input.lookup_code === "20K")!;
    expect(faa.find((f) => f.id === m.id)?.faa_id).toBe("2OK");
  });
  it("keeps every manual id unique", () => {
    expect(new Set(manual.map((m) => m.id)).size).toBe(manual.length);
  });
});
