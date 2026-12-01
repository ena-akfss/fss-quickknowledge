import { useEffect, useState } from "preact/hooks";
import { loadData, type SiteMeta } from "../lib/data.ts";
import { chartState } from "../lib/rules.ts";
import { storage } from "../lib/storage.ts";
import { href } from "../lib/router.ts";
import { Icon } from "../components/Icon.tsx";
import type { SiteLocation } from "../data/types.ts";

export function Home() {
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadData().then(setData, () => setErr(true)); }, []);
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
          <p class="muted">Practice and progress tracking start in phase 2.</p>
          <a class="btn primary" href={href("map")}><Icon name="map2" /> Explore the map</a>
          {!storage.available() && <p class="muted" style="margin:12px 0 0;font-size:13px">Browser storage is unavailable, so progress will not be saved on this device.</p>}
        </section>
        <section class="card">
          <h2>Suggested order</h2>
          <ol class="area-list">
            {order.map((code, i) => {
              const a = data?.meta.study_areas.find((x) => x.code === code);
              return <li key={code}><span class="muted">{i + 1}.</span><span><span class="mono">{code}</span>{a?.name ? ` ${a.name}` : ""}</span></li>;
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
