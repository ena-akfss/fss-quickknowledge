/**
 * Two-list picker: choose items on the left, "Add" moves them to the right;
 * choose items on the right, "Remove" moves them back. Both lists scroll.
 */
import { useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { Icon } from "./Icon.tsx";

interface Props {
  all: string[];                       // every item, in display order
  selected: string[];                  // items in the right-hand list
  onChange: (selected: string[]) => void;
  render: (item: string) => ComponentChildren;
  leftTitle: string;
  rightTitle: string;
  count?: (item: string) => number;    // optional count shown beside each item
}

function List({ id, title, items, picked, toggle, render, count, empty }: {
  id: string; title: string; items: string[]; picked: Set<string>; toggle: (i: string) => void;
  render: Props["render"]; count?: Props["count"]; empty: string;
}) {
  return (
    <div class="dl-col">
      <div class="dl-title" id={`${id}-title`}>{title} <span class="muted">({items.length})</span></div>
      <ul class="dl-list" role="listbox" aria-multiselectable="true" aria-labelledby={`${id}-title`} data-testid={id}>
        {items.length === 0 && <li class="dl-empty muted">{empty}</li>}
        {items.map((it) => (
          <li key={it} role="option" aria-selected={picked.has(it)} class={picked.has(it) ? "picked" : ""}
            tabIndex={0} onClick={() => toggle(it)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(it); } }}>
            <span class="dl-check" aria-hidden="true">{picked.has(it) && <Icon name="check" size={14} />}</span>
            <span class="dl-label">{render(it)}</span>
            {count && <span class="dl-count muted">{count(it)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DualList({ all, selected, onChange, render, leftTitle, rightTitle, count }: Props) {
  const [pickL, setPickL] = useState<Set<string>>(new Set());
  const [pickR, setPickR] = useState<Set<string>>(new Set());
  const left = all.filter((a) => !selected.includes(a));
  const right = all.filter((a) => selected.includes(a));
  const flip = (set: Set<string>, v: string) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); return n; };
  const add = () => { onChange([...selected, ...left.filter((a) => pickL.has(a))]); setPickL(new Set()); };
  const remove = () => { onChange(selected.filter((a) => !pickR.has(a))); setPickR(new Set()); };
  return (
    <div class="dual-list">
      <List id="dl-available" title={leftTitle} items={left} picked={pickL} toggle={(v) => setPickL(flip(pickL, v))} render={render} count={count} empty="Every area is selected" />
      <div class="dl-actions">
        <button class="btn primary" disabled={pickL.size === 0} onClick={add}><span>Add</span> <Icon name="arrowRight" /></button>
        <button class="btn" disabled={pickR.size === 0} onClick={remove}><Icon name="arrowLeft" /> <span>Remove</span></button>
        <button class="link-btn" disabled={left.length === 0} onClick={() => { onChange([...all]); setPickL(new Set()); }}>Add all</button>
        <button class="link-btn" disabled={right.length === 0} onClick={() => { onChange([]); setPickR(new Set()); }}>Remove all</button>
      </div>
      <List id="dl-selected" title={rightTitle} items={right} picked={pickR} toggle={(v) => setPickR(flip(pickR, v))} render={render} count={count} empty="Nothing selected yet" />
    </div>
  );
}
