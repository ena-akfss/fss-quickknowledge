/**
 * Chart Supplement preview in a modal. Pages are rendered with pdf.js (loaded on demand),
 * so the preview works the same on desktop, iPad and phones. "Open in new tab" opens the PDF itself.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./Icon.tsx";
import { reduced } from "../lib/presence.ts";

export function ChartModal({ url, title, subtitle, onClose }: { url: string; title: string; subtitle: string; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [count, setCount] = useState(0);
  const [closing, setClosing] = useState(false);
  // Fade out, then close the dialog.
  const close = () => { if (closing) return; setClosing(true); window.setTimeout(() => dlg.current?.close(), reduced() ? 0 : 180); };

  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal?.();
    const onClosed = () => onClose();
    const onCancel = (e: Event) => { e.preventDefault(); close(); }; // Esc
    d.addEventListener("close", onClosed);
    d.addEventListener("cancel", onCancel);
    return () => { d.removeEventListener("close", onClosed); d.removeEventListener("cancel", onCancel); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pdfjs, worker] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url").then((m) => m.default),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker;
        const doc = await pdfjs.getDocument({ url }).promise;
        if (cancelled) return;
        setCount(doc.numPages);
        const host = pagesRef.current!;
        host.replaceChildren();
        const width = Math.min(host.clientWidth || 800, 900);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `${title}, Chart Supplement page ${i} of ${doc.numPages}`);
          host.appendChild(canvas);
          await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport } as never).promise;
        }
        if (!cancelled) setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; };
  }, [url]);

  return (
    <dialog ref={dlg} class={`chart-modal${closing ? " closing" : ""}`} aria-labelledby="chart-modal-title"
      onKeyDown={(e) => { if (e.key === "Escape") e.stopPropagation(); /* close only the preview, not the panel behind it */ }}
      onClick={(e) => { if (e.target === dlg.current) close(); }}>
      <div class="chart-modal-inner">
        <header class="chart-modal-head">
          <div style="min-width:0">
            <h2 id="chart-modal-title">{title}</h2>
            <div class="muted small">{subtitle}{count > 1 ? ` · ${count} pages` : ""}</div>
          </div>
          <div class="row" style="flex-wrap:nowrap">
            <a class="btn" href={url} target="_blank" rel="noopener" aria-label="Open in new tab"><Icon name="external" /> <span class="hide-narrow" aria-hidden="true">Open in new tab</span></a>
            <button class="icon-btn" onClick={close} aria-label="Close preview" autoFocus><Icon name="x" /></button>
          </div>
        </header>
        <div class="chart-modal-body">
          {state === "loading" && <p class="muted" role="status">Loading Chart Supplement…</p>}
          {state === "error" && <p role="alert">The preview could not be shown. Use “Open in new tab” to view the PDF.</p>}
          <div ref={pagesRef} class="chart-pages" data-testid="chart-pages" />
        </div>
      </div>
    </dialog>
  );
}
