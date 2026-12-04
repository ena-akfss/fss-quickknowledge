/**
 * Installing the site as an app (home screen / desktop). Chrome, Edge and Samsung Internet fire
 * `beforeinstallprompt`, which lets us show our own Install button; Safari and Firefox don't, so they get steps.
 */
interface InstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };

/** Call once at start-up: the browser fires the event early, before any page is shown. */
export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as InstallPromptEvent; emit(); });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
}
export const canPromptInstall = () => deferred !== null;
export function onInstallChange(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  await e.prompt();
  const { outcome } = await e.userChoice;
  deferred = null;
  emit();
  return outcome === "accepted";
}

/** Already running as an installed app? */
export const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export type Platform = "ios" | "android" | "mac-safari" | "desktop-chromium" | "desktop-firefox" | "other";

/** Best guess from the user agent (iPadOS reports itself as a Mac, so touch support tells them apart). */
export function detectPlatform(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints ?? 0): Platform {
  const ipadOS = /Macintosh/.test(ua) && touchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || ipadOS) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Firefox\//.test(ua)) return "desktop-firefox";
  if (/Edg\/|Chrome\/|Chromium\//.test(ua)) return "desktop-chromium";
  if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return "mac-safari";
  return "other";
}
