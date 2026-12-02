import { describe, expect, it } from "vitest";
import { parseCsv } from "../../scripts/lib/csv.ts";
import { nameScore, slugify } from "../../scripts/lib/names.ts";
import { distanceNm, inAlaska, parseDegMin } from "../../scripts/lib/geo.ts";
import { parseEdition, parseEntries, splitPages } from "../../scripts/lib/chart-parse.ts";

describe("csv", () => {
  it("handles quotes, commas and blank fields", () => {
    const rows = parseCsv('name,code,area\n"Eareckson AS, Shemya",SYA,AK\nCantwell,TTW,AB|FC\nHealy River,HRR,\n');
    expect(rows).toEqual([
      { name: "Eareckson AS, Shemya", code: "SYA", area: "AK" },
      { name: "Cantwell", code: "TTW", area: "AB|FC" },
      { name: "Healy River", code: "HRR", area: "" },
    ]);
  });
});

describe("names", () => {
  it("scores hint words found in FAA name or city", () => {
    expect(nameScore("Kenai Muni", "KENAI MUNI", "KENAI")).toBe(1);
    expect(nameScore("Talkeetna/Bald Mountain", "HELIO", "BIG LAKE")).toBe(0);
    expect(nameScore("Ted Stevens Anchorage International", "TED STEVENS ANCHORAGE INTL", "ANCHORAGE")).toBe(1);
  });
  it("makes readable, stable slugs", () => {
    expect(slugify("Bear Lake - Johnson’s Landing")).toBe("bear-lake-johnsons-landing");
    expect(slugify("Napaskiak Airport & Seaplane")).toBe("napaskiak-airport-and-seaplane");
  });
});

describe("geo", () => {
  it("parses Chart Supplement degrees and minutes", () => {
    expect(parseDegMin("N", "61", "10.45")).toBeCloseTo(61.17417, 4);
    expect(parseDegMin("W", "149", "59.89")).toBeCloseTo(-149.99817, 4);
    expect(parseDegMin("E", "173", "10.53")).toBeCloseTo(173.1755, 4);
  });
  it("knows the western Aleutians are in Alaska", () => {
    expect(inAlaska(52.83, 173.18)).toBe(true);
    expect(inAlaska(61.17, -150)).toBe(true);
    expect(inAlaska(47.6, -122.3)).toBe(false);
  });
  it("measures distance in nautical miles", () => {
    expect(distanceNm(61, -150, 62, -150)).toBeCloseTo(60, 0);
  });
});

describe("chart supplement parsing", () => {
  const page = (...lines: string[]) => lines.join("\n");
  const pages = [
    page("Effective 0901Z 29 OCT 2026", "  to 0901Z 24 DEC 2026"),
    page(
      "ANCHORAGE",
      "   TED STEVENS ANCHORAGE INTL (ANC)(PANC) P (ANG) 4 SW UTC–9(–8DT) N61º10.45´     ANCHORAGE",
      "      W149º59.89´",
      "      lots of remarks",
      "                CONTINUED ON NEXT PAGE",
    ),
    page("                CONTINUED FROM PRECEDING PAGE", "      more remarks", "   BOLD (A13) 30 ENE UTC–9(–8DT) N61º20.48´ W148º59.93´   ANCHORAGE"),
    page('    WARREN "BUD" WOODS PALMER MUNI (PAQ)(PAAQ) 1 SE UTC–9(–8DT) N61º35.70´ W149º05.32´', "   (LHD) mentioned in a remark, not a header",
      "    MERLE K (MUDHOLE) SMITH (CDV)(PACV) 11 SE UTC–9(–8DT) N60º29.50´ W145º28.65´        ANCHORAGE"),
  ];
  const text = pages.join("\f") + "\f";

  it("reads edition dates", () => {
    expect(parseEdition(pages[0])).toEqual({ effective: "2026-10-29", expires: "2026-12-24" });
  });
  it("finds headers, wrapped longitudes and multi-page entries", () => {
    const e = parseEntries(splitPages(text));
    expect(e.map((x) => x.faa_id)).toEqual(["ANC", "A13", "PAQ", "CDV"]);
    expect(e[3].name).toBe("MERLE K (MUDHOLE) SMITH"); // names can contain parentheses
    const anc = e[0];
    expect([anc.start_page, anc.end_page, anc.end_page_by_next_header]).toEqual([2, 3, 3]);
    expect(anc.icao_id).toBe("PANC");
    expect(anc.lon).toBeCloseTo(-149.998, 3);
    expect(e[1].start_page).toBe(3);
    expect(e[1].end_page).toBe(3);
    expect(e[2].name).toBe('WARREN "BUD" WOODS PALMER MUNI');
  });
});
