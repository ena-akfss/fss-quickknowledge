/** Build a custom study set: search by name or identifier, then "Add to set". */
import { useMemo, useState } from "preact/hooks";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL } from "../lib/data.ts";
import { Icon } from "./Icon.tsx";

export function CustomSet({ locations, set, onChange }: { locations: SiteLocation[]; set: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const t = q.trim().toUpperCase();
    if (t.length < 2) return [];
    return locations.filter((l) => l.label.toUpperCase().includes(t) || l.faa_id?.startsWith(t) || l.icao_id?.startsWith(t)).slice(0, 12);
  }, [q, locations]);
  const members = set.map((id) => locations.find((l) => l.id === id)).filter(Boolean) as SiteLocation[];
  const codes = (l: SiteLocation) => [l.faa_id, l.icao_id].filter(Boolean).join(" · ");
  return (
    <div class="custom-set">
      <div class="cs-search">
        <label class="sr-only" for="cs-q">Search locations by name, FAA ID or ICAO ID</label>
        <span class="cs-search-icon"><Icon name="search" /></span>
        <input id="cs-q" class="field" type="search" placeholder="Search by name, FAA or ICAO ID" value={q} autocomplete="off" onInput={(e) => setQ(e.currentTarget.value)} />
      </div>
      {results.length > 0 && (
        <ul class="cs-results" aria-label="Search results">
          {results.map((l) => {
            const inSet = set.includes(l.id);
            return (
              <li key={l.id}>
                <span class="cs-name">{l.label}<span class="muted small"> · {FACILITY_LABEL[l.facility_type]}</span></span>
                <span class="mono muted">{codes(l)}</span>
                <button class={`btn${inSet ? "" : " primary"}`} disabled={inSet} onClick={() => onChange([...set, l.id])}>
                  {inSet ? <><Icon name="check" /> In set</> : <><Icon name="plus" /> Add to set</>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {q.trim().length >= 2 && results.length === 0 && <p class="muted small">No locations match “{q}”.</p>}
      <div class="cs-set">
        <div class="row" style="justify-content:space-between">
          <div class="dl-title">Your set <span class="muted">({members.length})</span></div>
          {members.length > 0 && <button class="link-btn" onClick={() => onChange([])}>Clear set</button>}
        </div>
        <ul class="dl-list" data-testid="custom-set">
          {members.length === 0 && <li class="dl-empty muted">Search above and choose “Add to set”.</li>}
          {members.map((l) => (
            <li key={l.id} class="cs-member">
              <span class="dl-label">{l.label}</span>
              <span class="mono muted">{codes(l)}</span>
              <button class="icon-btn" aria-label={`Remove ${l.label} from the set`} onClick={() => onChange(set.filter((id) => id !== l.id))}><Icon name="x" size={16} /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
