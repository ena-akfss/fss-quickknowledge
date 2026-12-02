/**
 * Printable double-sided index cards (3 × 5 in) for the current flash card deck.
 * Letter portrait, three cards per sheet in one centred column. Fronts and backs
 * sit at identical positions, and a centred column lines up under a long-edge
 * flip (the usual duplex setting), so each back prints behind its own front.
 */
import { useEffect } from "preact/hooks";
import type { SiteLocation } from "../data/types.ts";
import { FACILITY_LABEL } from "../lib/data.ts";
import { DISCLAIMER } from "../lib/disclaimer.ts";
import { Icon } from "../components/Icon.tsx";

export const CARD = { w: 5, h: 3 };           // inches
export const PAGE = { w: 8.5, h: 11 };
export const PER_PAGE = 3;
const GAP = 0.25;
const TOP = (PAGE.h - PER_PAGE * CARD.h - (PER_PAGE - 1) * GAP) / 2; // 0.75 in, same top and bottom
const LEFT = (PAGE.w - CARD.w) / 2;                                    // centred: survives a long-edge flip

export function cardSlots(): { left: number; top: number }[] {
  return Array.from({ length: PER_PAGE }, (_, i) => ({ left: LEFT, top: TOP + i * (CARD.h + GAP) }));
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
  useEffect(() => {
    const st = document.createElement("style");
    st.textContent = "@page { size: 8.5in 11in; margin: 0; }";
    document.head.appendChild(st);
    return () => st.remove();
  }, []);
  const sheets: SiteLocation[][] = [];
  for (let i = 0; i < deck.length; i += PER_PAGE) sheets.push(deck.slice(i, i + PER_PAGE));
  const slots = cardSlots();
  const page = (kind: "front" | "back", cards: SiteLocation[], s: number) => (
    <div class="ic-page" data-side={kind} data-sheet={s} key={`${kind}-${s}`}>
      {cards.map((loc, i) => (
        <div class="ic-slot" key={loc.id} style={{ left: `${slots[i].left}in`, top: `${slots[i].top}in`, width: `${CARD.w}in`, height: `${CARD.h}in` }}>
          {kind === "front" ? <Front loc={loc} n={s * PER_PAGE + i + 1} showCue={showCue} /> : <Back loc={loc} n={s * PER_PAGE + i + 1} />}
        </div>
      ))}
      <div class="ic-foot">{DISCLAIMER} · Sheet {s + 1} of {sheets.length}, {kind === "front" ? "fronts" : "backs"} · Cut on the dashed lines.</div>
    </div>
  );
  return (
    <div class="page print-page ic-wrap" style="max-width:1100px">
      <div class="card setup print-controls">
        <h2 style="margin:0">Index cards</h2>
        <p class="muted" style="margin:0">
          {deck.length} cards on {sheets.length * 2} pages ({sheets.length} sheets of paper). Print on letter paper, <strong>double-sided, flip on long edge</strong>, at actual size (100%) with no margins. Fronts show the name; backs show the identifiers. Each card's number appears on both sides so you can check they line up.
        </p>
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
