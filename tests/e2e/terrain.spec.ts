import { expect, test } from "@playwright/test";

// Runs against the preview build (drafts included), as CI does.
async function waitTerrain(page: import("@playwright/test").Page) {
  await page.goto("#/terrain");
  await expect(page.locator(".tf").first()).toBeAttached({ timeout: 20_000 });
}
/** The Terrain map once the loading screen has gone (it covers the map until the first idle frame). */
async function waitTerrainReady(page: import("@playwright/test").Page) {
  await waitTerrain(page);
  await expect(page.locator(".page-loading.show")).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator(".page-loading")).toHaveCSS("visibility", "hidden");
}

test("explore: picking a feature shows facts and sources", async ({ page }) => {
  await waitTerrain(page);
  await page.locator('.tf[data-id="rainy-pass"]').dispatchEvent("click");
  const panel = page.locator(".panel");
  await expect(panel.getByRole("heading", { name: "Rainy Pass" })).toBeVisible();
  await expect(panel.getByText(/Pass elevation: about [\d,]+ ft/)).toBeVisible();
  await expect(panel.getByText(/RAINY PASS/)).toBeVisible();
  await expect(panel.getByRole("link", { name: /Geographic Names Information System/ })).toBeVisible();
  await expect(panel.getByRole("link", { name: /Alaska Aviation Weather Unit/ })).toBeVisible();
  // No horizontal scrolling at any width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("feature labels stay pinned to their places while zooming", async ({ page }) => {
  await waitTerrain(page);
  const check = async () => page.evaluate(() => {
    const m = (window as unknown as { __qk: { map: { project(c: [number, number]): { x: number; y: number } } } }).__qk.map;
    const el = document.querySelector('.tf[data-id="rainy-pass"]') as HTMLElement;
    const r = el.getBoundingClientRect(), box = el.closest(".map")!.getBoundingClientRect();
    const dot = el.querySelector(".tf-dot")!.getBoundingClientRect();
    return { dx: dot.left + dot.width / 2 - box.left, dy: dot.top + dot.height / 2 - box.top, r: r.width };
  });
  const expected = async () => page.evaluate(async () => {
    const t = (await (await fetch("data/terrain.json")).json()) as { id: string; lat: number; lon: number }[];
    const f = t.find((x) => x.id === "rainy-pass")!;
    return (window as unknown as { __qk: { map: { project(c: [number, number]): { x: number; y: number } } } }).__qk.map.project([f.lon, f.lat]);
  });
  for (const zoom of [4, 7, 10]) {
    await page.evaluate((z) => (window as unknown as { __qk: { map: { jumpTo(o: unknown): void } } }).__qk.map.jumpTo({ center: [-152.7, 62.1], zoom: z }), zoom);
    await page.waitForTimeout(200);
    const [got, want] = [await check(), await expected()];
    expect(Math.abs(got.dx - want.x), `zoom ${zoom} x`).toBeLessThan(4);
    expect(Math.abs(got.dy - want.y), `zoom ${zoom} y`).toBeLessThan(4);
  }
});

test("map control hints show, hide and come back", async ({ page, isMobile }) => {
  await waitTerrain(page);
  const hints = page.getByRole("note", { name: "Map controls" });
  await expect(hints).toContainText(isMobile ? "Drag to pan" : "Left-click + drag to pan");
  await page.getByRole("button", { name: /Terrain options/ }).click();
  await page.locator("#terrain-options label", { hasText: "3D" }).click();
  if (!isMobile) await expect(hints).toContainText("Right-click + drag to orbit");
  await page.getByRole("button", { name: "Close terrain options" }).click();
  await page.getByRole("button", { name: "Hide map controls help" }).click();
  await expect(hints).toHaveCount(0);
  await page.getByRole("button", { name: "Show map controls help" }).click();
  await expect(hints).toBeVisible();
});

test("3D loads on request with tilt, rotate, exaggeration and reset north", async ({ page, isMobile }) => {
  test.setTimeout(90_000); // 3D terrain tiles can keep a slow CI machine busy
  await waitTerrain(page);
  await page.getByRole("button", { name: /Terrain options/ }).click();
  await expect(page.getByLabel(/Vertical exaggeration/)).toHaveCount(0); // 2D first
  await page.locator("#terrain-options label", { hasText: "3D" }).click();
  if (!isMobile) {
    // Right-drag orbits: sideways rotates, up and down tilts.
    const box = (await page.locator(".map").boundingBox())!;
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(cx + 80, cy - 80, { steps: 10 });
    await page.mouse.up({ button: "right" });
    await expect(page.locator("label[for=t-pitch] output")).not.toHaveText("0°");
    await expect(page.locator("label[for=t-bearing] output")).not.toHaveText("0°");
  }
  await page.locator("#t-exag").fill("2.5");
  await expect(page.locator("label[for=t-exag] output")).toHaveText("2.5×");
  await page.getByRole("button", { name: "Cook Inlet", exact: true }).click();
  await expect(page.locator("label[for=t-pitch] output")).not.toHaveText("0°", { timeout: 10_000 });
  await page.getByRole("button", { name: "Reset north" }).click();
  await expect(page.locator("label[for=t-bearing] output")).toHaveText("0°", { timeout: 10_000 });
  const terrain = await page.evaluate(() => !!(window as unknown as { __qk: { map: { getTerrain(): unknown } } }).__qk.map.getTerrain());
  expect(terrain).toBe(true);
});

test("the whole state shows (no study-area filter), and study locations name themselves on hover", async ({ page }, info) => {
  await waitTerrain(page);
  await page.getByRole("button", { name: /Terrain options/ }).click();
  await expect(page.locator("#terrain-area")).toHaveCount(0);
  test.skip(!!info.project.use.hasTouch, "hover needs a mouse");
  await page.getByText("Study locations").click();
  await page.getByRole("button", { name: "Close terrain options" }).click();
  type M = { jumpTo(o: unknown): void; project(c: [number, number]): { x: number; y: number }; loaded(): boolean; queryRenderedFeatures(o: unknown): unknown[] };
  await page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.jumpTo({ center: [-149.9, 61.2], zoom: 9 }));
  await page.waitForFunction(() => (window as unknown as { __qk: { map: M } }).__qk.map.queryRenderedFeatures({ layers: ["pins"] }).length > 0);
  const box = (await page.locator(".map-wrap .map").boundingBox())!;
  const pt = await page.evaluate(() => (window as unknown as { __qk: { map: M } }).__qk.map.project([-149.84505, 61.21437]));
  await page.mouse.move(box.x + pt.x, box.y + pt.y);
  await expect(page.locator(".map-tag")).toContainText("MRI");
});

type Qk = { __qk: { map: { project(c: [number, number]): { x: number; y: number }; jumpTo(o: unknown): void; isMoving(): boolean } } };

test("right-click: the map menu on a terrain feature and on an empty spot", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "right-click needs a mouse");
  test.setTimeout(60_000);
  await waitTerrainReady(page);
  await page.evaluate(() => (window as unknown as Qk).__qk.map.jumpTo({ center: [-152.7, 62.1], zoom: 8 }));
  await page.waitForTimeout(300);
  const menu = page.getByRole("menu");
  // On a feature marker: its own menu, and Show details opens its panel.
  const tf = page.locator('.tf[data-id="rainy-pass"] .tf-dot');
  const r = (await tf.boundingBox())!;
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2, { button: "right" });
  await expect(menu).toBeVisible();
  await expect(menu.locator(".mm-head")).toContainText("Rainy Pass");
  await expect(menu.getByRole("menuitem", { name: "Measure from here" })).toBeVisible();
  await menu.getByRole("menuitem", { name: "Show details" }).click();
  await expect(page.locator(".panel").getByRole("heading", { name: "Rainy Pass" })).toBeVisible();
  await expect(page).toHaveURL(/#\/terrain\?f=rainy-pass$/);
  await page.locator(".panel").getByRole("button", { name: "Close details" }).last().click();
  // An empty spot: coordinates, the nearest study locations and terrain features.
  await page.evaluate(() => (window as unknown as Qk).__qk.map.jumpTo({ center: [-152.7, 62.1], zoom: 8 }));
  await page.waitForFunction(() => !(window as unknown as Qk).__qk.map.isMoving());
  const box = (await page.locator(".map canvas").boundingBox())!;
  const p = await page.evaluate(() => (window as unknown as Qk).__qk.map.project([-152.2, 61.8]));
  await page.mouse.click(box.x + p.x, box.y + p.y, { button: "right" });
  await expect(menu).toBeVisible();
  await expect(menu).toContainText(/61°\d\d\.\d′ N 152°\d\d\.\d′ W/);
  await expect(menu).toContainText("Nearest study locations, from here");
  await expect(menu).toContainText("Nearest terrain features, from here");
  await expect(menu.getByRole("menuitem", { name: /^Rainy Pass pass · \d+ nm/ })).toBeVisible();
  // Measure from here to the pass: tapping its marker ends the measurement there, without opening it.
  await menu.getByRole("menuitem", { name: "Measure from here" }).click();
  const card = page.locator(".measure-card");
  await expect(card).toContainText("Click the end point");
  await tf.dispatchEvent("click");
  await expect(card).toContainText(/to Rainy Pass/);
  await expect(card).toContainText(/nm · \d{3}° true/);
  await expect(page.locator(".panel")).toHaveCount(0);
});

test("right-drag in 3D orbits without opening the menu", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "right-drag needs a mouse");
  test.setTimeout(90_000);
  await waitTerrainReady(page);
  await page.getByRole("button", { name: /Terrain options/ }).click();
  await page.locator("#terrain-options label", { hasText: "3D" }).click();
  await page.getByRole("button", { name: "Close terrain options" }).last().click();
  const box = (await page.locator(".map canvas").boundingBox())!;
  const x = box.x + box.width * 0.5, y = box.y + box.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(x + 80, y - 40, { steps: 8 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(300);
  await expect(page.getByRole("menu")).toHaveCount(0);
  // A plain right-click still opens it.
  await page.mouse.click(x, y + 60, { button: "right" });
  await expect(page.getByRole("menu")).toBeVisible();
});

test("long press on the Terrain map opens the menu", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "touch only");
  test.setTimeout(60_000);
  await waitTerrainReady(page);
  await expect(page.locator(".page-loading.show")).toHaveCount(0, { timeout: 20_000 });
  await page.waitForFunction(() => !(window as unknown as Qk).__qk.map.isMoving());
  await page.waitForTimeout(500);
  const box = (await page.locator(".map canvas").boundingBox())!;
  const x = box.x + box.width * 0.4, y = box.y + box.height * 0.55;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(800);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Copy coordinates" })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(menu).toBeVisible();
});
