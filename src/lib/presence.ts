import { useEffect, useRef, useState } from "preact/hooks";

/** Keep something mounted long enough to animate out: returns whether to render and its phase. */
export function usePresence(open: boolean, ms = 220): { mounted: boolean; phase: "in" | "out" } {
  const [mounted, setMounted] = useState(open);
  const [phase, setPhase] = useState<"in" | "out">(open ? "in" : "out");
  const t = useRef<number | undefined>(undefined);
  useEffect(() => {
    clearTimeout(t.current);
    if (open) { setMounted(true); requestAnimationFrame(() => setPhase("in")); }
    else { setPhase("out"); t.current = window.setTimeout(() => setMounted(false), reduced() ? 0 : ms); }
    return () => clearTimeout(t.current);
  }, [open]);
  return { mounted, phase };
}

/** Remember the last non-null value so a closing panel can keep showing its content. */
export function useLast<T>(v: T | null): T | null {
  const last = useRef<T | null>(v);
  if (v != null) last.current = v;
  return last.current;
}

export const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
