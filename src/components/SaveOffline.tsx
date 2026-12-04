import { useEffect, useRef, useState } from "preact/hooks";
import { clearSaved, estimate, formatMB, loadPrecache, offlineSupported, saveForFaster, savedState, type SavedState } from "../lib/offline.ts";

/** "Save map data on this device": pre-loads the app, data and Alaska elevation tiles so maps open faster. */
export function SaveOffline() {
  const [saved, setSaved] = useState<SavedState | null>(savedState);
  const [sizes, setSizes] = useState<{ app: number; tiles: number; charts: number; version: string } | null>(null);
  const [charts, setCharts] = useState(saved?.charts ?? false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!offlineSupported()) return;
    loadPrecache().then((p) => p && setSizes({ ...estimate(p), version: p.version }));
    return () => stop.current?.abort();
  }, []);

  if (!offlineSupported()) return <p class="muted small">This browser can't save the map data for faster loading.</p>;

  const save = async () => {
    setError(null);
    stop.current = new AbortController();
    try {
      setSaved(await saveForFaster({ charts, signal: stop.current.signal, onProgress: (done, total) => setProgress({ done, total }) }));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Saving failed. Try again.");
    } finally {
      setProgress(null);
      stop.current = null;
    }
  };
  const remove = async () => { await clearSaved(); setSaved(null); };
  const outdated = !!saved && !!sizes && saved.version !== sizes.version;

  return (
    <div class="save-offline">
      <p class="muted small">
        Keeps the app, its data and the elevation shading for all of Alaska on this device{sizes ? ` (about ${formatMB(sizes.app + sizes.tiles)})` : ""},
        so maps open faster and work on a weak connection. Closer zoom levels are kept as you view them.
      </p>
      <label class="switch">
        <input type="checkbox" checked={charts} disabled={!!progress} onChange={(e) => setCharts(e.currentTarget.checked)} />
        Include Chart Supplement pages{sizes ? ` (${formatMB(sizes.charts)})` : ""}
      </label>
      {saved && !progress && (
        <p class="small" role="status">
          Saved {saved.savedOn}{saved.charts ? ", with Chart Supplement pages" : ""}.
          {outdated && <> The site has been updated since: update to save the new version.</>}
        </p>
      )}
      {progress ? (
        <div class="row save-progress">
          <progress value={progress.done} max={progress.total} aria-label="Saving map data" />
          <span class="small">{Math.round((progress.done / Math.max(1, progress.total)) * 100)}%</span>
          <button class="btn" onClick={() => stop.current?.abort()}>Stop</button>
        </div>
      ) : (
        <div class="row">
          <button class={`btn${saved && !outdated ? "" : " primary"}`} onClick={save}>{saved ? "Update saved data" : "Save map data on this device"}</button>
          {saved && <button class="link-btn" onClick={remove}>Remove</button>}
        </div>
      )}
      {error && <p class="small" role="alert" style="color:var(--bad)">{error}</p>}
    </div>
  );
}
