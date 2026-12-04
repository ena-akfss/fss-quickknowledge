import type { SiteLocation } from "../data/types.ts";
import { assetUrl, FACILITY_LABEL, type SiteMeta } from "../lib/data.ts";
import { chartState } from "../lib/rules.ts";
import { ReportProblem } from "./ReportProblem.tsx";
import { Icon } from "./Icon.tsx";
import { StatusBadge } from "./StatusBadge.tsx";
import { AreaName } from "./AreaName.tsx";
import { ChartModal } from "./ChartModal.tsx";
import { SectionalModal } from "./SectionalModal.tsx";
import { useState } from "preact/hooks";

/** Detail panel: name, codes, area and cue first, then the Chart Supplement link. */
export function LocationPanel({ loc, meta, onClose, phase = "in" }: { loc: SiteLocation; meta: SiteMeta; onClose: () => void; phase?: "in" | "out" }) {
  const today = new Date().toISOString().slice(0, 10);
  const [chartOpen, setChartOpen] = useState(false);
  const [secOpen, setSecOpen] = useState(false);
  const sectional = meta.map_layers?.sectional ?? null;
  const state = loc.chart ? chartState(meta.chart_supplement, today) : null;
  return (
    <aside class={`panel ${phase}`} aria-labelledby="panel-title" onKeyDown={(e) => e.key === "Escape" && onClose()}>
          <button class="sheet-close" onClick={onClose} aria-label="Close details"><Icon name="x" /></button>
          <div class="sheet-body">
      <div class="sheet-handle" aria-hidden="true" />
      <div class="panel-head">
        <div>
          <h2 id="panel-title">{loc.label}</h2>
          <div class="muted">{FACILITY_LABEL[loc.facility_type]}</div>
        </div>
        <button class="icon-btn head-close" onClick={onClose} aria-label="Close details"><Icon name="x" /></button>
      </div>
      {(loc.status !== "approved" || loc.tier === "secondary") && (
        <p class="row" style="margin-top:8px;gap:6px"><StatusBadge status={loc.status} />{loc.tier === "secondary" && <span class="badge neutral">Supplementary</span>}</p>
      )}
      {(loc.faa_id || loc.icao_id) && (
        <div class="codes">
          {loc.faa_id && <div class="code-box"><span class="lbl">FAA ID</span><span class="val">{loc.faa_id}</span></div>}
          {loc.icao_id && <div class="code-box"><span class="lbl">ICAO ID</span><span class="val">{loc.icao_id}</span></div>}
        </div>
      )}
      <dl class="kv">
        <dt>Study area</dt>
        <dd>{loc.study_area ? <AreaName code={loc.study_area} meta={meta} /> : <span class="muted">Not assigned yet</span>}</dd>
        {loc.cue && <><dt>Approximate location</dt><dd>{loc.cue}</dd></>}
      </dl>
      <section>
        <h3 class="sr-only">Charts</h3>
        <div class="panel-charts">
          {loc.chart && (
            <button class="btn" onClick={() => setChartOpen(true)}>
              <Icon name="fileText" /> Chart Supplement page{loc.chart.pages > 1 ? `s (${loc.chart.pages})` : ""}
            </button>
          )}
          {sectional && (
            <button class="btn" onClick={() => setSecOpen(true)}>
              <Icon name="map" /> Sectional{sectional.status !== "approved" && <span class="badge draft">Draft</span>}
            </button>
          )}
        </div>
        {secOpen && sectional && <SectionalModal layer={sectional} lat={loc.lat} lon={loc.lon} title={loc.label} onClose={() => setSecOpen(false)} />}
        {loc.chart ? (
          <>
            {chartOpen && (
              <ChartModal url={assetUrl(loc.chart.path)} title={loc.label} subtitle={`Chart Supplement Alaska, effective ${meta.chart_supplement.effective}`} onClose={() => setChartOpen(false)} />
            )}
            <p class="muted" style="margin-top:6px;font-size:13px">
              Edition effective {meta.chart_supplement.effective}, expires {meta.chart_supplement.expires}.
              {state === "expired" && <strong> This edition has expired; the update is pending.</strong>}
              {state === "expiring" && " A new edition is due soon."}
            </p>
          </>
        ) : (
          <p class="muted">No Chart Supplement entry for this location.</p>
        )}
      </section>
      <section>
        <h3 style="font-size:13px;margin:0" class="muted">Sources</h3>
        <ul class="sources">
          {loc.sources.map((s) => <li key={s.title}><a href={s.url} target="_blank" rel="noopener">{s.title}</a>, checked {s.checked_on}</li>)}
        </ul>
        {loc.name.toUpperCase() !== loc.faa_name && <p class="muted" style="font-size:13px;margin-top:6px">FAA name: {loc.faa_name}</p>}
      </section>
      <ReportProblem subject={{ kind: "location", id: loc.id, name: loc.label }} dataDate={`NASR ${meta.nasr.cycle}`} />
      </div>
    </aside>
  );
}
