import { STREETS_NO_LABELS } from "../lib/tiles.ts";
import { feedbackEnabled } from "../lib/feedback.ts";
import { ReportProblem } from "../components/ReportProblem.tsx";
import { useEffect, useState } from "preact/hooks";
import { usePageReady, signalPageReady } from "../lib/pageReady.ts";
import { loadData, type SiteMeta } from "../lib/data.ts";
import { TERRAIN_ATTRIBUTION } from "../print/relief.ts";

export function Reference() {
  const [meta, setMeta] = useState<SiteMeta | null>(null);
  useEffect(() => { loadData().then((d) => setMeta(d.meta), () => signalPageReady()); }, []);
  usePageReady(!!meta);
  return (
    <div class="page">
      <h1>Reference</h1>
      <p class="muted">Airspace, routes, weather patterns and lookup exercises arrive in phase 6. Sources and data dates are below.</p>
      {feedbackEnabled() && (
        <section class="card" style="margin-bottom:16px">
          <h2>Spotted a mistake?</h2>
          <p class="muted small" style="margin:0 0 4px">Typos, wrong identifiers or misplaced locations: send a short report, no account needed. You can also report from any location, terrain feature or aircraft. Reports go to the site owner by email through Formspree; your email address is optional and only used to reply.</p>
          <ReportProblem subject={{ kind: "general", name: "General" }} label="Report a problem" />
        </section>
      )}
      <section class="card">
        <h2>Sources and data dates</h2>
        {meta ? (
          <ul style="margin:0;padding-left:18px">
            <li><a href={meta.nasr.source_url} target="_blank" rel="noopener">FAA NASR 28-day subscription</a>, cycle {meta.nasr.cycle}, checked {meta.nasr.checked_on}. Identifiers, names, facility types and coordinates.</li>
            <li><a href={meta.chart_supplement.source_url} target="_blank" rel="noopener">FAA Chart Supplement Alaska</a>, effective {meta.chart_supplement.effective} to {meta.chart_supplement.expires}, checked {meta.chart_supplement.checked_on}. Location pages are republished unmodified.</li>
            {meta.study_areas_source && <li>Study area names: <a href={meta.study_areas_source.url} target="_blank" rel="noopener">{meta.study_areas_source.title}</a> area names, used as study groupings (not official forecast zone boundaries), checked {meta.study_areas_source.checked_on}.</li>}
            <li>Basemap, water body, lake, mountain range and peak names: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> 1:10m (public domain).</li>
            <li>Study area outlines on the map: traced from the Alaska Aviation Weather Unit's AIRMET zone map. They are approximate; use official products for boundaries.</li>
            <li>Streets base map: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> (data ODbL){STREETS_NO_LABELS ? <>, label-free tiles by <a href="https://carto.com/attributions" target="_blank" rel="noopener">© CARTO</a></> : ", map tiles CC BY-SA 2.0"}.</li>
            {meta.map_layers?.sectional && <li>Sectional base map: <a href={meta.map_layers.sectional.page} target="_blank" rel="noopener">{meta.map_layers.sectional.title}</a>, FAA Aeronautical Information Services, shown unmodified{meta.map_layers.sectional.checked_on ? `, checked ${meta.map_layers.sectional.checked_on}` : " (not yet checked)"}. Not for navigation.</li>}
            <li>Aircraft photo links: <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a> search results (each photo has its own license on Commons).</li>
            <li>Icons: <a href="https://fontawesome.com/" target="_blank" rel="noopener">Font Awesome Free</a> by Fonticons, Inc. (icons CC BY 4.0).</li>
            <li>Shaded relief on printable maps: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS Terrain Tiles</a>. {TERRAIN_ATTRIBUTION.replace(/^Elevation: AWS Terrain Tiles\. /, "")}</li>
          </ul>
        ) : <p class="muted">Data not built yet.</p>}
        <p class="muted" style="margin:12px 0 0;font-size:13px">Radio frequencies are not study items. Look them up in the current Chart Supplement.</p>
      </section>
    </div>
  );
}
