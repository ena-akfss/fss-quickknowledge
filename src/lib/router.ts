import { useEffect, useState } from "preact/hooks";

export type Route = "home" | "map" | "practice" | "aircraft" | "terrain" | "reference";
export const ROUTES: Route[] = ["home", "map", "practice", "aircraft", "terrain", "reference"];

function parse(): Route {
  const h = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return (ROUTES as string[]).includes(h) ? (h as Route) : "home";
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setR(parse());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return r;
}

export const href = (r: Route) => `#/${r === "home" ? "" : r}`;
