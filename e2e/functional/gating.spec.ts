import type { Page } from "@playwright/test";

import { ORG, type AccountKey } from "../support/env";
import { expect, test } from "../support/fixtures";

const OPERATIONS_ALL = ["Overview", "People", "Memberships", "Units"];
const ADMIN_ALL = ["Overview", "Access & invitations", "Roles", "Audit log"];
const ORG_WIDE = ["people", "memberships", "units", "admin", "admin/access", "admin/roles", "admin/audit"];

async function sidebarItems(page: Page) {
  const links = page.locator('[data-slot="sidebar"] [data-sidebar="menu"] a');
  await expect(links.first()).toBeVisible();
  return (await links.allInnerTexts()).map((text) => text.trim());
}

async function railItems(page: Page) {
  const rail = page.getByRole("navigation", { name: "Workspaces" });
  await expect(rail.getByRole("link", { name: "Home" })).toBeAttached();
  const names = await rail.locator("a, button").evaluateAll((elements) =>
    elements.map((element) => (element.getAttribute("aria-label") || element.textContent || "").replace(/\s+/g, " ").trim()),
  );
  return names.filter((name) => name === "Home" || name === "Operations" || name === "Administration");
}

async function expectForbidden(page: Page, path: string) {
  await page.goto(`/o/${ORG}/${path}`);
  await expect(page.getByText("You don't have access to this").first()).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("tree")).toHaveCount(0);
  await expect(page.getByText(/\d+ (people|accounts) /)).toHaveCount(0);
}

type Expectation = {
  rail: string[];
  operations: string[];
  admin: string[] | null;
  forbidden: string[];
};

const EXPECTED: Record<Exclude<AccountKey, "admin2">, Expectation> = {
  admin: { rail: ["Home", "Operations", "Administration"], operations: OPERATIONS_ALL, admin: ADMIN_ALL, forbidden: [] },
  membership: {
    rail: ["Home", "Operations"],
    operations: ["Overview", "People", "Memberships"],
    admin: null,
    forbidden: ["units", "admin/access", "admin/audit"],
  },
  clerk: {
    rail: ["Home", "Operations"],
    operations: ["Overview", "People"],
    admin: null,
    forbidden: ["memberships", "units", "admin/audit"],
  },
  auditor: { rail: ["Home", "Operations", "Administration"], operations: OPERATIONS_ALL, admin: ADMIN_ALL, forbidden: [] },
  coordinator: { rail: ["Home", "Operations"], operations: ["Overview"], admin: null, forbidden: ORG_WIDE },
  nogrants: { rail: ["Home", "Operations"], operations: ["Overview"], admin: null, forbidden: ORG_WIDE },
};

for (const [account, expected] of Object.entries(EXPECTED) as [Exclude<AccountKey, "admin2">, Expectation][]) {
  test.describe(`gating: ${account}`, () => {
    test.use({ account });

    test("rail and sidebar match the grants", async ({ page }) => {
      await page.goto(`/o/${ORG}`);
      expect(await railItems(page)).toEqual(expected.rail);
      expect(await sidebarItems(page)).toEqual(expected.operations);
      if (expected.admin) {
        await page.goto(`/o/${ORG}/admin`);
        expect(await sidebarItems(page)).toEqual(expected.admin);
      }
    });

    if (expected.forbidden.length > 0) {
      test("direct URLs to forbidden screens render the forbidden state", async ({ page }) => {
        for (const path of expected.forbidden) await expectForbidden(page, path);
      });
    }
  });
}

test.describe("gating: nogrants home", () => {
  test.use({ account: "nogrants" });
  test("home shows the empty state and no figures", async ({ page }) => {
    await page.goto(`/o/${ORG}`);
    await expect(page.getByText("Your account has no workspace access yet.")).toBeVisible();
    await expect(page.getByText("No responsibilities assigned yet.")).toBeVisible();
    await expect(page.getByText("People recorded")).toHaveCount(0);
  });

  test("a forbidden person URL does not reveal whether the record exists", async ({ page }) => {
    await page.goto(`/o/${ORG}/people/00000000-0000-4000-8000-000000000000`);
    const missing = await page.locator("main").innerText();
    await page.goto(`/o/${ORG}/people/11111111-1111-4111-8111-111111111111`);
    expect(await page.locator("main").innerText()).toBe(missing);
    expect(missing).toContain("You don't have access to this");
  });
});

test.describe("gating: auditor is read-only", () => {
  test.use({ account: "auditor" });
  test("no write buttons anywhere", async ({ page }) => {
    const writes =
      /^(Add person|Create unit|New invitation|Approve|Decline|End membership|End registration|Register membership|Archive|Rename|Move|Apply preset|Grant|Revoke|Record person)(\b|$)/;
    for (const path of ["", "/people", "/memberships", "/units", "/admin", "/admin/access", "/admin/roles", "/admin/audit"]) {
      await page.goto(`/o/${ORG}${path}`);
      await expect(page.locator("main h1").first()).toBeVisible();
      await expect(page.locator("main").getByRole("button", { name: writes })).toHaveCount(0);
      await expect(page.locator("main").getByRole("link", { name: writes })).toHaveCount(0);
    }
    await page.goto(`/o/${ORG}/units`);
    await expect(page.getByRole("button", { name: /Add a sub-unit/ })).toHaveCount(0);
    // A person profile is readable but carries no lifecycle actions.
    await page.goto(`/o/${ORG}/people`);
    const first = page.locator('main a[href*="/people/"]').first();
    await first.click();
    await expect(page.locator("main h1")).toBeVisible();
    await page.getByRole("link", { name: "Membership", exact: true }).click();
    await expect(page.locator("main").getByRole("button", { name: writes })).toHaveCount(0);
  });

  test("audit log is readable", async ({ page }) => {
    await page.goto(`/o/${ORG}/admin/audit`);
    await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
    await expect(page.getByText("You don't have access to this")).toHaveCount(0);
  });
});
