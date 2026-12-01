import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Map as MlMap } from "maplibre-gl";
import { createAlaskaMap, type AlaskaMap } from "../lib/map.ts";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL, loadData, type SiteMeta } from "../lib/data.ts";
import { continuousLon } from "../lib/rules.ts";
import { effectiveTheme } from "../lib/theme.ts";
import { storage } from "../lib/storage.ts";
import { Icon } from "../components/Icon.tsx";
import { LocationPanel } from "../components/LocationPanel.tsx";
import { PIN_GROUP, PIN_STYLE, shapePath, type PinGroup } from "../components/pins.ts";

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
  const [showSecondary, setShowSecondary] = useState(() => storage.get("map.secondary") === "1");
  useEffect(() => storage.set("map.secondary", showSecondary ? "1" : "0"), [showSecondary]);

  useEffect(() => { loadData().then(setData, (e) => setError(String(e))); }, []);

  const visible = useMemo(() => {
    if (!data) return [];
    return data.locations.filter((l) =>
      l.id === selected || ( // a location picked from search always shows
        (showSecondary || l.tier !== "secondary") &&
        (areas.size === 0 || (l.study_area && areas.has(l.study_area))) &&
        (groups.size === 0 || groups.has(PIN_GROUP[l.facility_type]))));
  }, [data, areas, groups, showSecondary, selected]);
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

  // Create the map once data has loaded.
  useEffect(() => {
    if (!data || !el.current || amRef.current) return;
    let cancelled = false;
    createAlaskaMap(el.current).then((am) => {
      if (cancelled) { am.destroy(); return; }
      amRef.current = am;
      mapRef.current = am.map;
      am.onPick((id) => { if (id) setSelected(id); });
      am.enableHoverTags((id) => {
        const l = data.locations.find((x) => x.id === id);
        return l ? { name: l.label, code: l.faa_id ?? l.icao_id } : null;
      });
      setReady((n) => n + 1);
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
      map.easeTo({ center: [continuousLon(loc.lon), loc.lat], zoom: Math.max(map.getZoom(), 6), padding: narrow ? { bottom: map.getContainer().clientHeight * 0.45, top: 0, left: 0, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 } });
    }
  }, [selected, ready, data]);

  // Resize the map when the side panel opens or closes.
  useEffect(() => { requestAnimationFrame(() => mapRef.current?.resize()); }, [selected]);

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
                      <span style="flex:1">{r.label}<span class="muted" style="display:block;font-size:12px">{FACILITY_LABEL[r.facility_type]}</span></span>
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
              {secondaryCount > 0 && (
                <label class="switch"><input type="checkbox" checked={showSecondary} onChange={(e) => setShowSecondary(e.currentTarget.checked)} />Show secondary locations ({secondaryCount})</label>
              )}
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
