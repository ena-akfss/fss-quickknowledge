/**
 * Map context menu: right-click (or long-press on touch) on the map. On a location it offers that location's
 * details, sectional and Chart Supplement; elsewhere, the sectional at that point, the approximate study area,
 * the nearest study locations, the point's coordinates and zoom in. Both offer measuring from the point and
 * reporting a problem there. Everything shown is computed from the site's own data.
 */
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { SiteLocation, SiteTerrain } from "../data/types.ts";
import { KIND_LABEL } from "../lib/terrainLayers.ts";
import { Icon, type IconName } from "./Icon.tsx";
import { AreaName } from "./AreaName.tsx";
import type { SiteMeta } from "../lib/data.ts";

const SHORT_KIND: Partial<Record<SiteTerrain["kind"], string>> = { pass: "pass ·", peak: "peak ·", place: "AAWU ·" };

export interface Nearby { loc: SiteLocation; nm: number; dir: string }
export interface NearbyTerrain { feature: SiteTerrain; nm: number; dir: string }
/**
 * `loc` or `feature`: what was under the pointer. `area`: the study area whose approximate outline holds the point,
 * `nearby` and `terrain`: the nearest study locations and terrain features (empty spots only; `terrain` is null while loading).
 */
export interface MenuState { x: number; y: number; lat: number; lon: number; loc: SiteLocation | null; feature: SiteTerrain | null; nearby: Nearby[]; area: string | null; terrain: NearbyTerrain[] | null }
export type MenuAction =
  | { kind: "details"; id: string }
  | { kind: "terrain"; id: string }
  | { kind: "sectional" }
  | { kind: "chart" }
  | { kind: "zoom" }
  | { kind: "measure" }
  | { kind: "report" };

/** 61°13.1′ N 149°54.0′ W: degrees and decimal minutes, as on charts. */
export function formatDM(lat: number, lon: number): string {
  const lonN = ((lon + 540) % 360) - 180; // continuous longitudes (Aleutians past -180) back to ±180
  const part = (v: number, pos: string, neg: string) => {
    const a = Math.abs(v);
    let d = Math.floor(a), m = Math.round((a - d) * 600) / 10;
    if (m >= 60) { d += 1; m = 0; }
    return `${d}°${m.toFixed(1).padStart(4, "0")}′ ${v >= 0 ? pos : neg}`;
  };
  return `${part(lat, "N", "S")} ${part(lonN, "E", "W")}`;
}

export function MapMenu({ menu, meta, sectional, report, onAction, onClose }: { menu: MenuState; meta?: SiteMeta; sectional: boolean; report: boolean; onAction: (a: MenuAction) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: menu.x, top: menu.y });
  const [copied, setCopied] = useState(false);

  // Keep the menu inside the map, and put focus on its first item.
  useLayoutEffect(() => {
    const el = ref.current!;
    const box = el.parentElement!.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight;
    setPos({
      left: Math.max(8, Math.min(menu.x + 2, box.width - w - 8)),
      top: menu.y + 2 + h > box.height - 8 ? Math.max(8, menu.y - h - 2) : menu.y + 2,
    });
    // After the mouse or touch events that opened it have finished (they would take focus back to the map).
    const f = requestAnimationFrame(() => el.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(f);
  }, [menu]);

  const coords = formatDM(menu.lat, menu.lon);
  const copy = async () => {
    const lonN = ((menu.lon + 540) % 360) - 180;
    try {
      await navigator.clipboard.writeText(`${coords} (${menu.lat.toFixed(5)}, ${lonN.toFixed(5)})`);
      setCopied(true);
      window.setTimeout(onClose, 700);
    } catch { onClose(); }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const items = [...ref.current!.querySelectorAll<HTMLElement>("[role=menuitem]")];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); onClose(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); items[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); items[items.length - 1]?.focus(); }
  };

  const Item = ({ icon, label, onClick, hint }: { icon: IconName; label: string; onClick: () => void; hint?: string }) => (
    <button role="menuitem" tabIndex={-1} onClick={onClick}><Icon name={icon} size={15} /><span class="mm-label">{label}</span>{hint && <span class="mm-hint">{hint}</span>}</button>
  );

  const loc = menu.loc, feature = menu.feature;
  const empty = !loc && !feature;
  return (
    <div ref={ref} class="map-menu" role="menu" aria-label={loc ? `${loc.label} options` : feature ? `${feature.name} options` : "Map options at this point"}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }} onKeyDown={onKeyDown} onContextMenu={(e) => e.preventDefault()}>
      <div class="mm-head" aria-hidden="true">
        {loc ? <><strong>{loc.label}</strong>{loc.faa_id && <span class="mono">{loc.faa_id}</span>}</>
          : feature ? <><strong>{feature.name}</strong><span class="muted">{KIND_LABEL[feature.kind]}</span></>
          : <span class="mono">{coords}</span>}
      </div>
      {loc && <Item icon="info" label="Show details" onClick={() => onAction({ kind: "details", id: loc.id })} />}
      {feature && <Item icon="info" label="Show details" onClick={() => onAction({ kind: "terrain", id: feature.id })} />}
      {sectional && <Item icon="map" label={empty ? "Open sectional here" : "Open sectional"} onClick={() => onAction({ kind: "sectional" })} />}
      {loc?.chart && <Item icon="fileText" label={`Chart Supplement page${loc.chart.pages > 1 ? "s" : ""}`} onClick={() => onAction({ kind: "chart" })} />}
      {empty && <Item icon="plus" label="Zoom in here" onClick={() => onAction({ kind: "zoom" })} />}
      <Item icon="ruler" label="Measure from here" onClick={() => onAction({ kind: "measure" })} />
      <Item icon={copied ? "check" : "copy"} label={copied ? "Copied" : "Copy coordinates"} onClick={copy} />
      {report && <Item icon="flag" label={empty ? "Report a problem here" : "Report a problem"} onClick={() => onAction({ kind: "report" })} />}
      {empty && menu.area && (
        <>
          <div class="mm-sep" role="separator" />
          <div class="mm-area"><span class="mm-sub-inline">Study area (approximate)</span><AreaName code={menu.area} meta={meta} /></div>
        </>
      )}
      {empty && menu.nearby.length > 0 && (
        <>
          <div class="mm-sep" role="separator" />
          <div class="mm-sub" aria-hidden="true">Nearest study locations, from here</div>
          {menu.nearby.map((n) => (
            <Item key={n.loc.id} icon="target" label={n.loc.label} hint={`${n.nm} nm ${n.dir}`} onClick={() => onAction({ kind: "details", id: n.loc.id })} />
          ))}
        </>
      )}
      {empty && menu.terrain === null && <div class="mm-sub" role="status">Loading terrain…</div>}
      {empty && menu.terrain && menu.terrain.length > 0 && (
        <>
          <div class="mm-sep" role="separator" />
          <div class="mm-sub" aria-hidden="true">Nearest terrain features, from here</div>
          {menu.terrain.map((n) => (
            <Item key={n.feature.id} icon="mountain" label={`${n.feature.name}`} hint={`${SHORT_KIND[n.feature.kind] ?? ""} ${n.nm} nm ${n.dir}`.trim()} onClick={() => onAction({ kind: "terrain", id: n.feature.id })} />
          ))}
        </>
      )}
    </div>
  );
}
