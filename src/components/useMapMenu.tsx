/**
 * The map context menu and what it opens, shared by the Map and Terrain pages: right-click (only without a drag,
 * since right-drag orbits in 3D), a long press on touch screens, or the menu key / Shift+F10. It handles measuring
 * (a great-circle line from a point to the next click or tap), the sectional and Chart Supplement previews and
 * the report form. Everything it shows is computed from site data.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import type { GeoJSONSource, MapMouseEvent } from "maplibre-gl";
import type { AlaskaMap } from "../lib/map.ts";
import type { SiteLocation, SiteTerrain } from "../data/types.ts";
import { assetUrl, type SiteMeta } from "../lib/data.ts";
import { continuousLon } from "../lib/rules.ts";
import { bearingDeg, compass, distanceNm, greatCircle, pointInGeometry } from "../lib/geo.ts";
import { anchorOf } from "../lib/terrainLayers.ts";
import { feedbackEnabled } from "../lib/feedback.ts";
import { MapMenu, formatDM, type MenuAction, type MenuState } from "./MapMenu.tsx";
import { SectionalModal, type SectionalLayer } from "./SectionalModal.tsx";
import { ChartModal } from "./ChartModal.tsx";
import { ReportDialog } from "./ReportProblem.tsx";

type End = { lat: number; lon: number; label: string | null };
type Measure = { from: End; to: End | null; live: End | null };

/** Terrain kinds listed as "nearest terrain" (points people navigate by; ranges, rivers and water are too large). */
const NEAR_KINDS = new Set(["pass", "peak", "place"]);
const NEAR_TERRAIN_NM = 100;

let terrainCache: Promise<SiteTerrain[]> | null = null;
/** terrain.json, fetched once and only when the menu first needs it. */
export function loadTerrain(): Promise<SiteTerrain[]> {
  terrainCache ??= fetch(assetUrl("data/terrain.json")).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`terrain.json: HTTP ${r.status}`))));
  terrainCache.catch(() => { terrainCache = null; });
  return terrainCache;
}

export interface MapMenuOptions {
  amRef: { current: AlaskaMap | null };
  ready: number;
  /** Every location (to name a pin under the pointer). */
  locations: SiteLocation[];
  /** Locations offered as "nearest study locations". */
  nearbyLocations: SiteLocation[];
  /** Terrain features, if the page already has them (else loaded on first use). */
  terrain?: SiteTerrain[] | null;
  outlines: GeoJSON.FeatureCollection | null;
  meta?: SiteMeta;
  sectional: SectionalLayer | null;
  onLocation(id: string): void;
  onTerrain(id: string): void;
  /** The terrain feature a DOM element belongs to (its marker), if any. */
  featureFromElement?: (el: Element | null) => string | null;
}

export function useMapMenu(o: MapMenuOptions) {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [secAt, setSecAt] = useState<{ lat: number; lon: number; title: string } | null>(null);
  const [chartFor, setChartFor] = useState<SiteLocation | null>(null);
  const [reportAt, setReportAt] = useState<{ lat: number; lon: number; loc: SiteLocation | null; feature: SiteTerrain | null } | null>(null);
  const [measure, setMeasureState] = useState<Measure | null>(null);
  const [terrain, setTerrain] = useState<SiteTerrain[] | null>(o.terrain ?? null);
  useEffect(() => { if (o.terrain) setTerrain(o.terrain); }, [o.terrain]);

  // Refs: the map's event handlers are registered once and read the latest values through these.
  const measureRef = useRef(measure);
  const setMeasure = (m: Measure | null) => { measureRef.current = m; setMeasureState(m); };
  const opts = useRef(o);
  opts.current = o;
  const terrainRef = useRef(terrain);
  terrainRef.current = terrain;
  const suppressUntil = useRef(0);
  const consumedAt = useRef(0);
  const winAbort = useRef<AbortController | null>(null);
  useEffect(() => () => winAbort.current?.abort(), []);

  const nearestTerrain = (lat: number, lon: number, list: SiteTerrain[] | null) => (list ?? [])
    .filter((f) => NEAR_KINDS.has(f.kind))
    .map((f) => { const [flon, flat] = anchorOf(f); return { f, d: distanceNm(lat, lon, flat, continuousLon(flon)), flat, flon: continuousLon(flon) }; })
    .filter((x) => x.d <= NEAR_TERRAIN_NM)
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(({ f, d, flat, flon }) => ({ feature: f, nm: Math.round(d), dir: compass(bearingDeg(lat, lon, flat, flon)) }));

  const openAt = (x: number, y: number, target: Element | null) => {
    const { amRef, locations, nearbyLocations, outlines, featureFromElement } = opts.current;
    const am = amRef.current;
    if (!am) return;
    const fid = featureFromElement?.(target) ?? null;
    const feature = fid ? terrainRef.current?.find((f) => f.id === fid) ?? null : null;
    const pid = feature ? null : am.pinAt(x, y, 12);
    const loc = pid ? locations.find((l) => l.id === pid) ?? null : null;
    const p = am.map.unproject([x, y]);
    let lat = p.lat, lon = p.lng;
    if (loc) { lat = loc.lat; lon = continuousLon(loc.lon); }
    if (feature) { const [flon, flat] = anchorOf(feature); lat = flat; lon = continuousLon(flon); }
    const empty = !loc && !feature;
    const nearby = !empty ? [] : nearbyLocations
      .map((l) => ({ l, d: distanceNm(lat, lon, l.lat, continuousLon(l.lon)) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map(({ l, d }) => ({ loc: l, nm: Math.round(d), dir: compass(bearingDeg(lat, lon, l.lat, continuousLon(l.lon))) }));
    const area = !empty ? null : (outlines?.features.find((f) => pointInGeometry(lon, lat, f.geometry))?.properties?.code as string | undefined) ?? null;
    setMenu({ x, y, lat, lon, loc, feature, nearby, area, terrain: empty ? (terrainRef.current ? nearestTerrain(lat, lon, terrainRef.current) : null) : [] });
    // Terrain data arrives after the menu opens the first time on the Map page.
    if (empty && !terrainRef.current) {
      loadTerrain().then((t) => { setTerrain(t); setMenu((m) => (m && m.x === x && m.y === y ? { ...m, terrain: nearestTerrain(lat, lon, t) } : m)); }, () => {
        setMenu((m) => (m && m.x === x && m.y === y ? { ...m, terrain: [] } : m));
      });
    }
  };

  /** The end of a measurement at a screen point: snapped to a location within a few pixels, if there is one. */
  const endAt = (x: number, y: number): End => {
    const am = opts.current.amRef.current!;
    const id = am.pinAt(x, y, 12);
    const l = id ? opts.current.locations.find((v) => v.id === id) : undefined;
    if (l) return { lat: l.lat, lon: continuousLon(l.lon), label: l.label };
    const p = am.map.unproject([x, y]);
    return { lat: p.lat, lon: p.lng, label: null };
  };

  /** Register the map listeners. Call once, right after the map is created and before the page's own click handlers. */
  const attach = (am: AlaskaMap) => {
    const { map } = am;
    winAbort.current?.abort();
    winAbort.current = new AbortController();
    const signal = winAbort.current.signal;
    const cc = map.getCanvasContainer();
    const local = (cx: number, cy: number) => { const r = map.getContainer().getBoundingClientRect(); return [cx - r.left, cy - r.top] as const; };

    // Measuring: the next click sets the end; until then the line follows the mouse.
    map.on("click", (e: MapMouseEvent) => {
      const ms = measureRef.current;
      if (Date.now() < suppressUntil.current) { consumedAt.current = performance.now(); return; }
      if (ms && !ms.to) { consumedAt.current = performance.now(); setMeasure({ ...ms, to: endAt(e.point.x, e.point.y), live: null }); }
    });
    map.on("mousemove", (e: MapMouseEvent) => {
      const ms = measureRef.current;
      if (ms && !ms.to) setMeasure({ ...ms, live: endAt(e.point.x, e.point.y) });
    });

    // Right-click: only without a drag (right-drag orbits in 3D). Some systems fire contextmenu on press, others on release.
    let right: { x: number; y: number; moved: boolean; pending: Element | null } | null = null;
    let lastRightMoved = false;
    cc.addEventListener("mousedown", (e) => { if (e.button === 2) right = { x: e.clientX, y: e.clientY, moved: false, pending: null }; });
    window.addEventListener("mousemove", (e) => { if (right && Math.hypot(e.clientX - right.x, e.clientY - right.y) > 4) right.moved = true; }, { signal });
    window.addEventListener("mouseup", (e) => {
      if (e.button !== 2 || !right) return;
      const r = right;
      right = null;
      lastRightMoved = r.moved;
      if (r.pending && !r.moved) { const [x, y] = local(e.clientX, e.clientY); openAt(x, y, r.pending); }
    }, { signal });
    cc.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (Date.now() < suppressUntil.current) return; // a long press already opened it (Android fires both)
      if (right) { right.pending = e.target as Element; return; } // still held: decide on release
      if (lastRightMoved) { lastRightMoved = false; return; }
      const [x, y] = local(e.clientX, e.clientY);
      openAt(x, y, e.target as Element);
    });

    // Long press: a touch held still for about half a second.
    let press: { t: number; x: number; y: number; id: number } | null = null;
    let pressFired = false;
    const cancelPress = () => { if (press) window.clearTimeout(press.t); press = null; };
    cc.addEventListener("pointerdown", (e) => {
      cancelPress();
      if (e.pointerType !== "touch" || !e.isPrimary) return;
      const [x, y] = local(e.clientX, e.clientY);
      const target = e.target as Element;
      press = { x: e.clientX, y: e.clientY, id: e.pointerId, t: window.setTimeout(() => { press = null; pressFired = true; suppressUntil.current = Date.now() + 800; openAt(x, y, target); }, 550) };
    });
    // Lifting the finger after a long press: no click, or it would land on the menu that just opened under it.
    cc.addEventListener("touchend", (e) => { if (pressFired) { pressFired = false; e.preventDefault(); } }, { passive: false });
    cc.addEventListener("pointermove", (e) => { if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancelPress(); });
    for (const t of ["pointerup", "pointercancel"] as const) cc.addEventListener(t, cancelPress);
    // A second finger (pinch) cancels it too.
    cc.addEventListener("touchstart", (e) => { if (e.touches.length > 1) cancelPress(); }, { passive: true });

    map.on("movestart", () => setMenu(null));
    cc.addEventListener("keydown", (e) => {
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
        e.preventDefault();
        const c = map.getContainer();
        openAt(c.clientWidth / 2, c.clientHeight / 2, null);
      }
    });
  };

  /** True while a click belongs to the menu or to measuring, so the page shouldn't treat it as a pick. */
  const skipClick = () => Date.now() < suppressUntil.current || performance.now() - consumedAt.current < 150 || (!!measureRef.current && !measureRef.current.to);
  const measuring = !!measure && !measure.to;
  /** A terrain marker tapped while measuring ends the measurement there. */
  const endAtFeature = (f: SiteTerrain) => {
    const ms = measureRef.current;
    if (!ms || ms.to) return false;
    const [lon, lat] = anchorOf(f);
    setMeasure({ ...ms, to: { lat, lon: continuousLon(lon), label: f.name }, live: null });
    return true;
  };

  // Close the menu on a press anywhere else.
  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => { if (!(e.target as Element).closest?.(".map-menu")) setMenu(null); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [menu]);

  // Draw the measurement line (a great circle) and its end points.
  useEffect(() => {
    const map = o.amRef.current?.map;
    if (!map || !o.ready) return;
    const end = measure ? measure.to ?? measure.live : null;
    const fc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
    if (measure) {
      fc.features.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [measure.from.lon, measure.from.lat] } });
      if (end) {
        fc.features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: greatCircle([measure.from.lon, measure.from.lat], [end.lon, end.lat]) } });
        fc.features.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [end.lon, end.lat] } });
      }
    }
    const src = map.getSource("measure") as GeoJSONSource | undefined;
    if (src) { src.setData(fc); return; }
    if (!measure) return;
    map.addSource("measure", { type: "geojson", data: fc });
    map.addLayer({ id: "measure-line", type: "line", source: "measure", filter: ["==", ["geometry-type"], "LineString"], paint: { "line-color": "#c2185b", "line-width": 2.5, "line-dasharray": [3, 2] } });
    map.addLayer({ id: "measure-pts", type: "circle", source: "measure", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 5, "circle-color": "#c2185b", "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
  }, [measure, o.ready]);

  // Esc ends measuring.
  useEffect(() => {
    if (!measure) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open], .map-menu")) setMeasure(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [!!measure]);

  const onAction = (a: MenuAction) => {
    const m = menu;
    setMenu(null);
    if (!m) return;
    const name = m.loc?.label ?? m.feature?.name ?? null;
    const map = o.amRef.current?.map;
    if (a.kind === "details") o.onLocation(a.id);
    else if (a.kind === "terrain") o.onTerrain(a.id);
    else if (a.kind === "sectional") setSecAt({ lat: m.lat, lon: m.lon, title: name ?? "Sectional at this point" });
    else if (a.kind === "chart" && m.loc) setChartFor(m.loc);
    else if (a.kind === "zoom") map?.easeTo({ center: [m.lon, m.lat], zoom: Math.min((map.getZoom() ?? 5) + 2, 12) });
    else if (a.kind === "measure") setMeasure({ from: { lat: m.lat, lon: m.lon, label: name }, to: null, live: null });
    else if (a.kind === "report") setReportAt({ lat: m.lat, lon: m.lon, loc: m.loc, feature: m.feature });
  };

  const end = measure ? measure.to ?? measure.live : null;
  const text = measure && end ? (() => {
    const nm = distanceNm(measure.from.lat, measure.from.lon, end.lat, end.lon);
    const brg = Math.round(bearingDeg(measure.from.lat, measure.from.lon, end.lat, end.lon)) % 360;
    return { nm: nm < 10 ? nm.toFixed(1) : `${Math.round(nm)}`, brg: `${String(brg).padStart(3, "0")}°`, back: `${String((brg + 180) % 360).padStart(3, "0")}°` };
  })() : null;
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const lonN = (lon: number) => ((lon + 540) % 360) - 180;

  const elements = (
    <>
      {menu && <MapMenu menu={menu} meta={o.meta} sectional={!!o.sectional} report={feedbackEnabled()} onAction={onAction} onClose={() => setMenu(null)} />}
      {measure && (
        <div class="measure-card" role="status" aria-live="polite">
          <div class="measure-text">
            <span class="muted small">From {measure.from.label ?? formatDM(measure.from.lat, measure.from.lon)}{measure.to ? <> to {measure.to.label ?? formatDM(measure.to.lat, measure.to.lon)}</> : null}</span>
            {text
              ? <strong>{text.nm} nm · {text.brg} true <span class="muted small">(back {text.back})</span></strong>
              : <strong>{coarse ? "Tap" : "Click"} the end point</strong>}
          </div>
          <button class="btn" onClick={() => setMeasure(null)}>{measure.to ? "Clear" : "Cancel"}</button>
        </div>
      )}
      {secAt && o.sectional && <SectionalModal layer={o.sectional} lat={secAt.lat} lon={secAt.lon} title={secAt.title} onClose={() => setSecAt(null)} />}
      {chartFor?.chart && o.meta && <ChartModal url={assetUrl(chartFor.chart.path)} title={chartFor.label} subtitle={`Chart Supplement Alaska, effective ${o.meta.chart_supplement.effective}`} onClose={() => setChartFor(null)} />}
      {reportAt && (
        <ReportDialog
          subject={reportAt.loc ? { kind: "location", id: reportAt.loc.id, name: reportAt.loc.label }
            : reportAt.feature ? { kind: "terrain", id: reportAt.feature.id, name: reportAt.feature.name }
            : { kind: "point", id: `${reportAt.lat.toFixed(5)}, ${lonN(reportAt.lon).toFixed(5)}`, name: formatDM(reportAt.lat, reportAt.lon) }}
          dataDate={reportAt.loc && o.meta ? `NASR ${o.meta.nasr.cycle}` : undefined}
          onClose={() => setReportAt(null)} />
      )}
    </>
  );

  return { attach, skipClick, endAtFeature, measuring, active: !!measure, elements };
}
