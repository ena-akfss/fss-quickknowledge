import { useEffect, useState } from "preact/hooks";
import { usePageReady, signalPageReady } from "../lib/pageReady.ts";
import { loadData, type SiteMeta } from "../lib/data.ts";
import { chartState } from "../lib/rules.ts";
import { storage } from "../lib/storage.ts";
import { href } from "../lib/router.ts";
import { Icon } from "../components/Icon.tsx";
import { AreaName } from "../components/AreaName.tsx";
import type { SiteLocation } from "../data/types.ts";
import { cardKey, deckLocations } from "../lib/deck.ts";
import { loadProgress, mastery } from "../lib/progress.ts";
import { loadSettings } from "./Practice.tsx";

export function Home() {
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadData().then(setData, () => setErr(true)); }, []);
  usePageReady(!!data || err);
  const today = new Date().toISOString().slice(0, 10);
  const cs = data?.meta.chart_supplement;
  const state = cs ? chartState(cs, today) : null;
  const order = data?.meta.suggested_order ?? ["AB"];

  return (
    <div class="page">
      <h1>Quick Knowledge</h1>
      <p class="muted">Study Alaska locations, terrain and common bush aircraft in short practice sessions.</p>

      {state === "expired" && (
        <div class="card" style="border-color:var(--warn-text);margin-bottom:12px" role="alert">
          <strong>Chart Supplement links are out of date.</strong> The {cs!.effective} edition expired on {cs!.expires}. The update is pending review.
        </div>
      )}

      <div class="grid">
        <section class="card">
          <h2>Continue</h2>
          {data && (() => {
            const settings = loadSettings();
            const progress = loadProgress();
            const keys = deckLocations(data.locations, settings.areas, settings.secondary).flatMap((l) => [cardKey(l.id, "forward"), cardKey(l.id, "reverse")]);
            const m = mastery(keys, progress);
            const areaCodes = [...new Set(data.locations.map((l) => l.study_area).filter(Boolean) as string[])].sort();
            const practised = areaCodes.map((a) => ({ a, m: mastery(deckLocations(data.locations, [a], settings.secondary).flatMap((l) => [cardKey(l.id, "forward"), cardKey(l.id, "reverse")]), progress) })).filter((x) => x.m.seen > 0);
            return (
              <>
                <p class="muted">{m.seen ? `${settings.areas.join(", ")}: ${m.known} of ${m.total} cards known.` : "Start with a short flash card session."}</p>
                <div class="row" style="margin-bottom:12px">
                  <a class="btn primary" href="#/practice"><Icon name="cards" /> {m.seen ? "Resume practice" : "Start practice"}</a>
                  <a class="btn" href={href("map")}><Icon name="map2" /> Map</a>
                </div>
                {practised.length > 0 && (
                  <ul class="area-list" aria-label="Progress by study area">
                    {practised.map(({ a, m }) => (
                      <li key={a} style="display:grid;grid-template-columns:minmax(0,1.4fr) 1fr auto;gap:8px;align-items:center">
                        <AreaName code={a} meta={data.meta} />
                        <span class="bar" role="progressbar" aria-label={`${a} cards known`} aria-valuemin={0} aria-valuemax={m.total} aria-valuenow={m.known}><span style={{ width: `${Math.round((m.known / m.total) * 100)}%` }} /></span>
                        <span class="muted" style="font-size:13px">{m.known}/{m.total}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            );
          })()}
          {!storage.available() && <p class="muted" style="margin:12px 0 0;font-size:13px">Browser storage is unavailable, so progress will not be saved on this device.</p>}
        </section>
        <section class="card">
          <h2>Suggested order</h2>
          <ol class="area-list">
            {order.map((code, i) => {
              const a = data?.meta.study_areas.find((x) => x.code === code);
              void a;
              return <li key={code}><span class="muted">{i + 1}.</span><AreaName code={code} meta={data?.meta} /></li>;
            })}
          </ol>
          <p class="muted" style="margin:8px 0 0;font-size:13px">You can study any area in any order.</p>
        </section>
        <section class="card">
          <h2>Data dates</h2>
          {err && <p class="muted">Data not built yet.</p>}
          {data && (
            <dl class="kv">
              <dt>Locations</dt><dd>{data.locations.length}</dd>
              <dt>FAA NASR</dt><dd>Cycle <span class="nowrap">{data.meta.nasr.cycle}</span></dd>
              <dt>Chart Supplement</dt><dd><span class="nowrap">{cs!.effective}</span> to <span class="nowrap">{cs!.expires}</span></dd>
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
