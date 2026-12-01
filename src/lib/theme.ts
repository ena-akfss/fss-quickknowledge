import { storage } from "./storage.ts";

export type ThemePref = "system" | "light" | "dark";

export function getThemePref(): ThemePref {
  const v = storage.get("theme");
  return v === "light" || v === "dark" ? v : "system";
}

export function applyTheme(pref: ThemePref): void {
  const root = document.documentElement;
  if (pref === "system") { delete root.dataset.theme; storage.remove("theme"); }
  else { root.dataset.theme = pref; storage.set("theme", pref); }
}

/** The theme actually showing (resolves "system"). */
export function effectiveTheme(): "light" | "dark" {
  const t = document.documentElement.dataset.theme;
  if (t === "light" || t === "dark") return t;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
