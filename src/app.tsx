import { useEffect, useState } from "preact/hooks";
import { href, useRoute, type Route } from "./lib/router.ts";
import { reduced } from "./lib/presence.ts";
import { applyTheme, getThemePref, type ThemePref } from "./lib/theme.ts";
import { storage } from "./lib/storage.ts";
import { Icon, type IconName } from "./components/Icon.tsx";
import { Home } from "./pages/Home.tsx";
import { MapPage } from "./pages/MapPage.tsx";
import { Reference } from "./pages/Reference.tsx";
import { Placeholder } from "./pages/Placeholder.tsx";
import { Practice } from "./pages/Practice.tsx";

import { DISCLAIMER } from "./lib/disclaimer.ts";

const NAV: { route: Route; label: string; icon: IconName }[] = [
  { route: "home", label: "Home", icon: "home" },
  { route: "map", label: "Map", icon: "map2" },
  { route: "practice", label: "Practice", icon: "cards" },
  { route: "aircraft", label: "Aircraft", icon: "plane" },
  { route: "terrain", label: "Terrain", icon: "mountain" },
  { route: "reference", label: "Reference", icon: "book" },
];

const THEME_NEXT: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };
const THEME_ICON: Record<ThemePref, IconName> = { system: "desktop", light: "sun", dark: "moon" };
const THEME_LABEL: Record<ThemePref, string> = { system: "Theme: device", light: "Theme: light", dark: "Theme: dark" };

function ThemeButton({ showLabel }: { showLabel?: boolean }) {
  const [pref, setPref] = useState<ThemePref>(getThemePref);
  const next = () => { const n = THEME_NEXT[pref]; applyTheme(n); setPref(n); };
  return (
    <button class={showLabel ? "btn" : "icon-btn"} onClick={next} aria-label={`${THEME_LABEL[pref]}. Switch to ${THEME_NEXT[pref]}.`} title={THEME_LABEL[pref]}>
      <Icon name={THEME_ICON[pref]} />
      {showLabel && <span class="label">{THEME_LABEL[pref]}</span>}
    </button>
  );
}

const MAX_WAIT: Partial<Record<Route, number>> = { map: 8000 };

/**
 * Page switching: the old page fades out, a "Loading…" screen covers the switch,
 * and it fades away when the new page signals it is ready (or after a time limit).
 */
function usePageTransition(target: Route): { shown: Route; loading: boolean } {
  const [shown, setShown] = useState<Route>(target);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let done = false;
    const finish = () => { if (!done) { done = true; setLoading(false); } };
    const onReady = () => finish();
    addEventListener("qk:page-ready", onReady);
    const limit = window.setTimeout(finish, MAX_WAIT[target] ?? 2500);
    let swap = 0;
    if (target !== shown) {
      setLoading(true);
      swap = window.setTimeout(() => setShown(target), reduced() ? 0 : 160); // let the loading screen fade in first
    }
    return () => { done = true; removeEventListener("qk:page-ready", onReady); clearTimeout(limit); clearTimeout(swap); };
  }, [target]);
  return { shown, loading };
}

export function App() {
  const target = useRoute();
  const { shown: route, loading } = usePageTransition(target);
  const [collapsed, setCollapsed] = useState(() => storage.get("sidebar") === "collapsed");
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [route]);
  useEffect(() => {
    document.title = `${NAV.find((n) => n.route === route)?.label ?? "Home"} · Quick Knowledge`;
  }, [route]);
  const toggleCollapse = () => { const c = !collapsed; setCollapsed(c); storage.set("sidebar", c ? "collapsed" : "open"); };

  const page =
    route === "map" ? <MapPage /> :
    route === "reference" ? <Reference /> :
    route === "practice" ? <Practice /> :
    route === "aircraft" ? <Placeholder title="Aircraft" phase={5} text="Aircraft recognition starts with a four-type pilot: C172, C185, C208 and DHC2." /> :
    route === "terrain" ? <Placeholder title="Terrain" phase={4} text="2D terrain layers and feature quizzes first, then optional 3D." /> :
    <Home />;

  return (
    <div class={`shell${collapsed ? " collapsed" : ""}${drawer ? " drawer-open" : ""}`}
      onClick={(e) => { if (drawer && (e.target as HTMLElement).classList.contains("shell")) setDrawer(false); }}
      onKeyDown={(e) => { if (drawer && e.key === "Escape") setDrawer(false); }}>
      <nav class="sidebar" aria-label="Main" id="sidebar" inert={false}>
        <div class="brand">
          <strong>Quick Knowledge</strong>
          <button class="icon-btn collapse-btn" onClick={toggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
            <Icon name={collapsed ? "expand" : "collapse"} />
          </button>
          {drawer && <button class="icon-btn" onClick={() => setDrawer(false)} aria-label="Close menu"><Icon name="x" /></button>}
        </div>
        <div class="nav">
          {NAV.map((n) => (
            <a key={n.route} href={href(n.route)} aria-current={target === n.route ? "page" : undefined} title={collapsed ? n.label : undefined}>
              <Icon name={n.icon} /><span class="label">{n.label}</span>
            </a>
          ))}
        </div>
        <div class="sidebar-foot"><ThemeButton showLabel={!collapsed} /></div>
      </nav>
      {drawer && <div aria-hidden="true" style="position:fixed;inset:0;z-index:39" onClick={() => setDrawer(false)} />}
      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-btn" onClick={() => setDrawer(true)} aria-label="Open menu" aria-controls="sidebar" aria-expanded={drawer}><Icon name="menu" /></button>
          <strong>Quick Knowledge</strong>
          <ThemeButton />
        </header>
        <div class="disclaimer" role="note">
          <Icon name="alert" size={16} /><span><strong>{DISCLAIMER}</strong></span>
          {__QK_BUILD__ === "preview" && <span class="badge draft">Preview build: includes drafts</span>}
        </div>
        <main class="content" id="main" style={route === "map" || route === "practice" ? "overflow:hidden" : undefined} aria-busy={loading}>
          <div class={`route${loading ? " is-loading" : ""}`} key={route}>{page}</div>
          <div class={`page-loading${loading ? " show" : ""}`} role={loading ? "status" : undefined} aria-hidden={!loading}>
            {loading && <><span class="spinner" aria-hidden="true" /><span>Loading…</span></>}
          </div>
        </main>
        <nav class="bottom-nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.route} href={href(n.route)} aria-current={target === n.route ? "page" : undefined}>
              <Icon name={n.icon} size={22} /><span class="label">{n.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
