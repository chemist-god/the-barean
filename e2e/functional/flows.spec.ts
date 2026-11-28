import { ORG } from "../support/env";
import { expect, test } from "../support/fixtures";

/** Unique synthetic names; local seed data only. */
const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

test.describe("admin flows", () => {
  test.use({ account: "admin" });

  test("search before create → add a person → register membership → approve → ACTIVE with member code", async ({ page }) => {
    const name = `Testperson Akosua ${stamp}`;
    await page.goto(`/o/${ORG}/people`);
    await page.getByRole("link", { name: "Add person" }).click();
    await expect(page.getByRole("heading", { name: "Add a person" })).toBeVisible();

    // Step 1: search first; continue is only possible after a search ran.
    const continueButton = page.getByRole("button", { name: /continue/i });
    await expect(continueButton).toBeDisabled();
    await page.getByLabel("Full name").fill(name);
    await expect(page.getByText("No one with a similar name is recorded.")).toBeVisible();
    await continueButton.click();

    // Step 2: details, name carried over.
    await expect(page.getByLabel(/^Full name/)).toHaveValue(name);
    await page.getByLabel("Phone (optional)").fill("+233 20 555 0101");
    await page.getByRole("button", { name: "Record person" }).click();
    await expect(page.getByText(`${name} is recorded`)).toBeVisible();
    await page.getByRole("link", { name: "Open profile" }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    const personUrl = page.url();

    // Register membership from the profile.
    await page.getByRole("link", { name: "Membership", exact: true }).click();
    await expect(page.getByText("No membership or registration recorded.")).toBeVisible();
    await page.getByRole("button", { name: "Register membership" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Register" }).click();
    await expect(page.locator('main [data-slot="badge"]', { hasText: "Registration awaiting approval" })).toBeVisible();

    // Approve from the Memberships pending queue.
    await page.goto(`/o/${ORG}/memberships`);
    await expect(page.getByRole("link", { name: /Awaiting approval/ })).toHaveAttribute("aria-current", "page");
    const row = page.locator("main li").filter({ has: page.getByRole("link", { name, exact: true }) });
    await expect(row).toHaveCount(1);
    await row.getByRole("button", { name: "Approve" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(name);
    await dialog.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("Membership approved.")).toBeVisible();
    await expect(page.locator("main li").filter({ has: page.getByRole("link", { name, exact: true }) })).toHaveCount(0);

    // Visible as ACTIVE with a member code.
    await page.goto(`${personUrl}/membership`);
    await expect(page.locator('main [data-slot="badge"]', { hasText: /^Member$/ })).toBeVisible();
    await expect(page.locator("main").getByText(/Member code/).first()).toBeVisible();
    await expect(page.locator("main code").first()).toHaveText(/\S+/);

    await page.goto(`/o/${ORG}/memberships?status=active`);
    const active = page.locator("main li").filter({ has: page.getByRole("link", { name, exact: true }) });
    await expect(active).toContainText("Member code");
  });

  test("units: create a sub-unit; unit workspace tabs load", async ({ page }) => {
    const unitName = `Test sub-unit ${stamp}`;
    await page.goto(`/o/${ORG}/units`);
    const tree = page.getByRole("tree", { name: "Units" });
    await expect(tree).toBeVisible();
    const parentAdd = tree.getByRole("button", { name: /^Add a sub-unit to / }).first();
    const parentName = ((await parentAdd.getAttribute("aria-label")) ?? "").replace("Add a sub-unit to ", "");
    await parentAdd.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(parentName);
    await dialog.getByLabel("Name").fill(unitName);
    await dialog.getByLabel("Classification").fill("Test group");
    await dialog.getByRole("button", { name: /Create/ }).click();
    await expect(dialog).toBeHidden();
    const created = tree.getByRole("link", { name: new RegExp(unitName) });
    await expect(created).toBeVisible();
    // It sits under its parent: one level deeper.
    const item = page.getByRole("treeitem").filter({ has: page.getByRole("link", { name: new RegExp(unitName) }) }).last();
    expect(Number(await item.getAttribute("aria-level"))).toBeGreaterThan(1);

    await created.click();
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(unitName) })).toBeVisible();
    await expect(page.locator("main")).toContainText(parentName);
    for (const tab of ["Participants", "Responsibilities", "Assignments"]) {
      await page.getByRole("navigation", { name: "Unit sections" }).getByRole("link", { name: tab }).click();
      await expect(page.getByRole("navigation", { name: "Unit sections" }).getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
      await expect(page.getByText(/Something went wrong|unavailable right now/)).toHaveCount(0);
    }
  });

  test("access list → detail → roles lists the 4 presets", async ({ page }) => {
    await page.goto(`/o/${ORG}/admin/access`);
    await expect(page.getByRole("heading", { name: "Access & invitations" })).toBeVisible();
    await page.locator('main a[href*="/admin/access/"]').filter({ hasText: "clerk@example.invalid" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("clerk@example.invalid");
    await page.goto(`/o/${ORG}/admin/roles`);
    const presets = page.locator("main h2");
    await expect(presets).toHaveText(["Organization administrator", "Membership officer", "People clerk", "Auditor"], {
      useInnerText: true,
    });
  });
});

test.describe("audit", () => {
  test.describe("denial is generated by nogrants", () => {
    test.use({ account: "nogrants" });
    test("nogrants visits a forbidden screen", async ({ page }) => {
      await page.goto(`/o/${ORG}/people`);
      await expect(page.getByText("You don't have access to this")).toBeVisible();
    });
  });

  test.describe("admin reads the audit log", () => {
    test.use({ account: "admin" });
    test("loads, period filters 7/14/30/60/90/120, outcome DENIED shows denials", async ({ page }) => {
      await page.goto(`/o/${ORG}/admin/audit`);
      await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
      const periods = page.getByRole("navigation", { name: "Period" });
      for (const days of [7, 14, 30, 60, 90, 120]) {
        await periods.getByRole("link", { name: `${days} days` }).click();
        // 7 is the default and is left out of the URL.
        if (days !== 7) await expect(page).toHaveURL(new RegExp(`period=${days}`), { timeout: 45_000 });
        // 7 days is the default, so the page omits the query.
        if (days === 7) await expect(page).not.toHaveURL(/[?&]period=/);
        else await expect(page).toHaveURL(new RegExp(`period=${days}`));
        await expect(periods.getByRole("link", { name: `${days} days` })).toHaveAttribute("aria-current", "page");
        await expect(page.getByText(/Showing since/)).toBeVisible();
      }
      await page.getByLabel("Outcome").selectOption("DENIED");
      await page.getByRole("button", { name: "Apply" }).click();
      await expect(page).toHaveURL(/outcome=DENIED/);
      // Outcome badges in the visible entries (table on desktop).
      const badges = page.locator('main table [data-slot="badge"]');
      await expect(badges.first()).toHaveText("Denied");
      const outcomes = new Set((await badges.allInnerTexts()).map((text) => text.trim()));
      expect([...outcomes]).toEqual(["Denied"]);
    });
  });
});
