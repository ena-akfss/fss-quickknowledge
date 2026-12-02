import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL } from "../lib/data.ts";
import { cardKey, type Direction } from "../lib/deck.ts";
import { orderForSession, REQUEUE_AFTER, type ProgressData, type Rating } from "../lib/progress.ts";

interface Props {
  deck: SiteLocation[];
  direction: Direction;
  showCue: boolean;
  size: number; // 0 = all
  progress: ProgressData; // read once to order the session
  onRate: (key: string, r: Rating) => void;
  onExit: () => void;
}

function Codes({ loc }: { loc: SiteLocation }) {
  // Only the codes a location has: no placeholder for a missing one.
  return (
    <div class="codes">
      {loc.faa_id && <div class="code-box"><span class="lbl">FAA ID</span><span class="val">{loc.faa_id}</span></div>}
      {loc.icao_id && <div class="code-box"><span class="lbl">ICAO ID</span><span class="val">{loc.icao_id}</span></div>}
    </div>
  );
}

function NameSide({ loc, showCue }: { loc: SiteLocation; showCue: boolean }) {
  return (
    <>
      <div class="name">{loc.label}</div>
      <div class="muted">{FACILITY_LABEL[loc.facility_type]}</div>
      {showCue && loc.cue && <div class="cue">{loc.cue}</div>}
    </>
  );
}

const RATINGS: { r: Rating; label: string; key: string; cls: string }[] = [
  { r: "missed", label: "Missed", key: "1", cls: "bad" },
  { r: "unsure", label: "Unsure", key: "2", cls: "" },
  { r: "knew", label: "Knew it", key: "3", cls: "good" },
];

export function FlashCards({ deck, direction, showCue, size, progress, onRate, onExit }: Props) {
  const byKey = useMemo(() => new Map(deck.map((l) => [cardKey(l.id, direction), l])), [deck, direction]);
  const [queue, setQueue] = useState<string[]>(() => {
    const ordered = orderForSession([...byKey.keys()], progress);
    return size ? ordered.slice(0, size) : ordered;
  });
  const total = useRef(queue.length);
  const [done, setDone] = useState(0);
  const [flipped, setFlippedState] = useState(false);
  // Ref mirrors state so a quick Space-then-rate sequence is not lost before re-render.
  const flippedRef = useRef(false);
  const setFlipped = (v: boolean | ((f: boolean) => boolean)) => {
    const next = typeof v === "function" ? v(flippedRef.current) : v;
    flippedRef.current = next;
    setFlippedState(next);
  };
  const [tally, setTally] = useState<Record<Rating, number>>({ missed: 0, unsure: 0, knew: 0 });
  const [missedIds, setMissedIds] = useState<Set<string>>(new Set());
  const cardRef = useRef<HTMLButtonElement>(null);

  const key = queue[0];
  const [revealed, setRevealed] = useState(false);
  useEffect(() => setRevealed(false), [key]);
  useEffect(() => { if (flipped) setRevealed(true); }, [flipped]);
  const loc = key ? byKey.get(key) : undefined;

  function answer(r: Rating) {
    if (!key || !flippedRef.current) return;
    onRate(key, r);
    setTally((t) => ({ ...t, [r]: t[r] + 1 }));
    if (r === "missed") setMissedIds((s) => new Set(s).add(key));
    const rest = queue.slice(1);
    const back = REQUEUE_AFTER[r];
    if (back != null) rest.splice(Math.min(back, rest.length), 0, key); // missed cards return sooner
    else setDone((d) => d + 1);
    setQueue(rest);
    setFlipped(false);
    requestAnimationFrame(() => cardRef.current?.focus());
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea")) return;
      // A focused button or link handles Space/Enter itself (the card flips through its own click).
      if ((e.key === " " || e.key === "Enter") && t.closest("button, a")) return;
      if (e.key === " ") { e.preventDefault(); setFlipped((f) => !f); }
      else if (flippedRef.current && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); answer(RATINGS[Number(e.key) - 1].r); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  useEffect(() => { cardRef.current?.focus(); }, []);

  if (!loc) {
    return (
      <div class="fc-wrap">
        <section class="card" aria-live="polite">
          <h2>Session complete</h2>
          <div class="row" style="gap:24px;margin:8px 0 16px">
            <div><div class="summary-num" style="color:var(--good)">{tally.knew}</div><div class="muted">Knew it</div></div>
            <div><div class="summary-num">{tally.unsure}</div><div class="muted">Unsure</div></div>
            <div><div class="summary-num" style="color:var(--bad)">{tally.missed}</div><div class="muted">Missed</div></div>
          </div>
          <p class="muted">Missed cards come back first next time.</p>
          <div class="row">
            <button class="btn primary" onClick={onExit}>New session</button>
          </div>
        </section>
      </div>
    );
  }

  const front = direction === "forward" ? <NameSide loc={loc} showCue={showCue} /> : <Codes loc={loc} />;
  const back = direction === "forward" ? <Codes loc={loc} /> : <NameSide loc={loc} showCue={showCue} />;
  const pct = total.current ? Math.round((done / total.current) * 100) : 0;
  return (
    <div class="fc-wrap">
      <div class="fc-progress">
        <span>{done} of {total.current}</span>
        <div class="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total.current} aria-valuenow={done} aria-label="Session progress"><span style={{ width: `${pct}%` }} /></div>
        <button class="btn" onClick={onExit}>End</button>
      </div>
      <button ref={cardRef} class="flashcard3d" onClick={() => setFlipped((f) => !f)} aria-label={flipped ? "Card answer. Activate to see the question again." : "Card question. Activate to flip."} data-testid="flashcard">
        {/* Keyed per card so a new card starts face up without spinning. The back is only rendered once revealed. */}
        <div key={key} class={`fc-inner${flipped ? " flipped" : ""}`}>
          <div class="flashcard face front" aria-hidden={flipped}>
            <span class="side">{direction === "forward" ? "Name" : "Identifiers"}</span>
            {front}
            <span class="hint">Tap or press <kbd>Space</kbd> to flip</span>
            {missedIds.has(key) && <span class="badge review">Missed earlier</span>}
          </div>
          {revealed && (
            <div class="flashcard face back" aria-hidden={!flipped} aria-live="polite">
              <span class="side">Answer</span>
              {back}
            </div>
          )}
        </div>
      </button>
      {flipped ? (
        <div class="rate" role="group" aria-label="How did you do?">
          {RATINGS.map((x) => (
            <button key={x.r} class={`btn ${x.cls}`} onClick={() => answer(x.r)}>
              <span>{x.label}</span><kbd aria-hidden="true">{x.key}</kbd>
            </button>
          ))}
        </div>
      ) : (
        <button class="btn primary" style="justify-content:center" onClick={() => setFlipped(true)}>Show answer</button>
      )}
    </div>
  );
}
