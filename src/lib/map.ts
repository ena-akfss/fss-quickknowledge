/** Shared MapLibre setup for the Map page and the map quizzes. */
import type { GeoJSONSource, Map as MlMap, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre 6 ships its worker as a separate module; Vite copies it and gives a URL relative to the build.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import type { SiteLocation } from "../data/types.ts";
import { continuousLon } from "./rules.ts";
import { PIN_GROUP, PIN_STYLE, pinImage, type PinGroup } from "../components/pins.ts";
import { TERRAIN_ATTRIBUTION } from "../print/relief.ts";
import { geoNames } from "./geoNames.ts";

import { CARTO_KEY, DEM_TILES, STREETS_NO_LABELS } from "./tiles.ts";
/** OpenStreetMap standard tiles (ODbL data, CC BY-SA cartography; light use with credit is allowed by the tile policy). */
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
/** CARTO's label-free street tiles (OpenStreetMap data), used when the build has a CARTO key (VITE_CARTO_KEY). */
const CARTO_ATTRIBUTION = `${OSM_ATTRIBUTION}, © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>`;
const cartoTiles = (dark: boolean) => ["a", "b", "c", "d"].map((s) =>
  `https://${s}.basemaps.cartocdn.com/${dark ? "dark_nolabels" : "rastertiles/voyager_nolabels"}/{z}/{x}/{y}${devicePixelRatio > 1 ? "@2x" : ""}.png?key=${encodeURIComponent(CARTO_KEY)}`);
export type Basemap = "plain" | "streets" | "sectional";
/** Below this zoom the sectional is hidden: the chart server's zoomed-out tiles are blurry downsamples. */
export const SECTIONAL_MIN_ZOOM = 7;
export interface RasterLayerSource { tiles: string; attribution: string; maxzoom: number }
/**
 * Elevation tint for the on-screen topographic layer (light and dark themes). The elevation tiles store open
 * water in shallow inlets (Knik Arm, Turnagain Arm, the Yukon delta) at about 0 to +0.6 m rather than below sea
 * level, so everything up to 1 m is drawn as water. Inland lakes sit at their own elevation and are unaffected.
 */
function reliefColors(dark: boolean): unknown[] {
  const water = dark ? "#1b2836" : "#b4cbe0";
  const stops = dark
    ? [1.5, "#2b3527", 150, "#2f3a29", 400, "#36392a", 900, "#3e3a2b", 1800, "#463d31", 3000, "#55504b", 5000, "#6e6e6e"]
    : [1.5, "#cddfb3", 150, "#c3d9a3", 400, "#d4d7a0", 900, "#dccb9a", 1800, "#cdb08c", 3000, "#c9bdb2", 5000, "#f4f4f4"];
  return ["interpolate", ["linear"], ["elevation"], -11000, water, 1, water, ...stops];
}
/** Water only (land transparent), drawn over the hillshade so its noise in tidal water (speckles, steps) is hidden. */
function waterMaskColors(dark: boolean): unknown[] {
  const water = (reliefColors(dark)[4]) as string;
  return ["interpolate", ["linear"], ["elevation"], -11000, water, 1, water, 1.5, "rgba(0,0,0,0)"];
}
/** From this zoom the hillshade uses the full-detail elevation tiles (zoom 11 and 12). */
const HILLSHADE_DETAIL_ZOOM = 10.5;
/** Alaska with a little padding: the map never zooms out or pans beyond this. */
export const ALASKA_MAX_BOUNDS: [[number, number], [number, number]] = [[-196, 47.5], [-122, 74.5]];

// Continuous longitudes: the western Aleutians (east of 180°) sit at < -180.
export const ALASKA_BOUNDS: [[number, number], [number, number]] = [[-189, 50.5], [-129, 71.8]];

export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export interface AlaskaMap {
  map: MlMap;
  setPins(locs: SiteLocation[]): void;
  /** Ring around one pin. tone: accent (selected), good, bad. */
  setRing(id: string | null, tone?: "accent" | "good" | "bad"): void;
  /** Topographic shading (elevation tint + hillshade) on or off. */
  setTopo(on: boolean): void;
  /** Base map under the pins: plain (Natural Earth), streets (OpenStreetMap via CARTO without labels when keyed, else OSM's own tiles, under the topo shading) or a raster chart. */
  setBasemap(kind: Basemap, sectional?: RasterLayerSource | null): void;
  /** Water and mountain names (seas, lakes, ranges, peaks), minus any names already shown another way. */
  setNames(on: boolean, exclude?: Set<string>): void;
  /** Approximate study-area outlines with name labels (GeoJSON from the build). */
  setAreaOutlines(data: GeoJSON.FeatureCollection | null, on: boolean): void;
  /** Fit the view to these locations. */
  fit(locs: SiteLocation[], padding?: number | { top: number; bottom: number; left: number; right: number }): void;
  /** Id of the nearest pin within `tolerance` px of a screen point (map container pixels), or null. */
  pinAt(x: number, y: number, tolerance?: number): string | null;
  /** Nearest pin within `tolerance` px of a click, or null. */
  onPick(cb: (id: string | null, e: MapMouseEvent) => void, tolerance?: number): void;
  /** Show a small tag next to the cursor over a pin (mouse only; never used in quizzes). */
  enableHoverTags(label: (id: string) => { name: string; code: string | null } | null, opts?: { clickable?: boolean }): void;
  destroy(): void;
}

export async function createAlaskaMap(container: HTMLElement, opts: { attribution?: string; topo?: boolean; names?: boolean; orbit?: boolean } = {}): Promise<AlaskaMap> {
  const [maplibregl, basemap] = await Promise.all([
    import("maplibre-gl"),
    import("../assets/basemap.json").then((m) => m.default),
  ]);
  maplibregl.setWorkerUrl(workerUrl);
  const map = new maplibregl.Map({
    container,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": cssVar("--map-water") } }] },
    bounds: ALASKA_BOUNDS,
    fitBoundsOptions: { padding: 24 },
    attributionControl: false,
    dragRotate: false,
    // Orbit (right-drag rotates and tilts) only where 3D is offered; dragRotate stays off until 3D is on.
    pitchWithRotate: opts.orbit ?? false,
    renderWorldCopies: true,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: opts.attribution ?? "Natural Earth (public domain) · FAA NASR" }), "bottom-right");
  (window as unknown as { __qk: unknown }).__qk = { map };

  await new Promise<void>((resolve) => map.on("load", () => resolve()));
  map.addSource("land", { type: "geojson", data: basemap as unknown as GeoJSON.FeatureCollection });
  map.addLayer({ id: "land", type: "fill", source: "land", paint: { "fill-color": ["case", ["get", "alaska"], cssVar("--map-land"), cssVar("--map-land-other")], "fill-outline-color": "rgba(0,0,0,0)" } });
  // Topographic layer: AWS Terrain Tiles (CORS-enabled, no key).
  map.addSource("dem", { type: "raster-dem", tiles: [DEM_TILES], tileSize: 256, encoding: "terrarium", maxzoom: 12, attribution: TERRAIN_ATTRIBUTION });
  // The tint uses zoom 10 at most: from zoom 11 the tiles switch to land survey data that puts tidal flats
  // (Knik Arm, Turnagain Arm, the Anchorage coast) at 5 to 10 m, so open water at low tide drew as land.
  // The hillshade also uses it when zoomed out, and switches to the sharper zoom 12 data ("dem") only from
  // zoom 10.5, so each elevation tile is fetched once.
  map.addSource("dem-tint", { type: "raster-dem", tiles: [DEM_TILES], tileSize: 256, encoding: "terrarium", maxzoom: 10, attribution: TERRAIN_ATTRIBUTION });
  const dark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  map.addLayer({ id: "relief", type: "color-relief", source: "dem-tint", layout: { visibility: "none" }, paint: { "color-relief-color": reliefColors(dark()) as never } } as never);
  const shade = { "hillshade-exaggeration": 0.45, "hillshade-shadow-color": "rgba(50,40,30,0.6)", "hillshade-highlight-color": "rgba(255,255,255,0.3)" };
  map.addLayer({ id: "hillshade-low", type: "hillshade", source: "dem-tint", maxzoom: HILLSHADE_DETAIL_ZOOM, layout: { visibility: "none" }, paint: shade });
  map.addLayer({ id: "hillshade", type: "hillshade", source: "dem", minzoom: HILLSHADE_DETAIL_ZOOM, layout: { visibility: "none" }, paint: shade });
  map.addLayer({ id: "water-mask", type: "color-relief", source: "dem-tint", layout: { visibility: "none" }, paint: { "color-relief-color": waterMaskColors(dark()) as never } } as never);
  // Never zoom out past Alaska (with a little padding), whatever the screen size.
  map.setMaxBounds(ALASKA_MAX_BOUNDS);
  const limitZoom = () => {
    const cam = map.cameraForBounds(ALASKA_BOUNDS, { padding: 12 });
    if (cam?.zoom != null) map.setMinZoom(Math.max(0, cam.zoom - 0.15));
  };
  limitZoom();
  map.on("resize", limitZoom);
  // Globe view ignores maxBounds, so keep the centre over Alaska ourselves (the min zoom still applies).
  map.on("move", () => {
    if (map.getProjection()?.type !== "globe") return;
    const c = map.getCenter();
    let lng = c.lng > 0 ? c.lng - 360 : c.lng; // continuous longitudes: the western Aleutians sit at < -180
    const [[w, s], [e, n]] = ALASKA_BOUNDS;
    const lat = Math.min(n, Math.max(s, c.lat));
    lng = Math.min(e, Math.max(w, lng));
    if (Math.abs(lat - c.lat) > 1e-6 || Math.abs(lng - (c.lng > 0 ? c.lng - 360 : c.lng)) > 1e-6) map.setCenter([lng, lat]);
    // Globe adjusts zoom with latitude, which can slip below the min zoom: never show more than Alaska.
    if (map.getZoom() < map.getMinZoom() - 1e-6) map.setZoom(map.getMinZoom());
  });
  // Credits start collapsed behind the (i) button; the full text is also on the Reference page.
  const collapseCredits = () => container.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
  collapseCredits();
  map.once("idle", collapseCredits);
  for (const g of Object.keys(PIN_STYLE) as PinGroup[]) map.addImage(`pin-${g}`, pinImage(g), { pixelRatio: 2 });
  map.addSource("areas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "area-fill", type: "fill", source: "areas", layout: { visibility: "none" }, paint: { "fill-color": cssVar("--area-fill"), "fill-opacity": 0.22 } });
  map.addLayer({ id: "area-line", type: "line", source: "areas", layout: { visibility: "none", "line-join": "round" }, paint: { "line-color": cssVar("--area-line"), "line-width": 1.3, "line-dasharray": [3, 2] } });
  map.addSource("locs", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({
    id: "sel", type: "circle", source: "locs", filter: ["==", ["get", "id"], ""],
    paint: { "circle-radius": 15, "circle-color": "rgba(0,0,0,0)", "circle-stroke-width": 3.5, "circle-stroke-color": cssVar("--accent") },
  });
  map.addLayer({
    id: "pins", type: "symbol", source: "locs",
    layout: { "icon-image": ["concat", "pin-", ["get", "group"]], "icon-allow-overlap": true, "icon-size": ["interpolate", ["linear"], ["zoom"], 3, 0.75, 8, 1.1] },
  });
  map.on("mouseenter", "pins", () => (map.getCanvas().style.cursor = "pointer"));
  map.on("mouseleave", "pins", () => (map.getCanvas().style.cursor = ""));

  /** Nearest pin within `tolerance` px of a screen point. */
  const nearest = (x: number, y: number, tolerance: number): string | null => {
    const hits = map.queryRenderedFeatures([[x - tolerance, y - tolerance], [x + tolerance, y + tolerance]], { layers: ["pins"] });
    let best: { id: string; d: number } | null = null;
    for (const h of hits) {
      const [lon, lat] = (h.geometry as GeoJSON.Point).coordinates;
      const p = map.project([lon, lat]);
      const d = Math.hypot(p.x - x, p.y - y);
      if (!best || d < best.d) best = { id: String(h.properties?.id), d };
    }
    return best?.id ?? null;
  };

  let ringTone: "accent" | "good" | "bad" = "accent";
  let nameMarkers: { remove(): void }[] = [];
  // Zoom bands for names: seas and big ranges always, lakes and peaks closer in.
  const zoomBand = () => container.dataset.zoom = map.getZoom() < 5 ? "far" : map.getZoom() < 7 ? "mid" : "near";
  zoomBand();
  map.on("zoomend", zoomBand);
  const restyle = () => {
    if (!map.getLayer("land")) return;
    map.setPaintProperty("bg", "background-color", cssVar("--map-water"));
    map.setPaintProperty("land", "fill-color", ["case", ["get", "alaska"], cssVar("--map-land"), cssVar("--map-land-other")]);
    map.setPaintProperty("relief", "color-relief-color", reliefColors(dark()) as never);
    map.setPaintProperty("water-mask", "color-relief-color", waterMaskColors(dark()) as never);
    map.setPaintProperty("area-line", "line-color", cssVar("--area-line"));
    map.setPaintProperty("area-fill", "fill-color", cssVar("--area-fill"));
    map.setPaintProperty("sel", "circle-stroke-color", cssVar(ringTone === "accent" ? "--accent" : ringTone === "good" ? "--good" : "--bad"));
  };
  const obs = new MutationObserver(restyle);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener?.("change", restyle);

  const api: AlaskaMap = {
    map,
    setPins(locs) {
      (map.getSource("locs") as GeoJSONSource).setData({
        type: "FeatureCollection",
        features: locs.map((l) => ({
          type: "Feature",
          properties: { id: l.id, group: PIN_GROUP[l.facility_type] },
          geometry: { type: "Point", coordinates: [continuousLon(l.lon), l.lat] },
        })),
      });
    },
    setNames(on, exclude) {
      for (const m of nameMarkers) m.remove();
      nameMarkers = [];
      if (!on) return;
      for (const g of geoNames()) {
        if (exclude?.has(g.name.toLowerCase())) continue;
        const el = document.createElement("div");
        el.className = `geo-name ${g.kind}${g.rank <= 3 ? " major" : ""}`;
        el.setAttribute("aria-hidden", "true");
        el.textContent = g.kind === "range" ? g.name.toUpperCase() : g.name;
        nameMarkers.push(new maplibregl.Marker({ element: el, anchor: g.kind === "peak" ? "left" : "center" }).setLngLat([g.lon, g.lat]).addTo(map));
      }
    },
    setBasemap(kind, sectional) {
      // Added on first use, so nothing is fetched until a viewer picks the layer.
      if (kind === "streets" && !map.getSource("osm")) {
        map.addSource("osm", STREETS_NO_LABELS
          ? { type: "raster", tiles: cartoTiles(dark()), tileSize: 256, maxzoom: 19, attribution: CARTO_ATTRIBUTION }
          : { type: "raster", tiles: [OSM_TILES], tileSize: 256, maxzoom: 19, attribution: OSM_ATTRIBUTION });
        // Between the elevation tint and the hillshade, so the streets are shaded by the terrain.
        map.addLayer({ id: "osm", type: "raster", source: "osm", paint: { "raster-opacity": 0.85 } }, "hillshade-low");
      }
      if (kind === "sectional" && sectional && !map.getSource("sectional")) {
        // On high-density screens, ask for the next zoom level's tiles and show them at half size, so each chart
        // pixel lands on one screen pixel instead of being stretched (the blur seen on phones and Retina screens).
        const sharp = devicePixelRatio >= 1.5;
        map.addSource("sectional", { type: "raster", tiles: [sectional.tiles], tileSize: sharp ? 128 : 256, maxzoom: sectional.maxzoom, attribution: sectional.attribution });
        // Above the hillshade: the chart carries its own terrain shading.
        map.addLayer({ id: "sectional", type: "raster", source: "sectional", minzoom: SECTIONAL_MIN_ZOOM, paint: { "raster-opacity": 1, "raster-fade-duration": 0 } }, "area-fill");
        // Settle on whole zoom levels while the chart shows, so its tiles are drawn at exactly their own size
        // (between levels they are scaled by up to 1.4x, which softens the chart's small text).
        map.on("moveend", () => {
          if (map.getLayoutProperty("sectional", "visibility") !== "visible" || map.getProjection()?.type === "globe") return;
          const z = map.getZoom();
          if (z < SECTIONAL_MIN_ZOOM - 0.5) return;
          const target = Math.min(map.getMaxZoom(), Math.max(Math.ceil(map.getMinZoom()), Math.round(z)));
          if (Math.abs(target - z) > 0.01) map.easeTo({ zoom: target, duration: 200 });
        });
      }
      if (map.getLayer("osm")) map.setLayoutProperty("osm", "visibility", kind === "streets" ? "visible" : "none");
      if (map.getLayer("sectional")) map.setLayoutProperty("sectional", "visibility", kind === "sectional" ? "visible" : "none");
    },
    setTopo(on) {
      map.setLayoutProperty("relief", "visibility", on ? "visible" : "none");
      map.setLayoutProperty("hillshade", "visibility", on ? "visible" : "none");
      map.setLayoutProperty("hillshade-low", "visibility", on ? "visible" : "none");
      map.setLayoutProperty("water-mask", "visibility", on ? "visible" : "none");
      map.setPaintProperty("land", "fill-opacity", on ? 0 : 1);
    },
    setAreaOutlines(data, on) {
      if (data) (map.getSource("areas") as GeoJSONSource).setData(data);
      for (const l of ["area-fill", "area-line"]) map.setLayoutProperty(l, "visibility", on ? "visible" : "none");
    },
    setRing(id, tone = "accent") {
      ringTone = tone;
      map.setFilter("sel", ["==", ["get", "id"], id ?? ""]);
      restyle();
    },
    fit(locs, padding = 48) {
      if (!locs.length) return;
      const xs = locs.map((l) => continuousLon(l.lon)), ys = locs.map((l) => l.lat);
      map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding, maxZoom: 9, duration: 0 });
    },
    pinAt(x, y, tolerance = 14) { return nearest(x, y, tolerance); },
    onPick(cb, tolerance = 14) {
      map.on("click", (e) => cb(nearest(e.point.x, e.point.y, tolerance), e));
    },
    enableHoverTags(label, tagOpts) {
      const tag = document.createElement("div");
      tag.className = "map-tag";
      tag.setAttribute("aria-hidden", "true"); // the same information is in the detail panel
      tag.hidden = true;
      map.getContainer().appendChild(tag);
      let current: string | null = null;
      map.on("mousemove", (e) => {
        const id = nearest(e.point.x, e.point.y, 12);
        const info = id ? label(id) : null;
        if (tagOpts?.clickable !== false) map.getCanvas().style.cursor = info ? "pointer" : "";
        // Not over a location: name the study area under the cursor, if outlines are on.
        const area = !info && map.getLayoutProperty("area-fill", "visibility") === "visible"
          ? map.queryRenderedFeatures(e.point, { layers: ["area-fill"] })[0]?.properties as { code: string; name: string | null } | undefined
          : undefined;
        if (!info && !area) { tag.hidden = true; current = null; return; }
        const key = info ? `loc:${id}` : `area:${area!.code}`;
        if (key !== current) {
          if (info) {
            tag.className = "map-tag";
            tag.replaceChildren(Object.assign(document.createElement("span"), { textContent: info.name }));
            if (info.code) tag.append(Object.assign(document.createElement("span"), { className: "mono", textContent: info.code }));
          } else {
            tag.className = "map-tag area";
            tag.replaceChildren(Object.assign(document.createElement("span"), { textContent: area!.name ?? area!.code }));
            if (area!.name) tag.append(Object.assign(document.createElement("span"), { className: "area-code", textContent: `(${area!.code})` }));
          }
          current = key;
        }
        tag.hidden = false;
        const box = map.getContainer().getBoundingClientRect();
        const w = tag.offsetWidth, h = tag.offsetHeight;
        const left = e.point.x + 14 + w > box.width ? e.point.x - 14 - w : e.point.x + 14;
        const top = e.point.y + 14 + h > box.height ? e.point.y - 10 - h : e.point.y + 14;
        tag.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      });
      const hide = () => { tag.hidden = true; current = null; };
      map.getCanvas().addEventListener("mouseleave", hide);
      map.on("movestart", hide);
    },
    destroy() { obs.disconnect(); mq.removeEventListener?.("change", restyle); map.remove(); },
  };
  api.setTopo(opts.topo ?? true);
  api.setNames(opts.names ?? true);
  return api;
}
