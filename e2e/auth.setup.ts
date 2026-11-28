import { mkdirSync } from "node:fs";
import path from "node:path";

import { ACCOUNTS, stateFile, type AccountKey } from "./support/env";
import { expect, markFresh, signInThroughForm, test } from "./support/fixtures";

/**
 * Real sign-in through the login form for every test account. Each stored
 * session is then reused by the other suites, so the API login limiter
 * (per IP) sees one sign-in per account per run.
 */
mkdirSync(path.dirname(stateFile("admin")), { recursive: true });

for (const account of Object.keys(ACCOUNTS) as AccountKey[]) {
  test(`sign in through the form: ${account} (${ACCOUNTS[account].org})`, async ({ page }) => {
    const { org, email } = ACCOUNTS[account];
    const outcome = await signInThroughForm(page, account);
    expect(outcome, "sign-in should leave the login page").toBe("moved");
    await expect(page).toHaveURL(new RegExp(`/o/${org}/?$`));
    // The shell is up: the account menu names the signed-in email.
    await expect(page.getByRole("button", { name: `Account: ${email}` })).toBeVisible();
    await page.context().storageState({ path: stateFile(account) });
    markFresh(account);
  });
}
