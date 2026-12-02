import { expect, test } from "@playwright/test";

// Runs against the preview build (drafts included), as CI does.
async function waitTerrain(page: import("@playwright/test").Page) {
  await page.goto("#/terrain");
  await expect(page.locator(".tf").first()).toBeAttached({ timeout: 20_000 });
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

test("Find it: tapping the named feature is marked correct, labels stay hidden", async ({ page }) => {
  await waitTerrain(page);
  await page.getByText("Find it", { exact: true }).click();
  const prompt = page.locator(".quiz-card .prompt");
  const id = await prompt.getAttribute("data-target");
  await expect(page.locator(`.tf[data-id="${id}"] .tf-label`)).toBeHidden();
  await page.locator(`.tf[data-id="${id}"]`).dispatchEvent("click");
  await expect(page.locator(".feedback")).toHaveText(/Correct/);
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator(".quiz-card")).toContainText("2 of");
});

test("Name it: four choices, one marked correct", async ({ page }) => {
  await waitTerrain(page);
  await page.getByText("Name it", { exact: true }).click();
  const choices = page.getByRole("group", { name: "Answer choices" }).getByRole("button");
  await expect(choices).toHaveCount(4);
  await choices.first().click();
  await expect(page.locator(".feedback")).toHaveText(/Correct|It was/);
});

test("3D loads on request with tilt, rotate, exaggeration and reset north", async ({ page }) => {
  await waitTerrain(page);
  await page.getByRole("button", { name: /Terrain options/ }).click();
  await expect(page.getByLabel(/Vertical exaggeration/)).toHaveCount(0); // 2D first
  await page.locator("#terrain-options label", { hasText: "3D" }).click();
  await page.locator("#t-exag").fill("2.5");
  await expect(page.locator("label[for=t-exag] output")).toHaveText("2.5×");
  await page.getByRole("button", { name: "Cook Inlet", exact: true }).click();
  await expect(page.locator("label[for=t-pitch] output")).not.toHaveText("0°", { timeout: 10_000 });
  await page.getByRole("button", { name: "Reset north" }).click();
  await expect(page.locator("label[for=t-bearing] output")).toHaveText("0°", { timeout: 10_000 });
  const terrain = await page.evaluate(() => !!(window as unknown as { __qk: { map: { getTerrain(): unknown } } }).__qk.map.getTerrain());
  expect(terrain).toBe(true);
});
