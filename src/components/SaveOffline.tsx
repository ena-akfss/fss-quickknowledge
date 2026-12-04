import { useEffect, useState } from "preact/hooks";
import { estimate, formatMB, loadPrecache, offlineSupported, onSaveJob, removeSaved, saveJob, startSave, stopSave } from "../lib/offline.ts";

/** Keeps the job's progress in sync with the shared save (it runs outside any one page). */
export function useSaveJob() {
  const [j, setJ] = useState(saveJob);
  useEffect(() => onSaveJob(setJ), []);
  return j;
}

/** "Save the site on this device": pre-loads everything that makes the site slow on a first visit. */
export function SaveOffline() {
  const j = useSaveJob();
  const [sizes, setSizes] = useState<{ app: number; tiles: number; charts: number; version: string } | null>(null);
  const [charts, setCharts] = useState(j.saved?.charts ?? true);

  useEffect(() => {
    if (offlineSupported()) loadPrecache().then((p) => p && setSizes({ ...estimate(p), version: p.version }));
  }, []);

  if (!offlineSupported()) return <p class="muted small">This browser can't save the site for faster loading.</p>;

  const saved = j.saved;
  const outdated = !!saved && !!sizes && saved.version !== sizes.version;
  const total = sizes ? sizes.app + sizes.tiles + (charts ? sizes.charts : 0) : 0;

  return (
    <div class="save-offline">
      <p class="muted small">
        Downloads the app, its data, the aircraft drawings and the map shading for all of Alaska{charts ? ", plus the Chart Supplement pages," : ""} so
        pages and maps open quickly and work on a weak connection{sizes ? ` (about ${formatMB(total)})` : ""}. Closer map zoom levels are kept as you view them.
      </p>
      <label class="switch">
        <input type="checkbox" checked={charts} disabled={j.running} onChange={(e) => setCharts(e.currentTarget.checked)} />
        Include Chart Supplement pages{sizes ? ` (${formatMB(sizes.charts)})` : ""}
      </label>
      {saved && !j.running && (
        <p class="small" role="status">
          Saved {saved.savedOn}{saved.charts ? ", with Chart Supplement pages" : ""}.
          {outdated && <> The site has been updated since: update to save the new version.</>}
        </p>
      )}
      {j.running ? (
        <>
          <div class="row save-progress">
            <progress value={j.done} max={Math.max(1, j.total)} aria-label="Saving the site" />
            <span class="small">{Math.round((j.done / Math.max(1, j.total)) * 100)}%</span>
            <button class="btn" onClick={stopSave}>Stop</button>
          </div>
          <p class="muted small">You can keep using the site while this runs. Keep this tab open until it finishes.</p>
        </>
      ) : (
        <div class="row">
          <button class={`btn${saved && !outdated ? "" : " primary"}`} onClick={() => startSave(charts)}>{saved ? "Update saved copy" : "Save the site on this device"}</button>
          {saved && <button class="link-btn" onClick={removeSaved}>Remove</button>}
        </div>
      )}
      {j.error && <p class="small" role="alert" style="color:var(--bad)">{j.error}</p>}
    </div>
  );
}

/** Small progress note shown on other pages while a save runs. */
export function SaveProgressPill() {
  const j = useSaveJob();
  if (!j.running) return null;
  return (
    <div class="save-pill" role="status">
      Saving for faster loading… {Math.round((j.done / Math.max(1, j.total)) * 100)}%
    </div>
  );
}
