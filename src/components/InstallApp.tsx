import { useEffect, useState } from "preact/hooks";
import { canPromptInstall, detectPlatform, isInstalled, onInstallChange, promptInstall, type Platform } from "../lib/install.ts";

/** Steps for browsers without an Install prompt. Menu wording varies a little between versions. */
const STEPS: Record<Platform, string> = {
  ios: "Tap the Share button (the square with an arrow), then Add to Home Screen. It opens full screen, like an app.",
  android: "Open the browser menu (⋮), then Install app or Add to Home screen.",
  "mac-safari": "In Safari, choose File, then Add to Dock (macOS Sonoma or later).",
  "desktop-chromium": "Use the install icon at the right of the address bar, or the browser menu's Install option.",
  "desktop-firefox": "Firefox on a computer can't install sites as apps. Bookmark this page, or open it in Chrome, Edge or Safari to install it.",
  other: "Look in your browser's menu for Install app, Add to Home screen or Add to Dock.",
};

const DEVICE: Record<Platform, string> = {
  ios: "On iPhone or iPad",
  android: "On Android",
  "mac-safari": "On a Mac",
  "desktop-chromium": "On this computer",
  "desktop-firefox": "On this computer",
  other: "On this device",
};

/** "Install the app": what to do on this device, with an Install button where the browser offers one. */
export function InstallApp() {
  const [, rerender] = useState(0);
  const [result, setResult] = useState<"accepted" | "dismissed" | null>(null);
  useEffect(() => onInstallChange(() => rerender((n) => n + 1)), []);
  if (isInstalled()) return <p class="muted small" role="status">You're using the installed app.</p>;
  const platform = detectPlatform();
  return (
    <div class="install-app">
      <p class="muted small">Add Quick Knowledge to your {platform === "ios" || platform === "android" ? "home screen" : "computer"} to open it like an app, full screen and without the browser bars.</p>
      {canPromptInstall() ? (
        <div class="row">
          <button class="btn primary" onClick={async () => setResult((await promptInstall()) ? "accepted" : "dismissed")}>Install the app</button>
        </div>
      ) : (
        <p class="small"><strong>{DEVICE[platform]}:</strong> {STEPS[platform]}</p>
      )}
      {result === "accepted" && <p class="small" role="status">Installed. You'll find it with your other apps.</p>}
    </div>
  );
}
