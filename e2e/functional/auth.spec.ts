import { ORG, ORG2 } from "../support/env";
import { expect, signInThroughForm, test } from "../support/fixtures";

test.describe("signed out", () => {
  test("wrong password shows the generic error, no account enumeration", async ({ page }) => {
    const outcome = await signInThroughForm(page, "clerk", { password: "definitely-not-the-password" });
    expect(outcome).toBe("error");
    await expect(page.locator("form [role=alert]")).toContainText("Those details were not accepted.");
    await expect(page).toHaveURL(/\/o\/city-of-hope-demo\/login/);
    // Email is kept, password is not.
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("clerk@example.invalid");
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
  });

  test("a workspace URL without a session redirects to that org's login with a safe returnTo", async ({ page }) => {
    await page.goto(`/o/${ORG}/people?q=x`);
    await expect(page).toHaveURL(new RegExp(`/o/${ORG}/login\\?`));
    const url = new URL(page.url());
    expect(url.pathname).toBe(`/o/${ORG}/login`);
    expect(url.searchParams.get("returnTo")).toBe(`/o/${ORG}/people?q=x`);
    await expect(page.locator('input[name="returnTo"]')).toHaveValue(`/o/${ORG}/people?q=x`);

    await page.goto(`/o/${ORG2}/units`);
    await expect(page).toHaveURL(new RegExp(`/o/${ORG2}/login\\?returnTo=`));
  });

  test("an unsafe or foreign returnTo is dropped", async ({ page }) => {
    for (const unsafe of ["https://evil.example/x", "//evil.example/x", `/o/${ORG2}/people`, "/\\evil.example"]) {
      await page.goto(`/o/${ORG}/login?returnTo=${encodeURIComponent(unsafe)}`);
      await expect(page.getByRole("heading", { name: "City of Hope" })).toBeVisible();
      await expect(page.locator('input[name="returnTo"]')).toHaveCount(0);
    }
  });

  test("sign-out ends the session and clears the cookie", async ({ page, context }) => {
    // A fresh session of its own: the stored suite sessions stay valid.
    expect(await signInThroughForm(page, "clerk", { returnTo: `/o/${ORG}/people` })).toBe("moved");
    await expect(page).toHaveURL(new RegExp(`/o/${ORG}/people$`));
    const sealed = (await context.cookies()).find((c) => c.name === "coh_session");
    expect(sealed).toBeTruthy();

    await page.getByRole("button", { name: /^Account:/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(new RegExp(`/o/${ORG}/login$`));
    expect((await context.cookies()).some((c) => c.name === "coh_session")).toBe(false);

    // Replaying the old cookie does not bring the session back.
    await context.addCookies([{ ...sealed! }]);
    await page.goto(`/o/${ORG}/people`);
    await expect(page.getByRole("button", { name: /^Account:/ })).toHaveCount(0);
    await expect(page.getByText(/sign in again|Sign in/i).first()).toBeVisible();
  });
});

test.describe("cross-organization", () => {
  test.use({ account: "admin" });

  test("a City of Hope session at second-church shows the different-organization state, never data", async ({ page }) => {
    for (const path of [`/o/${ORG2}`, `/o/${ORG2}/people`, `/o/${ORG2}/admin/audit`]) {
      const response = await page.goto(path);
      expect(response?.status()).toBeLessThan(500);
      await expect(page.getByText("You're signed in to a different organization")).toBeVisible();
      await expect(page.getByRole("link", { name: "Continue to that organization" })).toHaveAttribute(
        "href",
        `/o/${ORG}`,
      );
      // No shell, no tables, no people.
      await expect(page.locator('[data-slot="sidebar"]')).toHaveCount(0);
      await expect(page.getByRole("table")).toHaveCount(0);
      await expect(page.getByRole("heading", { name: "People" })).toHaveCount(0);
    }
    // The tenant identity of the requested address is kept.
    await expect(page.locator("html")).toHaveAttribute("data-tenant", "second-church-demo");
  });
});
