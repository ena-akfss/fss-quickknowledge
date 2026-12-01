import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Map as MlMap, GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre 6 ships its worker as a separate module; Vite copies it and gives a URL relative to the build.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL, loadData, type SiteMeta } from "../lib/data.ts";
import { continuousLon } from "../lib/rules.ts";
import { effectiveTheme } from "../lib/theme.ts";
import { Icon } from "../components/Icon.tsx";
import { LocationPanel } from "../components/LocationPanel.tsx";
import { PIN_GROUP, PIN_STYLE, pinImage, shapePath, type PinGroup } from "../components/pins.ts";

// Continuous longitudes: the western Aleutians (east of 180°) sit at < -180.
const ALASKA_BOUNDS: [[number, number], [number, number]] = [[-189, 50.5], [-129, 71.8]];

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function selectedFromHash(): string | null {
  const q = location.hash.split("?")[1];
  return q ? new URLSearchParams(q).get("loc") : null;
}

export function MapPage() {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(selectedFromHash);
  const [query, setQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [areas, setAreas] = useState<Set<string>>(new Set());
  const [groups, setGroups] = useState<Set<PinGroup>>(new Set());
  const [globe, setGlobe] = useState(false);

  useEffect(() => { loadData().then(setData, (e) => setError(String(e))); }, []);

  const visible = useMemo(() => {
    if (!data) return [];
    return data.locations.filter((l) =>
      (areas.size === 0 || (l.study_area && areas.has(l.study_area))) &&
      (groups.size === 0 || groups.has(PIN_GROUP[l.facility_type])));
  }, [data, areas, groups]);

  const results = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!data || q.length < 2) return [];
    return data.locations
      .filter((l) => l.name.toUpperCase().includes(q) || l.faa_id?.startsWith(q) || l.icao_id?.startsWith(q))
      .slice(0, 8);
  }, [data, query]);

  // Create the map once data has loaded.
  useEffect(() => {
    if (!data || !el.current || mapRef.current) return;
    let cancelled = false;
    (async () => {
      const [maplibregl, basemap] = await Promise.all([
        import("maplibre-gl"),
        import("../assets/basemap.json").then((m) => m.default),
      ]);
      if (cancelled || !el.current) return;
      maplibregl.setWorkerUrl(workerUrl);
      const map = new maplibregl.Map({
        container: el.current,
        style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": cssVar("--map-water") } }] },
        bounds: ALASKA_BOUNDS,
        fitBoundsOptions: { padding: 24 },
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        renderWorldCopies: true,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: "Natural Earth (public domain) · FAA NASR" }), "bottom-right");
      mapRef.current = map;
      (window as unknown as { __qk: unknown }).__qk = { map };

      map.on("load", () => {
        map.addSource("land", { type: "geojson", data: basemap as unknown as GeoJSON.FeatureCollection });
        map.addLayer({ id: "land", type: "fill", source: "land", paint: { "fill-color": ["case", ["get", "alaska"], cssVar("--map-land"), cssVar("--map-land-other")], "fill-outline-color": "rgba(0,0,0,0)" } });
        for (const g of Object.keys(PIN_STYLE) as PinGroup[]) map.addImage(`pin-${g}`, pinImage(g), { pixelRatio: 2 });
        map.addSource("locs", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "sel", type: "circle", source: "locs", filter: ["==", ["get", "id"], ""],
          paint: { "circle-radius": 14, "circle-color": "rgba(0,0,0,0)", "circle-stroke-width": 3, "circle-stroke-color": cssVar("--accent") },
        });
        map.addLayer({
          id: "pins", type: "symbol", source: "locs",
          layout: { "icon-image": ["concat", "pin-", ["get", "group"]], "icon-allow-overlap": true, "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.75, 8, 1.1] },
        });
        map.on("click", "pins", (e: { features?: { properties?: Record<string, unknown> }[] }) => { const id = e.features?.[0]?.properties?.id; if (id) setSelected(String(id)); });
        map.on("mouseenter", "pins", () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", "pins", () => (map.getCanvas().style.cursor = ""));
        setReady((n) => n + 1);
      });
    })();
    return () => { cancelled = true; };
  }, [data]);

  const [ready, setReady] = useState(0);
  // Remove the map when leaving the page.
  useEffect(() => () => { mapRef.current?.remove(); mapRef.current = null; }, []);

  // Update pins when filters change.
  useEffect(() => {
    const src = mapRef.current?.getSource("locs") as GeoJSONSource | undefined;
    src?.setData({
      type: "FeatureCollection",
      features: visible.map((l) => ({
        type: "Feature",
        properties: { id: l.id, group: PIN_GROUP[l.facility_type] },
        geometry: { type: "Point", coordinates: [continuousLon(l.lon), l.lat] },
      })),
    });
  }, [visible, ready]);

  // Selection: highlight, keep in URL, bring into view.
  useEffect(() => {
    const map = mapRef.current;
    if (map?.getLayer("sel")) map.setFilter("sel", ["==", ["get", "id"], selected ?? ""]);
    const base = location.hash.split("?")[0] || "#/map";
    const next = selected ? `${base}?loc=${encodeURIComponent(selected)}` : base;
    if (location.hash !== next) history.replaceState(null, "", next);
    const loc = data?.locations.find((l) => l.id === selected);
    if (map && loc) {
      const narrow = window.matchMedia("(max-width: 1023px)").matches && !window.matchMedia("(max-height: 500px) and (min-width: 600px)").matches;
      map.easeTo({ center: [continuousLon(loc.lon), loc.lat], zoom: Math.max(map.getZoom(), 6), padding: narrow ? { bottom: map.getContainer().clientHeight * 0.45, top: 0, left: 0, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 } });
    }
  }, [selected, ready, data]);

  // Resize the map when the side panel opens or closes.
  useEffect(() => { requestAnimationFrame(() => mapRef.current?.resize()); }, [selected]);

  // Follow theme changes.
  useEffect(() => {
    const restyle = () => {
      const map = mapRef.current;
      if (!map?.getLayer("land")) return;
      map.setPaintProperty("bg", "background-color", cssVar("--map-water"));
      map.setPaintProperty("land", "fill-color", ["case", ["get", "alaska"], cssVar("--map-land"), cssVar("--map-land-other")]);
      map.setPaintProperty("sel", "circle-stroke-color", cssVar("--accent"));
    };
    const obs = new MutationObserver(restyle);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener?.("change", restyle);
    return () => { obs.disconnect(); mq.removeEventListener?.("change", restyle); };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.setProjection({ type: globe ? "globe" : "mercator" });
  }, [globe, ready]);

  const loc = data?.locations.find((l) => l.id === selected) ?? null;
  const areaCodes = useMemo(() => [...new Set((data?.locations ?? []).map((l) => l.study_area).filter(Boolean) as string[])].sort(), [data]);
  const toggle = <T,>(set: Set<T>, v: T) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); return n; };

  if (error) return <div class="page"><h1>Map</h1><p>Could not load location data ({error}). Run <code>npm run data:build</code>.</p></div>;

  return (
    <div class={`map-layout${loc ? " has-panel" : ""}`} data-theme-hint={effectiveTheme()}>
      <div class="map-wrap">
        <div ref={el} class="map" role="region" aria-label="Map of Alaska study locations" />
        <div class="map-tools">
          <div class="map-search">
            <Icon name="search" />
            <label class="sr-only" for="map-q">Search by name, FAA ID or ICAO ID</label>
            <input id="map-q" class="field" type="search" placeholder="Name, FAA or ICAO ID" value={query} autocomplete="off"
              onInput={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { setSelected(results[0].id); setQuery(""); } }} />
            {results.length > 0 && (
              <ul class="search-results" role="listbox" aria-label="Search results">
                {results.map((r) => (
                  <li key={r.id}>
                    <button role="option" aria-selected="false" onClick={() => { setSelected(r.id); setQuery(""); }}>
                      <span style="flex:1">{r.name}<span class="muted" style="display:block;font-size:12px">{FACILITY_LABEL[r.facility_type]}</span></span>
                      <span class="mono">{r.faa_id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button class="btn" aria-expanded={showFilters} aria-controls="map-filters" onClick={() => setShowFilters(!showFilters)}>
            <Icon name="filter" /> Filters{areas.size + groups.size ? ` (${areas.size + groups.size})` : ""}
          </button>
          <button class="btn" aria-pressed={globe} onClick={() => setGlobe(!globe)} title="Switch between flat and globe view">
            <Icon name={globe ? "map" : "world"} /> {globe ? "Flat" : "Globe"}
          </button>
          {showFilters && (
            <div id="map-filters" class="filters">
              <fieldset>
                <legend>Study area</legend>
                {areaCodes.map((a) => (
                  <label class="chip" key={a}><input type="checkbox" checked={areas.has(a)} onChange={() => setAreas(toggle(areas, a))} /><span class="mono">{a}</span></label>
                ))}
                {areaCodes.length === 0 && <span class="muted">No areas assigned yet</span>}
              </fieldset>
              <fieldset>
                <legend>Facility type</legend>
                {(Object.keys(PIN_STYLE) as PinGroup[]).map((g) => (
                  <label class="chip" key={g}><input type="checkbox" checked={groups.has(g)} onChange={() => setGroups(toggle(groups, g))} />{PIN_STYLE[g].label}</label>
                ))}
              </fieldset>
              <p class="muted" style="margin:0;font-size:13px">{visible.length} of {data?.locations.length ?? 0} shown</p>
            </div>
          )}
        </div>
        <div class="legend" aria-label="Map legend">
          {(Object.keys(PIN_STYLE) as PinGroup[]).map((g) => (
            <span key={g}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={shapePath(PIN_STYLE[g].shape)} fill={PIN_STYLE[g].shape === "ring" ? "none" : PIN_STYLE[g].color} stroke={PIN_STYLE[g].color} stroke-width={PIN_STYLE[g].shape === "ring" ? 2 : 0} /></svg>
              {PIN_STYLE[g].label}
            </span>
          ))}
        </div>
      </div>
      {loc && data && <LocationPanel loc={loc} meta={data.meta} onClose={() => setSelected(null)} />}
    </div>
  );
}
