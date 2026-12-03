import { expect, test } from "@playwright/test";

// Runs against the preview build (drafts included), as CI does.
test("aircraft: filter by feature, open a card, switch traced views, step, credit shown", async ({ page }) => {
  await page.goto("#/aircraft");
  const cards = page.locator(".ac-card");
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  // Filters start folded on phones.
  const filters = page.locator("details.narrow");
  if (!(await filters.evaluate((d: HTMLDetailsElement) => d.open))) await filters.locator("summary").click();
  await filters.locator(".chips label", { hasText: "Strut-braced wing" }).click();
  await expect(cards).not.toHaveCount(total);
  // OR within a group, AND across groups.
  await filters.locator(".chips label", { hasText: "Tailwheel" }).click();
  const tailwheelStruts = await cards.count();
  await filters.locator(".chips label", { hasText: "Tricycle gear" }).click();
  expect(await cards.count()).toBeGreaterThan(tailwheelStruts);
  await filters.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards).toHaveCount(total);

  await page.getByRole("button", { name: /Cessna Skyhawk/ }).click();
  const detail = page.getByRole("dialog");
  await expect(detail.getByRole("heading", { name: /Cessna Skyhawk/ })).toBeVisible();
  const img = detail.locator("img.ac-view");
  await expect(img).toHaveAttribute("src", /--side\.svg$/);
  for (const v of ["Top", "Front"]) {
    await detail.locator(".seg label", { hasText: v }).click();
    await expect(img).toHaveAttribute("src", new RegExp(`--${v.toLowerCase()}\\.svg$`));
  }
  // The last view was just switched in: wait for it to load (slow on CI) rather than checking once.
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await expect(detail.getByRole("link", { name: /Cessna 172/ })).toHaveAttribute("href", /commons\.wikimedia\.org/);
  await expect(detail.getByText(/Public domain/)).toBeVisible();
  // Features: one compact row per group, with the source said once.
  await expect(detail.locator(".ac-features dt", { hasText: "Wing" }).locator("+ dd")).toHaveText("High, strut-braced");
  await expect(detail.getByText("Features read from the drawing above.")).toBeVisible();
  await expect(detail.getByText("seen on the drawing")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Step to the next aircraft, then close.
  await detail.getByRole("button", { name: "Next aircraft" }).click();
  await expect(detail.getByRole("heading", { level: 2 })).not.toHaveText(/Cessna Skyhawk/);
  await detail.getByRole("button", { name: "Close details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
