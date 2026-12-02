import { expect, test } from "@playwright/test";

// Runs against the preview build (drafts included), as CI does.
test("aircraft: filter by feature, open a card, switch traced views, credit shown", async ({ page }) => {
  await page.goto("#/aircraft");
  const cards = page.locator(".ac-card");
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();
  await page.locator(".chips label", { hasText: "Strut-braced wing" }).click();
  await expect(cards).not.toHaveCount(total);
  await page.getByRole("button", { name: /Cessna Skyhawk/ }).click();
  const detail = page.locator(".ac-detail");
  await expect(detail.getByRole("heading", { name: /Cessna Skyhawk/ })).toBeVisible();
  const img = detail.locator("img.ac-view");
  await expect(img).toHaveAttribute("src", /--side\.svg$/);
  for (const v of ["Top", "Front"]) {
    await detail.locator(".seg label", { hasText: v }).click();
    await expect(img).toHaveAttribute("src", new RegExp(`--${v.toLowerCase()}\\.svg$`));
  }
  expect(await img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await expect(detail.getByRole("link", { name: /Cessna 172/ })).toHaveAttribute("href", /commons\.wikimedia\.org/);
  await expect(detail.getByText(/Public domain/)).toBeVisible();
  await expect(detail.getByText("seen on the drawing").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
