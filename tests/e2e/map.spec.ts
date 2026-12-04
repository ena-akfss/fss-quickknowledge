import { expect, test } from "@playwright/test";

type QkWindow = { __qk?: { map: { loaded(): boolean; queryRenderedFeatures(o: unknown): { properties: { id: string } }[]; project(c: [number, number]): { x: number; y: number }; jumpTo(o: unknown): void } } };

async function waitForPins(page: import("@playwright/test").Page) {
  await page.waitForFunction(() => {
    const m = (window as unknown as QkWindow).__qk?.map;
    return !!m && m.loaded() && m.queryRenderedFeatures({ layers: ["pins"] }).length > 0;
  }, null, { timeout: 20_000 });
}

// Map options open on a first visit (tested below); the other tests start with them closed.
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith("first visit")) return;
  await page.addInitScript(() => { try { localStorage.setItem("qk.map.options", "closed"); } catch { /* storage blocked */ } });
});

test("first visit: map options start open with every facility type and study area checked", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  const opts = page.locator("#map-options");
  await expect(opts).toBeVisible();
  const boxes = opts.locator(".chip input[type=checkbox]");
  expect(await boxes.count()).toBeGreaterThan(5);
  for (const b of await boxes.all()) await expect(b).toBeChecked();
  // Facility types come before study areas.
  const heads = await opts.locator("h3").allTextContents();
  expect(heads.indexOf("Facility types")).toBeLessThan(heads.indexOf("Study areas"));
  // Study area boxes are all the same width.
  const widths = new Set((await opts.locator(".area-chip").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))));
  expect(widths.size).toBe(1);
});

test("search by code opens the detail panel with labelled codes and a stable chart link", async ({ page, request }) => {
  await page.goto("#/map");
  await waitForPins(page);
  await page.getByLabel("Search by name, FAA ID or ICAO ID").fill("PANC");
  await page.getByRole("option").first().click();
  const panel = page.locator(".panel");
  await expect(panel.getByRole("heading", { name: "Ted Stevens Anchorage Intl" })).toBeVisible();
  await expect(panel.getByText("FAA ID")).toBeVisible();
  await expect(panel.locator(".code-box", { hasText: "FAA ID" }).locator(".val")).toHaveText("ANC");
  await expect(panel.locator(".code-box", { hasText: "ICAO ID" }).locator(".val")).toHaveText("PANC");
  await expect(panel.getByText("Cook Inlet and Susitna Valley")).toBeVisible(); // area name, code as a faded reference
  await expect(panel.locator(".area-code")).toHaveText("(AB)");
  // Chart Supplement opens in a preview modal with an "Open in new tab" link to the stable path.
  await panel.getByRole("button", { name: /^Chart Supplement page/ }).click();
  const modal = page.locator("dialog.chart-modal");
  await expect(modal).toBeVisible();
  await expect(modal.getByRole("link", { name: /Open in new tab/ })).toHaveAttribute("href", "./charts/ted-stevens-anchorage-international.pdf");
  // Chart PDFs are built from the FAA download, which CI does not have.
  if ((await request.get("charts/edition.json")).ok()) {
    const res = await request.get("charts/ted-stevens-anchorage-international.pdf");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("application/pdf");
    await expect(modal.locator("[data-testid=chart-pages] canvas")).toHaveCount(2, { timeout: 20_000 });
    // Zoom re-renders the pages wider than the modal, which then scrolls sideways.
    const before = await modal.locator("[data-testid=chart-pages] canvas").first().evaluate((c) => c.getBoundingClientRect().width);
    await modal.getByRole("button", { name: "Zoom in" }).click();
    await expect.poll(() => modal.locator("[data-testid=chart-pages] canvas").first().evaluate((c) => c.getBoundingClientRect().width)).toBeGreaterThan(before * 1.4);
  }
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(page).toHaveURL(/#\/map\?loc=ted-stevens-anchorage-international/);
  await expect(panel).toBeInViewport();
  // The map stays visible beside (or above) the panel on every layout, phones in landscape included.
  const box = await page.locator(".map-wrap").boundingBox();
  expect(box!.width).toBeGreaterThan(200);
  expect(box!.height).toBeGreaterThan(100);
});

test("a location with no ICAO code shows only its FAA ID, with no placeholder", async ({ page }) => {
  await page.goto("#/map?loc=tahneta-pass-rco");
  await waitForPins(page);
  const panel = page.locator(".panel");
  await expect(panel.locator(".code-box")).toHaveCount(1);
  await expect(panel.getByText("ICAO ID")).toHaveCount(0);
  await expect(panel.getByText("No Chart Supplement entry for this location.")).toBeVisible();
});

test("Aleutian locations either side of 180° render together, in order", async ({ page }) => {
test.setTimeout(60_000); // two projections with settle waits; slow CI runners need more than the default 30 s
  await page.goto("#/map");
  await waitForPins(page);
  // Attu and Shemya are supplementary locations: show them.
  await page.getByRole("button", { name: /Map options/ }).click();
  await page.getByText(/^Supplementary locations/).click();
  await page.getByRole("button", { name: "Close map options" }).click();
  await page.waitForTimeout(500);
  for (const projection of ["Flat", "Globe"]) {
    if (projection === "Globe") {
      await page.getByRole("button", { name: /Map options/ }).click();
      await page.waitForTimeout(300);
      await page.locator("#map-options").getByText("Globe").click();
      await page.getByRole("button", { name: "Close map options" }).click();
      await page.waitForTimeout(800);
    }
    await page.evaluate(() => (window as unknown as QkWindow).__qk!.map.jumpTo({ center: [-182, 52.3], zoom: 4.2 }));
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const m = (window as unknown as QkWindow).__qk!.map;
      const ids = m.queryRenderedFeatures({ layers: ["pins"] }).map((f) => f.properties.id);
      const x = (lon: number, lat: number) => m.project([lon, lat]).x;
      return { ids, atu: x(173.1756 - 360, 52.8325), sya: x(174.1136 - 360, 52.7123), adk: x(-176.6425, 51.8836) };
    });
    for (const id of ["attu-casco-cove-cgs", "eareckson-as-shemya", "adak-island"]) expect(r.ids, projection).toContain(id);
    expect(r.atu).toBeLessThan(r.sya);
    expect(r.sya).toBeLessThan(r.adk);
    expect(r.adk - r.atu).toBeLessThan(400); // neighbours on screen, not wrapped to the far side of the world
  }
});

test("map gestures do not scroll the page", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  const before = await page.evaluate(() => document.scrollingElement!.scrollTop);
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(before);
});

test("hovering a pin shows a name tag near the cursor; clicking opens the panel", async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, "hover needs a mouse");
  await page.goto("#/map");
  await waitForPins(page);
  await page.evaluate(() => (window as unknown as { __qk: { map: { jumpTo(o: unknown): void } } }).__qk.map.jumpTo({ center: [-149.9, 61.2], zoom: 9 }));
  await page.waitForTimeout(800);
  const box = (await page.locator(".map-wrap .map").boundingBox())!;
  const pt = await page.evaluate(() => (window as unknown as QkWindow).__qk!.map.project([-149.84505, 61.21437]));
  await page.mouse.move(box.x + pt.x, box.y + pt.y);
  const tag = page.locator(".map-tag");
  await expect(tag).toBeVisible();
  await expect(tag).toContainText("MRI");
  await page.mouse.click(box.x + pt.x, box.y + pt.y);
  await expect(page.locator(".panel .code-box", { hasText: "FAA ID" }).locator(".val")).toHaveText("MRI");
  // Away from any pin the tag stops naming the location (it may name the study area instead).
  await page.mouse.move(box.x + 5, box.y + box.height - 5);
  await expect(tag).not.toContainText("MRI");
});

test("map: topographic layer toggles, and you cannot zoom out past Alaska", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  type M = { getLayoutProperty(l: string, p: string): string; getZoom(): number; getMinZoom(): number; zoomTo(z: number, o: unknown): void; getBounds(): { getWest(): number; getEast(): number; getNorth(): number; getSouth(): number } };
  const m = () => (window as unknown as { __qk: { map: M } }).__qk.map;
  expect(await page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.getLayoutProperty("relief", "visibility"))).toBe("visible");
  await page.getByRole("button", { name: /Map options/ }).click();
  await page.getByText("Topographic shading").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.getLayoutProperty("relief", "visibility"))).toBe("none");
  await page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.zoomTo(0, { duration: 0 }));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const map = (window as unknown as { __qk: { map: M } }).__qk.map; const b = map.getBounds(); return { z: map.getZoom(), min: map.getMinZoom(), w: b.getWest(), e: b.getEast(), n: b.getNorth(), s: b.getSouth() }; });
  expect(r.z).toBeGreaterThanOrEqual(r.min);
  expect(r.w).toBeGreaterThan(-200);   // never the whole world
  expect(r.e).toBeLessThan(-115);
  void m;
});

test("map: approximate study-area outlines toggle, and hovering an area names it", async ({ page }, info) => {
  await page.goto("#/map");
  await waitForPins(page);
  type M = { getLayoutProperty(l: string, p: string): string; project(c: [number, number]): { x: number; y: number }; jumpTo(o: unknown): void };
  const vis = () => page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.getLayoutProperty("area-line", "visibility"));
  expect(await vis()).toBe("visible");
  if (!info.project.use.hasTouch) {
    // Open water in the Bering Sea, inside the zones and away from any pin.
    await page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.jumpTo({ center: [-166, 58.3], zoom: 6 }));
    await page.waitForTimeout(600);
    const box = (await page.locator(".map-wrap .map").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.locator(".map-tag.area")).toBeVisible();
    await expect(page.locator(".map-tag.area .area-code")).toHaveText(/^\([A-Z]{2}\)$/);
  }
  await page.getByRole("button", { name: /Map options/ }).click();
  await page.getByText("Study area outlines (approximate)").click();
  await expect.poll(vis).toBe("none");
});

test("globe view stays over Alaska", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  await page.getByRole("button", { name: /Map options/ }).click();
  await page.locator("#map-options").getByText("Globe").click();
  await page.waitForTimeout(500);
  type M = { jumpTo(o: unknown): void; getCenter(): { lng: number; lat: number }; getZoom(): number; getMinZoom(): number };
  const r = await page.evaluate(async () => {
    const m = (window as unknown as { __qk: { map: M } }).__qk.map;
    m.jumpTo({ center: [20, 10], zoom: 0 });
    await new Promise((res) => setTimeout(res, 300));
    const c = m.getCenter();
    return { lng: c.lng > 0 ? c.lng - 360 : c.lng, lat: c.lat, z: m.getZoom(), min: m.getMinZoom() };
  });
  expect(r.lng).toBeGreaterThanOrEqual(-190);
  expect(r.lng).toBeLessThanOrEqual(-128);
  expect(r.lat).toBeGreaterThanOrEqual(50);
  expect(r.lat).toBeLessThanOrEqual(72);
  expect(r.z).toBeGreaterThanOrEqual(r.min - 0.01);
});

test("base map picker sits on the map, not in the options", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  type M = { getLayoutProperty(l: string, p: string): string; getLayer(l: string): unknown };
  await page.locator(".basemap-btn").click();
  const pop = page.locator(".basemap-pop");
  await expect(pop).toBeVisible();
  await pop.getByText("Streets").click();
  await expect.poll(() => page.evaluate(() => { const m = (window as unknown as { __qk: { map: M } }).__qk.map; return m.getLayer("osm") ? m.getLayoutProperty("osm", "visibility") : "none"; })).toBe("visible");
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
  await page.getByRole("button", { name: /Map options/ }).click();
  await expect(page.locator("#map-options").getByText("Base map")).toHaveCount(0);
});

test("opening and closing panels never resizes the map", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  await page.evaluate(() => { const w = window as unknown as { __rs: number; __qk: { map: { on(e: string, f: () => void): void } } }; w.__rs = 0; w.__qk.map.on("resize", () => { w.__rs++; }); });
  const before = await page.locator(".map-wrap").boundingBox();
  await page.getByRole("button", { name: /Map options/ }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Close map options" }).click();
  await page.getByLabel("Search by name, FAA ID or ICAO ID").fill("PANC");
  await page.getByRole("option").first().click();
  await expect(page.locator(".panel")).toBeVisible();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __rs: number }).__rs)).toBe(0);
  expect(await page.locator(".map-wrap").boundingBox()).toEqual(before);
});

test("sectional: hidden when zoomed far out, and settles on whole zoom levels", async ({ page }) => {
  await page.goto("#/map");
  await waitForPins(page);
  await page.locator(".basemap-btn").click();
  const opt = page.locator(".basemap-pop").getByText("Sectional");
  test.skip(await opt.count() === 0, "sectional layer not published in this build");
  await opt.click();
  await page.keyboard.press("Escape");
  const m = "window.__qk.map"; // plain JavaScript: these strings run in the page
  // Zoomed out: the chart is hidden and a note offers to zoom in.
  expect(await page.evaluate(`${m}.getLayer("sectional").minzoom`)).toBe(7);
  await page.getByRole("button", { name: "Zoom in to see the sectional" }).click();
  await expect.poll(() => page.evaluate(`${m}.getZoom()`)).toBeCloseTo(7, 1);
  await expect(page.getByRole("button", { name: "Zoom in to see the sectional" })).toHaveCount(0);
  // A fractional zoom settles on the nearest whole level.
  await page.evaluate(`${m}.zoomTo(8.3, { duration: 0 })`);
  await expect.poll(() => page.evaluate(`${m}.getZoom()`), { timeout: 3000 }).toBeCloseTo(8, 2);
});

// A plain tile stands in for the FAA chart server, so these tests never depend on it.
const TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");

test("location panel opens the sectional around that location, and Esc closes only the preview", async ({ page }) => {
  await page.route("**/VFR_Sectional/**", (r) => r.fulfill({ body: TILE, contentType: "image/png" }));
  await page.goto("#/map?loc=ted-stevens-anchorage-international");
  await waitForPins(page);
  const panel = page.locator(".panel");
  const btn = panel.getByRole("button", { name: /^Sectional/ });
  test.skip(await btn.count() === 0, "sectional layer not published in this build");
  await btn.click();
  const dlg = page.getByRole("dialog", { name: "Ted Stevens Anchorage Intl" });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByText("Not for navigation")).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as { __qkSectional?: { loaded(): boolean } }).__qkSectional?.loaded());
  // Centred on the airport, at a whole zoom level.
  const view = await page.evaluate(() => { const m = (window as unknown as { __qkSectional: { getCenter(): { lng: number; lat: number }; getZoom(): number } }).__qkSectional; return { ...m.getCenter(), z: m.getZoom() }; });
  expect(view.lat).toBeCloseTo(61.17, 1);
  expect(view.lng).toBeCloseTo(-150.0, 1);
  expect(view.z).toBe(10);
  await expect(dlg.locator(".sec-ring")).toBeVisible();
  // Nothing spills sideways on small screens.
  expect(await dlg.evaluate((d) => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(panel.getByRole("heading", { name: "Ted Stevens Anchorage Intl" })).toBeVisible();
});

test("right-click: a menu on a location or an empty spot, with the sectional and the nearest locations", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "right-click needs a mouse");
  test.setTimeout(90_000); // several steps, and a zoomed-in view whose tiles load slowly on CI
  await page.route("**/VFR_Sectional/**", (r) => r.fulfill({ body: TILE, contentType: "image/png" }));
  await page.goto("#/map");
  await waitForPins(page);
  const m = "window.__qk.map";
  await page.evaluate(`${m}.jumpTo({ center: [-149.9, 61.2], zoom: 9 })`);
  await waitForPins(page);
  const box = (await page.locator(".map canvas").boundingBox())!;
  // On a location.
  const p = await page.evaluate(() => (window as unknown as QkWindow).__qk!.map.project([-149.998, 61.174])) as { x: number; y: number };
  await page.mouse.click(box.x + p.x, box.y + p.y, { button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu).toContainText("Ted Stevens Anchorage Intl");
  await expect(menu.getByRole("menuitem", { name: "Show details" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  // An empty spot west of Anchorage, over Cook Inlet.
  const q = await page.evaluate(() => (window as unknown as QkWindow).__qk!.map.project([-150.35, 61.1])) as { x: number; y: number };
  await page.mouse.click(box.x + q.x, box.y + q.y, { button: "right" });
  await expect(menu).toBeVisible();
  await expect(menu).toContainText(/61°0\d\.\d′ N 150°2\d\.\d′ W/);
  // The nearest study locations, then the nearest terrain features (passes, peaks, AAWU place names).
  await expect(menu.getByRole("menuitem", { name: /^(?!.*(pass|peak|AAWU) ·).* \d+ nm (N|NE|E|SE|S|SW|W|NW)$/ })).toHaveCount(3);
  await expect(menu.getByRole("menuitem", { name: /(pass|peak|AAWU) · \d+ nm (N|NE|E|SE|S|SW|W|NW)$/ })).toHaveCount(3);
  // The approximate study area at that point.
  await expect(menu.locator(".mm-area")).toContainText("Study area (approximate)");
  await expect(menu.locator(".mm-area")).toContainText("AB");
  // Report a problem here: the form names the point.
  await menu.getByRole("menuitem", { name: "Report a problem here" }).click();
  const report = page.getByRole("dialog", { name: "Report a problem" });
  await expect(report).toContainText(/About: 61°0\d\.\d′ N 150°2\d\.\d′ W/);
  await report.getByRole("button", { name: "Cancel" }).click();
  await expect(report).toBeHidden();
  // Measure from here to Anchorage International: snaps to the location, with distance and true bearing.
  await page.mouse.click(box.x + q.x, box.y + q.y, { button: "right" });
  await menu.getByRole("menuitem", { name: "Measure from here" }).click();
  const card = page.locator(".measure-card");
  await expect(card).toContainText("the end point");
  await page.mouse.move(box.x + p.x + 4, box.y + p.y + 3);
  await expect(card).toContainText(/nm · 0\d\d° true/);
  await page.mouse.click(box.x + p.x + 4, box.y + p.y + 3);
  await expect(card).toContainText("to Ted Stevens Anchorage Intl");
  const t = await card.innerText();
  const nm = Number(/([\d.]+) nm/.exec(t)![1]);
  expect(nm).toBeGreaterThan(9);
  expect(nm).toBeLessThan(14);
  // Measuring didn't open the location's details, and Clear ends it.
  await expect(page.locator(".panel")).toHaveCount(0);
  await card.getByRole("button", { name: "Clear" }).click();
  await expect(card).toHaveCount(0);
  await page.mouse.click(box.x + q.x, box.y + q.y, { button: "right" });
  const open = menu.getByRole("menuitem", { name: "Open sectional here" });
  test.skip(await open.count() === 0, "sectional layer not published in this build");
  await open.click();
  await expect(menu).toBeHidden();
  const dlg = page.getByRole("dialog", { name: "Sectional at this point" });
  await expect(dlg).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as { __qkSectional?: { loaded(): boolean } }).__qkSectional?.loaded());
  const c = await page.evaluate(() => (window as unknown as { __qkSectional: { getCenter(): { lng: number; lat: number } } }).__qkSectional.getCenter());
  expect(c.lat).toBeCloseTo(61.1, 1);
  expect(c.lng).toBeCloseTo(-150.35, 1);
});

test("long press on a touch screen opens the same menu", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "touch only");
  test.setTimeout(60_000);
  await page.goto("#/map");
  await waitForPins(page);
  await expect(page.locator(".page-loading.show")).toHaveCount(0, { timeout: 20_000 });
  // Moving the map closes the menu, so let the opening view settle first.
  await page.waitForFunction(() => !(window as unknown as { __qk: { map: { isMoving(): boolean } } }).__qk.map.isMoving());
  await page.waitForTimeout(500);
  const box = (await page.locator(".map canvas").boundingBox())!;
  // Below the search row and the measure card, clear of the zoom buttons.
  const x = box.x + box.width * 0.4, y = box.y + box.height * 0.55;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(800);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Copy coordinates" })).toBeVisible();
  // The finger lifting doesn't count as a tap that closes it or opens a location.
  await page.waitForTimeout(300);
  await expect(menu).toBeVisible();
  await expect(page.locator(".panel")).toHaveCount(0);
  // A tap elsewhere closes it.
  await page.touchscreen.tap(x, y + 40);
  await expect(menu).toBeHidden();
  // Measure: long press, Measure from here, then tap the end point.
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(800);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await menu.getByRole("menuitem", { name: "Measure from here" }).tap();
  const card = page.locator(".measure-card");
  await expect(card).toContainText("Tap the end point");
  await page.touchscreen.tap(x + 40, y + 30);
  await expect(card).toContainText(/nm · \d{3}° true/);
});

test("map menu: a nearest terrain feature opens on the Terrain page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "right-click needs a mouse");
  test.setTimeout(60_000);
  await page.goto("#/map");
  await waitForPins(page);
  await page.evaluate(`window.__qk.map.jumpTo({ center: [-150.35, 61.1], zoom: 8 })`);
  await waitForPins(page);
  const box = (await page.locator(".map canvas").boundingBox())!;
  const q = await page.evaluate(() => (window as unknown as QkWindow).__qk!.map.project([-150.35, 61.1])) as { x: number; y: number };
  await page.mouse.click(box.x + q.x, box.y + q.y, { button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toContainText("Nearest terrain features, from here");
  await menu.getByRole("menuitem", { name: /^Mount Susitna peak · \d+ nm NW$/ }).click();
  await expect(page).toHaveURL(/#\/terrain\?f=mount-susitna$/);
  await expect(page.locator(".panel").getByRole("heading", { name: "Mount Susitna" })).toBeVisible({ timeout: 20_000 });
});
