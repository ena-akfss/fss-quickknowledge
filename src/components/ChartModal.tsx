/**
 * Chart Supplement preview in a modal. Pages are rendered with pdf.js (loaded on demand),
 * so the preview works the same on desktop, iPad and phones, with zoom so a home-screen web app never has to leave
 * the app. "Open in new tab" opens the PDF itself.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "./Icon.tsx";
import { reduced } from "../lib/presence.ts";

type PDFDoc = Awaited<ReturnType<typeof import("pdfjs-dist/legacy/build/pdf.mjs").getDocument>["promise"]>;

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

  // Load the document once; pages are (re)rendered for the current zoom below.
  const docRef = useRef<PDFDoc | null>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // The legacy build carries polyfills: the standard build needs very recent JavaScript
        // (Math.sumPrecise, Uint8Array.toHex) that older iOS Safari lacks. Promise.withResolvers is ours.
        await import("../lib/pdf/polyfills.ts");
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        // The worker is our own entry so it gets the same polyfills (module workers: Safari 15+).
        pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL("../lib/pdf/worker.ts", import.meta.url), { type: "module" });
        const doc = await pdfjs.getDocument({ url }).promise;
        if (cancelled) return;
        docRef.current = doc;
        setCount(doc.numPages);
      } catch (e) {
        console.error("chart preview:", e);
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    const doc = docRef.current;
    if (!doc) return;
    let cancelled = false;
    (async () => {
      try {
        const host = pagesRef.current!;
        const fit = Math.min(host.clientWidth || 800, 900);
        const pages: HTMLCanvasElement[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const cssWidth = fit * zoom;
          // Stay under the iOS canvas limit (about 16.7 million pixels) at high zoom.
          const cssHeight = (cssWidth / base.width) * base.height;
          const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(16e6 / (cssWidth * cssHeight)));
          const viewport = page.getViewport({ scale: (cssWidth / base.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(cssWidth)}px`;
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", `${title}, Chart Supplement page ${i} of ${doc.numPages}`);
          await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport } as never).promise;
          if (cancelled) return;
          pages.push(canvas);
        }
        host.replaceChildren(...pages);
        setState("ready");
      } catch (e) {
        console.error("chart preview:", e);
        if (!cancelled) setState("error");
      }
    })();
    return () => { cancelled = true; };
  }, [count, zoom]);

  const ZOOMS = [1, 1.5, 2, 3];
  const zi = ZOOMS.indexOf(zoom);
  // In a home-screen web app a new tab leaves the app, so say where the link goes.
  const standalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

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
            <div class="seg zoom-seg" role="group" aria-label="Zoom">
              <button class="icon-btn" onClick={() => setZoom(ZOOMS[zi - 1])} disabled={zi <= 0} aria-label="Zoom out"><Icon name="minus" /></button>
              <button class="icon-btn" onClick={() => setZoom(ZOOMS[zi + 1])} disabled={zi >= ZOOMS.length - 1} aria-label="Zoom in"><Icon name="plus" /></button>
            </div>
            <a class="btn" href={url} target="_blank" rel="noopener" aria-label={standalone ? "Open in browser" : "Open in new tab"}><Icon name="external" /> <span class="hide-narrow" aria-hidden="true">{standalone ? "Open in browser" : "Open in new tab"}</span></a>
            <button class="icon-btn" onClick={close} aria-label="Close preview" autoFocus><Icon name="x" /></button>
          </div>
        </header>
        <div class="chart-modal-body">
          {state === "loading" && <p class="muted" role="status">Loading Chart Supplement…</p>}
          {state === "error" && <p role="alert">The preview could not be shown. Use “{standalone ? "Open in browser" : "Open in new tab"}” to view the PDF.</p>}
          <div ref={pagesRef} class={`chart-pages${zoom > 1 ? " zoomed" : ""}`} data-testid="chart-pages" />
        </div>
      </div>
    </dialog>
  );
}
