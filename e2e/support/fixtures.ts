import { existsSync, statSync, writeFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

import { ACCOUNTS, seedPassword, stateFile, type AccountKey } from "./env";

export type Mode = "light" | "dark";

export type TestOptions = {
  /** Color mode, applied as the app's `theme` cookie before the first request. */
  theme: Mode;
  /** Signed-in account whose stored session this test uses; null = signed out. */
  account: AccountKey | null;
};

/**
 * - `theme` sets the viewer mode cookie the server reads before first paint.
 * - `account` loads that account's stored session and writes it back after the
 *   test, so a refresh-token rotation during the test is kept for the next one
 *   (a stale refresh token would be treated as a replay and end the session).
 */
export const test = base.extend<TestOptions>({
  theme: ["light", { option: true }],
  account: [null, { option: true }],
  storageState: async ({ account }, provide) => {
    await provide(account && existsSync(stateFile(account)) ? stateFile(account) : undefined);
  },
  context: async ({ context, theme, baseURL, account }, provide) => {
    // The Next.js dev indicator floats over the rail's collapse button; it is
    // not product UI, so tests (and review screenshots) do not see it.
    await context.addInitScript(() => {
      const hide = () =>
        document.querySelectorAll<HTMLElement>("nextjs-portal").forEach((el) => {
          el.style.display = "none";
        });
      new MutationObserver(hide).observe(document, { childList: true, subtree: true });
    });
    // A stored session may carry another mode from an earlier test; the project's mode wins.
    await context.clearCookies({ name: "theme" });
    await context.addCookies([{ name: "theme", value: theme, url: baseURL! }]);
    if (account && tokenIsOld(account)) {
      // Access tokens live 15 minutes. Renew once up front (the app's own
      // refresh flow) so the test itself never lands on "Renewing…".
      const page = await context.newPage();
      await page.goto(`/o/${ACCOUNTS[account].org}`);
      await expect(page.getByRole("button", { name: /^Account:/ })).toBeVisible({ timeout: 60_000 });
      await page.close();
      await context.storageState({ path: stateFile(account) });
      markFresh(account);
    }
    await provide(context);
    if (account) {
      const cookies = await context.cookies();
      if (cookies.some((cookie) => cookie.name === "coh_session")) {
        await context.storageState({ path: stateFile(account) });
      }
    }
  },
});

export { expect };

const FRESH_FOR_MS = 10 * 60_000;
const freshFile = (account: AccountKey) => `${stateFile(account)}.fresh`;

/** Remember when this account's access token was last issued or renewed. */
export function markFresh(account: AccountKey) {
  writeFileSync(freshFile(account), new Date().toISOString());
}

function tokenIsOld(account: AccountKey) {
  const file = freshFile(account);
  return !existsSync(file) || Date.now() - statSync(file).mtimeMs > FRESH_FOR_MS;
}

export const RATE_LIMITED = "Too many attempts. Wait a minute, then try again.";

/**
 * Real sign-in through the form. The API allows 10 login attempts a minute per
 * client IP (all of ours come from the Next server), so a limited attempt
 * waits out the window once and tries again.
 */
export async function signInThroughForm(
  page: Page,
  account: AccountKey,
  options: { password?: string; returnTo?: string } = {},
) {
  const { email, org } = ACCOUNTS[account];
  const query = options.returnTo ? `?returnTo=${encodeURIComponent(options.returnTo)}` : "";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto(`/o/${org}/login${query}`);
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(options.password ?? seedPassword());
    await page.getByRole("button", { name: "Sign in" }).click();
    const limited = page.getByText(RATE_LIMITED);
    const outcome = await Promise.race([
      page.waitForURL((url) => !url.pathname.endsWith("/login"), { timeout: 30_000 }).then(() => "moved" as const),
      limited.waitFor({ timeout: 30_000 }).then(() => "limited" as const),
      page.locator("form [role=alert]").waitFor({ timeout: 30_000 }).then(() => "error" as const),
    ]).catch(() => "timeout" as const);
    if (outcome !== "limited") return outcome;
    await page.waitForTimeout(61_000);
  }
  return "limited" as const;
}

/** Wait until the workspace shell (or a gate) has rendered and the network settled. */
export async function settle(page: Page) {
  await page.waitForLoadState("domcontentloaded");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

export async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      targets: violation.nodes.slice(0, 5).map((node) => `${node.target.join(" ")} :: ${node.failureSummary?.split("\n")[1] ?? ""}`),
    }));
}

export async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement;
    return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
  });
}
