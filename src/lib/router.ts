import { useEffect, useState } from "preact/hooks";

export type Route = "home" | "map" | "practice" | "aircraft" | "terrain" | "reference";
export const ROUTES: Route[] = ["home", "map", "practice", "aircraft", "terrain", "reference"];

export function parseRoute(): Route {
  const h = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return (ROUTES as string[]).includes(h) ? (h as Route) : "home";
}

/** The route in the address bar (changes immediately on navigation). */
export function useRoute(): Route {
  const [r, setR] = useState<Route>(parseRoute);
  useEffect(() => {
    const on = () => setR(parseRoute());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return r;
}

export const href = (r: Route) => `#/${r === "home" ? "" : r}`;
