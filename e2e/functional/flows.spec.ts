import { ORG } from "../support/env";
import { expect, test } from "../support/fixtures";

/** Unique synthetic names; local seed data only. */
const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

test.describe("admin flows", () => {
  test.use({ account: "admin" });

  test("search before create → add a person → register membership → approve → ACTIVE with member code", async ({ page }) => {
    const name = `Testperson Akosua ${stamp}`;
    await page.goto(`/o/${ORG}/membership/directory`);
    await page.getByRole("link", { name: "Add person" }).click();
    await expect(page.getByRole("heading", { name: "Add a person" })).toBeVisible();

    // Step 1: search first; continue is only possible after a search ran.
    const continueButton = page.getByRole("button", { name: /continue/i });
    await expect(continueButton).toBeDisabled();
    await page.getByLabel("Full name").fill(name);
    await expect(page.getByText("No one on record matches.")).toBeVisible();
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

    // Approve from the Membership approvals queue.
    await page.goto(`/o/${ORG}/membership/approvals`);
    await expect(page.getByRole("heading", { level: 1, name: /Approvals/ })).toBeVisible();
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

    // The old Memberships link lands on the directory's members, where the code shows too.
    await page.goto(`/o/${ORG}/memberships?status=active`);
    await expect(page).toHaveURL(/\/membership\/directory\?membership=ACTIVE/);
    await page.getByRole("searchbox", { name: /Search/ }).fill(name);
    const active = page.getByRole("row").filter({ has: page.getByRole("link", { name, exact: true }) });
    await expect(active).toContainText("Member");
    await expect(active.locator(".font-mono")).toHaveText(/\S+/);
  });

  test("units: create a sub-unit; unit workspace tabs load", async ({ page }) => {
    const unitName = `Test sub-unit ${stamp}`;
    await page.goto(`/o/${ORG}/units`);
    const tree = page.getByRole("tree", { name: "Units" });
    await expect(tree).toBeVisible();
    const parentAdd = tree.getByRole("button", { name: /^Add a sub-unit (to|inside) / }).first();
    const parentName = ((await parentAdd.getAttribute("aria-label")) ?? "").replace(/^Add a sub-unit (to|inside) /, "");
    // The button replaces the row's figures while the row is pointed at.
    await tree.getByRole("treeitem").first().hover();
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

  test("access list → detail → roles lists the 5 presets", async ({ page }) => {
    await page.goto(`/o/${ORG}/admin/access`);
    await expect(page.getByRole("heading", { name: "Access & invitations" })).toBeVisible();
    await page.locator('main a[href*="/admin/access/"]').filter({ hasText: "clerk@example.invalid" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("clerk@example.invalid");
    await page.goto(`/o/${ORG}/admin/roles`);
    const presets = page.locator("main h2");
    await expect(presets).toHaveText(["Organization administrator", "Membership officer", "People clerk", "Usher", "Auditor"], {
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

test.describe("personal details (MP-1)", () => {
  test.describe("membership officer", () => {
    test.use({ account: "membership" });

    test("edits name parts, contact and personal details section by section", async ({ page }) => {
      const name = `Testperson Efua ${stamp}`;
      await page.goto(`/o/${ORG}/people/new`);
      await page.getByLabel("Full name").fill(name);
      await expect(page.getByText("No one on record matches.")).toBeVisible();
      await page.getByRole("button", { name: /continue/i }).click();
      await page.getByRole("button", { name: "Record person" }).click();
      await page.getByRole("link", { name: "Open profile" }).click();
      await page.getByRole("link", { name: "Personal details", exact: true }).click();
      const main = page.locator("main");

      // Identity: parts are optional; the full name is only changed on request.
      const identity = main.locator("section").filter({ hasText: "Name and identity" });
      await identity.getByRole("button", { name: "Edit" }).click();
      let dialog = page.getByRole("dialog");
      await dialog.getByLabel(/^First name/).fill("Efua");
      await dialog.getByLabel(/^Middle name/).fill("Adjoa");
      await dialog.getByLabel(/^Last name/).fill(`Testperson ${stamp}`);
      await expect(dialog.getByText(`Efua Adjoa Testperson ${stamp}`)).toBeVisible();
      await dialog.getByRole("radio", { name: "Female" }).check();
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Name and identity saved.")).toBeVisible();
      await expect(identity).toContainText("Adjoa");
      await expect(identity).toContainText("Female");
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

      // Contact: an invalid email is caught before anything is sent.
      const contact = main.locator("section").filter({ hasText: "Alternate phone" });
      await contact.getByRole("button", { name: "Edit" }).click();
      dialog = page.getByRole("dialog");
      await dialog.getByLabel(/^Email/).fill("not-an-email");
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(dialog.getByText("Enter an email address such as name@example.com.")).toBeVisible();
      await dialog.getByLabel(/^Email/).fill(`efua.${stamp}@example.com`);
      await dialog.getByLabel(/^Alternate phone/).fill("024 555 0102");
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Contact saved.")).toBeVisible();
      await expect(contact.getByRole("link", { name: `efua.${stamp}@example.com` })).toBeVisible();

      // Personal details: date of birth shows with the age.
      const details = main.locator("section").filter({ hasText: "Date of birth" });
      await details.getByRole("button", { name: "Edit" }).click();
      dialog = page.getByRole("dialog");
      await dialog.getByLabel(/^Date of birth/).fill("1990-03-06");
      await dialog.getByLabel(/^Place of birth/).fill("Cape Coast");
      await dialog.getByLabel("Nationality").selectOption("GH");
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Personal details saved.")).toBeVisible();
      await expect(details).toContainText("6 Mar 1990");
      await expect(details).toContainText(/\d+ years/);
      await expect(details).toContainText("Cape Coast");
      await expect(details).toContainText("Ghana");
    });
  });

  test.describe("people clerk", () => {
    test.use({ account: "clerk" });

    test("edits identity but cannot see personal details", async ({ page }) => {
      await page.goto(`/o/${ORG}/people`);
      await page.locator("main a[href*='/people/']:not([href$='/new'])").first().click();
      await page.getByRole("link", { name: "Personal details", exact: true }).click();
      const main = page.locator("main");
      await expect(main.getByText("Your access does not include personal details.")).toBeVisible();
      await expect(main.locator("section").filter({ hasText: "Name and identity" }).getByRole("button", { name: "Edit" })).toBeVisible();
      await expect(main.locator("section").filter({ hasText: "Your access does not include" }).getByRole("button", { name: "Edit" })).toHaveCount(0);
    });
  });

  test.describe("auditor", () => {
    test.use({ account: "auditor" });

    test("reads personal details without any edit control", async ({ page }) => {
      await page.goto(`/o/${ORG}/people`);
      await page.locator("main a[href*='/people/']:not([href$='/new'])").first().click();
      await page.getByRole("link", { name: "Personal details", exact: true }).click();
      const main = page.locator("main");
      await expect(main.getByText("Date of birth", { exact: true })).toBeVisible();
      await expect(main.getByRole("button", { name: "Edit" })).toHaveCount(0);
    });
  });
});

test.describe("residence (MP-2)", () => {
  test.describe("membership officer", () => {
    test.use({ account: "membership" });

    test("records a listed locality, then a typed one, from the residence section", async ({ page }) => {
      const name = `Testperson Kojo ${stamp}`;
      await page.goto(`/o/${ORG}/people/new`);
      await page.getByLabel("Full name").fill(name);
      await expect(page.getByText("No one on record matches.")).toBeVisible();
      await page.getByRole("button", { name: /continue/i }).click();
      await page.getByRole("button", { name: "Record person" }).click();
      await page.getByRole("link", { name: "Open profile" }).click();
      await page.getByRole("link", { name: "Personal details", exact: true }).click();
      const residence = page.locator("main section").filter({ hasText: "Where the person lives" });
      await expect(residence).toContainText("Not recorded");

      // A listed locality fills its district and region.
      await residence.getByRole("button", { name: "Edit" }).click();
      let dialog = page.getByRole("dialog");
      await dialog.getByLabel("Region").selectOption({ label: "Greater Accra" });
      await dialog.getByLabel(/^Town or neighbourhood/).fill("Osu");
      await dialog.getByRole("option", { name: /Osu · Suburb/ }).getByRole("button").click();
      await expect(dialog.getByLabel("District")).toHaveValue("GHA.004.012");
      await dialog.getByLabel(/^Landmark/).fill("Opposite the castle road chapel");
      await dialog.getByLabel(/^Digital address/).fill("ga 123 4567");
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Residence saved.")).toBeVisible();
      await expect(residence).toContainText("Osu (suburb), Korle Klottey Municipal, Greater Accra");
      await expect(residence).toContainText("GA-123-4567");
      await expect(residence).toContainText("Known to the locality");

      // A place missing from the list is typed; the district stays.
      await residence.getByRole("button", { name: "Edit" }).click();
      dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: "Remove Osu" }).click();
      await dialog.getByRole("button", { name: "Type the name instead" }).click();
      await dialog.getByLabel(/^Town or neighbourhood/).fill(`Synthetic estate ${stamp}`);
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Residence saved.")).toBeVisible();
      await expect(residence).toContainText(`Synthetic estate ${stamp}, Korle Klottey Municipal, Greater Accra`);
      await expect(residence).toContainText("Known to the district");

      await page.getByRole("navigation", { name: "Person sections" }).getByRole("link", { name: "Overview" }).click();
      await expect(page.locator("main")).toContainText(`Synthetic estate ${stamp}`);
    });
  });

  test.describe("auditor", () => {
    test.use({ account: "auditor" });

    test("does not see where people live", async ({ page }) => {
      await page.goto(`/o/${ORG}/people`);
      await page.locator("main a[href*='/people/']:not([href$='/new'])").first().click();
      await page.getByRole("link", { name: "Personal details", exact: true }).click();
      await expect(page.locator("main").getByText("Your access does not include where people live.")).toBeVisible();
    });
  });
});
