import { expect, test } from "@playwright/test";

// Reporting appears once a Formspree form is configured (src/lib/feedback.ts). Submissions are intercepted here:
// nothing is sent to Formspree from tests.
test("report a problem from a location sends the page and item with the message", async ({ page }) => {
  let body: Record<string, string> | null = null;
  await page.route("https://formspree.io/f/**", async (route) => {
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.goto("#/map?loc=ted-stevens-anchorage-international");
  const panel = page.locator(".panel");
  await expect(panel.getByRole("heading", { name: "Ted Stevens Anchorage Intl" })).toBeVisible({ timeout: 20_000 });
  const btn = panel.getByRole("button", { name: "Report a problem" });
  test.skip(await btn.count() === 0, "no Formspree form configured in this build");
  await btn.click();
  const dlg = page.getByRole("dialog", { name: "Report a problem" });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole("button", { name: "Send report" })).toBeDisabled();
  await dlg.getByLabel("What's wrong?").fill("Test: typo in the name.");
  await dlg.getByRole("button", { name: "Send report" }).click();
  await expect(dlg.getByText("Thanks, your report was sent.")).toBeVisible();
  expect(body).toMatchObject({ message: "Test: typo in the name.", about: "location", item_id: "ted-stevens-anchorage-international" });
  expect(body).not.toHaveProperty("_gotcha");
  expect(body!.page).toContain("loc=ted-stevens-anchorage-international");
  expect(body).not.toHaveProperty("email");
  await dlg.getByRole("button", { name: "Done" }).click();
  await expect(dlg).toHaveCount(0);
  await expect(panel).toBeVisible(); // closing the report leaves the location open
});

test("a failed report says so and keeps the message", async ({ page }) => {
  await page.route("https://formspree.io/f/**", (route) => route.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ errors: [{ message: "Form not found." }] }) }));
  await page.goto("#/reference");
  const btn = page.getByRole("button", { name: "Report a problem" });
  await expect(page.getByRole("heading", { name: "Reference" })).toBeVisible();
  test.skip(await btn.count() === 0, "no Formspree form configured in this build");
  await btn.click();
  const dlg = page.getByRole("dialog", { name: "Report a problem" });
  await dlg.getByLabel("What's wrong?").fill("Something general.");
  await dlg.getByRole("button", { name: "Send report" }).click();
  await expect(dlg.getByRole("alert")).toContainText("Form not found.");
  await expect(dlg.getByLabel("What's wrong?")).toHaveValue("Something general.");
});
