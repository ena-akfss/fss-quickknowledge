import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { Icon } from "./Icon.tsx";
import { reduced } from "../lib/presence.ts";
import { canPromptInstall, detectPlatform, isInstalled, onInstallChange, promptInstall, type Platform } from "../lib/install.ts";
import appIcon from "../assets/app-icon.svg?raw";

const PLATFORM_LABEL: Record<Exclude<Platform, "other">, string> = {
  ios: "iPhone or iPad",
  android: "Android",
  "desktop-chromium": "Chrome or Edge on a computer",
  "mac-safari": "Safari on a Mac",
  "desktop-firefox": "Firefox",
};

/** "Install App" card: an Install button where the browser offers one, otherwise a step-by-step guide for this device. */
export function InstallApp() {
  const [, rerender] = useState(0);
  const [guide, setGuide] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => onInstallChange(() => rerender((n) => n + 1)), []);

  const head = (
    <>
      <h2>Install App</h2>
      <p class="muted small">Saves the app on your device in a browser wrapper, without the browser bar. It opens from your home screen, dock or apps like any other app.</p>
    </>
  );
  if (isInstalled()) return <div class="install-app">{head}<p class="small" role="status"><Icon name="check" size={14} /> You're using the installed app.</p></div>;

  const native = canPromptInstall();
  return (
    <div class="install-app">
      {head}
      <div class="row">
        {native ? (
          <>
            <button class="btn primary" onClick={async () => setDone(await promptInstall())}><Icon name="download" /> Install</button>
            <button class="link-btn" onClick={() => setGuide(true)}>Show the steps</button>
          </>
        ) : (
          <button class="btn primary" onClick={() => setGuide(true)}><Icon name="phone" /> Show me how</button>
        )}
      </div>
      {done && <p class="small" role="status">Installed. You'll find it with your other apps.</p>}
      {guide && <InstallGuide onClose={() => setGuide(false)} />}
    </div>
  );
}

/** Step-by-step guide with mock screens: a sheet that slides up on phones, a dialog on larger screens. */
function InstallGuide({ onClose }: { onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const detected = detectPlatform();
  const [platform, setPlatform] = useState<Exclude<Platform, "other">>(detected === "other" ? "ios" : detected);
  const [closing, setClosing] = useState(false);
  const close = () => { if (closing) return; setClosing(true); window.setTimeout(() => dlg.current?.close(), reduced() ? 0 : 220); };

  useEffect(() => {
    const d = dlg.current!;
    if (!d.open) d.showModal?.();
    const onClosed = () => onClose();
    const onCancel = (e: Event) => { e.preventDefault(); close(); };
    // A tap on the dimmed backdrop (outside the sheet) closes it.
    const onClick = (e: MouseEvent) => { if (e.target === d) close(); };
    d.addEventListener("close", onClosed);
    d.addEventListener("cancel", onCancel);
    d.addEventListener("click", onClick);
    return () => { d.removeEventListener("close", onClosed); d.removeEventListener("cancel", onCancel); d.removeEventListener("click", onClick); };
  }, []);

  return (
    <dialog ref={dlg} class={`install-sheet${closing ? " closing" : ""}`} aria-labelledby="install-h">
      <div class="install-sheet-inner">
        <div class="sheet-grab" aria-hidden="true" />
        <div class="install-head">
          <span class="install-icon" dangerouslySetInnerHTML={{ __html: appIcon }} />
          <div>
            <h2 id="install-h">Install on {PLATFORM_LABEL[platform]}</h2>
            <p class="muted small">Quick Knowledge, in a window of its own.</p>
          </div>
          <button class="icon-btn" onClick={close} aria-label="Close install steps"><Icon name="x" /></button>
        </div>
        {canPromptInstall() && platform === detected && (
          <div class="install-native">
            <p class="small">Your browser can install it in one step:</p>
            <button class="btn primary" onClick={async () => { if (await promptInstall()) close(); }}><Icon name="download" /> Install now</button>
          </div>
        )}
        <Steps platform={platform} />
        <label class="install-pick small">
          <span class="muted">Not your device?</span>
          <select class="field" value={platform} onChange={(e) => setPlatform(e.currentTarget.value as typeof platform)}>
            {(Object.keys(PLATFORM_LABEL) as (keyof typeof PLATFORM_LABEL)[]).map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}{p === detected ? " (this device)" : ""}</option>)}
          </select>
        </label>
      </div>
    </dialog>
  );
}

function Step({ n, text, children }: { n: number; text: ComponentChildren; children?: ComponentChildren }) {
  return (
    <li class="install-step">
      <span class="step-n" aria-hidden="true">{n}</span>
      <div class="step-body">
        <p>{text}</p>
        {children && <div class="mock" aria-hidden="true">{children}</div>}
      </div>
    </li>
  );
}

const AppTile = ({ size = 40 }: { size?: number }) => (
  <span class="mock-app" style={{ width: `${size}px`, height: `${size}px` }} dangerouslySetInnerHTML={{ __html: appIcon }} />
);

/** Mock screens are simplified sketches of each browser's own controls; the highlighted part is what to tap. */
function Steps({ platform }: { platform: Exclude<Platform, "other"> }) {
  const host = location.host || "quick-knowledge";
  if (platform === "ios") return (
    <ol class="install-steps">
      <Step n={1} text={<>Tap <strong>Share</strong> <Icon name="share" size={14} /> at the bottom of Safari. On iPad it's at the top right; in Chrome it's in the address bar.</>}>
        <div class="mock-bar">
          <Icon name="chevronLeft" /><Icon name="chevronRight" /><span class="hl"><Icon name="share" /></span><Icon name="bookmark" /><Icon name="copy" />
        </div>
      </Step>
      <Step n={2} text={<>Scroll the list and tap <strong>Add to Home Screen</strong>.</>}>
        <div class="mock-list">
          <div><span>Copy</span><Icon name="copy" /></div>
          <div><span>Add to Reading List</span><Icon name="readingList" /></div>
          <div><span>Add Bookmark</span><Icon name="bookmark" /></div>
          <div class="hl"><span>Add to Home Screen</span><Icon name="addHome" /></div>
        </div>
      </Step>
      <Step n={3} text={<>Tap <strong>Add</strong>. Quick Knowledge appears on your home screen.</>}>
        <div class="mock-sheet-head"><span class="mock-link">Cancel</span><strong>Add to Home Screen</strong><span class="mock-link hl">Add</span></div>
        <div class="mock-app-row"><AppTile /><div><strong>Quick Knowledge</strong><span class="muted">{host}</span></div></div>
      </Step>
    </ol>
  );
  if (platform === "android") return (
    <ol class="install-steps">
      <Step n={1} text={<>Tap the menu <strong>⋮</strong> at the top right of Chrome.</>}>
        <div class="mock-bar mock-address"><Icon name="lock" size={12} /><span class="mock-url">{host}</span><span class="hl"><Icon name="kebab" /></span></div>
      </Step>
      <Step n={2} text={<>Tap <strong>Add to home screen</strong> or <strong>Install app</strong> (Samsung Internet: menu, then Add page to, then Home screen).</>}>
        <div class="mock-list">
          <div><span>New tab</span></div>
          <div><span>Bookmarks</span><Icon name="bookmark" /></div>
          <div class="hl"><span>Add to home screen</span><Icon name="addHome" /></div>
        </div>
      </Step>
      <Step n={3} text={<>Tap <strong>Install</strong>.</>}>
        <div class="mock-dialog">
          <strong>Install app</strong>
          <div class="mock-app-row"><AppTile size={36} /><div><strong>Quick Knowledge</strong><span class="muted">{host}</span></div></div>
          <div class="mock-actions"><span class="mock-link">Cancel</span><span class="mock-link hl">Install</span></div>
        </div>
      </Step>
    </ol>
  );
  if (platform === "desktop-chromium") return (
    <ol class="install-steps">
      <Step n={1} text={<>Click the <strong>install</strong> icon at the right end of the address bar. If it isn't there, open the browser menu and look for <strong>Install</strong> (in Chrome, under Cast, save and share; in Edge, under Apps).</>}>
        <div class="mock-bar mock-address"><Icon name="lock" size={12} /><span class="mock-url">{host}</span><span class="hl"><Icon name="download" /></span><Icon name="bookmark" /><Icon name="kebab" /></div>
      </Step>
      <Step n={2} text={<>Click <strong>Install</strong>. The app opens in its own window and is added to your apps.</>}>
        <div class="mock-dialog">
          <strong>Install app?</strong>
          <div class="mock-app-row"><AppTile size={36} /><div><strong>Quick Knowledge</strong><span class="muted">{host}</span></div></div>
          <div class="mock-actions"><span class="mock-link hl">Install</span><span class="mock-link">Cancel</span></div>
        </div>
      </Step>
    </ol>
  );
  if (platform === "mac-safari") return (
    <ol class="install-steps">
      <Step n={1} text={<>In Safari's menu bar, choose <strong>File</strong>, then <strong>Add to Dock…</strong> (macOS Sonoma or later).</>}>
        <div class="mock-menubar"><strong>Safari</strong><span class="hl">File</span><span>Edit</span><span>View</span></div>
        <div class="mock-list mock-dropdown">
          <div><span>New Window</span></div>
          <div><span>Open File…</span></div>
          <div class="hl"><span>Add to Dock…</span></div>
        </div>
      </Step>
      <Step n={2} text={<>Click <strong>Add</strong>. Quick Knowledge appears in your Dock and Applications folder.</>}>
        <div class="mock-dialog">
          <div class="mock-app-row"><AppTile size={36} /><div><strong>Quick Knowledge</strong><span class="muted">{host}</span></div></div>
          <div class="mock-actions"><span class="mock-link">Cancel</span><span class="mock-link hl">Add</span></div>
        </div>
      </Step>
    </ol>
  );
  return (
    <div class="install-steps install-none">
      <p>Firefox on a computer can't install sites as apps. You can bookmark this page, or open it in Chrome, Edge or Safari and install it from there.</p>
      <p class="muted small">Firefox on Android can: open its menu, then Add to Home screen.</p>
    </div>
  );
}
