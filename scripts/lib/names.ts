/** Name normalization and similarity used for matching hints to FAA records. */
const ABBREV: [RegExp, string][] = [
  [/\bseaplane base\b|\bseaplane\b|\bspb\b/g, "spb"],
  [/\bmunicipal\b|\bmuni\b/g, "muni"],
  [/\binternational\b|\bintl\b/g, "intl"],
  [/\bregional\b|\brgnl\b/g, "rgnl"],
  [/\bheliport\b|\bhelipad\b/g, "heliport"],
  [/\bsaint\b|\bst\b/g, "st"],
  [/\bfort\b|\bft\b/g, "fort"],
  [/\bmount\b|\bmt\b/g, "mount"],
  [/\bair force base\b|\bafb\b/g, "afb"],
  [/\bair station\b|\bas\b/g, "as"],
  [/\bmedical center\b|\bmed ctr\b|\bmed\.? ctr\.?\b/g, "medctr"],
  [/\bnumber\b|\bnr\b/g, "nr"],
];
const STOP = new Set(["the", "and", "of", "at", "airport", "airstrip", "strip", "field", "fld", "lake", "base", "landing"]);

export function normalizeName(s: string): string {
  let t = s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  t = t.replace(/[’'`]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ");
  t = t.replace(/\bmc ([a-z])/g, "mc$1"); // FAA writes "MC GRATH" for McGrath
  t = t.replace(/l{2,}/g, "l");          // FAA spellings like LILLY vs Lily
  for (const [re, rep] of ABBREV) t = t.replace(re, rep);
  return t.replace(/\s+/g, " ").trim();
}

export function tokens(s: string): Set<string> {
  return new Set(normalizeName(s).split(" ").filter((w) => w && !STOP.has(w)));
}

/**
 * Share of the hint's meaningful words found in any of the candidate strings
 * (FAA facility name and city). 1 = every hint word present.
 */
export function nameScore(hint: string, ...candidates: string[]): number {
  const h = tokens(hint);
  if (h.size === 0) return 0;
  const c = new Set<string>();
  for (const s of candidates) for (const w of tokens(s)) c.add(w);
  let hit = 0;
  for (const w of h) {
    if (c.has(w)) hit++;
    else if ([...c].some((x) => x.length >= 4 && w.length >= 4 && (x.startsWith(w) || w.startsWith(x)))) hit += 0.75;
  }
  return hit / h.size;
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/ /g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
