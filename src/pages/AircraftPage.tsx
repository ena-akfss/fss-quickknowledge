import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { reduced } from "../lib/presence.ts";
import { signalPageReady } from "../lib/pageReady.ts";
import { assetUrl } from "../lib/data.ts";
import type { AircraftTags, SiteAircraft, TagKey } from "../data/types.ts";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { ReportProblem } from "../components/ReportProblem.tsx";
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

/** Filter and feature groups: OR within a group, AND across groups. */
const GROUPS: { name: string; keys: TagKey[] }[] = [
  { name: "Type", keys: ["category"] },
  { name: "Wing", keys: ["wing", "strut_braced"] },
  { name: "Engines", keys: ["engines", "engine_type"] },
  { name: "Landing gear", keys: ["gear", "retractable"] },
  { name: "Tail", keys: ["tail"] },
];

/** Compact feature rows for the detail view, e.g. Wing: "High, strut-braced". */
export function featureRows(t: Partial<AircraftTags>): { name: string; value: string }[] {
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  const parts: Record<string, string[]> = {};
  const add = (g: string, v: string | false | null | undefined) => { if (v) (parts[g] ??= []).push(v); };
  add("Type", t.category === "helicopter" && "Helicopter");
  add("Wing", t.wing && cap(t.wing));
  add("Wing", t.strut_braced != null && (t.strut_braced ? "strut-braced" : "no struts"));
  add("Engines", t.engines != null && (t.engines === 1 ? "Single" : t.engines === 2 ? "Twin" : String(t.engines)));
  add("Engines", t.engine_type && (t.engine_type === "jet" ? "jet" : t.engine_type));
  add("Landing gear", t.gear && (t.gear === "tailwheel" ? "Tailwheel (tail dragger)" : t.gear === "tricycle" ? "Tricycle" : "Skids"));
  add("Landing gear", t.retractable != null && (t.retractable ? "retractable" : "fixed"));
  add("Tail", t.tail && (t.tail === "t-tail" ? "T-tail" : t.tail === "v-tail" ? "V-tail" : t.tail === "twin" ? "Twin tail" : "Conventional"));
  return GROUPS.filter((g) => parts[g.name]).map((g) => {
    const [first, ...rest] = parts[g.name];
    return { name: g.name, value: [cap(first), ...rest].join(", ") };
  });
}

/** One-line card summary, e.g. "High wing · Single · Tailwheel". */
function summary(t: Partial<AircraftTags>): string {
  const out: string[] = [];
  if (t.category === "helicopter") out.push("Helicopter");
  if (t.wing) out.push(`${t.wing[0].toUpperCase()}${t.wing.slice(1)} wing`);
  if (t.engines != null) out.push(t.engines === 1 ? "Single" : t.engines === 2 ? "Twin" : `${t.engines} engines`);
  if (t.gear === "tailwheel") out.push("Tailwheel");
  if (t.tail === "t-tail" || t.tail === "v-tail") out.push(t.tail === "t-tail" ? "T-tail" : "V-tail");
  return out.join(" · ");
}

/** Where the features came from, said once: the drawing, FAA data, or both. */
function sourcesLine(a: SiteAircraft): string | null {
  const s = new Set(Object.values(a.tag_sources).map((v) => (v!.startsWith("drawing:") ? "the drawing above" : v === "jo7360" ? "FAA JO 7360.1" : v!)));
  return s.size ? `Features read from ${[...s].join(" and ")}.` : null;
}

export function AircraftPage() {
  const [list, setList] = useState<SiteAircraft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filters, setFilters] = useState<Set<string>>(new Set());
  // Filters start open on wide screens and folded on phones, where they'd fill the first screen.
  const [wide] = useState(() => typeof matchMedia === "undefined" || matchMedia("(min-width: 768px)").matches);

  useEffect(() => {
    fetch(assetUrl("data/aircraft.json"))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: SiteAircraft[]) => { setList(d); signalPageReady(); }, (e) => { setError(String(e)); signalPageReady(); });
  }, []);

  // Every tag label in use, grouped for the "narrow it down" filter.
  const groups = useMemo(() => {
    const byKey = new Map<TagKey, Set<string>>();
    for (const a of list ?? []) for (const t of tagLabels(a.tags)) (byKey.get(t.key) ?? byKey.set(t.key, new Set()).get(t.key)!).add(t.label);
    return GROUPS.map((g) => ({ name: g.name, labels: g.keys.flatMap((k) => [...(byKey.get(k) ?? [])].sort().map((label) => ({ key: k, label }))) }))
      .filter((g) => g.labels.length);
  }, [list]);
  const shown = useMemo(() => (list ?? []).filter((a) => {
    const labels = tagLabels(a.tags);
    const active = new Map<TagKey, string[]>();
    for (const g of groups) for (const l of g.labels) if (filters.has(l.label)) active.set(l.key, [...(active.get(l.key) ?? []), l.label]);
    return [...active].every(([k, want]) => labels.some((t) => t.key === k && want.includes(t.label)));
  }), [list, filters, groups]);
  const idx = shown.findIndex((a) => a.id === open);
  const sel = idx >= 0 ? shown[idx] : null;
  const toggle = (l: string) => { const n = new Set(filters); n.has(l) ? n.delete(l) : n.add(l); setFilters(n); };

  if (error) return <div class="page"><h1>Aircraft</h1><p>Could not load aircraft data ({error}).</p></div>;
  return (
    <div class="page aircraft-page">
      <h1>Aircraft</h1>
      {list && list.length === 0 && (
        <div class="card"><p style="margin:0">Aircraft appear here once their drawings, designators and features are reviewed and approved.</p></div>
      )}
      {groups.length > 0 && (
        <details class="narrow card" open={wide}>
          <summary>
            <span class="small-h" id="narrow-h">Narrow it down</span>
            <span class="muted small" role="status">{shown.length} of {list?.length ?? 0} aircraft{filters.size ? " match" : ""}</span>
          </summary>
          {groups.map((g) => (
            <fieldset class="filter-row" key={g.name}>
              <legend>{g.name}</legend>
              <div class="chips">
                {g.labels.map((l) => <label class="chip" key={l.label}><input type="checkbox" checked={filters.has(l.label)} onChange={() => toggle(l.label)} />{l.label}</label>)}
              </div>
            </fieldset>
          ))}
          {filters.size > 0 && <button class="link-btn" onClick={() => setFilters(new Set())}>Clear filters</button>}
        </details>
      )}
      <ul class="ac-grid">
        {shown.map((a) => (
          <li key={a.id}>
            <button class="ac-card" aria-haspopup="dialog" onClick={() => setOpen(a.id)}>
              <span class="ac-thumb" aria-hidden="true">
                {a.drawing ? <img src={assetUrl(a.drawing.views.side ?? a.drawing.path)} alt="" loading="lazy" /> : <Icon name="plane" size={28} />}
              </span>
              <span class="ac-card-body">
                <span class="ac-card-title">
                  <span class="ac-name">{a.name}</span>
                  <span class="mono ac-des">{a.designator}{a.designator_status !== "verified" && <span class="unverified" title="Designator not yet checked against FAA JO 7360.1">?</span>}</span>
                </span>
                <span class="ac-meta">
                  <span class="ac-summary muted">{summary(a.tags)}</span>
                  {a.status !== "approved" && <StatusBadge status={a.status} />}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {sel && (
        <AircraftDialog key="ac-dialog" a={sel} pos={idx} count={shown.length}
          onStep={(d) => setOpen(shown[(idx + d + shown.length) % shown.length].id)} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

/** Detail view in a native dialog: full screen on phones, centred card on wider screens. */
function AircraftDialog({ a, pos, count, onStep, onClose }: { a: SiteAircraft; pos: number; count: number; onStep: (d: number) => void; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [closing, setClosing] = useState(false);
  const close = () => { if (closing) return; setClosing(true); window.setTimeout(() => dlg.current?.close(), reduced() ? 0 : 180); };
  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal?.();
    const onClosed = () => onClose();
    const onCancel = (e: Event) => { e.preventDefault(); close(); };
    d.addEventListener("close", onClosed);
    d.addEventListener("cancel", onCancel);
    return () => { d.removeEventListener("close", onClosed); d.removeEventListener("cancel", onCancel); };
  }, []);
  const rows = featureRows(a.tags);
  const src = sourcesLine(a);
  return (
    <dialog ref={dlg} class={`chart-modal ac-modal${closing ? " closing" : ""}`} aria-labelledby="ac-detail-h"
      onKeyDown={(e) => {
        if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); onStep(e.key === "ArrowRight" ? 1 : -1); }
      }}
      onClick={(e) => { if (e.target === dlg.current) close(); }}>
      <div class="chart-modal-inner ac-detail">
        <header class="chart-modal-head">
          <div style="min-width:0">
            <h2 id="ac-detail-h">{a.name}</h2>
            <div class="small">
              <span class="mono">{a.designator}</span>{" "}
              <span class="muted">{a.designator_status === "verified" ? "FAA JO 7360.1" : "designator not yet verified"}</span>
              {a.status !== "approved" && <> <StatusBadge status={a.status} /></>}
            </div>
          </div>
          <button class="icon-btn" onClick={close} aria-label="Close details" autoFocus><Icon name="x" /></button>
        </header>
        <div class="chart-modal-body ac-body">
          <div class="ac-layout">
            {a.drawing ? (
              <figure class="ac-figure">
                {a.drawing.traced ? <TracedViews key={a.id} views={a.drawing.views} name={a.name} /> : <img class="ac-view" src={assetUrl(a.drawing.path)} alt={`Three-view drawing: ${a.drawing.title}`} />}
                {a.variant && (
                  <p class="ac-variant small"><Icon name="info" size={14} /> <span>{a.variant.status !== "approved" && <><StatusBadge status="draft" />{" "}</>}{a.variant.note} <a href={a.variant.source} target="_blank" rel="noopener">Source</a>{a.variant.checked_on ? `, checked ${a.variant.checked_on}` : " (not yet checked)"}.</span></p>
                )}
                <figcaption class="muted small">
                  {a.drawing.traced ? "Traced from " : "Source drawing, not yet traced: "}
                  <a href={a.drawing.page} target="_blank" rel="noopener">{a.drawing.title}</a> · {a.drawing.author} · {a.drawing.license} · checked {a.drawing.checked_on}
                </figcaption>
              </figure>
            ) : <p class="muted">No drawing yet.</p>}
            <div class="ac-facts">
              <h3 class="small-h">Features</h3>
              {rows.length ? (
                <dl class="ac-features">{rows.map((r) => <div key={r.name}><dt>{r.name}</dt><dd>{r.value}</dd></div>)}</dl>
              ) : <p class="muted small">Features are added once they're checked against the drawing and FAA data.</p>}
              {src && <p class="muted small" style="margin:8px 0 0">{src}</p>}
              {a.notes && <p class="muted small review-note"><Icon name="info" size={14} /> {a.notes}</p>}
              <h3 class="small-h" style="margin-top:16px">Photos</h3>
              <p class="small" style="margin:4px 0 0">
                <a href={commonsSearch(a.name)} target="_blank" rel="noopener"><Icon name="external" size={14} /> Search Wikimedia Commons</a>
              </p>
              <p class="muted small" style="margin:4px 0 0">Search results, not checked: some may show other models.</p>
              <div style="margin-top:12px"><ReportProblem subject={{ kind: "aircraft", id: a.id, name: a.name }} /></div>
            </div>
          </div>
        </div>
        {count > 1 && (
          <footer class="ac-step">
            <button class="btn" onClick={() => onStep(-1)} aria-label="Previous aircraft"><Icon name="arrowLeft" /> <span class="hide-narrow" aria-hidden="true">Previous</span></button>
            <span class="muted small">{pos + 1} of {count}</span>
            <button class="btn" onClick={() => onStep(1)} aria-label="Next aircraft"><span class="hide-narrow" aria-hidden="true">Next</span> <Icon name="arrowRight" /></button>
          </footer>
        )}
      </div>
    </dialog>
  );
}

/** Wikimedia Commons image search for a type (MediaSearch). */
const commonsSearch = (name: string) => `https://commons.wikimedia.org/w/index.php?${new URLSearchParams({ search: name, title: "Special:MediaSearch", type: "image" })}`;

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
