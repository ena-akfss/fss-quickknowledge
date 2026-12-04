import { useEffect, useState } from "preact/hooks";
import { usePageReady } from "../lib/pageReady.ts";
import { loadData, type SiteMeta } from "../lib/data.ts";
import { chartState } from "../lib/rules.ts";
import { storage } from "../lib/storage.ts";
import { SaveOffline } from "../components/SaveOffline.tsx";
import { InstallApp } from "../components/InstallApp.tsx";
import appIcon from "../assets/app-icon.svg?raw";
import type { SiteLocation } from "../data/types.ts";

/** What each part of the site is for (navigation itself lives in the sidebar and bottom bar). */
const SECTIONS: { name: string; text: string }[] = [
  { name: "Map", text: "Find any study location, see its identifiers and study area, and open its Chart Supplement pages." },
  { name: "Practice", text: "Flash cards and map quizzes, with spaced repetition so missed cards come back sooner." },
  { name: "Terrain", text: "Passes, peaks, ranges, waters and weather place names, in 2D or 3D." },
  { name: "Aircraft", text: "Traced side, top and front views of common Alaska aircraft, with filters by feature." },
  { name: "Reference", text: "Every source used, with the date it was checked, and printable maps and index cards." },
];

export function Home() {
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadData().then(setData, () => setErr(true)); }, []);
  usePageReady(!!data || err);
  const today = new Date().toISOString().slice(0, 10);
  const cs = data?.meta.chart_supplement;
  const state = cs ? chartState(cs, today) : null;

  return (
    <div class="page home">
      <header class="home-hero">
        <span class="home-icon" dangerouslySetInnerHTML={{ __html: appIcon }} />
        <div>
          <h1>Quick Knowledge</h1>
          <p class="home-tag">Alaska locations, terrain and aircraft, in short study sessions.</p>
        </div>
      </header>

      <p class="home-blurb">
        An unofficial study aid for new Alaska Flight Service trainees. Learn where Alaska's airports and weather
        stations are and their FAA and ICAO identifiers, the terrain and weather place names around them, and how to
        recognize common bush aircraft. Everything comes from public sources, such as FAA, USGS and Natural Earth data,
        and each source is listed with the date it was checked.
      </p>

      {state === "expired" && (
        <div class="card" style="border-color:var(--warn-text);margin-bottom:12px" role="alert">
          <strong>Chart Supplement links are out of date.</strong> The {cs!.effective} edition expired on {cs!.expires}. The update is pending review.
        </div>
      )}

      <dl class="home-sections">
        {SECTIONS.map((s) => <div key={s.name}><dt>{s.name}</dt><dd>{s.text}</dd></div>)}
      </dl>

      <section class="card home-save">
        <h2>Install the app</h2>
        <InstallApp />
      </section>

      <section class="card home-save">
        <h2>Faster loading</h2>
        <SaveOffline />
      </section>

      {data && (
        <p class="muted small home-dates">
          {data.locations.length} locations · FAA NASR cycle <span class="nowrap">{data.meta.nasr.cycle}</span> · Chart Supplement <span class="nowrap">{cs!.effective}</span> to <span class="nowrap">{cs!.expires}</span>
        </p>
      )}
      {err && <p class="muted small">Data not built yet.</p>}
      {!storage.available() && <p class="muted small">Browser storage is unavailable, so practice progress will not be saved on this device.</p>}
    </div>
  );
}
