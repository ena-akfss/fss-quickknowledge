/**
 * Terrain study layers on top of the shared Alaska map: features (passes, peaks, ranges,
 * water, rivers, weather place names) as HTML labels, river lines, airways and optional 3D.
 */
import type { GeoJSONSource, Marker } from "maplibre-gl";
import type { SiteTerrain, TerrainKind } from "../data/types.ts";
import { cssVar, type AlaskaMap } from "./map.ts";

export const KIND_LABEL: Record<TerrainKind, string> = {
  pass: "Pass", peak: "Peak or volcano", range: "Mountain range", water: "Bay, sound or strait",
  lake: "Lake", river: "River", place: "Weather place name",
};

/** Labels shown even when zoomed all the way out. */
const PROMINENT = new Set([
  "alaska-range", "brooks-range", "chugach-mountains", "wrangell-mountains", "saint-elias-mountains", "aleutian-range",
  "kuskokwim-mountains", "coast-mountains", "talkeetna-mountains", "kenai-mountains",
  "cook-inlet", "prince-william-sound", "bristol-bay", "norton-sound", "kotzebue-sound", "shelikof-strait",
  "yukon-river", "kuskokwim-river", "tanana-river", "iliamna-lake", "denali",
]);

const DEM_TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";

export type Tone = "accent" | "good" | "bad";

/** Where to put a feature's label and dot: the middle of the longest river part, else its position. */
export function anchorOf(f: SiteTerrain): [number, number] {
  if (f.line?.length) {
    const longest = [...f.line].sort((a, b) => b.length - a.length)[0];
    return longest[Math.floor(longest.length / 2)];
  }
  return [f.lon, f.lat];
}

export interface TerrainLayers {
  setFeatures(list: SiteTerrain[]): void;
  /** Hide labels (quizzes). Dots stay so features can be tapped. */
  setLabels(on: boolean): void;
  setSelected(id: string | null, tone?: Tone): void;
  setAirways(data: { id: string; parts: [number, number][][] }[] | null, on: boolean): void;
  onPick(cb: (id: string | null) => void): void;
  set3d(on: boolean, exaggeration: number): Promise<void>;
  destroy(): void;
}

export async function addTerrainLayers(am: AlaskaMap): Promise<TerrainLayers> {
  const maplibregl = await import("maplibre-gl");
  const { map } = am;
  const container = map.getContainer();
  map.addSource("airways", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "airways", type: "line", source: "airways", layout: { visibility: "none", "line-join": "round" },
    paint: { "line-color": cssVar("--airway"), "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8, 9, 1.6], "line-opacity": 0.75 } }, "area-fill");
  map.addSource("rivers", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "river-sel", type: "line", source: "rivers", filter: ["==", ["get", "id"], ""], layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": cssVar("--accent"), "line-width": 7, "line-opacity": 0.55 } }, "area-fill");
  map.addLayer({ id: "rivers", type: "line", source: "rivers", layout: { "line-join": "round", "line-cap": "round" },
    paint: { "line-color": cssVar("--geo-water"), "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.2, 9, 2.6] } }, "area-fill");

  let markers = new Map<string, { m: Marker; el: HTMLElement }>();
  let pick: ((id: string | null) => void) | null = null;
  let selected: string | null = null;
  let tone: Tone = "accent";

  const restyle = () => {
    if (!map.getLayer("rivers")) return;
    map.setPaintProperty("rivers", "line-color", cssVar("--geo-water"));
    map.setPaintProperty("airways", "line-color", cssVar("--airway"));
    map.setPaintProperty("river-sel", "line-color", cssVar(tone === "accent" ? "--accent" : tone === "good" ? "--good" : "--bad"));
  };
  const obs = new MutationObserver(restyle);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Tapping the map near a river line picks the river; tapping a dot is handled by the marker.
  map.on("click", (e) => {
    const t = 10;
    const hit = map.queryRenderedFeatures([[e.point.x - t, e.point.y - t], [e.point.x + t, e.point.y + t]], { layers: ["rivers"] })[0];
    pick?.(hit ? String(hit.properties?.id) : null);
  });
  map.on("mouseenter", "rivers", () => (map.getCanvas().style.cursor = "pointer"));
  map.on("mouseleave", "rivers", () => (map.getCanvas().style.cursor = ""));

  const api: TerrainLayers = {
    setFeatures(list) {
      for (const { m } of markers.values()) m.remove();
      markers = new Map();
      for (const f of list) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = `tf ${f.kind}${PROMINENT.has(f.id) ? " prominent" : ""}${f.line ? " has-line" : ""}${f.id === selected ? ` sel ${tone}` : ""}`;
        el.dataset.id = f.id;
        el.setAttribute("aria-label", `${f.name}, ${KIND_LABEL[f.kind]}`);
        const dot = document.createElement("span"); dot.className = "tf-dot"; dot.setAttribute("aria-hidden", "true");
        const label = document.createElement("span"); label.className = "tf-label";
        label.textContent = f.kind === "range" ? f.name.toUpperCase() : f.kind === "river" && !f.line ? `${f.name} (mouth)` : f.name;
        el.append(dot, label);
        el.addEventListener("click", (e) => { e.stopPropagation(); pick?.(f.id); });
        const m = new maplibregl.Marker({ element: el, anchor: "left", offset: [-6, 0] }).setLngLat(anchorOf(f)).addTo(map);
        markers.set(f.id, { m, el });
      }
      (map.getSource("rivers") as GeoJSONSource).setData({
        type: "FeatureCollection",
        features: list.filter((f) => f.line).map((f) => ({ type: "Feature", properties: { id: f.id }, geometry: { type: "MultiLineString", coordinates: f.line! } })),
      });
    },
    setLabels(on) { container.classList.toggle("tf-quiz", !on); },
    setSelected(id, t = "accent") {
      if (selected) markers.get(selected)?.el.classList.remove("sel", "accent", "good", "bad");
      selected = id; tone = t;
      if (id) markers.get(id)?.el.classList.add("sel", t);
      map.setFilter("river-sel", ["==", ["get", "id"], id ?? ""]);
      restyle();
    },
    setAirways(data, on) {
      if (data) (map.getSource("airways") as GeoJSONSource).setData({
        type: "FeatureCollection",
        features: data.map((a) => ({ type: "Feature", properties: { id: a.id }, geometry: { type: "MultiLineString", coordinates: a.parts } })),
      });
      map.setLayoutProperty("airways", "visibility", on ? "visible" : "none");
    },
    onPick(cb) { pick = cb; },
    async set3d(on, exaggeration) {
      if (on) {
        // A separate DEM source for terrain: MapLibre advises against sharing one with hillshade.
        if (!map.getSource("dem3d")) map.addSource("dem3d", { type: "raster-dem", tiles: [DEM_TILES], tileSize: 256, encoding: "terrarium", maxzoom: 12 });
        map.setTerrain({ source: "dem3d", exaggeration });
        map.dragRotate.enable();
        map.touchZoomRotate.enableRotation();
        map.touchPitch.enable();
        map.setMaxPitch(75);
      } else {
        map.setTerrain(null);
        map.dragRotate.disable();
        map.touchZoomRotate.disableRotation();
        map.touchPitch.disable();
        map.easeTo({ pitch: 0, bearing: 0, duration: 400 });
      }
    },
    destroy() { obs.disconnect(); for (const { m } of markers.values()) m.remove(); },
  };
  return api;
}
