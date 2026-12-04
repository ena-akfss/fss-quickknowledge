import { expect, test, type Page } from "@playwright/test";

type QkWindow = { __qk?: { map: { loaded(): boolean; project(c: [number, number]): { x: number; y: number }; getContainer(): HTMLElement; queryRenderedFeatures(o: unknown): unknown[] } } };

async function startCards(page: Page, opts: { reverse?: boolean } = {}) {
  await page.goto("#/practice");
  if (opts.reverse) await page.getByText("Codes → name").click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByTestId("flashcard")).toBeVisible();
}

test("flash cards: flip with Space, rate with keys, missed cards come back, session ends", async ({ page }) => {
  await startCards(page);
  const card = page.getByTestId("flashcard");
  // Forward: name side first, no codes until flipped.
  await expect(card.locator(".name")).toBeVisible();
  await expect(card.getByText("FAA ID")).toHaveCount(0);
  const first = await card.locator(".name").textContent();
  await page.keyboard.press("Space");
  await expect(card.getByText("FAA ID")).toBeVisible();
  await page.keyboard.press("1"); // missed
  // The missed card returns within the next few cards.
  let seenAgain = false;
  for (let i = 0; i < 4; i++) {
    if ((await card.locator(".name").textContent()) === first) { seenAgain = true; await expect(card.getByText("Missed earlier")).toBeVisible(); }
    await page.keyboard.press("Space");
    await page.keyboard.press("3");
    if (seenAgain) break;
  }
  expect(seenAgain).toBe(true);
  // Finish the rest with the on-screen buttons.
  for (let i = 0; i < 20 && (await card.count()); i++) {
    await page.getByRole("button", { name: "Show answer" }).click();
    await page.getByRole("button", { name: /Knew it/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Session complete" })).toBeVisible();
  // Progress persists across a reload.
  await page.reload();
  await page.goto("#/practice");
  await expect(page.getByText(/[1-9]\d* practised/)).toBeVisible();
});

test("reverse cards show labelled codes first and the name after", async ({ page }) => {
  await startCards(page, { reverse: true });
  const card = page.getByTestId("flashcard");
  await expect(card.getByText(/FAA ID|ICAO ID/).first()).toBeVisible();
  await expect(card.locator(".name")).toHaveCount(0);
  await card.click();
  await expect(card.locator(".name")).toBeVisible();
});

test("progress export and import", async ({ page, browser }, info) => {
  await startCards(page);
  await page.getByRole("button", { name: "Show answer" }).click();
  await page.getByRole("button", { name: /Knew it/ }).click();
  await expect(page.getByText("1 of 10")).toBeVisible();
  await page.getByRole("button", { name: "End" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export progress" }).click()]);
  const text = (await import("node:fs")).readFileSync((await download.path())!, "utf8");
  expect(Object.keys(JSON.parse(text).cards).length).toBeGreaterThan(0);

  // Import on a "second device": a fresh browser context with empty storage.
  const ctx = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport });
  const other = await ctx.newPage();
  await other.goto("#/practice");
  await other.locator('input[type="file"]').setInputFiles({ name: "p.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await expect(other.getByRole("status")).toContainText(/Imported: [1-9]\d* new/);
  await other.locator('input[type="file"]').setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await expect(other.getByRole("status")).toContainText("not a Quick Knowledge progress export");
  await ctx.close();
});

async function waitMap(page: Page) {
  await page.waitForFunction(() => { const m = (window as unknown as QkWindow).__qk?.map; return !!m && m.loaded() && m.queryRenderedFeatures({ layers: ["pins"] }).length > 0; }, null, { timeout: 20_000 });
}

test("map quiz Find it: tapping the right pin is marked correct", async ({ page }) => {
  await page.goto("#/practice?tab=map");
  await page.getByRole("button", { name: "Start" }).click();
  await waitMap(page);
  const prompt = page.locator(".quiz-card .prompt");
  const name = (await prompt.textContent())!;
  const id = await prompt.getAttribute("data-target");
  const data = await page.evaluate(() => fetch("data/locations.json").then((r) => r.json()));
  const target = (data as { id: string; lat: number; lon: number }[]).find((l) => l.id === id)!;
  // Zoom right in on the target so neighbouring pins cannot be hit instead.
  await page.evaluate(([lon, lat]) => (window as unknown as { __qk: { map: { jumpTo(o: unknown): void } } }).__qk.map.jumpTo({ center: [lon, lat], zoom: 12 }), [target.lon, target.lat]);
  await page.waitForTimeout(500);
  const box = await page.locator(".quiz .map").boundingBox();
  const pt = await page.evaluate(([lon, lat]) => (window as unknown as QkWindow).__qk!.map.project([lon, lat]), [target.lon, target.lat]);
  await page.mouse.click(box!.x + pt.x, box!.y + pt.y);
  await expect(page.locator(".feedback")).toHaveText(/Correct/);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(prompt).not.toHaveText(name);
});

test("map quiz Name it: shows four choices and marks the answer", async ({ page }) => {
  await page.goto("#/practice?tab=map");
  await page.getByText("Name it", { exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await waitMap(page);
  const choices = page.getByRole("group", { name: "Answer choices" }).getByRole("button");
  await expect(choices).toHaveCount(4);
  await choices.first().click();
  await expect(page.locator(".feedback")).toHaveText(/Correct|It was/);
  await expect(choices.locator("visible=true").and(page.locator(".good"))).toHaveCount(1);
});

test("printable maps: every version lays out without problems and prints one page per sheet", async ({ page, browserName }, info) => {
  await page.goto("#/practice?tab=print");
  const sheets = page.getByTestId("print-sheets").locator("svg.sheet");
  await expect(sheets.first()).toBeVisible();
  for (const v of ["Blank labels", "Numbered", "Answer key"]) {
    await page.getByText(v, { exact: true }).click();
    await expect(page.getByRole("alert")).toHaveCount(0); // no "labels did not fit"
    expect(await sheets.count()).toBeGreaterThan(1); // overview plus inset sheets
    await expect(sheets.first()).toContainText("Unofficial study aid. Not for operational use.");
  }
  test.skip(browserName !== "chromium" || info.project.name !== "desktop", "PDF output checked once");
  await page.getByText("Answer key", { exact: true }).click();
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(await sheets.count());
});

test("printable maps: shaded relief loads and its attribution is printed", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "checked once");
  await page.goto("#/practice?tab=print");
  await expect(page.locator("svg.sheet").first()).toBeVisible();
  await expect(page.getByText("Preparing shaded relief")).toHaveCount(0, { timeout: 60_000 });
  const failed = await page.getByText("could not be loaded").count();
  test.skip(failed > 0, "terrain tiles unreachable from this network");
  expect(await page.evaluate(() => document.querySelectorAll("svg.sheet image").length)).toBe(await page.locator("svg.sheet").count());
  await expect(page.locator("svg.sheet").first()).toContainText("courtesy of the U.S. Geological Survey");
  await expect(page.locator("svg.sheet").first()).toContainText("Natural Earth");
  // Names can be switched off.
  const geoNames = page.locator("svg.sheet text[data-geo]");
  expect(await geoNames.count()).toBeGreaterThan(3);
  await expect(page.locator("svg.sheet").first()).toContainText("Cook Inlet");
  await page.getByText("Water and mountain names").click();
  await expect(geoNames).toHaveCount(0);
});

test("index cards: fronts and backs line up for long-edge duplex, 3 to 8 per page", async ({ page }) => {
  await page.goto("#/practice");
  await page.getByRole("button", { name: /Print index cards/ }).click();
  for (const per of [3, 4, 6, 8]) {
    await page.locator("label", { hasText: new RegExp(`^${per}$`) }).click();
    const pages = page.locator(".ic-page");
    const n = await page.locator(".ic-page[data-side=front] .ic-slot").count();
    await expect(pages).toHaveCount(Math.ceil(n / per) * 2);
    const geom = await page.evaluate(() => [...document.querySelectorAll(".ic-page")].slice(0, 2).map((pg) => {
      const q = pg.getBoundingClientRect();
      return { side: (pg as HTMLElement).dataset.side, w: q.width,
        cards: Object.fromEntries([...pg.querySelectorAll<HTMLElement>(".ic-slot")].map((s) => { const r = s.getBoundingClientRect(); return [s.dataset.card, [r.left - q.left, r.top - q.top, r.width, r.height]]; })) };
    }));
    const [f, b] = geom;
    expect([f.side, b.side]).toEqual(["front", "back"]);
    expect(Object.keys(f.cards).length).toBeLessThanOrEqual(per);
    for (const [num, [x, y, w, h]] of Object.entries(f.cards) as [string, number[]][]) {
      const [bx, by, bw, bh] = b.cards[num];
      // A long-edge flip mirrors left to right: the back must sit at the mirrored position, same row.
      expect(Math.abs(bx + bw / 2 - (f.w - (x + w / 2)))).toBeLessThanOrEqual(2.5); // 1 px preview border each side
      expect(Math.abs(by - y)).toBeLessThanOrEqual(0.5);
      expect([bw, bh]).toEqual([w, h]);
    }
    await expect(pages.nth(1)).toContainText("Unofficial study aid. Not for operational use.");
  }
});

test("study areas: pick on the left, Add moves them right, Remove moves them back", async ({ page }) => {
  await page.goto("#/practice");
  const left = page.getByTestId("dl-available"), right = page.getByTestId("dl-selected");
  await expect(right.getByRole("option")).toHaveCount(1); // AB by default
  const count = () => page.getByText(/^\d+ locations ·/).textContent().then((t) => parseInt(t!));
  const before = await count();
  await left.getByRole("option", { name: /Tanana Valley/ }).click();
  await left.getByRole("option", { name: /Kodiak Island/ }).click();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(right.getByRole("option")).toHaveCount(3);
  expect(await count()).toBeGreaterThan(before);
  await right.getByRole("option", { name: /Kodiak Island/ }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(right.getByRole("option")).toHaveCount(2);
  await expect(left.getByRole("option", { name: /Kodiak Island/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Remove all" }).click();
  await expect(page.getByText(/^0 locations ·/)).toBeVisible();
});

test("custom set: search by name or identifier, add to set, study it", async ({ page }) => {
  await page.goto("#/practice");
  await page.getByText("Custom set", { exact: true }).click();
  const search = page.getByLabel("Search locations by name, FAA ID or ICAO ID");
  await search.fill("PANC");
  await page.getByRole("button", { name: /Add to set/ }).first().click();
  await search.fill("Kotzebue");
  await page.getByRole("button", { name: /Add to set/ }).first().click();
  await expect(page.getByTestId("custom-set").locator("li")).toHaveCount(2);
  await expect(page.getByText(/^2 locations ·/)).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByTestId("flashcard")).toBeVisible();
  await expect(page.getByText("0 of 2")).toBeVisible();
});
