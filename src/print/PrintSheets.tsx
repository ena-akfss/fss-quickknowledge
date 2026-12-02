import { useEffect, useMemo, useState } from "preact/hooks";
import { geoPath } from "d3-geo";
import type { SiteLocation } from "../data/types.ts";
import type { SiteMeta } from "../lib/data.ts";
import { shapePath, PIN_GROUP, PIN_STYLE } from "../components/pins.ts";
import { Icon } from "../components/Icon.tsx";
import { DISCLAIMER } from "../lib/disclaimer.ts";
import layouts from "../../data/manual/print-layouts.json";
import geoData from "../assets/geo-labels.json";
import { lakeShapes, placeGeoLabels, type GeoFeature } from "./geoLabels.ts";
import { renderRelief, TERRAIN_ATTRIBUTION } from "./relief.ts";
import { ANSWER_ROW, FOOTER, MARGIN, PAPER, numbering, outliers, planSheets, type AreaLayout, type Paper, type SheetPlan, type Version } from "./sheets.ts";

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

const GEO = geoData.features as unknown as GeoFeature[];

/** Wrap text into lines of at most n characters. */
function wrap(text: string, n: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    if ((line + " " + w).trim().length > n) { out.push(line.trim()); line = w; } else line += " " + w;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}

function Sheet({ plan, index, count, paper, version, nums, land, title, meta, relief, names }: {
  plan: SheetPlan; index: number; count: number; paper: Paper; version: Version; nums: Map<string, number>;
  land: GeoJSON.FeatureCollection | null; title: string; meta: SiteMeta; relief: string | null; names: boolean;
}) {
  const P = PAPER[paper];
  const path = geoPath(plan.projection);
  const geo = useMemo(() => {
    if (!names) return { labels: [], lakes: [] };
    const pins = [...plan.points, ...plan.obstacles];
    return { labels: placeGeoLabels(GEO, plan.projection, plan.frame, { placed: plan.layout.placed, pins }), lakes: lakeShapes(GEO, plan.projection, plan.frame) };
  }, [plan, names]);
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
        {relief && <image href={relief} x={plan.frame.x} y={plan.frame.y} width={plan.frame.w} height={plan.frame.h} preserveAspectRatio="none" />}
        {/* With relief, the elevation data draws the coast; Natural Earth's coarser coastline would not line up. */}
        {land && !relief && <path d={path(land) ?? ""} fill="#fff" stroke="#8a8a8a" stroke-width="0.6" />}
        {geo.lakes.map((l) => <path key={`lake-${l.name}`} d={l.d} fill="#d3e3ef" stroke="#7d97ab" stroke-width="0.4" />)}
        <g font-family="system-ui, sans-serif" paint-order="stroke" stroke="#fff" stroke-width="2.4" stroke-linejoin="round">
          {geo.labels.map((g) => g.kind === "peak" ? (
            <text key={`g-${g.name}`} data-geo={g.kind} x={g.x} y={g.y} font-size={g.size} fill="#5e4630">{g.name}</text>
          ) : (
            <text key={`g-${g.name}`} data-geo={g.kind} x={g.x} y={g.y} font-size={g.size} text-anchor="middle"
              fill={g.kind === "range" ? "#7a5a3a" : "#33658f"} font-style={g.kind === "range" ? "normal" : "italic"}
              letter-spacing={g.kind === "range" ? 1.6 : 0}>{g.name}</text>
          ))}
        </g>
        {GEO.filter((f) => f.kind === "peak" && geo.labels.some((g) => g.name === f.name)).map((f) => {
          const [x, y] = plan.projection(f.point!)!;
          return <path key={`pk-${f.name}`} d={`M${x},${y - 3.5}L${x + 3.5},${y + 2.5}L${x - 3.5},${y + 2.5}Z`} fill="#5e4630" stroke="#fff" stroke-width="0.8" />;
        })}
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
                  <Fit x={r.x + 3} y={r.y + 10} w={r.w - 6} size={7.5}>{l.label}</Fit>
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
        {[
          `${DISCLAIMER} Sources: FAA NASR cycle ${meta.nasr.cycle} (checked ${meta.nasr.checked_on}). Coastline and feature names: Natural Earth (public domain). Printed ${new Date().toISOString().slice(0, 10)}.`,
          "Shapes: ● airport  ▲ seaplane base  ■ heliport  ◆ military  ○ weather or radio site. Grey pins are labelled on another sheet; dashed boxes show inset sheets.",
        ].map((t, i) => <Fit key={`f${i}`} x={MARGIN} y={P.h - MARGIN - FOOTER + 10 + i * 9} w={P.w - MARGIN * 2} size={7}>{t}</Fit>)}
        {relief && wrap(TERRAIN_ATTRIBUTION, Math.floor((P.w - MARGIN * 2) / 2.9)).map((t, i) => (
          <text key={`ta${i}`} x={MARGIN} y={P.h - MARGIN - FOOTER + 30 + i * 7} font-size="5.6" fill="#333">{t}</text>
        ))}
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
  const [showRelief, setShowRelief] = useState(true);
  const [names, setNames] = useState(true);
  const [reliefs, setReliefs] = useState<Record<string, string | null>>({});
  useEffect(() => { import("../assets/basemap.json").then((m) => setLand(m.default as unknown as GeoJSON.FeatureCollection)); }, []);

  const [secondary, setSecondary] = useState(false);
  const hasSecondary = locations.some((l) => l.study_area === area && l.tier === "secondary");
  const areaLocs = useMemo(() => locations.filter((l) => l.study_area === area && (secondary || l.tier !== "secondary")), [locations, area, secondary]);
  const layout = (layouts.areas as unknown as Record<string, AreaLayout>)[area] ?? EMPTY_LAYOUT;
  const sheets = useMemo(() => (areaLocs.length ? planSheets(areaLocs, layout, paper, version) : []), [areaLocs, layout, paper, version]);
  const nums = useMemo(() => numbering(sheets), [sheets]);
  const unplaced = sheets.flatMap((s) => s.layout.unplaced);
  const far = useMemo(() => outliers(areaLocs), [areaLocs]);
  const areaName = meta.study_areas.find((a) => a.code === area)?.name;
  const title = `Study area ${area}${areaName ? ` · ${areaName}` : ""}`;

  // Shaded relief per sheet (depends on area and paper, not on the version).
  const reliefKey = (s: SheetPlan) => `${area}|${paper}|${s.id}|${s.frame.h.toFixed(0)}`;
  useEffect(() => {
    if (!showRelief) return;
    let live = true;
    for (const s of sheets) {
      const k = reliefKey(s);
      if (k in reliefs) continue;
      renderRelief(s.projection, s.frame, k).then((url) => { if (live) setReliefs((r) => ({ ...r, [k]: url })); });
    }
    return () => { live = false; };
  }, [sheets, showRelief]);
  const reliefPending = showRelief && sheets.some((s) => !(reliefKey(s) in reliefs));
  const reliefFailed = showRelief && sheets.some((s) => reliefs[reliefKey(s)] === null);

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
          <label class="switch"><input type="checkbox" checked={showRelief} onChange={(e) => setShowRelief(e.currentTarget.checked)} />Shaded relief</label>
          {hasSecondary && <label class="switch"><input type="checkbox" checked={secondary} onChange={(e) => setSecondary(e.currentTarget.checked)} />Include supplementary locations</label>}
          <label class="switch"><input type="checkbox" checked={names} onChange={(e) => setNames(e.currentTarget.checked)} />Water and mountain names</label>
        </div>
        <div class="row">
          <button class="btn primary" disabled={reliefPending} onClick={() => window.print()}><Icon name="printer" /> Print {sheets.length} sheet{sheets.length === 1 ? "" : "s"}</button>
          <span class="muted" style="font-size:13px">{PAPER[paper].label}. Set the printer to actual size (100%) with no margins.</span>
        </div>
        {reliefPending && <p class="muted" role="status" style="margin:0">Preparing shaded relief…</p>}
        {reliefFailed && <p class="muted" style="margin:0">Shaded relief could not be loaded (terrain tiles unreachable). Sheets print without it.</p>}
        {unplaced.length > 0 && <p role="alert" style="color:var(--bad);margin:0">Some labels did not fit: {unplaced.join(", ")}. Add a hand-set offset in data/manual/print-layouts.json.</p>}
        {areaLocs.length === 0 && <p class="muted" style="margin:0">No approved locations in this area yet.</p>}
        {far.length > 0 && <p class="muted" style="margin:0">Not on these sheets, because they are far from the rest of {area}: {far.map((l) => l.label).join(", ")}.</p>}
      </div>
      <div class="sheets" data-testid="print-sheets">
        {sheets.map((s, i) => <Sheet key={`${s.id}-${version}-${paper}`} plan={s} index={i} count={sheets.length} paper={paper} version={version} nums={nums} land={land} title={title} meta={meta}
          relief={showRelief ? reliefs[reliefKey(s)] ?? null : null} names={names} />)}
      </div>
    </div>
  );
}
