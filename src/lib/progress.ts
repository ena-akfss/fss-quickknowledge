/**
 * Spaced-repetition progress, saved in the browser (no sync).
 * Leitner boxes: missed cards drop to box 0 and come back within the session;
 * known cards move up and return after longer intervals.
 */
import { storage } from "./storage.ts";

export type Rating = "missed" | "unsure" | "knew";
export interface CardState { box: number; due: string; seen: number; right: number; wrong: number; last: string }
export interface ProgressData { version: 1; cards: Record<string, CardState> }

export const INTERVAL_DAYS = [0, 1, 2, 4, 8, 16, 32];
const KEY = "progress";

export const today = () => new Date().toISOString().slice(0, 10);
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function emptyProgress(): ProgressData { return { version: 1, cards: {} }; }

export function loadProgress(): ProgressData {
  try {
    const raw = storage.get(KEY);
    if (!raw) return emptyProgress();
    const p = JSON.parse(raw);
    return isProgress(p) ? p : emptyProgress();
  } catch { return emptyProgress(); }
}
export function saveProgress(p: ProgressData): void { storage.set(KEY, JSON.stringify(p)); }

export function rate(prev: CardState | undefined, r: Rating, on = today()): CardState {
  const s: CardState = prev ? { ...prev } : { box: 0, due: on, seen: 0, right: 0, wrong: 0, last: on };
  s.seen++; s.last = on;
  if (r === "missed") { s.box = 0; s.wrong++; s.due = on; }
  else if (r === "unsure") { s.box = Math.max(1, Math.min(s.box, 1)); s.due = addDays(on, 1); }
  else { s.box = Math.min(s.box + 1, INTERVAL_DAYS.length - 1); s.right++; s.due = addDays(on, INTERVAL_DAYS[s.box]); }
  return s;
}

/** How many cards later a card comes back in the same session. */
export const REQUEUE_AFTER: Record<Rating, number | null> = { missed: 3, unsure: 8, knew: null };

/** Order card keys for a session: due cards (lowest box first), then new cards, then the rest. */
export function orderForSession(keys: string[], p: ProgressData, on = today()): string[] {
  const due = keys.filter((k) => p.cards[k] && p.cards[k].due <= on).sort((a, b) => p.cards[a].box - p.cards[b].box || p.cards[a].due.localeCompare(p.cards[b].due));
  const fresh = keys.filter((k) => !p.cards[k]);
  const later = keys.filter((k) => p.cards[k] && p.cards[k].due > on).sort((a, b) => p.cards[a].due.localeCompare(p.cards[b].due));
  return [...due, ...fresh, ...later];
}

/** Share of cards known (box ≥ 2). */
export function mastery(keys: string[], p: ProgressData): { known: number; seen: number; total: number } {
  let known = 0, seen = 0;
  for (const k of keys) { const c = p.cards[k]; if (c) { seen++; if (c.box >= 2) known++; } }
  return { known, seen, total: keys.length };
}

// ---- Export / import ---------------------------------------------------------
export function exportProgress(p: ProgressData): string {
  return JSON.stringify({ app: "quick-knowledge", exported_on: today(), ...p }, null, 2);
}

function isProgress(v: unknown): v is ProgressData {
  if (!v || typeof v !== "object") return false;
  const o = v as { version?: unknown; cards?: unknown };
  if (o.version !== 1 || !o.cards || typeof o.cards !== "object") return false;
  return Object.values(o.cards as Record<string, unknown>).every((c) => {
    const s = c as CardState;
    return s && typeof s.box === "number" && typeof s.due === "string" && typeof s.seen === "number" && typeof s.last === "string";
  });
}

/** Merge an exported file into current progress; for each card the most recently practised wins. */
export function importProgress(current: ProgressData, text: string): { data: ProgressData; added: number; updated: number } {
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error("That file is not valid JSON."); }
  if (!isProgress(parsed)) throw new Error("That file is not a Quick Knowledge progress export.");
  const data: ProgressData = { version: 1, cards: { ...current.cards } };
  let added = 0, updated = 0;
  for (const [k, c] of Object.entries(parsed.cards)) {
    const mine = data.cards[k];
    if (!mine) { data.cards[k] = c; added++; }
    else if (c.last > mine.last) { data.cards[k] = c; updated++; }
  }
  return { data, added, updated };
}
