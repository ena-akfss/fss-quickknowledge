/**
 * VFR Sectional preview in a modal, centred on a location or a point, in the same fashion as the Chart Supplement
 * preview. Only the FAA sectional tiles are shown (unmodified), with a ring marking the point.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import type { Map as MlMap } from "maplibre-gl";
import { Icon } from "./Icon.tsx";
import { reduced } from "../lib/presence.ts";
import { ALASKA_MAX_BOUNDS, SECTIONAL_MIN_ZOOM } from "../lib/map.ts";
import { continuousLon } from "../lib/rules.ts";
import type { SiteMeta } from "../lib/data.ts";

export type SectionalLayer = NonNullable<NonNullable<SiteMeta["map_layers"]>["sectional"]>;

/** Zoom the preview opens at: close enough for the chart's text to be readable. */
export const SECTIONAL_PREVIEW_ZOOM = 10;

export function SectionalModal({ layer, lat, lon, title, onClose }: { layer: SectionalLayer; lat: number; lon: number; title: string; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [closing, setClosing] = useState(false);
  const close = () => { if (closing) return; setClosing(true); window.setTimeout(() => dlg.current?.close(), reduced() ? 0 : 180); };

  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal?.();
    const onClosed = () => onClose();
    const onCancel = (e: Event) => { e.preventDefault(); close(); };
    d.addEventListener("close", onClosed);
    d.addEventListener("cancel", onCancel);
    return () => { d.removeEventListener("close", onClosed); d.removeEventListener("cancel", onCancel); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const maplibregl = await import("maplibre-gl");
        if (cancelled || !host.current) return;
        // Same as the main map: on high-density screens each chart pixel lands on one screen pixel.
        const sharp = devicePixelRatio >= 1.5;
        const center: [number, number] = [continuousLon(lon), lat];
        const map = new maplibregl.Map({
          container: host.current,
          style: {
            version: 8,
            sources: { sectional: { type: "raster", tiles: [layer.tiles], tileSize: sharp ? 128 : 256, maxzoom: layer.maxzoom, attribution: layer.attribution } },
            layers: [
              { id: "bg", type: "background", paint: { "background-color": "#f4f1e8" } },
              { id: "sectional", type: "raster", source: "sectional", paint: { "raster-fade-duration": 0 } },
            ],
          },
          center, zoom: SECTIONAL_PREVIEW_ZOOM, minZoom: SECTIONAL_MIN_ZOOM, maxZoom: layer.maxzoom + 1,
          maxBounds: ALASKA_MAX_BOUNDS, attributionControl: false, dragRotate: false, pitchWithRotate: false,
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
        const ring = document.createElement("div");
        ring.className = "sec-ring";
        new maplibregl.Marker({ element: ring }).setLngLat(center).addTo(map);
        // Settle on whole zoom levels so the chart's small text isn't scaled.
        map.on("moveend", () => {
          const z = map.getZoom(), target = Math.round(z);
          if (Math.abs(target - z) > 0.01) map.easeTo({ zoom: target, duration: 200 });
        });
        // Idle also fires when every tile failed, so count what arrived.
        let loaded = 0, failed = 0;
        map.on("sourcedata", (e) => { if (e.sourceId === "sectional" && (e as { tile?: unknown }).tile) loaded++; });
        map.on("error", (e) => { if ((e as { sourceId?: string }).sourceId === "sectional") failed++; });
        map.once("idle", () => { if (!cancelled) setState(loaded === 0 && failed > 0 ? "error" : "ready"); });
        mapRef.current = map;
        (window as unknown as { __qkSectional?: MlMap }).__qkSectional = map;
      } catch (e) {
        console.error("sectional preview:", e);
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
  }, [layer, lat, lon]);

  const recentre = () => mapRef.current?.easeTo({ center: [continuousLon(lon), lat], zoom: SECTIONAL_PREVIEW_ZOOM });
  const standalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

  return (
    <dialog ref={dlg} class={`chart-modal sectional-modal${closing ? " closing" : ""}`} aria-labelledby="sec-modal-title"
      onKeyDown={(e) => { if (e.key === "Escape") e.stopPropagation(); /* close only the preview, not the panel behind it */ }}
      onClick={(e) => { if (e.target === dlg.current) close(); }}>
      <div class="chart-modal-inner">
        <header class="chart-modal-head">
          <div style="min-width:0">
            <h2 id="sec-modal-title">{title}</h2>
            <div class="muted small sec-sub">
              {layer.status !== "approved" && <span class="badge draft">Draft</span>}<span>VFR Sectional<span class="sec-note">, unmodified</span>. Not for navigation.</span>
            </div>
          </div>
          <div class="row" style="flex-wrap:nowrap">
            <button class="icon-btn" onClick={recentre} aria-label="Back to the marked point" title="Back to the marked point"><Icon name="target" /></button>
            <a class="btn" href={layer.page} target="_blank" rel="noopener" aria-label={`FAA sectional charts page (${standalone ? "opens in browser" : "new tab"})`}><Icon name="external" /> <span class="hide-narrow" aria-hidden="true">FAA charts</span></a>
            <button class="icon-btn" onClick={close} aria-label="Close sectional" autoFocus><Icon name="x" /></button>
          </div>
        </header>
        <div class="chart-modal-body sectional-body">
          <div ref={host} class="sectional-map" role="region" aria-label={`VFR Sectional around ${title}`} />
          {state === "loading" && <p class="muted sectional-status" role="status">Loading the sectional…</p>}
          {state === "error" && <p class="sectional-status" role="alert">The sectional couldn't be loaded. Check the connection, or use the FAA charts page.</p>}
        </div>
      </div>
    </dialog>
  );
}
