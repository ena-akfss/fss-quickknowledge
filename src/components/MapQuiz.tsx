import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL } from "../lib/data.ts";
import { quizKey, shuffle } from "../lib/deck.ts";
import { createAlaskaMap, type AlaskaMap } from "../lib/map.ts";
import { continuousLon } from "../lib/rules.ts";
import { distanceNm } from "../lib/geo.ts";
import type { Rating } from "../lib/progress.ts";
import { Icon } from "./Icon.tsx";

export type QuizMode = "find" | "name";

interface Props {
  locations: SiteLocation[];
  mode: QuizMode;
  count: number;
  onRate: (key: string, r: Rating) => void;
  onExit: () => void;
}

/** Three nearest other locations: plausible wrong answers for "Name it". */
export function distractors(target: SiteLocation, pool: SiteLocation[], n = 3): SiteLocation[] {
  return pool
    .filter((l) => l.id !== target.id && l.label !== target.label)
    .map((l) => ({ l, d: distanceNm(target.lat, target.lon, l.lat, l.lon) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => x.l);
}

/** Keep pins clear of the question card that sits over the top of the map. */
function quizPadding() {
  const card = document.querySelector(".quiz-card")?.getBoundingClientRect().height ?? 120;
  return { top: card + 28, bottom: 36, left: 28, right: 64 };
}

export function MapQuiz({ locations, mode, count, onRate, onExit }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const am = useRef<AlaskaMap | null>(null);
  const [ready, setReady] = useState(false);
  const questions = useMemo(() => shuffle(locations).slice(0, count || locations.length), [locations, mode, count]);
  const [i, setI] = useState(0);
  const [result, setResult] = useState<{ ok: boolean; picked?: SiteLocation } | null>(null);
  const [score, setScore] = useState(0);
  const target = questions[i];
  const options = useMemo(() => (target && mode === "name" ? shuffle([target, ...distractors(target, locations)]) : []), [target, mode, locations]);

  // Refs so the map click handler always sees current state.
  const state = useRef({ target, result, mode });
  state.current = { target, result, mode };

  function record(ok: boolean, picked?: SiteLocation) {
    const t = state.current.target;
    if (!t || state.current.result) return;
    onRate(quizKey(t.id, mode), ok ? "knew" : "missed");
    setResult({ ok, picked });
    if (ok) setScore((s) => s + 1);
    am.current?.setRing(t.id, ok ? "good" : "bad");
    if (!ok) am.current?.map.easeTo({ center: [continuousLon(t.lon), t.lat], zoom: Math.max(am.current.map.getZoom(), 7) });
  }

  useEffect(() => {
    if (!el.current) return;
    let cancelled = false;
    createAlaskaMap(el.current, { topo: true, names: true }).then((m) => {
      if (cancelled) { m.destroy(); return; }
      am.current = m;
      m.setPins(locations);
      m.fit(locations, quizPadding());
      m.onPick((id) => {
        if (state.current.mode !== "find" || state.current.result || !id) return;
        const picked = locations.find((l) => l.id === id);
        record(id === state.current.target?.id, picked);
      });
      setReady(true);
    });
    return () => { cancelled = true; am.current?.destroy(); am.current = null; };
  }, []);

  // New question: reset the ring and view.
  useEffect(() => {
    const m = am.current;
    if (!m || !target) return;
    if (mode === "name") {
      m.setRing(target.id, "accent");
      m.map.easeTo({ center: [continuousLon(target.lon), target.lat], zoom: 8, duration: 400 });
    } else {
      m.setRing(null);
      m.fit(locations, quizPadding());
    }
  }, [i, ready]);

  const next = () => { setResult(null); setI((n) => n + 1); };

  if (!target) {
    return (
      <div class="fc-wrap">
        <section class="card" aria-live="polite">
          <h2>Quiz complete</h2>
          <p><span class="summary-num">{score}</span> <span class="muted">of {questions.length} correct</span></p>
          <button class="btn primary" onClick={onExit}>New quiz</button>
        </section>
      </div>
    );
  }

  return (
    <div class="quiz">
      <div ref={el} class="map" role="region" aria-label="Quiz map" />
      <div class="quiz-card" aria-live="polite">
        <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
          <span class="muted" style="font-size:13px">{mode === "find" ? "Find it" : "Name it"} · {i + 1} of {questions.length} · {score} correct</span>
          <button class="icon-btn" onClick={onExit} aria-label="End quiz"><Icon name="x" /></button>
        </div>
        {mode === "find" ? (
          <div class="prompt" data-target={target.id}>Tap {target.label} <span class="muted" style="font-weight:400;font-size:.9rem">({FACILITY_LABEL[target.facility_type]})</span></div>
        ) : (
          <>
            <div class="prompt">Name the circled location</div>
            <div class="options" role="group" aria-label="Answer choices">
              {options.map((o) => (
                <button key={o.id} class={`btn${result && o.id === target.id ? " good" : result?.picked?.id === o.id ? " bad" : ""}`}
                  disabled={!!result} onClick={() => record(o.id === target.id, o)}>
                  {o.label} <span class="muted" style="font-size:13px">· {FACILITY_LABEL[o.facility_type]}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {result && (
          <div class={`feedback ${result.ok ? "good" : "bad"}`} role="status">
            <Icon name={result.ok ? "check" : "x"} />
            <span>
              {result.ok ? "Correct." : mode === "find"
                ? <>Not quite{result.picked ? <>: that was {result.picked.label}</> : ""}. {target.label} is circled.</>
                : <>It was {target.label}.</>}
            </span>
          </div>
        )}
        {result && <button class="btn primary" style="margin-top:8px" onClick={next} autoFocus>Next</button>}
      </div>
    </div>
  );
}
