import { useEffect } from "preact/hooks";

/** Pages call this when they have what they need on screen; the loading screen then fades away. */
export function signalPageReady(): void { window.dispatchEvent(new Event("qk:page-ready")); }

export function usePageReady(ready: boolean): void {
  useEffect(() => { if (ready) signalPageReady(); }, [ready]);
}
