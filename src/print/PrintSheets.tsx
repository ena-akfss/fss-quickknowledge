import { useEffect, useMemo, useState } from "preact/hooks";
import { geoPath } from "d3-geo";
import type { SiteLocation } from "../data/types.ts";
import type { SiteMeta } from "../lib/data.ts";
import { shapePath, PIN_GROUP, PIN_STYLE } from "../components/pins.ts";
import { Icon } from "../components/Icon.tsx";
import { DISCLAIMER } from "../lib/disclaimer.ts";
import layouts from "../../data/manual/print-layouts.json";
import { ANSWER_ROW, MARGIN, PAPER, numbering, outliers, planSheets, type AreaLayout, type Paper, type SheetPlan, type Version } from "./sheets.ts";

const VERSIONS: { id: Version; label: string }[] = [
  { id: "blank", label: "Blank labels" },
  { id: "numbered", label: "Numbered" },
  { id: "key", label: "Answer key" },
];
const EMPTY_LAYOUT: AreaLayout = { insets: [], adjustments: {} };

/** Fit text into a width: squeeze only when the estimate is too wide. */
function Fit({ x, y, w, size, mono, children }: { x: number; y: number; w: number; size: number; mono?: boolean; children: string }) {
  const est = children.length * size * (mono ? 0.6 : 0.52);
  return (
    <text x={x} y={y} font-size={size} font-family={mono ? "IBM Plex Mono, monospace" : "system-ui, sans-serif"}
      {...(est > w ? { textLength: w, lengthAdjust: "spacingAndGlyphs" } : {})}>{children}</text>
  );
}

function Sheet({ plan, index, count, paper, version, nums, land, title, meta }: {
  plan: SheetPlan; index: number; count: number; paper: Paper; version: Version; nums: Map<string, number>;
  land: GeoJSON.FeatureCollection | null; title: string; meta: SiteMeta;
}) {
  const P = PAPER[paper];
  const path = geoPath(plan.projection);
  const byId = new Map(plan.locs.map((l) => [l.id, l]));
  const pin = (l: SiteLocation, muted = false) => {
    const [x, y] = plan.projection([l.lon, l.lat])!;
    const style = PIN_STYLE[PIN_GROUP[l.facility_type]];
    const ring = style.shape === "ring";
    return (
      <path key={`pin-${l.id}`} d={shapePath(style.shape)} transform={`translate(${x - 4},${y - 4}) scale(0.5)`}
        fill={ring ? "#fff" : muted ? "#9a9a9a" : "#111"} stroke={ring ? (muted ? "#9a9a9a" : "#111") : "#fff"} stroke-width={ring ? 3 : 1.5} />
    );
  };
  const versionLabel = VERSIONS.find((v) => v.id === version)!.label;
  const cols = paper === "letter" ? 3 : 4;
  const sorted = [...plan.locs].sort((a, b) => nums.get(a.id)! - nums.get(b.id)!);
  const answerTop = plan.frame.y + plan.frame.h + 18;
  const colW = (P.w - MARGIN * 2) / cols;

  return (
    <svg class="sheet" viewBox={`0 0 ${P.w} ${P.h}`} width={`${P.w / 72}in`} height={`${P.h / 72}in`} role="img"
      aria-label={`${title}, sheet ${index + 1} of ${count}: ${plan.title}, ${versionLabel}`} data-sheet={plan.id}>
      <rect width={P.w} height={P.h} fill="#fff" />
      {/* Header */}
      <Fit x={MARGIN} y={MARGIN + 12} w={P.w - MARGIN * 2} size={13}>{`${title}: ${plan.title}`}</Fit>
      <text x={MARGIN} y={MARGIN + 28} font-size="9" font-family="system-ui, sans-serif"><tspan font-weight="700">{DISCLAIMER}</tspan>  {versionLabel} · Sheet {index + 1} of {count}</text>
      {version !== "key" && <text x={P.w - MARGIN} y={MARGIN + 28} font-size="9" text-anchor="end" font-family="system-ui, sans-serif">Name ______________  Date ________</text>}

      {/* Map */}
      <defs><clipPath id={`clip-${plan.id}`}><rect x={plan.frame.x} y={plan.frame.y} width={plan.frame.w} height={plan.frame.h} /></clipPath></defs>
      <g clip-path={`url(#clip-${plan.id})`}>
        {land && <path d={path(land) ?? ""} fill="#fff" stroke="#8a8a8a" stroke-width="0.6" />}
        {plan.insetOutlines.map((o) => (
          <g key={o.id}>
            <path d={o.d} fill="none" stroke="#555" stroke-width="0.8" stroke-dasharray="4 2" />
          </g>
        ))}
        {plan.context.map((l) => pin(l, true))}
        {plan.layout.placed.map((p) => <line key={`ld-${p.id}`} x1={p.leader[0]} y1={p.leader[1]} x2={p.leader[2]} y2={p.leader[3]} stroke="#444" stroke-width="0.6" />)}
        {plan.locs.map((l) => pin(l))}
        {plan.layout.placed.map((p) => {
          const l = byId.get(p.id)!;
          const n = nums.get(p.id)!;
          const r = p.rect;
          if (version === "numbered") return (
            <g key={`lb-${p.id}`}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="3" fill="#fff" stroke="#222" stroke-width="0.7" />
              <text x={r.x + r.w / 2} y={r.y + r.h - 3.5} font-size="8.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">{n}</text>
            </g>
          );
          return (
            <g key={`lb-${p.id}`}>
              <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="2" fill="#fff" stroke="#222" stroke-width="0.7" />
              {version === "key" && (
                <>
                  <Fit x={r.x + 3} y={r.y + 10} w={r.w - 6} size={7.5}>{l.name}</Fit>
                  <Fit x={r.x + 3} y={r.y + 21} w={r.w - 6} size={7} mono>{[l.faa_id && `FAA ${l.faa_id}`, l.icao_id && `ICAO ${l.icao_id}`].filter(Boolean).join("  ") || "No identifier"}</Fit>
                </>
              )}
            </g>
          );
        })}
      </g>
      {plan.insetOutlines.map((o) => {
        const b = new Path2DBounds(o.d);
        return (
          <g key={`it-${o.id}`} font-family="system-ui, sans-serif">
            <rect x={b.x + 1} y={b.y + 1} width="34" height="11" fill="#fff" />
            <text x={b.x + 3} y={b.y + 9.5} font-size="8" font-weight="700">Sheet {o.sheet}</text>
          </g>
        );
      })}
      <rect x={plan.frame.x} y={plan.frame.y} width={plan.frame.w} height={plan.frame.h} fill="none" stroke="#222" stroke-width="0.8" />

      {/* Answer column for the numbered version */}
      {version === "numbered" && (
        <g font-family="system-ui, sans-serif" font-size="9">
          <text x={MARGIN} y={answerTop - 4} font-weight="700">Write the name and FAA or ICAO ID for each number</text>
          {sorted.map((l, i) => {
            const col = Math.floor(i / plan.answerRows), row = i % plan.answerRows;
            const x = MARGIN + col * colW, y = answerTop + 12 + row * ANSWER_ROW;
            return (
              <g key={`a-${l.id}`}>
                <text x={x} y={y}>{nums.get(l.id)}.</text>
                <line x1={x + 18} y1={y + 2} x2={x + colW - 10} y2={y + 2} stroke="#777" stroke-width="0.5" />
              </g>
            );
          })}
        </g>
      )}

      {/* Footer */}
      <g font-family="system-ui, sans-serif">
        <Fit x={MARGIN} y={P.h - MARGIN - 10} w={P.w - MARGIN * 2} size={7.5}>{`${DISCLAIMER} Sources: FAA NASR cycle ${meta.nasr.cycle} (checked ${meta.nasr.checked_on}); coastline: Natural Earth (public domain). Printed ${new Date().toISOString().slice(0, 10)}.`}</Fit>
        <Fit x={MARGIN} y={P.h - MARGIN} w={P.w - MARGIN * 2} size={7.5}>{"Shapes: ● airport  ▲ seaplane base  ■ heliport  ◆ military  ○ weather or radio site. Grey pins are labelled on another sheet; dashed boxes show inset sheets."}</Fit>
      </g>
    </svg>
  );
}

/** Top-left of an SVG path's points (enough for placing a caption). */
class Path2DBounds {
  x = Infinity; y = Infinity;
  constructor(d: string) {
    for (const m of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) { this.x = Math.min(this.x, +m[1]); this.y = Math.min(this.y, +m[2]); }
    if (!isFinite(this.x)) { this.x = 0; this.y = 0; }
  }
}

export function PrintSheets({ locations, meta, initialArea }: { locations: SiteLocation[]; meta: SiteMeta; initialArea: string }) {
  const areaCodes = useMemo(() => [...new Set(locations.map((l) => l.study_area).filter(Boolean) as string[])].sort(), [locations]);
  const [area, setArea] = useState(areaCodes.includes(initialArea) ? initialArea : areaCodes[0] ?? "AB");
  const [version, setVersion] = useState<Version>("blank");
  const [paper, setPaper] = useState<Paper>("letter");
  const [land, setLand] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => { import("../assets/basemap.json").then((m) => setLand(m.default as unknown as GeoJSON.FeatureCollection)); }, []);

  const areaLocs = useMemo(() => locations.filter((l) => l.study_area === area), [locations, area]);
  const layout = (layouts.areas as unknown as Record<string, AreaLayout>)[area] ?? EMPTY_LAYOUT;
  const sheets = useMemo(() => (areaLocs.length ? planSheets(areaLocs, layout, paper, version) : []), [areaLocs, layout, paper, version]);
  const nums = useMemo(() => numbering(sheets), [sheets]);
  const unplaced = sheets.flatMap((s) => s.layout.unplaced);
  const far = useMemo(() => outliers(areaLocs), [areaLocs]);
  const areaName = meta.study_areas.find((a) => a.code === area)?.name;
  const title = `Study area ${area}${areaName ? ` · ${areaName}` : ""}`;

  // Page size for printing follows the chosen paper.
  useEffect(() => {
    const st = document.createElement("style");
    st.dataset.qkPage = "";
    st.textContent = `@page { size: ${paper === "letter" ? "8.5in 11in" : "11in 17in"}; margin: 0; }`;
    document.head.appendChild(st);
    return () => st.remove();
  }, [paper]);

  return (
    <div class="page print-page" style="max-width:1100px">
      <div class="card setup print-controls">
        <div class="row" style="gap:16px;align-items:flex-end">
          <label style="display:grid;gap:4px">
            <span style="font-weight:600;font-size:14px">Study area</span>
            <select class="field" style="width:auto" value={area} onChange={(e) => setArea(e.currentTarget.value)}>
              {areaCodes.map((c) => <option key={c} value={c}>{c}{meta.study_areas.find((a) => a.code === c)?.name ? ` · ${meta.study_areas.find((a) => a.code === c)?.name}` : ""}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Version</legend>
            <div class="seg">{VERSIONS.map((v) => <label key={v.id}><input type="radio" name="ver" checked={version === v.id} onChange={() => setVersion(v.id)} />{v.label}</label>)}</div>
          </fieldset>
          <fieldset>
            <legend>Paper</legend>
            <div class="seg">{(Object.keys(PAPER) as Paper[]).map((p) => <label key={p}><input type="radio" name="paper" checked={paper === p} onChange={() => setPaper(p)} />{p === "letter" ? "Letter" : "Tabloid"}</label>)}</div>
          </fieldset>
        </div>
        <div class="row">
          <button class="btn primary" onClick={() => window.print()}><Icon name="printer" /> Print {sheets.length} sheet{sheets.length === 1 ? "" : "s"}</button>
          <span class="muted" style="font-size:13px">{PAPER[paper].label}. Set the printer to actual size (100%) with no margins.</span>
        </div>
        {unplaced.length > 0 && <p role="alert" style="color:var(--bad);margin:0">Some labels did not fit: {unplaced.join(", ")}. Add a hand-set offset in data/manual/print-layouts.json.</p>}
        {areaLocs.length === 0 && <p class="muted" style="margin:0">No approved locations in this area yet.</p>}
        {far.length > 0 && <p class="muted" style="margin:0">Not on these sheets, because they are far from the rest of {area}: {far.map((l) => l.name).join(", ")}.</p>}
      </div>
      <div class="sheets" data-testid="print-sheets">
        {sheets.map((s, i) => <Sheet key={`${s.id}-${version}-${paper}`} plan={s} index={i} count={sheets.length} paper={paper} version={version} nums={nums} land={land} title={title} meta={meta} />)}
      </div>
    </div>
  );
}
