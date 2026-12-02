import { useEffect, useMemo, useState } from "preact/hooks";
import { signalPageReady } from "../lib/pageReady.ts";
import { assetUrl } from "../lib/data.ts";
import type { AircraftTags, SiteAircraft, TagKey } from "../data/types.ts";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { Icon } from "../components/Icon.tsx";

/** Plain-language labels for tag values, in the brief's feature-tag groups. */
export function tagLabels(t: Partial<AircraftTags>): { key: TagKey; label: string }[] {
  const out: { key: TagKey; label: string }[] = [];
  if (t.category === "helicopter") out.push({ key: "category", label: "Helicopter" });
  if (t.wing) out.push({ key: "wing", label: `${t.wing[0].toUpperCase()}${t.wing.slice(1)} wing` });
  if (t.strut_braced != null) out.push({ key: "strut_braced", label: t.strut_braced ? "Strut-braced wing" : "No wing struts" });
  if (t.engines != null) out.push({ key: "engines", label: t.engines === 1 ? "Single engine" : t.engines === 2 ? "Twin engine" : `${t.engines} engines` });
  if (t.engine_type) out.push({ key: "engine_type", label: t.engine_type === "turboprop" ? "Turboprop" : t.engine_type === "jet" ? "Jet" : t.engine_type === "turboshaft" ? "Turboshaft" : "Piston" });
  if (t.gear) out.push({ key: "gear", label: t.gear === "tailwheel" ? "Tailwheel (tail dragger)" : t.gear === "tricycle" ? "Tricycle gear" : "Skids" });
  if (t.retractable != null) out.push({ key: "retractable", label: t.retractable ? "Retractable gear" : "Fixed gear" });
  if (t.tail) out.push({ key: "tail", label: t.tail === "t-tail" ? "T-tail" : t.tail === "v-tail" ? "V-tail" : t.tail === "twin" ? "Twin tail" : "Conventional tail" });
  return out;
}

const sourceText = (s: string | undefined) =>
  !s ? "source pending" : s.startsWith("drawing:") ? "seen on the drawing" : s === "jo7360" ? "FAA JO 7360.1" : s;

export function AircraftPage() {
  const [list, setList] = useState<SiteAircraft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filters, setFilters] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch(assetUrl("data/aircraft.json"))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: SiteAircraft[]) => { setList(d); signalPageReady(); }, (e) => { setError(String(e)); signalPageReady(); });
  }, []);

  // Every tag label in use, for the "narrow it down" filter.
  const allLabels = useMemo(() => [...new Set((list ?? []).flatMap((a) => tagLabels(a.tags).map((t) => t.label)))].sort(), [list]);
  const shown = useMemo(() => (list ?? []).filter((a) => {
    const labels = new Set(tagLabels(a.tags).map((t) => t.label));
    return [...filters].every((f) => labels.has(f));
  }), [list, filters]);
  const sel = list?.find((a) => a.id === open) ?? null;
  const toggle = (l: string) => { const n = new Set(filters); n.has(l) ? n.delete(l) : n.add(l); setFilters(n); };

  if (error) return <div class="page"><h1>Aircraft</h1><p>Could not load aircraft data ({error}).</p></div>;
  return (
    <div class="page aircraft-page">
      <h1>Aircraft</h1>
      {list && list.length === 0 && (
        <div class="card"><p style="margin:0">Aircraft appear here once their drawings, designators and features are reviewed and approved.</p></div>
      )}
      {allLabels.length > 0 && (
        <section aria-labelledby="narrow-h" class="narrow">
          <h2 id="narrow-h" class="small-h">Narrow it down</h2>
          <fieldset class="chips">
            <legend class="sr-only">Features</legend>
            {allLabels.map((l) => <label class="chip" key={l}><input type="checkbox" checked={filters.has(l)} onChange={() => toggle(l)} />{l}</label>)}
          </fieldset>
          <p class="muted small" role="status">{shown.length} of {list?.length ?? 0} aircraft{filters.size ? " match" : ""}</p>
        </section>
      )}
      <ul class="ac-grid">
        {shown.map((a) => (
          <li key={a.id}>
            <button class={`ac-card${open === a.id ? " open" : ""}`} aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)}>
              <span class="ac-thumb" aria-hidden="true">{a.drawing ? <img src={assetUrl(a.drawing.path)} alt="" loading="lazy" /> : <Icon name="plane" size={28} />}</span>
              <span class="ac-name">{a.name}</span>
              <span class="mono ac-des">{a.designator}{a.designator_status !== "verified" && <span class="unverified" title="Designator not yet checked against FAA JO 7360.1">?</span>}</span>
              {a.status !== "approved" && <StatusBadge status={a.status} />}
            </button>
          </li>
        ))}
      </ul>
      {sel && (
        <section class="card ac-detail" aria-labelledby="ac-detail-h">
          <div class="panel-head">
            <div>
              <h2 id="ac-detail-h">{sel.name}</h2>
              <div class="mono">{sel.designator} <span class="muted small">{sel.designator_status === "verified" ? "FAA JO 7360.1" : "designator not yet verified"}</span></div>
            </div>
            <button class="icon-btn" onClick={() => setOpen(null)} aria-label="Close details"><Icon name="x" /></button>
          </div>
          {sel.drawing ? (
            <figure class="ac-figure">
              {sel.drawing.traced ? <TracedViews key={sel.id} views={sel.drawing.views} name={sel.name} /> : <img src={assetUrl(sel.drawing.path)} alt={`Three-view drawing: ${sel.drawing.title}`} />}
              <figcaption class="muted small">
                {sel.drawing.traced ? "Traced from " : "Source drawing, not yet traced: "}
                <a href={sel.drawing.page} target="_blank" rel="noopener">{sel.drawing.title}</a> · {sel.drawing.author} · {sel.drawing.license} · checked {sel.drawing.checked_on}
              </figcaption>
            </figure>
          ) : <p class="muted">No drawing yet.</p>}
          <h3 class="small-h">Features</h3>
          {tagLabels(sel.tags).length ? (
            <ul class="tag-list">{tagLabels(sel.tags).map((t) => <li key={t.key}><span class="chip static">{t.label}</span> <span class="muted small">{sourceText(sel.tag_sources[t.key])}</span></li>)}</ul>
          ) : <p class="muted small">Features are added once they're checked against the drawing and FAA data.</p>}
          {sel.notes && <p class="muted small review-note"><Icon name="info" size={14} /> {sel.notes}</p>}
        </section>
      )}
    </div>
  );
}

const VIEW_LABEL = { side: "Side", top: "Top", front: "Front" } as const;
/** Side, top and front outlines with a view switch. */
function TracedViews({ views, name }: { views: Partial<Record<"side" | "top" | "front", string>>; name: string }) {
  const keys = (["side", "top", "front"] as const).filter((k) => views[k]);
  const [view, setView] = useState(keys[0]);
  return (
    <>
      <div class="seg" role="radiogroup" aria-label="View">
        {keys.map((k) => <label key={k}><input type="radio" name="ac-view" checked={view === k} onChange={() => setView(k)} />{VIEW_LABEL[k]}</label>)}
      </div>
      <img class="ac-view" src={assetUrl(views[view]!)} alt={`${name}, ${VIEW_LABEL[view].toLowerCase()} view`} />
    </>
  );
}
