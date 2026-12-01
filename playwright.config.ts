import { defineConfig } from "@playwright/test";

// Viewports for the brief's devices. These are Chromium emulations, not real Safari/iPadOS.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:4321/fss-quickknowledge/", trace: "off" },
  webServer: { command: "node tests/e2e/serve.mjs", port: 4321, reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "ipad-landscape", use: { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true } },
    { name: "ipad-portrait", use: { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true } },
    { name: "phone-320", use: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true } },
    { name: "phone-390-landscape", use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  ],
});
