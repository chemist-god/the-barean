import { readFile } from "node:fs/promises";

import { ORG } from "../support/env";
import { expect, test } from "../support/fixtures";

/** Unique synthetic names; local seed data only. */
const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

test.describe("membership module (admin)", () => {
  test.use({ account: "admin" });

  test("overview: figures render and a filter chip narrows the page through the URL", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership`);
    await expect(page.getByRole("heading", { level: 1, name: "Membership" })).toBeVisible();
    await expect(page.getByText("Active members").first()).toBeVisible();
    await page.getByRole("button", { name: "Filter by gender" }).click();
    await page.getByRole("option", { name: "Female" }).click();
    await expect(page).toHaveURL(/gender=FEMALE/);
    await page.getByRole("button", { name: "Clear gender filter" }).click();
    await expect(page).not.toHaveURL(/gender=/);
  });

  test("reports: a report runs with its period and exports as CSV and PDF", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/reports`);
    await page.locator("main").getByRole("link", { name: /^Achievements/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Achievements" })).toBeVisible();
    await page.getByLabel("From").fill("2020-01-01");
    await page.getByRole("button", { name: "Show report" }).click();
    await expect(page).toHaveURL(/from=2020-01-01/);
    await expect(page.getByRole("table")).toBeVisible();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export" }).click();
    await page.getByRole("menuitem", { name: /CSV/ }).click();
    expect((await download).suggestedFilename()).toMatch(/\.csv$/);

    const pdf = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export" }).click();
    await page.getByRole("menuitem", { name: /PDF/ }).click();
    const file = await pdf;
    expect(file.suggestedFilename()).toMatch(/^city-of-hope-achievements-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect((await readFile(await file.path())).subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("import → transfer setup → add and move transfers → achievement", async ({ page }) => {
    const name = `Testimport Kofi ${stamp}`;

    // Import one person from a CSV; nothing is created before the check.
    await page.goto(`/o/${ORG}/membership/directory/import`);
    await page.locator('input[type="file"]').setInputFiles({
      name: "people.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(`Full name,Gender,Shirt size\r\n${name},M,L\r\n,F,S\r\n`),
    });
    await expect(page.getByText("Ready to create")).toBeVisible();
    await expect(page.getByText("Ignored Shirt size", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Create 1" }).click();
    await expect(page.getByRole("heading", { name: "1 person added" })).toBeVisible();

    // A church-defined move between departments that needs approval.
    const typeName = `Test move ${stamp}`;
    await page.goto(`/o/${ORG}/membership/settings/transfers`);
    await page.getByRole("button", { name: "New type" }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill(typeName);
    await dialog.getByRole("group", { name: "Moves people out of" }).getByText("Department").click();
    await dialog.getByRole("group", { name: "Moves people into" }).getByText("Department").click();
    await dialog.getByRole("button", { name: "Add type" }).click();
    await expect(page.getByText("Transfer type added.")).toBeVisible();

    // Add: joins a department at once.
    await page.goto(`/o/${ORG}/membership/transfers`);
    await page.getByRole("button", { name: "New transfer" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Kind of transfer").selectOption({ label: "Join a department" });
    await dialog.getByLabel("Person").fill(name);
    await dialog.getByRole("listbox", { name: "Matching people" }).getByRole("button").first().click();
    await dialog.getByLabel("Joining").selectOption({ index: 1 });
    await dialog.getByRole("button", { name: "Transfer now" }).click();
    await expect(page.getByText(`${name} transferred.`)).toBeVisible();

    // Move: waits for approval, then completes.
    await page.getByRole("button", { name: "New transfer" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Kind of transfer").selectOption({ label: typeName });
    await dialog.getByLabel("Person").fill(name);
    await dialog.getByRole("listbox", { name: "Matching people" }).getByRole("button").first().click();
    await dialog.getByLabel("Moving from").selectOption({ index: 1 });
    await dialog.getByLabel("Moving to").selectOption({ index: 1 });
    await dialog.getByRole("button", { name: "Request transfer" }).click();
    await expect(page.getByText(`Transfer requested for ${name}.`)).toBeVisible();
    const row = page.locator("main li").filter({ hasText: name }).filter({ hasText: typeName });
    await expect(row).toContainText("Awaiting decision");
    await row.getByRole("button", { name: /Actions for the transfer/ }).click();
    await page.getByRole("menuitem", { name: "Approve" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Approve transfer" }).click();
    await expect(page.getByText("Transfer approved.")).toBeVisible();
    await page.goto(`/o/${ORG}/membership/transfers?status=all`);
    await expect(page.locator("main li").filter({ hasText: name }).filter({ hasText: typeName })).toContainText("Completed");

    // Achievement on the profile.
    await page.locator("main li").filter({ hasText: typeName }).getByRole("link", { name }).click();
    await page.getByRole("link", { name: "Achievements", exact: true }).click();
    await page.getByRole("button", { name: "Record achievement" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Achievement").click();
    await page.getByRole("option").first().click();
    await dialog.getByLabel("Date achieved").fill("2026-01-04");
    await dialog.getByRole("button", { name: /Record/ }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("main")).toContainText("4 Jan 2026");

    // Tidy the test type away; archived types stay listed.
    await page.goto(`/o/${ORG}/membership/settings/transfers`);
    await page.getByRole("button", { name: `Actions for ${typeName}` }).click();
    await page.getByRole("menuitem", { name: "Archive" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("Transfer type archived.")).toBeVisible();
  });

  test("settings: an age group can be added and removed; bad ages are refused before saving", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/settings`);
    await page.getByRole("button", { name: "Add age group" }).click();
    await page.getByLabel("Group", { exact: true }).last().fill("Seniors");
    await page.getByLabel("From age").last().fill("2");
    await expect(page.getByText(/^Must start after/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save settings" })).toBeDisabled();
    await page.getByLabel("From age").last().fill("65");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.", { exact: false })).toBeVisible();
    await page.reload();
    await expect(page.getByText("65 and above")).toBeVisible();
    await page.getByRole("button", { name: "Remove Seniors" }).click();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.", { exact: false })).toBeVisible();
  });
});

test.describe("membership module (people clerk)", () => {
  test.use({ account: "clerk" });

  test("the overview sends a clerk to the directory; no import, export or selection", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership`);
    await expect(page).toHaveURL(/\/membership\/directory/);
    await expect(page.getByRole("row").nth(1)).toBeVisible();
    await expect(page.getByRole("link", { name: "Import", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Export/ })).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
  });
});
