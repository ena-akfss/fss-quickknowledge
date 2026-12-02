/**
 * Printable double-sided index cards (3 × 5 in) for the current flash card deck.
 * Letter portrait, three cards per sheet in one centred column. Fronts and backs
 * sit at identical positions, and a centred column lines up under a long-edge
 * flip (the usual duplex setting), so each back prints behind its own front.
 */
import { useEffect, useState } from "preact/hooks";
import { storage } from "../lib/storage.ts";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL } from "../lib/data.ts";
import { DISCLAIMER } from "../lib/disclaimer.ts";
import { Icon } from "../components/Icon.tsx";

export const PAGE = { w: 8.5, h: 11 };

/** Cards-per-page layouts. Card sizes in inches; every layout is centred on the page. */
export const LAYOUTS = {
  3: { cols: 1, rows: 3, w: 5, h: 3, gap: 0.25, label: "3 per page (3 × 5 in)" },
  4: { cols: 2, rows: 2, w: 3.75, h: 3.5, gap: 0.25, label: "4 per page (3.75 × 3.5 in)" },
  6: { cols: 2, rows: 3, w: 3.75, h: 3, gap: 0.25, label: "6 per page (3.75 × 3 in)" },
  8: { cols: 2, rows: 4, w: 3.75, h: 2.4, gap: 0.15, label: "8 per page (3.75 × 2.4 in)" },
} as const;
export type PerPage = keyof typeof LAYOUTS;

/**
 * Slot positions for a page. A long-edge duplex flip mirrors the page left to right,
 * so the back of the card in column c prints in column (cols - 1 - c). Because the grid
 * is centred, mirrored slots land exactly behind their fronts.
 */
export function cardSlots(per: PerPage, side: "front" | "back" = "front"): { left: number; top: number }[] {
  const L = LAYOUTS[per];
  const gridW = L.cols * L.w + (L.cols - 1) * L.gap;
  const gridH = L.rows * L.h + (L.rows - 1) * L.gap;
  const left0 = (PAGE.w - gridW) / 2, top0 = (PAGE.h - gridH) / 2;
  const slots: { left: number; top: number }[] = [];
  for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
    const col = side === "back" ? L.cols - 1 - c : c;
    slots.push({ left: left0 + col * (L.w + L.gap), top: top0 + r * (L.h + L.gap) });
  }
  return slots;
}

function Front({ loc, n, showCue }: { loc: SiteLocation; n: number; showCue: boolean }) {
  return (
    <div class="ic-card front">
      <span class="ic-num">{n}</span>
      <span class="ic-area mono">{loc.study_area}</span>
      <div class="ic-name">{loc.label}</div>
      <div class="ic-type">{FACILITY_LABEL[loc.facility_type]}</div>
      {showCue && loc.cue && <div class="ic-cue">{loc.cue}</div>}
    </div>
  );
}

function Back({ loc, n }: { loc: SiteLocation; n: number }) {
  return (
    <div class="ic-card back">
      <span class="ic-num">{n}</span>
      <div class="ic-codes">
        {loc.faa_id && <div class="ic-code"><span class="lbl">FAA ID</span><span class="val mono">{loc.faa_id}</span></div>}
        {loc.icao_id && <div class="ic-code"><span class="lbl">ICAO ID</span><span class="val mono">{loc.icao_id}</span></div>}
      </div>
    </div>
  );
}

export function IndexCards({ deck, showCue, onBack }: { deck: SiteLocation[]; showCue: boolean; onBack: () => void }) {
  const [per, setPer] = useState<PerPage>(() => { const v = Number(storage.get("cards.per")); return (v in LAYOUTS ? v : 3) as PerPage; });
  useEffect(() => storage.set("cards.per", String(per)), [per]);
  const L = LAYOUTS[per];
  useEffect(() => {
    const st = document.createElement("style");
    st.textContent = "@page { size: 8.5in 11in; margin: 0; }";
    document.head.appendChild(st);
    return () => st.remove();
  }, []);
  const sheets: SiteLocation[][] = [];
  for (let i = 0; i < deck.length; i += per) sheets.push(deck.slice(i, i + per));
  const page = (kind: "front" | "back", cards: SiteLocation[], s: number) => {
    const slots = cardSlots(per, kind);
    return (
    <div class={`ic-page per-${per}`} data-side={kind} data-sheet={s} key={`${kind}-${s}-${per}`}>
      {cards.map((loc, i) => (
        <div class="ic-slot" key={loc.id} data-card={s * per + i + 1} style={{ left: `${slots[i].left}in`, top: `${slots[i].top}in`, width: `${L.w}in`, height: `${L.h}in` }}>
          {kind === "front" ? <Front loc={loc} n={s * per + i + 1} showCue={showCue} /> : <Back loc={loc} n={s * per + i + 1} />}
        </div>
      ))}
      <div class="ic-foot">{DISCLAIMER} · Sheet {s + 1} of {sheets.length}, {kind === "front" ? "fronts" : "backs"} · Cut on the dashed lines.</div>
    </div>
    );
  };
  return (
    <div class="page print-page ic-wrap" style="max-width:1100px">
      <div class="card setup print-controls">
        <h2 style="margin:0">Index cards</h2>
        <p class="muted" style="margin:0">
          {deck.length} cards on {sheets.length * 2} pages ({sheets.length} sheets of paper). Print on letter paper, <strong>double-sided, flip on long edge</strong>, at actual size (100%) with no margins. Fronts show the name; backs show the identifiers. Each card's number appears on both sides so you can check they line up.
        </p>
        <fieldset>
          <legend>Cards per page</legend>
          <div class="seg">
            {(Object.keys(LAYOUTS).map(Number) as PerPage[]).map((n) => (
              <label key={n} title={LAYOUTS[n].label}><input type="radio" name="per" checked={per === n} onChange={() => setPer(n)} />{n}</label>
            ))}
          </div>
          <p class="muted small" style="margin-top:6px">{L.label}{L.cols === 2 ? ". Backs print in the opposite column so they line up after a long-edge flip." : "."}</p>
        </fieldset>
        <div class="row">
          <button class="btn primary" onClick={() => window.print()}><Icon name="printer" /> Print cards</button>
          <button class="btn" onClick={onBack}>Back</button>
        </div>
      </div>
      <div class="ic-pages" data-testid="index-cards">
        {sheets.flatMap((cards, s) => [page("front", cards, s), page("back", cards, s)])}
      </div>
    </div>
  );
}
