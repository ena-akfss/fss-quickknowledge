import { useEffect, useState } from "preact/hooks";

export type Route = "home" | "map" | "practice" | "aircraft" | "terrain" | "reference";
export const ROUTES: Route[] = ["home", "map", "practice", "aircraft", "terrain", "reference"];

function parse(): Route {
  const h = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return (ROUTES as string[]).includes(h) ? (h as Route) : "home";
}

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Current route. Page changes cross-fade with the View Transitions API where supported. */
export function useRoute(): Route {
  const [r, setR] = useState<Route>(parse);
  useEffect(() => {
    let current = parse();
    const on = () => {
      const next = parse();
      if (next === current) return; // query changes inside a page (e.g. ?loc=) are not page changes
      current = next;
      const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
      if (doc.startViewTransition && !reduceMotion()) {
        // Resolve after Preact has rendered the new page so the browser can snapshot it.
        doc.startViewTransition(() => new Promise<void>((done) => { setR(next); requestAnimationFrame(() => requestAnimationFrame(() => done())); }));
      } else setR(next);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return r;
}

export const href = (r: Route) => `#/${r === "home" ? "" : r}`;
