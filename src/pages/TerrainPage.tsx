import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { signalPageReady } from "../lib/pageReady.ts";
import { createAlaskaMap, type AlaskaMap } from "../lib/map.ts";
import { addTerrainLayers, KIND_LABEL, type TerrainLayers } from "../lib/terrainLayers.ts";
import { terrainFacts } from "../lib/terrainFacts.ts";
import type { SiteLocation, SiteTerrain, TerrainKind } from "../data/types.ts";
import { assetUrl, loadData, type SiteMeta } from "../lib/data.ts";
import { storage } from "../lib/storage.ts";
import { useLast, usePresence } from "../lib/presence.ts";
import { Icon } from "../components/Icon.tsx";
import { ReportProblem } from "../components/ReportProblem.tsx";
import { StatusBadge } from "../components/StatusBadge.tsx";
import { AreaName } from "../components/AreaName.tsx";
import { anchorOf } from "../lib/terrainLayers.ts";
import { loadTerrain, useMapMenu } from "../components/useMapMenu.tsx";

/** Layer switches, in the order the brief lists them. Water covers bays, sounds and lakes. */
const LAYERS: { key: TerrainKind | "lake"; label: string }[] = [
  { key: "range", label: "Mountain ranges" },
  { key: "peak", label: "Peaks and volcanoes" },
  { key: "pass", label: "Passes" },
  { key: "river", label: "Rivers" },
  { key: "water", label: "Bays, sounds and lakes" },
  { key: "place", label: "Weather place names (AAWU)" },
];
const kindsOf = (layers: Set<string>): Set<TerrainKind> => {
  const k = new Set<TerrainKind>(layers as Set<TerrainKind>);
  if (layers.has("water")) k.add("lake");
  return k;
};

/** Preset views. 3D adds tilt and a slight rotation. */
const PRESETS = {
  alaska: { label: "All Alaska" },
  "alaska-range": { label: "Alaska Range", center: [-150.6, 63.0] as [number, number], zoom: 6.6, pitch: 62, bearing: -15 },
  "cook-inlet": { label: "Cook Inlet", center: [-151.3, 60.7] as [number, number], zoom: 6.6, pitch: 55, bearing: 15 },
};
type PresetKey = keyof typeof PRESETS;

function featureFromHash(): string | null {
  const q = location.hash.split("?")[1];
  return q ? new URLSearchParams(q).get("f") : null;
}

export function TerrainPage() {
  const el = useRef<HTMLDivElement>(null);
  const amRef = useRef<AlaskaMap | null>(null);
  const tlRef = useRef<TerrainLayers | null>(null);
  const [ready, setReady] = useState(0);
  const [data, setData] = useState<{ locations: SiteLocation[]; meta: SiteMeta; terrain: SiteTerrain[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<string | null>(featureFromHash);
  const [showOptions, setShowOptions] = useState(() => storage.get("terrain.options") === "open" && window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => storage.set("terrain.options", showOptions ? "open" : "closed"), [showOptions]);
  const [layers, setLayers] = useState<Set<string>>(() => {
    try { const v = storage.get("terrain.layers"); if (v) return new Set(JSON.parse(v) as string[]); } catch { /* default */ }
    return new Set(LAYERS.map((l) => l.key));
  });
  useEffect(() => storage.set("terrain.layers", JSON.stringify([...layers])), [layers]);
  const [showLocs, setShowLocs] = useState(() => storage.get("terrain.locs") === "1");
  useEffect(() => storage.set("terrain.locs", showLocs ? "1" : "0"), [showLocs]);
  const [topo, setTopo] = useState(() => storage.get("terrain.topo") !== "0");
  useEffect(() => storage.set("terrain.topo", topo ? "1" : "0"), [topo]);
  const [names, setNames] = useState(() => storage.get("terrain.names") !== "0");
  useEffect(() => storage.set("terrain.names", names ? "1" : "0"), [names]);

  // 3D: loaded only on request.
  const [is3d, setIs3d] = useState(false);
  const [exaggeration, setExaggeration] = useState(1.5);
  const [pitch, setPitch] = useState(0);
  const [bearing, setBearing] = useState(0);

  // Approximate study-area outlines, for the map menu.
  const [outlines, setOutlines] = useState<GeoJSON.FeatureCollection | null>(null);
  useEffect(() => { fetch(assetUrl("data/area-outlines.json")).then((r) => (r.ok ? r.json() : null)).then(setOutlines, () => {}); }, []);

  useEffect(() => {
    Promise.all([loadData(), loadTerrain()])
      .then(([d, terrain]) => setData({ ...d, terrain }), (e) => { setError(String(e)); signalPageReady(); });
  }, []);

  const kinds = useMemo(() => kindsOf(layers), [layers]);
  // The whole state, always (the owner removed the study-area filter).
  const visible = useMemo(() => (data?.terrain ?? []).filter((f) => kinds.has(f.kind)), [data, kinds]);
  const primaryLocs = useMemo(() => (data?.locations ?? []).filter((l) => l.tier !== "secondary"), [data]);

  // ---- Map ----
  useEffect(() => {
    if (!data || !el.current || amRef.current) return;
    let cancelled = false;
    createAlaskaMap(el.current, { topo, names: false, orbit: true, attribution: "Natural Earth (public domain) · USGS GNIS · FAA NASR · NWS AAWU" }).then(async (am) => {
      if (cancelled) { am.destroy(); return; }
      amRef.current = am;
      menuApi.current.attach(am);
      const tl = await addTerrainLayers(am);
      tlRef.current = tl;
      tl.onPick((id) => {
        // While measuring, a feature marker ends the measurement there.
        const f = id ? data.terrain.find((x) => x.id === id) : undefined;
        if (f && menuApi.current.endAtFeature(f)) return;
        if (menuApi.current.skipClick()) return;
        setSelected(id);
      });
      // Study location pins (when shown) name themselves on hover, as on the Map page.
      am.enableHoverTags((id) => {
        const l = data.locations.find((x) => x.id === id);
        return l ? { name: l.label, code: l.faa_id ?? l.icao_id } : null;
      }, { clickable: false });
      am.map.on("rotate", () => setBearing(Math.round(am.map.getBearing())));
      am.map.on("pitch", () => setPitch(Math.round(am.map.getPitch())));
      setReady((n) => n + 1);
      am.map.once("idle", () => signalPageReady());
    });
    return () => { cancelled = true; };
  }, [data]);
  useEffect(() => () => { tlRef.current?.destroy(); amRef.current?.destroy(); amRef.current = null; tlRef.current = null; }, []);

  useEffect(() => { if (ready) tlRef.current?.setFeatures(visible); }, [visible, ready]);
  useEffect(() => { if (ready) amRef.current?.setPins(showLocs ? primaryLocs : []); }, [showLocs, primaryLocs, ready]);
  useEffect(() => { if (ready) amRef.current?.setTopo(topo); }, [topo, ready]);
  // Background names (Natural Earth) skip anything the terrain layers already label.
  useEffect(() => { if (ready) amRef.current?.setNames(names, new Set((data?.terrain ?? []).map((f) => f.name.toLowerCase()))); }, [names, ready]);
  useEffect(() => { if (ready) tlRef.current?.setSelected(selected); }, [selected, ready]);
  // Keep the selected feature in the URL (#/terrain?f=<id>), so the Map page's menu can link to it.
  useEffect(() => {
    if (!data) return;
    const base = location.hash.split("?")[0] || "#/terrain";
    const want = selected ? `${base}?f=${encodeURIComponent(selected)}` : base;
    if (location.hash !== want) history.replaceState(history.state, "", want);
  }, [selected, data]);
  // A feature given in the URL: bring it into view once the map is ready.
  useEffect(() => {
    if (!ready || !data) return;
    const f = data.terrain.find((x) => x.id === featureFromHash());
    if (f) { const [lon, lat] = anchorOf(f); amRef.current?.map.jumpTo({ center: [lon, lat], zoom: Math.max(amRef.current.map.getZoom(), 7) }); }
  }, [ready]);

  // Context menu, measuring, and the sectional and report form it opens.
  const menuApi = useRef<ReturnType<typeof useMapMenu>>(null!);
  const mm = useMapMenu({
    amRef, ready, locations: data?.locations ?? [], nearbyLocations: primaryLocs, terrain: data?.terrain ?? null,
    outlines, meta: data?.meta, sectional: data?.meta.map_layers?.sectional ?? null,
    onLocation: (id) => { location.hash = `#/map?loc=${encodeURIComponent(id)}`; },
    onTerrain: (id) => {
      setSelected(id);
      const f = data?.terrain.find((x) => x.id === id);
      if (f) { const [lon, lat] = anchorOf(f); amRef.current?.map.easeTo({ center: [lon, lat], zoom: Math.max(amRef.current.map.getZoom(), 7) }); }
    },
    featureFromElement: (el) => (el?.closest?.(".tf") as HTMLElement | null)?.dataset.id ?? null,
  });
  menuApi.current = mm;

  // 3D on and off, and the exaggeration.
  useEffect(() => { if (ready) void tlRef.current?.set3d(is3d, exaggeration); }, [is3d, ready]);
  useEffect(() => { if (ready && is3d) amRef.current?.map.setTerrain({ source: "dem3d", exaggeration }); }, [exaggeration]);

  const goPreset = (k: PresetKey) => {
    const map = amRef.current?.map;
    if (!map) return;
    const p = PRESETS[k];
    if (!("center" in p)) {
      const cam = map.cameraForBounds([[-189, 50.5], [-129, 71.8]], { padding: 24 });
      map.flyTo({ center: cam?.center ?? [-155, 62], zoom: cam?.zoom ?? 3, pitch: 0, bearing: 0 });
    } else map.flyTo({ center: p.center, zoom: p.zoom, pitch: is3d ? p.pitch : 0, bearing: is3d ? p.bearing : 0 });
  };

  const narrowNow = () => window.matchMedia("(max-width: 1023px)").matches;
  const feature = data?.terrain.find((f) => f.id === selected) ?? null;
  const optsP = usePresence(showOptions);
  const detP = usePresence(!!feature);
  const shown = useLast(feature);
  const toggle = (k: string) => { const n = new Set(layers); n.has(k) ? n.delete(k) : n.add(k); setLayers(n); };

  if (error) return <div class="page"><h1>Terrain</h1><p>Could not load terrain data ({error}). Run <code>npm run data:build</code>.</p></div>;
  const empty = data && data.terrain.length === 0;

  return (
    <div class={`map-layout terrain${feature ? " has-panel" : ""}${showOptions ? " has-options" : ""}${mm.measuring ? " measuring" : ""}`}>
      <div class="map-wrap">
        <div ref={el} class="map" role="region" aria-label="Terrain map of Alaska" />
        <div class="map-tools">
          <button class="btn map-options-btn" aria-expanded={showOptions} aria-controls="terrain-options" onClick={() => { if (!showOptions && narrowNow()) setSelected(null); setShowOptions(!showOptions); }}>
            <Icon name="adjustments" /> Terrain options
          </button>
        </div>
        {empty && (
          <div class="quiz-card" role="status">
            <div class="prompt">No terrain features yet</div>
            <p class="muted small">Terrain features appear here once they're reviewed and approved.</p>
          </div>
        )}
        <MapHints is3d={is3d} />
      </div>
      {mm.elements}
      {optsP.mounted && (
        <aside id="terrain-options" class={`map-options ${optsP.phase}`} aria-label="Terrain options">
          <button class="sheet-close" onClick={() => setShowOptions(false)} aria-label="Close terrain options"><Icon name="x" /></button>
          <div class="sheet-body">
          <div class="sheet-handle" aria-hidden="true" />
          <div class="panel-head">
            <h2>Terrain options</h2>
            <button class="icon-btn head-close" onClick={() => setShowOptions(false)} aria-label="Close terrain options"><Icon name="x" /></button>
          </div>
          <section>
            <h3>Layers</h3>
            {LAYERS.map((l) => (
              <label class="switch" key={l.key}><input type="checkbox" checked={layers.has(l.key)} onChange={() => toggle(l.key)} />{l.label}</label>
            ))}
            <label class="switch"><input type="checkbox" checked={showLocs} onChange={(e) => setShowLocs(e.currentTarget.checked)} />Study locations</label>
            <label class="switch"><input type="checkbox" checked={topo} onChange={(e) => setTopo(e.currentTarget.checked)} />Topographic shading</label>
            <label class="switch"><input type="checkbox" checked={names} onChange={(e) => setNames(e.currentTarget.checked)} />Other water and mountain names</label>
          </section>
            <p class="muted small">{visible.length} features shown</p>
          <section>
            <h3>View</h3>
            <div class="seg" role="radiogroup" aria-label="2D or 3D">
              <label><input type="radio" name="dim" checked={!is3d} onChange={() => setIs3d(false)} /><Icon name="map" /> 2D</label>
              <label><input type="radio" name="dim" checked={is3d} onChange={() => setIs3d(true)} /><Icon name="mountain" /> 3D</label>
            </div>
            {is3d && (
              <div class="ctl-3d">
                <label class="range-row" for="t-pitch">Tilt <output>{pitch}°</output></label>
                <input id="t-pitch" type="range" min={0} max={75} step={1} value={pitch} onInput={(e) => amRef.current?.map.setPitch(Number(e.currentTarget.value))} />
                <label class="range-row" for="t-bearing">Rotate <output>{bearing}°</output></label>
                <input id="t-bearing" type="range" min={-180} max={180} step={1} value={bearing} onInput={(e) => amRef.current?.map.setBearing(Number(e.currentTarget.value))} />
                <label class="range-row" for="t-exag">Vertical exaggeration <output>{exaggeration.toFixed(1)}×</output></label>
                <input id="t-exag" type="range" min={1} max={3} step={0.1} value={exaggeration} onInput={(e) => setExaggeration(Number(e.currentTarget.value))} />
                <button class="btn" onClick={() => amRef.current?.map.easeTo({ bearing: 0, pitch: 0 })}><Icon name="compass" /> Reset north</button>
                <p class="muted small">3D is for study only, not terrain avoidance.</p>
              </div>
            )}
          </section>
          <section>
            <h3>Preset views</h3>
            <div class="row" style="gap:6px;flex-wrap:wrap">
              {(Object.keys(PRESETS) as PresetKey[]).map((k) => <button key={k} class="btn" onClick={() => goPreset(k)}>{PRESETS[k].label}</button>)}
            </div>
          </section>
          </div>
        </aside>
      )}
      {detP.mounted && shown && data && (
        <aside class={`panel ${detP.phase}`} aria-labelledby="tpanel-title" onKeyDown={(e) => e.key === "Escape" && setSelected(null)}>
          <button class="sheet-close" onClick={() => setSelected(null)} aria-label="Close details"><Icon name="x" /></button>
          <div class="sheet-body">
          <div class="sheet-handle" aria-hidden="true" />
          <div class="panel-head">
            <div>
              <h2 id="tpanel-title">{shown.name}</h2>
              <div class="muted">{KIND_LABEL[shown.kind]}</div>
            </div>
            <button class="icon-btn head-close" onClick={() => setSelected(null)} aria-label="Close details"><Icon name="x" /></button>
          </div>
          {shown.status !== "approved" && <p class="row" style="margin-top:8px"><StatusBadge status={shown.status} /></p>}
          <dl class="kv" style="margin-top:12px">
            <dt>Study area</dt>
            <dd>{shown.study_area ? <><AreaName code={shown.study_area} meta={data.meta} /> <span class="muted small">(approximate)</span></> : <span class="muted">Outside the study areas</span>}</dd>
          </dl>
          <section>
            <h3 style="font-size:13px;margin:0" class="muted">Facts</h3>
            <ul class="facts">
              {terrainFacts(shown, primaryLocs).map((f) => <li key={f.kind}>{f.text}</li>)}
            </ul>
          </section>
          <section>
            <h3 style="font-size:13px;margin:0" class="muted">Sources</h3>
            <ul class="sources">
              {shown.sources.map((s) => <li key={s.title}><a href={s.url} target="_blank" rel="noopener">{s.title}</a>, checked {s.checked_on}</li>)}
            </ul>
          </section>
          <ReportProblem subject={{ kind: "terrain", id: shown.id, name: shown.name }} />
          </div>
        </aside>
      )}
    </div>
  );
}

/** How to move the map. Mouse and touch get different wording; hidden once dismissed. */
function MapHints({ is3d }: { is3d: boolean }) {
  const [hidden, setHidden] = useState(() => storage.get("terrain.hints") === "hidden");
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (hidden) return <button class="icon-btn map-hints-show" onClick={() => { setHidden(false); storage.set("terrain.hints", "shown"); }} aria-label="Show map controls help"><Icon name="info" /></button>;
  const items = touch
    ? ["Drag to pan", "Pinch to zoom", ...(is3d ? ["Two-finger drag up or down to tilt", "Two-finger twist to rotate"] : []), "Tap a name for details"]
    : ["Left-click + drag to pan", "Scroll to zoom", ...(is3d ? ["Right-click + drag to orbit (rotate and tilt)"] : ["Choose 3D in Terrain options to orbit"]), "Click a name for details"];
  return (
    <div class="map-hints" role="note" aria-label="Map controls">
      <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
      <button class="icon-btn" onClick={() => { setHidden(true); storage.set("terrain.hints", "hidden"); }} aria-label="Hide map controls help"><Icon name="x" size={14} /></button>
    </div>
  );
}
