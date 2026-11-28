import { defineConfig, devices } from "@playwright/test";

import type { TestOptions } from "./e2e/support/fixtures";

/**
 * End-to-end suites against the real BFF and API (no mocks). The dev server
 * on :3000 and the API on :5000 must already be running; nothing is started
 * here. One worker: the API login limiter is per IP (all logins come from the
 * Next server) and a refreshed session rotates its refresh token, so tests
 * share stored sessions sequentially.
 *
 * Projects:
 * - setup       real sign-in through the form per account, stores sessions
 * - functional  auth, gating, flows, search, theme (1440 × 900, light)
 * - <w>-<mode>  every main screen at 320/375/768/1024/1440/1920 in light and
 *               dark: reflow everywhere, axe at 375 and 1440, review
 *               screenshots at 375, 1024 and 1440
 */
const BASE_URL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const WIDTHS = [320, 375, 768, 1024, 1440, 1920] as const;
const MODES = ["light", "dark"] as const;

export default defineConfig<TestOptions>({
  testDir: "./e2e",
  outputDir: "./e2e/.results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { outputFolder: "e2e/.report", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: process.env.E2E_TRACE ? "retain-on-failure" : "off",
    screenshot: "only-on-failure",
    navigationTimeout: 90_000,
    actionTimeout: 30_000,
    locale: "en-GB",
    timezoneId: "Africa/Accra",
    // Optional: run on an installed browser (e.g. E2E_CHANNEL=chrome) instead of Playwright's Chromium.
    ...(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {}),
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "functional",
      testMatch: /functional\/.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, theme: "light" },
    },
    ...WIDTHS.flatMap((width) =>
      MODES.map((mode) => ({
        name: `${width}-${mode}`,
        testMatch: /screens\/.*\.spec\.ts/,
        dependencies: ["setup"],
        use: {
          ...(width < 768 ? devices["Pixel 7"] : devices["Desktop Chrome"]),
          browserName: "chromium" as const,
          viewport: { width, height: width < 768 ? 800 : 900 },
          deviceScaleFactor: 1,
          theme: mode,
          colorScheme: mode,
        },
      })),
    ),
  ],
});
