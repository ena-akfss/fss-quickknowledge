import { describe, expect, it } from "vitest";
import { addDays, emptyProgress, exportProgress, importProgress, mastery, orderForSession, rate } from "../../src/lib/progress.ts";
import { deckLocations } from "../../src/lib/deck.ts";
import type { SiteLocation } from "../../src/data/types.ts";

describe("spaced repetition", () => {
  it("missed cards are due again today; known cards move up and wait longer", () => {
    const a = rate(undefined, "knew", "2026-12-01");
    expect([a.box, a.due]).toEqual([1, "2026-12-02"]);
    const b = rate(a, "knew", "2026-12-02");
    expect([b.box, b.due]).toEqual([2, "2026-12-04"]);
    const c = rate(b, "missed", "2026-12-04");
    expect([c.box, c.due, c.wrong]).toEqual([0, "2026-12-04", 1]);
  });
  it("orders due cards first, then new ones, then not-yet-due", () => {
    const p = emptyProgress();
    p.cards["a"] = rate(undefined, "knew", "2026-12-01");           // due 12-02
    p.cards["b"] = rate(undefined, "missed", "2026-12-01");         // due 12-01
    expect(orderForSession(["a", "b", "c"], p, "2026-12-01")).toEqual(["b", "c", "a"]);
  });
  it("counts mastery", () => {
    const p = emptyProgress();
    p.cards["a"] = { box: 3, due: "2026-12-09", seen: 3, right: 3, wrong: 0, last: "2026-12-01" };
    p.cards["b"] = { box: 0, due: "2026-12-01", seen: 1, right: 0, wrong: 1, last: "2026-12-01" };
    expect(mastery(["a", "b", "c"], p)).toEqual({ known: 1, seen: 2, total: 3 });
  });
  it("adds days across month ends", () => expect(addDays("2026-12-30", 4)).toBe("2027-01-03"));
});

describe("export and import", () => {
  it("round-trips and keeps the most recently practised card", () => {
    const mine = emptyProgress();
    mine.cards["x"] = { box: 1, due: "2026-12-02", seen: 1, right: 1, wrong: 0, last: "2026-12-01" };
    const theirs = emptyProgress();
    theirs.cards["x"] = { box: 3, due: "2026-12-10", seen: 4, right: 4, wrong: 0, last: "2026-12-05" };
    theirs.cards["y"] = { box: 0, due: "2026-12-05", seen: 1, right: 0, wrong: 1, last: "2026-12-05" };
    const r = importProgress(mine, exportProgress(theirs));
    expect(r.added).toBe(1);
    expect(r.updated).toBe(1);
    expect(r.data.cards["x"].box).toBe(3);
  });
  it("rejects files that are not progress exports", () => {
    expect(() => importProgress(emptyProgress(), "{\"foo\":1}")).toThrow(/not a Quick Knowledge/);
    expect(() => importProgress(emptyProgress(), "nope")).toThrow(/not valid JSON/);
  });
});

describe("decks", () => {
  const loc = (id: string, faa: string | null, icao: string | null, area = "AB") =>
    ({ id, faa_id: faa, icao_id: icao, study_area: area }) as SiteLocation;
  it("leaves out locations with neither code and filters by area", () => {
    const all = [loc("a", "ANC", "PANC"), loc("b", null, null), loc("c", "26AK", null), loc("d", "ADK", "PADK", "AJ")];
    expect(deckLocations(all, ["AB"]).map((l) => l.id)).toEqual(["a", "c"]);
    expect(deckLocations(all, ["AB", "AJ"]).map((l) => l.id)).toEqual(["a", "c", "d"]);
  });
  it("leaves secondary locations out unless included", () => {
    const all = [{ ...loc("a", "ANC", "PANC"), tier: "primary" }, { ...loc("b", "16AK", null), tier: "secondary" }] as SiteLocation[];
    expect(deckLocations(all, ["AB"]).map((l) => l.id)).toEqual(["a"]);
    expect(deckLocations(all, ["AB"], true).map((l) => l.id)).toEqual(["a", "b"]);
  });
});
