import { expect, test, type Page } from "@playwright/test";

const ROUTES = ["", "map", "practice", "practice?tab=map", "practice?tab=print", "aircraft", "terrain", "reference"];
const DISCLAIMER = "Unofficial study aid. Not for operational use.";

async function noHorizontalScroll(page: Page) {
  const [sw, w] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw, "page must not scroll sideways").toBeLessThanOrEqual(w);
}

async function smallTargets(page: Page) {
  return page.evaluate(() => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("a[href], button, input, select")) {
      // Visually hidden inputs are operated through their label: measure the label.
      const target = el.tagName === "INPUT" && el.closest("label") ? el.closest("label")! : el;
      const r = target.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || s.visibility === "hidden" || target.classList.contains("sr-only")) continue;
      if (el.closest(".maplibregl-ctrl-attrib, .sources")) continue; // inline text links in running text
      if (r.height < 44 && r.width < 44) bad.push(`${el.tagName} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return bad;
  });
}

for (const r of ROUTES) {
  test(`/${r || "home"}: disclaimer, navigation, no sideways scroll, touch targets`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`#/${r}`);
    await expect(page.getByText(DISCLAIMER).first()).toBeVisible();
    const w = info.project.use.viewport!.width;
    if (w >= 1024) await expect(page.locator(".sidebar")).toBeInViewport();
    else if (w >= 768) await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    else await expect(page.locator(".bottom-nav")).toBeVisible();
    await noHorizontalScroll(page);
    expect(await smallTargets(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("tablet portrait menu opens and navigates", async ({ page }, info) => {
  const w = info.project.use.viewport!.width;
  test.skip(w < 768 || w >= 1024, "drawer layout only");
  await page.goto("#/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator(".sidebar").getByRole("link", { name: "Reference" }).click();
  await expect(page.getByRole("heading", { name: "Reference" })).toBeVisible();
  await expect(page.locator(".sidebar")).toBeHidden();
});

test("theme switch cycles device → light → dark and changes colours", async ({ page }) => {
  await page.goto("#/");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const btn = page.getByRole("button", { name: /^Theme:/ }).filter({ visible: true }).first();
  await btn.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await bg()).toBe("rgb(255, 255, 255)");
  await btn.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await bg()).toBe("rgb(25, 25, 25)");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("works when browser storage throws", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("#/");
  await expect(page.getByText("progress will not be saved")).toBeVisible();
  await page.getByRole("button", { name: /^Theme:/ }).filter({ visible: true }).first().click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});

test("keyboard focus never lands in the closed menu drawer", async ({ page }, info) => {
  test.skip(info.project.use.viewport!.width >= 1024, "sidebar is always shown on wide screens");
  await page.goto("#/");
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest(".sidebar"))).toBe(false);
  }
});

test("home page offers to save the site for faster loading", async ({ page }) => {
  await page.goto("#/");
  await expect(page.getByRole("heading", { name: "Faster loading" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save the site on this device" })).toBeVisible();
  await expect(page.getByText(/Include Chart Supplement pages/)).toBeVisible();
});

test("home page suggests how to install the app on this device", async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto("/fss-quickknowledge/#/");
  await expect(page.getByRole("heading", { name: "Install App" })).toBeVisible();
  await page.getByRole("button", { name: "Show me how" }).click();
  const sheet = page.getByRole("dialog", { name: "Install on iPhone or iPad" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("Add to Home Screen").first()).toBeVisible();
  const box = await sheet.boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(840); // slides up from the bottom on phones
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await ctx.close();
});
