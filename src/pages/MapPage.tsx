import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { usePageReady, signalPageReady } from "../lib/pageReady.ts";
import type { Map as MlMap } from "maplibre-gl";
import { STREETS_NO_LABELS } from "../lib/tiles.ts";
import { createAlaskaMap, SECTIONAL_MIN_ZOOM, type AlaskaMap, type Basemap } from "../lib/map.ts";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL, loadData, type SiteMeta } from "../lib/data.ts";
import { continuousLon } from "../lib/rules.ts";
import { effectiveTheme } from "../lib/theme.ts";
import { storage } from "../lib/storage.ts";
import { useLast, usePresence } from "../lib/presence.ts";
import { Icon } from "../components/Icon.tsx";
import { LocationPanel } from "../components/LocationPanel.tsx";
import { AreaName, byAreaName } from "../components/AreaName.tsx";
import { PIN_GROUP, PIN_STYLE, shapePath, type PinGroup } from "../components/pins.ts";
import { MapMenu, type MenuAction, type MenuState } from "../components/MapMenu.tsx";
import { SectionalModal } from "../components/SectionalModal.tsx";
import { ChartModal } from "../components/ChartModal.tsx";
import { assetUrl } from "../lib/data.ts";
import { bearingDeg, compass, distanceNm, greatCircle, pointInGeometry } from "../lib/geo.ts";
import { formatDM } from "../components/MapMenu.tsx";
import { ReportDialog } from "../components/ReportProblem.tsx";
import { feedbackEnabled } from "../lib/feedback.ts";
import type { GeoJSONSource } from "maplibre-gl";

function selectedFromHash(): string | null {
  const q = location.hash.split("?")[1];
  return q ? new URLSearchParams(q).get("loc") : null;
}

const GROUPS = Object.keys(PIN_STYLE) as PinGroup[];

export function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(selectedFromHash);
  const [query, setQuery] = useState("");
  // Open on the first visit; after that, as the viewer last left it (desktop only, where it sits beside the map).
  // Open on a first visit (and when left open on desktop), except where a linked location would share the bottom of a narrow screen.
  const [showOptions, setShowOptions] = useState(() => {
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (selectedFromHash() && !desktop) return false;
    const v = storage.get("map.options");
    return v === null || (v === "open" && desktop);
  });
  const [topo, setTopo] = useState(() => storage.get("map.topo") !== "0");
  const [outlines, setOutlines] = useState(() => storage.get("map.outlines") !== "0");
  const [basemap, setBasemap] = useState<Basemap>(() => (["plain", "streets", "sectional"].includes(storage.get("map.basemap") ?? "") ? storage.get("map.basemap") : "plain") as Basemap);
  useEffect(() => storage.set("map.basemap", basemap), [basemap]);
  const [names, setNames] = useState(() => storage.get("map.names") !== "0");
  useEffect(() => storage.set("map.names", names ? "1" : "0"), [names]);
  const [outlineData, setOutlineData] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => storage.set("map.outlines", outlines ? "1" : "0"), [outlines]);
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}data/area-outlines.json`).then((r) => r.ok ? r.json() : null).then(setOutlineData, () => {}); }, []);
  useEffect(() => storage.set("map.topo", topo ? "1" : "0"), [topo]);
  useEffect(() => storage.set("map.options", showOptions ? "open" : "closed"), [showOptions]);
  // Every area and facility type starts checked; null means "not narrowed yet" (all shown, all boxes checked).
  const [areaSel, setAreas] = useState<Set<string> | null>(null);
  const [groupSel, setGroups] = useState<Set<PinGroup> | null>(null);
  const [globe, setGlobe] = useState(false);
  // Base map picker floats on the map; it closes on Escape or a tap elsewhere.
  const [baseOpen, setBaseOpen] = useState(false);
  const baseRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!baseOpen) return;
    const away = (e: Event) => { if (!baseRef.current?.contains(e.target as Node)) setBaseOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setBaseOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [baseOpen]);
  const [showSecondary, setShowSecondary] = useState(() => storage.get("map.secondary") === "1");
  useEffect(() => storage.set("map.secondary", showSecondary ? "1" : "0"), [showSecondary]);

  useEffect(() => { loadData().then(setData, (e) => { setError(String(e)); signalPageReady(); }); }, []);

  const visible = useMemo(() => {
    if (!data) return [];
    return data.locations.filter((l) =>
      l.id === selected || ( // a location picked from search always shows
        (showSecondary || l.tier !== "secondary") &&
        (!areaSel || (l.study_area && areaSel.has(l.study_area))) &&
        (!groupSel || groupSel.has(PIN_GROUP[l.facility_type]))));
  }, [data, areaSel, groupSel, showSecondary, selected]);
  const secondaryCount = useMemo(() => (data?.locations ?? []).filter((l) => l.tier === "secondary").length, [data]);

  const results = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!data || q.length < 2) return [];
    return data.locations
      .filter((l) => l.label.toUpperCase().includes(q) || l.faa_id?.startsWith(q) || l.icao_id?.startsWith(q))
      .slice(0, 8);
  }, [data, query]);

  const amRef = useRef<AlaskaMap | null>(null);
  const [ready, setReady] = useState(0);
  // Context menu, and the sectional or Chart Supplement it opens.
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [secAt, setSecAt] = useState<{ lat: number; lon: number; title: string } | null>(null);
  const [chartFor, setChartFor] = useState<SiteLocation | null>(null);
  const suppressClick = useRef(0);
  const [reportAt, setReportAt] = useState<{ lat: number; lon: number; loc: SiteLocation | null } | null>(null);
  // Measuring: from a point (or location) to wherever the pointer is, until the end is clicked or tapped.
  type End = { lat: number; lon: number; label: string | null };
  const [measure, setMeasure] = useState<{ from: End; to: End | null; live: End | null } | null>(null);
  const measureRef = useRef(measure);
  measureRef.current = measure;
  const openMenuRef = useRef<(x: number, y: number) => void>(() => {});
  openMenuRef.current = (x, y) => {
    const am = amRef.current;
    if (!am || !data) return;
    const id = am.pinAt(x, y, 12);
    const loc = id ? data.locations.find((l) => l.id === id) ?? null : null;
    const p = am.map.unproject([x, y]);
    const nearby = loc ? [] : visible
      .map((l) => ({ l, d: distanceNm(p.lat, p.lng, l.lat, continuousLon(l.lon)) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map(({ l, d }) => ({ loc: l, nm: Math.round(d), dir: compass(bearingDeg(p.lat, p.lng, l.lat, continuousLon(l.lon))) }));
    const area = loc ? null : (outlineData?.features.find((f) => pointInGeometry(p.lng, p.lat, f.geometry))?.properties?.code as string | undefined) ?? null;
    setMenu({ x, y, lat: loc ? loc.lat : p.lat, lon: loc ? continuousLon(loc.lon) : p.lng, loc, nearby, area });
  };
  useEffect(() => {
    if (!menu) return;
    const away = (e: Event) => { if (!(e.target as Element).closest?.(".map-menu")) setMenu(null); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [menu]);
  /** The end of a measurement at a screen point: snapped to a location within a few pixels, if there is one. */
  const endAt = (x: number, y: number): End => {
    const am = amRef.current!;
    const id = am.pinAt(x, y, 12);
    const l = id ? data?.locations.find((v) => v.id === id) : undefined;
    if (l) return { lat: l.lat, lon: continuousLon(l.lon), label: l.label };
    const p = am.map.unproject([x, y]);
    return { lat: p.lat, lon: p.lng, label: null };
  };
  // Draw the measurement line (a great circle) and its end points.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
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
  }, [measure, ready]);
  // Esc ends measuring.
  useEffect(() => {
    if (!measure) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open], .map-menu")) setMeasure(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [!!measure]);
  const measureEnd = measure ? measure.to ?? measure.live : null;
  const measureText = measure && measureEnd ? (() => {
    const nm = distanceNm(measure.from.lat, measure.from.lon, measureEnd.lat, measureEnd.lon);
    const brg = Math.round(bearingDeg(measure.from.lat, measure.from.lon, measureEnd.lat, measureEnd.lon)) % 360;
    return { nm: nm < 10 ? nm.toFixed(1) : `${Math.round(nm)}`, brg: `${String(brg).padStart(3, "0")}°`, back: `${String((brg + 180) % 360).padStart(3, "0")}°` };
  })() : null;
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  const onMenu = (a: MenuAction) => {
    const m = menu;
    setMenu(null);
    if (!m) return;
    if (a.kind === "details") openDetails(a.id);
    else if (a.kind === "sectional") setSecAt({ lat: m.lat, lon: m.lon, title: m.loc ? m.loc.label : "Sectional at this point" });
    else if (a.kind === "chart" && m.loc) setChartFor(m.loc);
    else if (a.kind === "zoom") mapRef.current?.easeTo({ center: [m.lon, m.lat], zoom: Math.min((mapRef.current?.getZoom() ?? 5) + 2, 12) });
    else if (a.kind === "measure") setMeasure({ from: { lat: m.lat, lon: m.lon, label: m.loc?.label ?? null }, to: null, live: null });
    else if (a.kind === "report") setReportAt({ lat: m.lat, lon: m.lon, loc: m.loc });
  };
  const [zoom, setZoom] = useState(0);

  // Create the map once data has loaded.
  useEffect(() => {
    if (!data || !el.current || amRef.current) return;
    let cancelled = false;
    createAlaskaMap(el.current, { topo, names }).then((am) => {
      if (cancelled) { am.destroy(); return; }
      amRef.current = am;
      mapRef.current = am.map;
      am.onPick((id, e) => {
        if (Date.now() < suppressClick.current) return;
        const ms = measureRef.current;
        if (ms && !ms.to) { setMeasure({ ...ms, to: endAt(e.point.x, e.point.y), live: null }); return; }
        if (id) openDetails(id);
      });
      am.map.on("mousemove", (e) => {
        const ms = measureRef.current;
        if (ms && !ms.to) setMeasure({ ...ms, live: endAt(e.point.x, e.point.y) });
      });
      // Context menu: right-click, the keyboard's menu key, or a long press on touch screens.
      const open = (x: number, y: number) => openMenuRef.current(x, y);
      am.map.on("contextmenu", (e) => {
        e.originalEvent.preventDefault();
        if (Date.now() < suppressClick.current) return; // a long press already opened it (Android fires both)
        open(e.point.x, e.point.y);
      });
      // Long press: a touch held still for about half a second.
      let press: { t: number; x: number; y: number; id: number } | null = null;
      const cancelPress = () => { if (press) window.clearTimeout(press.t); press = null; };
      const cc = am.map.getCanvasContainer();
      cc.addEventListener("pointerdown", (e) => {
        cancelPress();
        if (e.pointerType !== "touch" || !e.isPrimary) return;
        const r = am.map.getContainer().getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        press = { x: e.clientX, y: e.clientY, id: e.pointerId, t: window.setTimeout(() => { press = null; pressFired = true; suppressClick.current = Date.now() + 800; open(x, y); }, 550) };
      });
      // Lifting the finger after a long press: no click, or it would land on the menu that just opened under it.
      let pressFired = false;
      cc.addEventListener("touchend", (e) => { if (pressFired) { pressFired = false; e.preventDefault(); } }, { passive: false });
      cc.addEventListener("pointermove", (e) => { if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancelPress(); });
      for (const t of ["pointerup", "pointercancel"] as const) cc.addEventListener(t, cancelPress);
      // A second finger (pinch) cancels it too.
      cc.addEventListener("touchstart", (e) => { if (e.touches.length > 1) cancelPress(); }, { passive: true });
      am.map.on("movestart", () => setMenu(null));
      am.map.getCanvasContainer().addEventListener("keydown", (e) => {
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          const c = am.map.getContainer();
          open(c.clientWidth / 2, c.clientHeight / 2);
        }
      });
      am.enableHoverTags((id) => {
        const l = data.locations.find((x) => x.id === id);
        return l ? { name: l.label, code: l.faa_id ?? l.icao_id } : null;
      });
      setZoom(am.map.getZoom());
      am.map.on("zoomend", () => setZoom(am.map.getZoom()));
      setReady((n) => n + 1);
      // The map is ready once its first frame with pins has drawn.
      am.map.once("idle", () => signalPageReady());
    });
    return () => { cancelled = true; };
  }, [data]);

  // Remove the map when leaving the page.
  useEffect(() => () => { amRef.current?.destroy(); amRef.current = null; mapRef.current = null; }, []);

  // Update pins when filters change.
  useEffect(() => { amRef.current?.setPins(visible); }, [visible, ready]);

  // Selection: highlight, keep in URL, bring into view.
  useEffect(() => {
    const map = mapRef.current;
    if (map) amRef.current?.setRing(selected);
    const base = location.hash.split("?")[0] || "#/map";
    const next = selected ? `${base}?loc=${encodeURIComponent(selected)}` : base;
    if (location.hash !== next) history.replaceState(null, "", next);
    const loc = data?.locations.find((l) => l.id === selected);
    if (map && loc) {
      const narrow = window.matchMedia("(max-width: 1023px)").matches && !window.matchMedia("(max-height: 500px) and (min-width: 600px)").matches;
      // Panels float over the map: centre the pin in the part of the map they leave visible.
      // (The panel may not be mounted yet, so use the widths the CSS gives it: 360 px on desktop, max(280 px, 42%) in landscape.)
      const w = map.getContainer().clientWidth;
      const desktop = window.matchMedia("(min-width: 1024px)").matches;
      const left = desktop ? (map.getContainer().closest(".map-layout")?.querySelector<HTMLElement>(".map-options")?.offsetWidth ?? 0) : 0;
      const right = desktop ? 360 : Math.max(280, w * 0.42);
      map.easeTo({ center: [continuousLon(loc.lon), loc.lat], zoom: Math.max(map.getZoom(), 6), padding: narrow ? { bottom: map.getContainer().clientHeight * 0.45, top: 0, left: 0, right: 0 } : { top: 0, bottom: 0, left, right } });
    }
  }, [selected, ready, data]);

  useEffect(() => { if (ready) amRef.current?.setTopo(topo); }, [topo, ready]);
  const sectional = data?.meta.map_layers?.sectional ?? null;
  // A stored "sectional" choice falls back to plain where the layer isn't published.
  const shownBase: Basemap = basemap === "sectional" && !sectional ? "plain" : basemap;
  useEffect(() => { if (ready) amRef.current?.setBasemap(shownBase, sectional); }, [shownBase, sectional, ready]);
  useEffect(() => { if (ready) amRef.current?.setNames(names); }, [names, ready]);
  useEffect(() => { if (ready) amRef.current?.setAreaOutlines(outlineData, outlines); }, [outlines, outlineData, ready]);
  // On narrow screens only one sheet at a time: options and details share the bottom of the screen.
  const narrowNow = () => window.matchMedia("(max-width: 1023px)").matches;
  const openDetails = (id: string | null) => { if (id && narrowNow()) setShowOptions(false); setSelected(id); };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setProjection({ type: globe ? "globe" : "mercator" });
  }, [globe, ready]);

  const loc = data?.locations.find((l) => l.id === selected) ?? null;
  // Panels animate out: keep them mounted (with their last content) until the exit transition ends.
  const optsP = usePresence(showOptions);
  const detP = usePresence(!!loc);
  const shownLoc = useLast(loc);
  const areaCodes = useMemo(() => [...new Set((data?.locations ?? []).map((l) => l.study_area).filter(Boolean) as string[])].sort(byAreaName(data?.meta)), [data]);
  const toggle = <T,>(set: Set<T>, v: T) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); return n; };
  // Checking every box again returns to "all", which also keeps locations with no study area.
  const norm = <T,>(set: Set<T>, total: number) => (set.size === total ? null : set);
  const areas = areaSel ?? new Set(areaCodes);
  const groups = groupSel ?? new Set(GROUPS);

  if (error) return <div class="page"><h1>Map</h1><p>Could not load location data ({error}). Run <code>npm run data:build</code>.</p></div>;

  return (
    <div class={`map-layout${loc ? " has-panel" : ""}${showOptions ? " has-options" : ""}${measure && !measure.to ? " measuring" : ""}`} data-theme-hint={effectiveTheme()}>
      <div class="map-wrap">
        <div ref={el} class="map" role="region" aria-label="Map of Alaska study locations" />
        {shownBase === "sectional" && ready > 0 && !measure && zoom < SECTIONAL_MIN_ZOOM - 0.01 && (
          <button class="map-note" onClick={() => mapRef.current?.easeTo({ zoom: SECTIONAL_MIN_ZOOM })}>Zoom in to see the sectional</button>
        )}
        <div class={`basemap-ctl${baseOpen ? " open" : ""}`} ref={baseRef}>
          <button class="basemap-btn" aria-expanded={baseOpen} aria-controls="basemap-pop" onClick={() => setBaseOpen((o) => !o)} title="Base map">
            <Icon name="layers" /><span class="sr-only">Base map: </span><span class="basemap-cur">{shownBase === "plain" ? "Plain" : shownBase === "streets" ? "Streets" : "Sectional"}</span>
          </button>
          {baseOpen && (
            <div id="basemap-pop" class="basemap-pop" role="group" aria-label="Base map">
              <div class="seg" role="radiogroup" aria-label="Base map">
                <label><input type="radio" name="basemap" checked={shownBase === "plain"} onChange={() => setBasemap("plain")} />Plain</label>
                <label><input type="radio" name="basemap" checked={shownBase === "streets"} onChange={() => setBasemap("streets")} />Streets</label>
                {sectional && <label><input type="radio" name="basemap" checked={shownBase === "sectional"} onChange={() => setBasemap("sectional")} />Sectional</label>}
              </div>
              {shownBase === "plain" && <p class="muted small">Natural Earth land and water.</p>}
              {shownBase === "streets" && <p class="muted small">OpenStreetMap{STREETS_NO_LABELS ? " (CARTO, no labels)" : ""}, shaded by the topographic layer when it's on. Zoom in for streets.</p>}
              {shownBase === "sectional" && sectional && (
                <p class="muted small">{sectional.status !== "approved" && <><span class="badge draft">Draft</span>{" "}</>}<a href={sectional.page} target="_blank" rel="noopener">{sectional.title}</a>, unmodified, for reference. Not for navigation.</p>
              )}
            </div>
          )}
        </div>
        <div class="map-tools">
          <div class="map-search">
            <Icon name="search" />
            <label class="sr-only" for="map-q">Search by name, FAA ID or ICAO ID</label>
            <input id="map-q" class="field" type="search" placeholder="Name, FAA or ICAO ID" value={query} autocomplete="off"
              onInput={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { openDetails(results[0].id); setQuery(""); } }} />
            {results.length > 0 && (
              <ul class="search-results" role="listbox" aria-label="Search results">
                {results.map((r) => (
                  <li key={r.id}>
                    <button role="option" aria-selected="false" onClick={() => { openDetails(r.id); setQuery(""); }}>
                      <span style="flex:1">{r.label}<span class="muted" style="display:block;font-size:12px">{FACILITY_LABEL[r.facility_type]}</span></span>
                      <span class="mono">{r.faa_id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button class="btn map-options-btn" aria-expanded={showOptions} aria-controls="map-options" onClick={() => { if (!showOptions && narrowNow()) setSelected(null); setShowOptions(!showOptions); }}>
            <Icon name="adjustments" /> Map options{areaSel || groupSel ? " (filtered)" : ""}
          </button>
        </div>
      </div>
      {optsP.mounted && (
        <aside id="map-options" class={`map-options ${optsP.phase}`} aria-label="Map options">
          <button class="sheet-close" onClick={() => setShowOptions(false)} aria-label="Close map options"><Icon name="x" /></button>
          <div class="sheet-body">
          <div class="sheet-handle" aria-hidden="true" />
          <div class="panel-head">
            <h2>Map options</h2>
            <button class="icon-btn head-close" onClick={() => setShowOptions(false)} aria-label="Close map options"><Icon name="x" /></button>
          </div>
          <section>
            <h3>Layers</h3>
            <label class="switch"><input type="checkbox" checked={topo} onChange={(e) => setTopo(e.currentTarget.checked)} />Topographic shading</label>
            <label class="switch"><input type="checkbox" checked={names} onChange={(e) => setNames(e.currentTarget.checked)} />Water and mountain names</label>
            <label class="switch"><input type="checkbox" checked={outlines} onChange={(e) => setOutlines(e.currentTarget.checked)} />Study area outlines (approximate)</label>
            {outlines && <p class="muted small">General areas drawn from the study locations, not official forecast-zone boundaries.</p>}
            {secondaryCount > 0 && (
              <label class="switch"><input type="checkbox" checked={showSecondary} onChange={(e) => setShowSecondary(e.currentTarget.checked)} />Supplementary locations ({secondaryCount})</label>
            )}
          </section>
          <section>
            <h3>View</h3>
            <div class="seg" role="radiogroup" aria-label="Projection">
              <label><input type="radio" name="proj" checked={!globe} onChange={() => setGlobe(false)} /><Icon name="map" /> Flat</label>
              <label><input type="radio" name="proj" checked={globe} onChange={() => setGlobe(true)} /><Icon name="world" /> Globe</label>
            </div>
          </section>
          <section>
            <div class="row" style="justify-content:space-between">
              <h3>Facility types</h3>
              <button class="link-btn" onClick={() => setGroups(groups.size === GROUPS.length ? new Set() : null)}>
                {groups.size === GROUPS.length ? "Clear" : "All types"}
              </button>
            </div>
            <fieldset class="chips chip-grid">
              <legend class="sr-only">Facility types</legend>
              {GROUPS.map((g) => (
                <label class="chip" key={g}>
                  <input type="checkbox" checked={groups.has(g)} onChange={() => setGroups(norm(toggle(groups, g), GROUPS.length))} />
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d={shapePath(PIN_STYLE[g].shape)} fill={PIN_STYLE[g].shape === "ring" ? "none" : PIN_STYLE[g].color} stroke={PIN_STYLE[g].color} stroke-width={PIN_STYLE[g].shape === "ring" ? 2 : 0} /></svg>
                  {PIN_STYLE[g].label}
                </label>
              ))}
            </fieldset>
          </section>
          <section>
            <div class="row" style="justify-content:space-between">
              <h3>Study areas</h3>
              <button class="link-btn" onClick={() => setAreas(areas.size === areaCodes.length ? new Set() : null)}>
                {areas.size === areaCodes.length ? "Clear" : "All areas"}
              </button>
            </div>
            <fieldset class="chips chip-list">
              <legend class="sr-only">Study areas</legend>
              {areaCodes.map((a) => (
                <label class="chip area-chip" key={a}><input type="checkbox" checked={areas.has(a)} onChange={() => setAreas(norm(toggle(areas, a), areaCodes.length))} /><AreaName code={a} meta={data?.meta} /></label>
              ))}
            </fieldset>
          </section>
          <p class="muted small" role="status">{visible.length} of {data?.locations.length ?? 0} locations shown</p>
          </div>
        </aside>
      )}
      {menu && <MapMenu menu={menu} meta={data?.meta} sectional={!!sectional} report={feedbackEnabled()} onAction={onMenu} onClose={() => setMenu(null)} />}
      {measure && (
        <div class="measure-card" role="status" aria-live="polite">
          <div class="measure-text">
            <span class="muted small">From {measure.from.label ?? formatDM(measure.from.lat, measure.from.lon)}{measure.to ? <> to {measure.to.label ?? formatDM(measure.to.lat, measure.to.lon)}</> : null}</span>
            {measureText
              ? <strong>{measureText.nm} nm · {measureText.brg} true <span class="muted small">(back {measureText.back})</span></strong>
              : <strong>{coarse ? "Tap" : "Click"} the end point</strong>}
          </div>
          <button class="btn" onClick={() => setMeasure(null)}>{measure.to ? "Clear" : "Cancel"}</button>
        </div>
      )}
      {reportAt && (
        <ReportDialog
          subject={reportAt.loc ? { kind: "location", id: reportAt.loc.id, name: reportAt.loc.label } : { kind: "point", id: `${reportAt.lat.toFixed(5)}, ${(((reportAt.lon + 540) % 360) - 180).toFixed(5)}`, name: formatDM(reportAt.lat, reportAt.lon) }}
          dataDate={data ? `NASR ${data.meta.nasr.cycle}` : undefined}
          onClose={() => setReportAt(null)} />
      )}
      {secAt && sectional && <SectionalModal layer={sectional} lat={secAt.lat} lon={secAt.lon} title={secAt.title} onClose={() => setSecAt(null)} />}
      {chartFor?.chart && data && <ChartModal url={assetUrl(chartFor.chart.path)} title={chartFor.label} subtitle={`Chart Supplement Alaska, effective ${data.meta.chart_supplement.effective}`} onClose={() => setChartFor(null)} />}
      {detP.mounted && shownLoc && data && <LocationPanel loc={shownLoc} meta={data.meta} phase={detP.phase} onClose={() => setSelected(null)} />}
    </div>
  );
}
