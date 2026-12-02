/**
 * Parse the text of a Chart Supplement Alaska PDF (pdftotext -layout output,
 * pages separated by form feeds) into airport-directory entries with page ranges.
 */
import { parseDegMin } from "./geo.ts";

export interface CsEntry {
  faa_id: string;
  icao_id: string | null;
  name: string;
  start_page: number; // 1-based
  end_page: number;
  end_page_by_next_header: number;
  lat: number | null;
  lon: number | null;
}

const HEADER = /^\s*([A-Z0-9"][A-Z0-9 .'’"\-–\/&()]*?)\s+\(([A-Z0-9]{2,4})\)\s*(?:\(([A-Z0-9]{4})\))?.*?UTC/;
const LAT = /([NS])(\d{1,2})º\s*([\d.]+)´/;
const LON = /([EW])(\d{1,3})º\s*([\d.]+)´/;
const CONT_NEXT = /CONTINUED ON NEXT PAGE/;
const CONT_FROM = /CONTINUED FROM PRECEDING PAGE/;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function splitPages(text: string): string[] {
  const pages = text.split("\f");
  if (pages.length && pages[pages.length - 1].trim() === "") pages.pop();
  return pages;
}

/** "Effective 0901Z 29 OCT 2026 to 0901Z 24 DEC 2026" → ISO dates. */
export function parseEdition(firstPages: string): { effective: string; expires: string } | null {
  const t = firstPages.replace(/\s+/g, " ");
  const m = /Effective 0901Z (\d{1,2}) ([A-Z]{3}) (\d{4}) to 0901Z (\d{1,2}) ([A-Z]{3}) (\d{4})/i.exec(t);
  if (!m) return null;
  const iso = (d: string, mon: string, y: string) =>
    `${y}-${String(MONTHS.indexOf(mon.toUpperCase()) + 1).padStart(2, "0")}-${d.padStart(2, "0")}`;
  return { effective: iso(m[1], m[2], m[3]), expires: iso(m[4], m[5], m[6]) };
}

export function parseEntries(pages: string[]): CsEntry[] {
  type H = Omit<CsEntry, "end_page" | "end_page_by_next_header"> & { line: number };
  const heads: H[] = [];
  pages.forEach((pg, pi) => {
    const lines = pg.split("\n");
    lines.forEach((ln, li) => {
      const m = HEADER.exec(ln);
      if (!m) return;
      // Longitude sometimes wraps onto the next line.
      const la = LAT.exec(ln);
      const lo = LON.exec(ln) ?? LON.exec(lines[li + 1] ?? "");
      heads.push({
        faa_id: m[2],
        icao_id: m[3] ?? null,
        name: m[1].replace(/\s+/g, " ").trim(),
        start_page: pi + 1,
        line: li,
        lat: la ? parseDegMin(la[1], la[2], la[3]) : null,
        lon: lo ? parseDegMin(lo[1], lo[2], lo[3]) : null,
      });
    });
  });

  return heads.map((h, i) => {
    const next = heads[i + 1];
    // Method 1: follow FAA continuation markers.
    let end = h.start_page;
    for (;;) {
      const lastOnPage = !heads.some((o) => o.start_page === end && (end > h.start_page || o.line > h.line));
      const here = pages[end - 1] ?? "";
      const after = pages[end] ?? "";
      if (lastOnPage && CONT_NEXT.test(here) && CONT_FROM.test(after)) end++;
      else break;
    }
    // Method 2: the entry runs until the next header (used as a cross-check).
    let byNext = h.start_page;
    if (next) {
      const before = (pages[next.start_page - 1] ?? "").split("\n").slice(0, next.line).join("\n");
      byNext = next.start_page > h.start_page && CONT_FROM.test(before) ? next.start_page : Math.max(h.start_page, next.start_page - 1);
      if (next.start_page === h.start_page) byNext = h.start_page;
    }
    const { line: _line, ...rest } = h;
    return { ...rest, end_page: end, end_page_by_next_header: byNext };
  });
}
