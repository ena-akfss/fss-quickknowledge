/**
 * Label placement for printable maps. Pure and deterministic so it can be tested.
 * Each label sits on a leader line from its pin. Labels never overlap each other,
 * other pins or the frame, and leaders never cross labels or each other.
 */
export interface Pt { id: string; x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface Placed { id: string; px: number; py: number; rect: Rect; leader: [number, number, number, number] }
export interface LayoutResult { placed: Placed[]; unplaced: string[] }

export interface LayoutOptions {
  frame: Rect;
  label: { w: number; h: number };
  pinRadius?: number;
  gap?: number;
  /** Hand-set offsets (label centre minus pin) by id, from data/manual/print-layouts.json. */
  adjustments?: Record<string, [number, number]>;
  /** Pins drawn without a label: labels and leaders must still avoid them. */
  obstacles?: Pt[];
}

const ANGLES = Array.from({ length: 36 }, (_, i) => (i * Math.PI * 2) / 36);

export function rectsOverlap(a: Rect, b: Rect, gap = 0): boolean {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}
function inside(r: Rect, f: Rect): boolean {
  return r.x >= f.x && r.y >= f.y && r.x + r.w <= f.x + f.w && r.y + r.h <= f.y + f.h;
}
function circleHitsRect(cx: number, cy: number, r: number, R: Rect): boolean {
  const nx = Math.max(R.x, Math.min(cx, R.x + R.w)), ny = Math.max(R.y, Math.min(cy, R.y + R.h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}
function segsCross(a: number[], b: number[]): boolean {
  const [x1, y1, x2, y2] = a, [x3, y3, x4, y4] = b;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (d === 0) return false;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999;
}
function segHitsRect(s: number[], R: Rect): boolean {
  const e = [[R.x, R.y, R.x + R.w, R.y], [R.x + R.w, R.y, R.x + R.w, R.y + R.h], [R.x, R.y + R.h, R.x + R.w, R.y + R.h], [R.x, R.y, R.x, R.y + R.h]];
  return e.some((k) => segsCross(s, k));
}
/** Leader from the pin to the nearest point on the label's edge. */
function leaderTo(px: number, py: number, r: Rect): [number, number, number, number] {
  return [px, py, Math.max(r.x, Math.min(px, r.x + r.w)), Math.max(r.y, Math.min(py, r.y + r.h))];
}

/** Greedy placement, retried with the labels that failed moved to the front (up to 6 passes). */
export function layoutLabels(points: Pt[], o: LayoutOptions): LayoutResult {
  let priority: string[] = [];
  let best: LayoutResult | null = null;
  for (let pass = 0; pass < 6; pass++) {
    const r = layoutPass(points, o, priority);
    if (!best || r.unplaced.length < best.unplaced.length) best = r;
    if (r.unplaced.length === 0) break;
    priority = [...new Set([...r.unplaced, ...priority])];
  }
  return best!;
}

function layoutPass(points: Pt[], o: LayoutOptions, priority: string[]): LayoutResult {
  const pinR = o.pinRadius ?? 4;
  const gap = o.gap ?? 3;
  const { w, h } = o.label;
  const placed: Placed[] = [];
  const unplaced: string[] = [];
  const allPins = [...points, ...(o.obstacles ?? [])];
  // Most crowded pins first: they have the fewest good spots.
  const crowd = (p: Pt) => points.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < w * 1.5).length;
  const rank = (p: Pt) => { const i = priority.indexOf(p.id); return i < 0 ? priority.length : i; };
  const order = [...points].sort((a, b) => rank(a) - rank(b) || crowd(b) - crowd(a) || a.id.localeCompare(b.id));

  const ok = (p: Pt, r: Rect, leader: number[]) =>
    inside(r, o.frame) &&
    !placed.some((q) => rectsOverlap(r, q.rect, gap)) &&
    !allPins.some((q) => circleHitsRect(q.x, q.y, pinR + 1.5, r)) &&
    !placed.some((q) => segHitsRect(leader, q.rect) || segsCross(leader, q.leader)) &&
    !placed.some((q) => segHitsRect(q.leader, r)) &&
    // Leaders keep clear of other pins, except pins practically on top of this one.
    !allPins.some((q) => q.id !== p.id && Math.hypot(q.x - p.x, q.y - p.y) > pinR * 2.5 && distToSeg(q.x, q.y, leader) < pinR);

  /** First free spot for p, nearest the pin; null if none. */
  const find = (p: Pt): Placed | null => {
    for (let dist = pinR + 5; dist <= 320; dist += 5) {
      for (const a of ANGLES) {
        // Place the label's nearest edge `dist` away from the pin along angle a.
        const cx = p.x + Math.cos(a) * (dist + w / 2 * Math.abs(Math.cos(a)));
        const cy = p.y + Math.sin(a) * (dist + h / 2 * Math.abs(Math.sin(a)));
        const r = { x: cx - w / 2, y: cy - h / 2, w, h };
        const leader = leaderTo(p.x, p.y, r);
        if (ok(p, r, leader)) return { id: p.id, px: p.x, py: p.y, rect: r, leader };
      }
    }
    return null;
  };

  for (const p of order) {
    const adj = o.adjustments?.[p.id];
    if (adj) {
      const r = { x: p.x + adj[0] - w / 2, y: p.y + adj[1] - h / 2, w, h };
      placed.push({ id: p.id, px: p.x, py: p.y, rect: r, leader: leaderTo(p.x, p.y, r) });
      continue;
    }
    let spot = find(p);
    if (!spot) {
      // Local repair: lift a nearby label, place this one, then put the neighbour back somewhere else.
      const near = placed
        .filter((q) => !o.adjustments?.[q.id])
        .sort((a, b) => Math.hypot(a.px - p.x, a.py - p.y) - Math.hypot(b.px - p.x, b.py - p.y))
        .slice(0, 8);
      for (const q of near) {
        placed.splice(placed.indexOf(q), 1);
        const mine = find(p);
        if (mine) {
          placed.push(mine);
          const theirs = find({ id: q.id, x: q.px, y: q.py });
          if (theirs) { placed.push(theirs); spot = mine; break; }
          placed.pop();
        }
        placed.push(q);
      }
      if (spot) continue;
    }
    if (spot) placed.push(spot);
    else unplaced.push(p.id);
  }
  return { placed, unplaced };
}

function distToSeg(x: number, y: number, s: number[]): number {
  const [x1, y1, x2, y2] = s;
  const L = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const t = L ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L)) : 0;
  return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1)));
}

/** Independent check used by tests and the preview: returns every rule a layout breaks. */
export function layoutProblems(points: Pt[], res: LayoutResult, o: LayoutOptions): string[] {
  const pinR = o.pinRadius ?? 4;
  const out: string[] = [];
  const allPins = [...points, ...(o.obstacles ?? [])];
  res.placed.forEach((a, i) => {
    if (!inside(a.rect, o.frame)) out.push(`${a.id}: label outside frame`);
    for (const q of allPins) if (circleHitsRect(q.x, q.y, pinR, a.rect)) out.push(`${a.id}: label covers pin ${q.id}`);
    res.placed.slice(i + 1).forEach((b) => {
      if (rectsOverlap(a.rect, b.rect)) out.push(`${a.id} overlaps ${b.id}`);
      if (segsCross(a.leader, b.leader)) out.push(`${a.id} leader crosses ${b.id} leader`);
    });
    for (const b of res.placed) if (b !== a && segHitsRect(a.leader, b.rect)) out.push(`${a.id} leader crosses ${b.id} label`);
  });
  return out;
}
