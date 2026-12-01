import { beforeEach, describe, expect, it } from "vitest";
import { chartState, continuousLon, cueRevealsAnswer, displayCase, FORBIDDEN_KEY } from "../../src/lib/rules.ts";
import { storage } from "../../src/lib/storage.ts";

describe("cues", () => {
  const loc = { name: "Ted Stevens Anchorage Intl", faa_id: "ANC", icao_id: "PANC" };
  it("allows word overlap with the name", () => {
    expect(cueRevealsAnswer("In the Anchorage Bowl", loc)).toBe(false);
  });
  it("blocks the full name or a code", () => {
    expect(cueRevealsAnswer("Near Ted Stevens Anchorage Intl", loc)).toBe(true);
    expect(cueRevealsAnswer("West of ANC", loc)).toBe(true);
    expect(cueRevealsAnswer("panc area", loc)).toBe(true);
  });
});

describe("chart edition state", () => {
  const ed = { effective: "2026-10-29", expires: "2026-12-24" };
  it("is current, expiring, expired or not yet effective", () => {
    expect(chartState(ed, "2026-12-01")).toBe("current");
    expect(chartState(ed, "2026-12-20")).toBe("expiring");
    expect(chartState(ed, "2026-12-24")).toBe("expired");
    expect(chartState(ed, "2026-10-01")).toBe("not_yet_effective");
  });
});

describe("display and map helpers", () => {
  it("title-cases FAA names but keeps abbreviations", () => {
    expect(displayCase("EARECKSON AS")).toBe("Eareckson AS");
    expect(displayCase("TED STEVENS ANCHORAGE INTL")).toBe("Ted Stevens Anchorage Intl");
  });
  it("puts east-of-180 longitudes next to Alaska", () => {
    expect(continuousLon(173.18)).toBeCloseTo(-186.82, 2);
    expect(continuousLon(-176.6)).toBe(-176.6);
  });
  it("flags frequency and phone fields", () => {
    for (const k of ["freq", "ctaf_freq", "phone", "phone_no", "frequency"]) expect(FORBIDDEN_KEY.test(k)).toBe(true);
    for (const k of ["faa_id", "icao_id", "site_no"]) expect(FORBIDDEN_KEY.test(k)).toBe(false);
  });
});

describe("storage without a browser", () => {
  beforeEach(() => storage._reset());
  it("falls back to memory and never throws", () => {
    expect(storage.available()).toBe(false);
    storage.set("theme", "dark");
    expect(storage.get("theme")).toBe("dark");
    storage.remove("theme");
    expect(storage.get("theme")).toBeNull();
  });
});
