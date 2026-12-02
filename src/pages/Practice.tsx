import { useEffect, useMemo, useState } from "preact/hooks";
import { usePageReady, signalPageReady } from "../lib/pageReady.ts";
import type { SiteLocation } from "../data/types.ts";
import { loadData, type SiteMeta } from "../lib/data.ts";
import { cardKey, deckLocations, locationsInAreas, type Direction } from "../lib/deck.ts";
import { exportProgress, importProgress, loadProgress, mastery, rate, saveProgress, type ProgressData, type Rating } from "../lib/progress.ts";
import { storage } from "../lib/storage.ts";
import { FlashCards } from "../components/FlashCards.tsx";
import { MapQuiz, type QuizMode } from "../components/MapQuiz.tsx";
import { PrintSheets } from "../print/PrintSheets.tsx";
import { IndexCards } from "../print/IndexCards.tsx";
import { Icon } from "../components/Icon.tsx";
import { AreaName, byAreaName } from "../components/AreaName.tsx";
import { DualList } from "../components/DualList.tsx";
import { CustomSet } from "../components/CustomSet.tsx";

type Tab = "cards" | "map" | "print";
const TABS: { id: Tab; label: string; icon: "cards" | "target" | "printer" }[] = [
  { id: "cards", label: "Flash cards", icon: "cards" },
  { id: "map", label: "Map quiz", icon: "target" },
  { id: "print", label: "Printable maps", icon: "printer" },
];

export interface PracticeSettings { areas: string[]; direction: Direction; showCue: boolean; size: number; quiz: QuizMode; quizCount: number; secondary: boolean; source: "areas" | "custom"; custom: string[] }
const DEFAULTS: PracticeSettings = { areas: ["AB"], direction: "forward", showCue: false, size: 10, quiz: "find", quizCount: 10, secondary: false, source: "areas", custom: [] };

export function loadSettings(): PracticeSettings {
  try { return { ...DEFAULTS, ...JSON.parse(storage.get("practice") ?? "{}") }; } catch { return DEFAULTS; }
}

function tabFromHash(): Tab {
  const q = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const t = q.get("tab");
  return t === "map" || t === "print" ? t : "cards";
}

export function Practice() {
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [s, setS] = useState<PracticeSettings>(loadSettings);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<ProgressData>(loadProgress);
  const [msg, setMsg] = useState<string | null>(null);
  const [printCards, setPrintCards] = useState(false);

  useEffect(() => { loadData().then(setData); }, []);
  usePageReady(!!data);
  useEffect(() => { const on = () => { setTab(tabFromHash()); setRunning(false); setPrintCards(false); }; addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  useEffect(() => { storage.set("practice", JSON.stringify(s)); }, [s]);
  useEffect(() => { saveProgress(progress); }, [progress]);

  const onRate = (key: string, r: Rating) => setProgress((p) => ({ ...p, cards: { ...p.cards, [key]: rate(p.cards[key], r) } }));

  const areaCodes = useMemo(() => [...new Set((data?.locations ?? []).map((l) => l.study_area).filter(Boolean) as string[])].sort(byAreaName(data?.meta)), [data]);
  // A custom set is used exactly as chosen (supplementary locations included).
  const customLocs = useMemo(() => (data ? s.custom.map((id) => data.locations.find((l) => l.id === id)).filter(Boolean) as SiteLocation[] : []), [data, s.custom]);
  const deck = useMemo(() => (!data ? [] : s.source === "custom" ? customLocs.filter((l) => l.faa_id || l.icao_id) : deckLocations(data.locations, s.areas, s.secondary)), [data, s.areas, s.secondary, s.source, customLocs]);
  const quizLocs = useMemo(() => (!data ? [] : s.source === "custom" ? customLocs : locationsInAreas(data.locations, s.areas, s.secondary)), [data, s.areas, s.secondary, s.source, customLocs]);
  const areaCount = (a: string) => (data ? deckLocations(data.locations, [a], s.secondary).length : 0);
  const hasSecondary = (data?.locations ?? []).some((l) => l.tier === "secondary" && l.study_area && s.areas.includes(l.study_area));
  const cuesAvailable = deck.some((l) => l.cue);
  const m = mastery(deck.map((l) => cardKey(l.id, s.direction)), progress);


  async function onImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const r = importProgress(progress, await file.text());
      setProgress(r.data);
      setMsg(`Imported: ${r.added} new and ${r.updated} updated cards.`);
    } catch (err) { setMsg((err as Error).message); }
  }
  function onExport() {
    const blob = new Blob([exportProgress(progress)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `quick-knowledge-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const areaPicker = (
    <fieldset>
      <legend>Study from</legend>
      <div class="seg" style="margin-bottom:12px">
        <label><input type="radio" name="src" checked={s.source === "areas"} onChange={() => setS({ ...s, source: "areas" })} />Study areas</label>
        <label><input type="radio" name="src" checked={s.source === "custom"} onChange={() => setS({ ...s, source: "custom" })} />Custom set</label>
      </div>
      <div class="swap" key={s.source}>
        {s.source === "areas" ? (
          <DualList all={areaCodes} selected={s.areas} onChange={(areas) => setS({ ...s, areas })}
            render={(a) => <AreaName code={a} meta={data?.meta} />} count={areaCount}
            leftTitle="Available areas" rightTitle="Studying" />
        ) : (
          <CustomSet locations={data?.locations ?? []} set={s.custom} onChange={(custom) => setS({ ...s, custom })} />
        )}
      </div>
    </fieldset>
  );
  const secondarySwitch = s.source === "areas" && (
    <label class="switch">
      <input type="checkbox" checked={s.secondary} disabled={!hasSecondary && !s.secondary} onChange={(e) => setS({ ...s, secondary: e.currentTarget.checked })} />
      <span>Supplementary locations{!hasSecondary && <span class="muted"> (none in these areas)</span>}</span>
    </label>
  );

  let body;
  if (!data) body = <div class="page"><p class="muted">Loading…</p></div>;
  else if (tab === "print") body = <PrintSheets locations={data.locations} meta={data.meta} initialArea={s.areas[0] ?? "AB"} />;
  else if (printCards && tab === "cards") body = <IndexCards deck={deck} showCue={s.showCue} onBack={() => setPrintCards(false)} />;
  else if (running && tab === "cards") body = <FlashCards deck={deck} direction={s.direction} showCue={s.showCue} size={s.size} progress={progress} onRate={onRate} onExit={() => setRunning(false)} />;
  else if (running && tab === "map") body = <MapQuiz locations={quizLocs} mode={s.quiz} count={s.quizCount} onRate={onRate} onExit={() => setRunning(false)} />;
  else body = (
    <div class="page">
      <div class="setup card">
        {areaPicker}
        {secondarySwitch}
        {tab === "cards" ? (
          <>
            <fieldset>
              <legend>Direction</legend>
              <div class="seg">
                <label><input type="radio" name="dir" checked={s.direction === "forward"} onChange={() => setS({ ...s, direction: "forward" })} />Name → codes</label>
                <label><input type="radio" name="dir" checked={s.direction === "reverse"} onChange={() => setS({ ...s, direction: "reverse" })} />Codes → name</label>
              </div>
            </fieldset>
            <fieldset>
              <legend>Cards per session</legend>
              <div class="seg">
                {[10, 20, 0].map((n) => (
                  <label key={n}><input type="radio" name="size" checked={s.size === n} onChange={() => setS({ ...s, size: n })} />{n || "All"}</label>
                ))}
              </div>
            </fieldset>
            <label class="switch">
              <input type="checkbox" checked={s.showCue} disabled={!cuesAvailable} onChange={(e) => setS({ ...s, showCue: e.currentTarget.checked })} />
              <span>Show approximate location{!cuesAvailable && <span class="muted"> (no approved cues for these areas yet)</span>}</span>
            </label>
            <p class="muted" style="margin:0">{deck.length} locations · {m.known} known · {m.seen} practised. Locations with no FAA or ICAO ID are left out of flash cards.</p>
          </>
        ) : (
          <>
            <fieldset>
              <legend>Quiz</legend>
              <div class="seg">
                <label><input type="radio" name="quiz" checked={s.quiz === "find"} onChange={() => setS({ ...s, quiz: "find" })} />Find it</label>
                <label><input type="radio" name="quiz" checked={s.quiz === "name"} onChange={() => setS({ ...s, quiz: "name" })} />Name it</label>
              </div>
            </fieldset>
            <p class="muted" style="margin:0">{s.quiz === "find" ? "Tap the named location on the map." : "Choose the name of the circled location."} {quizLocs.length} locations, 10 questions.</p>
          </>
        )}
        <div class="row">
          <button class="btn primary" disabled={tab === "cards" ? deck.length === 0 : quizLocs.length < 4} onClick={() => setRunning(true)}>Start</button>
          {tab === "cards" && <button class="btn" disabled={deck.length === 0} onClick={() => setPrintCards(true)}><Icon name="cardsPrint" /> Print index cards</button>}
        </div>
      </div>
      <section class="card" style="margin-top:12px">
        <h2>Your progress</h2>
        <p class="muted">Progress is saved in this browser only{storage.available() ? "" : ", and browser storage is unavailable here, so it will be lost when you close the page"}. Export it to keep a copy or move it to another device.</p>
        <div class="row">
          <button class="btn" onClick={onExport}><Icon name="download" /> Export progress</button>
          <label class="btn"><Icon name="upload" /> Import progress<input type="file" accept="application/json,.json" class="sr-only" onChange={onImport} /></label>
        </div>
        {msg && <p role="status" style="margin:8px 0 0">{msg}</p>}
      </section>
    </div>
  );

  return (
    <div class="practice">
      <div class="practice-head">
        <nav class="tabs" aria-label="Practice modes">
          {TABS.map((t) => (
            <a key={t.id} href={`#/practice?tab=${t.id}`} aria-current={tab === t.id ? "page" : undefined}><Icon name={t.icon} /> {t.label}</a>
          ))}
        </nav>
      </div>
      <div class="practice-body" style={running && tab === "map" ? "overflow:hidden" : undefined}>{body}</div>
    </div>
  );
}
