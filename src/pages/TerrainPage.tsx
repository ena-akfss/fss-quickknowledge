import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { signalPageReady } from "../lib/pageReady.ts";
import { createAlaskaMap, type AlaskaMap } from "../lib/map.ts";
import { addTerrainLayers, anchorOf, KIND_LABEL, type TerrainLayers } from "../lib/terrainLayers.ts";
import { terrainDistractors, terrainFacts } from "../lib/terrainFacts.ts";
import type { SiteLocation, SiteTerrain, TerrainKind } from "../data/types.ts";
import { assetUrl, loadData, type SiteMeta } from "../lib/data.ts";
import { storage } from "../lib/storage.ts";
import { useLast, usePresence } from "../lib/presence.ts";
import { loadProgress, rate, saveProgress, type Rating } from "../lib/progress.ts";
import { shuffle } from "../lib/deck.ts";
import { Icon } from "../components/Icon.tsx";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { AreaName, byAreaName } from "../components/AreaName.tsx";

type Mode = "explore" | "find" | "name";
type Airways = { status: string; source: { title: string; url: string; checked_on: string } | null; airways: { id: string; parts: [number, number][][] }[] };

/** Layer switches, in the order the brief lists them. Water covers bays, sounds and lakes. */
const LAYERS: { key: TerrainKind | "lake"; label: string }[] = [
  { key: "range", label: "Mountain ranges" },
  { key: "peak", label: "Peaks and volcanoes" },
  { key: "pass", label: "Passes" },
  { key: "river", label: "Rivers" },
  { key: "water", label: "Bays, sounds and lakes" },
  { key: "place", label: "Weather place names (AAWU)" },
];
const kindsOf = (layers: Set<string>): Set<TerrainKind> => {
  const k = new Set<TerrainKind>(layers as Set<TerrainKind>);
  if (layers.has("water")) k.add("lake");
  return k;
};

/** Preset views. 3D adds tilt and a slight rotation. */
const PRESETS = {
  alaska: { label: "All Alaska" },
  "alaska-range": { label: "Alaska Range", center: [-150.6, 63.0] as [number, number], zoom: 6.6, pitch: 62, bearing: -15 },
  "cook-inlet": { label: "Cook Inlet", center: [-151.3, 60.7] as [number, number], zoom: 6.6, pitch: 55, bearing: 15 },
};
type PresetKey = keyof typeof PRESETS;

const QUIZ_LENGTH = 10;

export function TerrainPage() {
  const el = useRef<HTMLDivElement>(null);
  const amRef = useRef<AlaskaMap | null>(null);
  const tlRef = useRef<TerrainLayers | null>(null);
  const [ready, setReady] = useState(0);
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta; terrain: SiteTerrain[]; airways: Airways } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<Mode>("explore");
  const [selected, setSelected] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(() => storage.get("terrain.options") === "open" && window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => storage.set("terrain.options", showOptions ? "open" : "closed"), [showOptions]);
  const [layers, setLayers] = useState<Set<string>>(() => {
    try { const v = storage.get("terrain.layers"); if (v) return new Set(JSON.parse(v) as string[]); } catch { /* default */ }
    return new Set(LAYERS.map((l) => l.key));
  });
  useEffect(() => storage.set("terrain.layers", JSON.stringify([...layers])), [layers]);
  const [showLocs, setShowLocs] = useState(() => storage.get("terrain.locs") === "1");
  useEffect(() => storage.set("terrain.locs", showLocs ? "1" : "0"), [showLocs]);
  const [topo, setTopo] = useState(() => storage.get("terrain.topo") !== "0");
  useEffect(() => storage.set("terrain.topo", topo ? "1" : "0"), [topo]);
  const [names, setNames] = useState(() => storage.get("terrain.names") !== "0");
  useEffect(() => storage.set("terrain.names", names ? "1" : "0"), [names]);
  const [airwaysOn, setAirwaysOn] = useState(() => storage.get("terrain.airways") === "1");
  useEffect(() => storage.set("terrain.airways", airwaysOn ? "1" : "0"), [airwaysOn]);
  const [area, setArea] = useState<string>(() => storage.get("terrain.area") ?? "");
  useEffect(() => storage.set("terrain.area", area), [area]);

  // 3D: loaded only on request.
  const [is3d, setIs3d] = useState(false);
  const [exaggeration, setExaggeration] = useState(1.5);
  const [pitch, setPitch] = useState(0);
  const [bearing, setBearing] = useState(0);

  useEffect(() => {
    const get = (f: string) => fetch(assetUrl(`data/${f}`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${f}: HTTP ${r.status}`))));
    Promise.all([loadData(), get("terrain.json"), get("airways.json")])
      .then(([d, terrain, airways]) => setData({ ...d, terrain, airways }), (e) => { setError(String(e)); signalPageReady(); });
  }, []);

  const kinds = useMemo(() => kindsOf(layers), [layers]);
  const inArea = (f: { study_area: string | null }) => !area || f.study_area === area;
  const visible = useMemo(() => (data?.terrain ?? []).filter((f) => kinds.has(f.kind) && inArea(f)), [data, kinds, area]);
  const primaryLocs = useMemo(() => (data?.locations ?? []).filter((l) => l.tier !== "secondary"), [data]);
  const areaCodes = useMemo(() => [...new Set((data?.terrain ?? []).map((f) => f.study_area).filter(Boolean) as string[])].sort(byAreaName(data?.meta)), [data]);

  // ---- Quiz state ----
  const [quiz, setQuiz] = useState<{ questions: SiteTerrain[]; i: number; score: number; result: { ok: boolean; picked?: SiteTerrain } | null } | null>(null);
  const target = quiz?.questions[quiz.i] ?? null;
  const options = useMemo(() => (target && mode === "name" ? shuffle([target, ...terrainDistractors(target, visible)]) : []), [target, mode]);
  const state = useRef({ mode, quiz, target, visible });
  state.current = { mode, quiz, target, visible };

  const startQuiz = (m: Mode) => {
    setSelected(null);
    if (m === "explore") { setQuiz(null); return; }
    const pool = state.current.visible;
    setQuiz({ questions: shuffle(pool).slice(0, QUIZ_LENGTH), i: 0, score: 0, result: null });
  };
  const record = (ok: boolean, picked?: SiteTerrain) => {
    const { quiz: q, target: t, mode: md } = state.current;
    if (!q || !t || q.result) return;
    const p = loadProgress();
    const r: Rating = ok ? "knew" : "missed";
    saveProgress({ ...p, cards: { ...p.cards, [`terrain:${t.id}|${md}`]: rate(p.cards[`terrain:${t.id}|${md}`], r) } });
    setQuiz({ ...q, result: { ok, picked }, score: q.score + (ok ? 1 : 0) });
    tlRef.current?.setSelected(t.id, ok ? "good" : "bad");
    if (!ok && md === "find") amRef.current?.map.easeTo({ center: anchorOf(t), zoom: Math.max(amRef.current.map.getZoom(), t.kind === "range" ? 5.5 : 7) });
  };
  const next = () => quiz && setQuiz({ ...quiz, i: quiz.i + 1, result: null });

  // ---- Map ----
  useEffect(() => {
    if (!data || !el.current || amRef.current) return;
    let cancelled = false;
    createAlaskaMap(el.current, { topo, names: false, attribution: "Natural Earth (public domain) · USGS GNIS · FAA NASR · NWS AAWU" }).then(async (am) => {
      if (cancelled) { am.destroy(); return; }
      amRef.current = am;
      const tl = await addTerrainLayers(am);
      tlRef.current = tl;
      tl.onPick((id) => {
        const { mode: md, quiz: q, target: t, visible: vis } = state.current;
        if (md === "explore") { setSelected(id); return; }
        if (md === "find" && q && !q.result && id) record(id === t?.id, vis.find((f) => f.id === id));
      });
      am.map.on("rotate", () => setBearing(Math.round(am.map.getBearing())));
      am.map.on("pitch", () => setPitch(Math.round(am.map.getPitch())));
      setReady((n) => n + 1);
      am.map.once("idle", () => signalPageReady());
    });
    return () => { cancelled = true; };
  }, [data]);
  useEffect(() => () => { tlRef.current?.destroy(); amRef.current?.destroy(); amRef.current = null; tlRef.current = null; }, []);

  useEffect(() => { if (ready) tlRef.current?.setFeatures(visible); }, [visible, ready]);
  useEffect(() => { if (ready) amRef.current?.setPins(showLocs ? primaryLocs.filter(inArea) : []); }, [showLocs, primaryLocs, area, ready]);
  useEffect(() => { if (ready) amRef.current?.setTopo(topo); }, [topo, ready]);
  // Background names (Natural Earth) skip anything the terrain layers already label.
  useEffect(() => { if (ready) amRef.current?.setNames(names, new Set((data?.terrain ?? []).map((f) => f.name.toLowerCase()))); }, [names, ready]);
  useEffect(() => { if (ready && data) tlRef.current?.setAirways(data.airways.airways, airwaysOn); }, [airwaysOn, ready]);
  useEffect(() => { if (ready) tlRef.current?.setLabels(mode === "explore"); }, [mode, ready]);
  useEffect(() => { if (ready && mode === "explore") tlRef.current?.setSelected(selected); }, [selected, ready]);
  useEffect(() => { requestAnimationFrame(() => amRef.current?.map.resize()); }, [selected, showOptions]);

  // New question.
  useEffect(() => {
    const am = amRef.current, tl = tlRef.current;
    if (!am || !tl || !quiz) return;
    if (!target) { tl.setSelected(null); return; }
    if (mode === "name") {
      tl.setSelected(target.id, "accent");
      am.map.easeTo({ center: anchorOf(target), zoom: target.kind === "range" ? 5.2 : target.line ? 5.8 : 7, duration: 400 });
    } else tl.setSelected(null);
  }, [quiz?.i, quiz?.questions, ready]);

  // 3D on and off, and the exaggeration.
  useEffect(() => { if (ready) void tlRef.current?.set3d(is3d, exaggeration); }, [is3d, ready]);
  useEffect(() => { if (ready && is3d) amRef.current?.map.setTerrain({ source: "dem3d", exaggeration }); }, [exaggeration]);

  const goPreset = (k: PresetKey) => {
    const map = amRef.current?.map;
    if (!map) return;
    const p = PRESETS[k];
    if (!("center" in p)) {
      const cam = map.cameraForBounds([[-189, 50.5], [-129, 71.8]], { padding: 24 });
      map.flyTo({ center: cam?.center ?? [-155, 62], zoom: cam?.zoom ?? 3, pitch: 0, bearing: 0 });
    } else map.flyTo({ center: p.center, zoom: p.zoom, pitch: is3d ? p.pitch : 0, bearing: is3d ? p.bearing : 0 });
  };

  const narrowNow = () => window.matchMedia("(max-width: 1023px)").matches;
  const feature = mode === "explore" ? data?.terrain.find((f) => f.id === selected) ?? null : null;
  const optsP = usePresence(showOptions);
  const detP = usePresence(!!feature);
  const shown = useLast(feature);
  const toggle = (k: string) => { const n = new Set(layers); n.has(k) ? n.delete(k) : n.add(k); setLayers(n); };

  if (error) return <div class="page"><h1>Terrain</h1><p>Could not load terrain data ({error}). Run <code>npm run data:build</code>.</p></div>;
  const empty = data && data.terrain.length === 0;

  return (
    <div class={`map-layout terrain${feature ? " has-panel" : ""}${showOptions ? " has-options" : ""}`}>
      <div class="map-wrap">
        <div ref={el} class="map" role="region" aria-label="Terrain map of Alaska" />
        <div class="map-tools">
          <div class="seg mode-seg" role="radiogroup" aria-label="Mode">
            {(["explore", "find", "name"] as Mode[]).map((m) => (
              <label key={m}><input type="radio" name="tmode" checked={mode === m} onChange={() => { setMode(m); startQuiz(m); }} />{m === "explore" ? "Explore" : m === "find" ? "Find it" : "Name it"}</label>
            ))}
          </div>
          <button class="btn map-options-btn" aria-expanded={showOptions} aria-controls="terrain-options" onClick={() => { if (!showOptions && narrowNow()) setSelected(null); setShowOptions(!showOptions); }}>
            <Icon name="adjustments" /> Terrain options
          </button>
        </div>
        {empty && mode === "explore" && (
          <div class="quiz-card" role="status">
            <div class="prompt">No terrain features yet</div>
            <p class="muted small">Terrain features appear here once they're reviewed and approved.</p>
          </div>
        )}
        {quiz && (
          <div class="quiz-card" aria-live="polite">
            {quiz.questions.length === 0 ? (
              <>
                <div class="prompt">Nothing to quiz on</div>
                <p class="muted small">Turn on at least one layer, or pick another study area. Terrain features appear once they're approved.</p>
                <button class="btn" onClick={() => { setMode("explore"); startQuiz("explore"); }}>Back to Explore</button>
              </>
            ) : !target ? (
              <>
                <div class="prompt">Quiz complete</div>
                <p><span class="summary-num">{quiz.score}</span> <span class="muted">of {quiz.questions.length} correct</span></p>
                <button class="btn primary" onClick={() => startQuiz(mode)}>New quiz</button>
              </>
            ) : (
              <>
                <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
                  <span class="muted" style="font-size:13px">{mode === "find" ? "Find it" : "Name it"} · {quiz.i + 1} of {quiz.questions.length} · {quiz.score} correct</span>
                  <button class="icon-btn" onClick={() => { setMode("explore"); startQuiz("explore"); }} aria-label="End quiz"><Icon name="x" /></button>
                </div>
                {mode === "find" ? (
                  <div class="prompt" data-target={target.id}>Tap {target.name} <span class="muted" style="font-weight:400;font-size:.9rem">({KIND_LABEL[target.kind].toLowerCase()})</span></div>
                ) : (
                  <>
                    <div class="prompt">Name the highlighted {KIND_LABEL[target.kind].toLowerCase()}</div>
                    <div class="options" role="group" aria-label="Answer choices">
                      {options.map((o) => (
                        <button key={o.id} class={`btn${quiz.result && o.id === target.id ? " good" : quiz.result?.picked?.id === o.id ? " bad" : ""}`}
                          disabled={!!quiz.result} onClick={() => record(o.id === target.id, o)}>{o.name}</button>
                      ))}
                    </div>
                  </>
                )}
                {quiz.result && (
                  <div class={`feedback ${quiz.result.ok ? "good" : "bad"}`} role="status">
                    <Icon name={quiz.result.ok ? "check" : "x"} />
                    <span>{quiz.result.ok ? "Correct." : mode === "find"
                      ? <>Not quite{quiz.result.picked ? <>: that was {quiz.result.picked.name}</> : ""}. {target.name} is highlighted.</>
                      : <>It was {target.name}.</>}</span>
                  </div>
                )}
                {quiz.result && <button class="btn primary" style="margin-top:8px" onClick={next} autoFocus>Next</button>}
              </>
            )}
          </div>
        )}
      </div>
      {optsP.mounted && (
        <aside id="terrain-options" class={`map-options ${optsP.phase}`} aria-label="Terrain options">
          <div class="sheet-handle" aria-hidden="true" />
          <div class="panel-head">
            <h2>Terrain options</h2>
            <button class="icon-btn" onClick={() => setShowOptions(false)} aria-label="Close terrain options"><Icon name="x" /></button>
          </div>
          <section>
            <h3>Layers</h3>
            {LAYERS.map((l) => (
              <label class="switch" key={l.key}><input type="checkbox" checked={layers.has(l.key)} onChange={() => toggle(l.key)} />{l.label}</label>
            ))}
            <label class="switch"><input type="checkbox" checked={showLocs} onChange={(e) => setShowLocs(e.currentTarget.checked)} />Study locations</label>
            {data && data.airways.airways.length > 0 && (
              <label class="switch"><input type="checkbox" checked={airwaysOn} onChange={(e) => setAirwaysOn(e.currentTarget.checked)} />Airways (low altitude){data.airways.status !== "approved" && <span class="badge draft" style="margin-left:6px">Draft</span>}</label>
            )}
            <label class="switch"><input type="checkbox" checked={topo} onChange={(e) => setTopo(e.currentTarget.checked)} />Topographic shading</label>
            <label class="switch"><input type="checkbox" checked={names} onChange={(e) => setNames(e.currentTarget.checked)} />Other water and mountain names</label>
            <p class="muted small">Quizzes use the layers that are on.</p>
          </section>
          <section>
            <h3>Study area</h3>
            <label class="sr-only" for="terrain-area">Study area</label>
            <select id="terrain-area" class="field" value={area} onChange={(e) => setArea(e.currentTarget.value)}>
              <option value="">All areas</option>
              {areaCodes.map((c) => <option key={c} value={c}>{data?.meta.study_areas.find((a) => a.code === c)?.name ?? c} ({c})</option>)}
            </select>
            <p class="muted small">{visible.length} features shown</p>
          </section>
          <section>
            <h3>View</h3>
            <div class="seg" role="radiogroup" aria-label="2D or 3D">
              <label><input type="radio" name="dim" checked={!is3d} onChange={() => setIs3d(false)} /><Icon name="map" /> 2D</label>
              <label><input type="radio" name="dim" checked={is3d} onChange={() => setIs3d(true)} /><Icon name="mountain" /> 3D</label>
            </div>
            {is3d && (
              <div class="ctl-3d">
                <label class="range-row" for="t-pitch">Tilt <output>{pitch}°</output></label>
                <input id="t-pitch" type="range" min={0} max={75} step={1} value={pitch} onInput={(e) => amRef.current?.map.setPitch(Number(e.currentTarget.value))} />
                <label class="range-row" for="t-bearing">Rotate <output>{bearing}°</output></label>
                <input id="t-bearing" type="range" min={-180} max={180} step={1} value={bearing} onInput={(e) => amRef.current?.map.setBearing(Number(e.currentTarget.value))} />
                <label class="range-row" for="t-exag">Vertical exaggeration <output>{exaggeration.toFixed(1)}×</output></label>
                <input id="t-exag" type="range" min={1} max={3} step={0.1} value={exaggeration} onInput={(e) => setExaggeration(Number(e.currentTarget.value))} />
                <button class="btn" onClick={() => amRef.current?.map.easeTo({ bearing: 0, pitch: 0 })}><Icon name="compass" /> Reset north</button>
                <p class="muted small">3D is for study only, not terrain avoidance. Drag with two fingers (or right-click drag) to tilt and rotate.</p>
              </div>
            )}
          </section>
          <section>
            <h3>Preset views</h3>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              {(Object.keys(PRESETS) as PresetKey[]).map((k) => <button key={k} class="btn" onClick={() => goPreset(k)}>{PRESETS[k].label}</button>)}
            </div>
          </section>
        </aside>
      )}
      {detP.mounted && shown && data && (
        <aside class={`panel ${detP.phase}`} aria-labelledby="tpanel-title" onKeyDown={(e) => e.key === "Escape" && setSelected(null)}>
          <div class="sheet-handle" aria-hidden="true" />
          <div class="panel-head">
            <div>
              <h2 id="tpanel-title">{shown.name}</h2>
              <div class="muted">{KIND_LABEL[shown.kind]}</div>
            </div>
            <button class="icon-btn" onClick={() => setSelected(null)} aria-label="Close details"><Icon name="x" /></button>
          </div>
          {shown.status !== "approved" && <p class="row" style="margin-top:8px"><StatusBadge status={shown.status} /></p>}
          <dl class="kv" style="margin-top:12px">
            <dt>Study area</dt>
            <dd>{shown.study_area ? <><AreaName code={shown.study_area} meta={data.meta} /> <span class="muted small">(approximate)</span></> : <span class="muted">Outside the study areas</span>}</dd>
          </dl>
          <section>
            <h3 style="font-size:13px;margin:0" class="muted">Facts</h3>
            <ul class="facts">
              {terrainFacts(shown, primaryLocs).map((f) => <li key={f.kind}>{f.text}</li>)}
            </ul>
          </section>
          <section>
            <h3 style="font-size:13px;margin:0" class="muted">Sources</h3>
            <ul class="sources">
              {shown.sources.map((s) => <li key={s.title}><a href={s.url} target="_blank" rel="noopener">{s.title}</a>, checked {s.checked_on}</li>)}
            </ul>
          </section>
        </aside>
      )}
    </div>
  );
}
