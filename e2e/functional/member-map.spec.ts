import { ORG } from "../support/env";
import { expect, test } from "../support/fixtures";

/**
 * Member map (MP-6a, MP-6b; V04-ADR-047) on the local synthetic seed: people
 * in Accra and Kumasi localities, a few exact pins, a few hidden. The API
 * decides what each account sees; these tests check that the page follows it.
 */

test.describe("member map (admin: totals and people)", () => {
  test.use({ account: "admin" });

  test("the directory opens the map with its filters, the roll-call zooms to a district and lists people", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/directory?gender=FEMALE`);
    await page.getByRole("navigation", { name: "Directory view" }).getByRole("link", { name: "Map" }).click();
    await expect(page).toHaveURL(/\/membership\/directory\/map\?gender=FEMALE/);
    await expect(page.getByRole("heading", { level: 1, name: "Member map" })).toBeVisible();
    await expect(page.getByText("Loading the map…")).toBeHidden({ timeout: 20_000 });
    await page.getByRole("button", { name: "Clear gender filter" }).click();
    await expect(page).not.toHaveURL(/gender=/);

    const list = page.getByRole("complementary", { name: "Map list" });
    await list.getByRole("button", { name: /^Greater Accra/ }).click();
    await expect(page).toHaveURL(/region=GHA\.004/);
    await expect(page.getByRole("navigation", { name: "Map area" })).toContainText("Greater Accra");

    // The first district with people opens; the map zooms in far enough to show them.
    const district = list.locator("ul ul button").first();
    const districtName = (await district.locator("span").first().textContent())!.trim();
    await district.click();
    await expect(page).toHaveURL(/district=GHA\.004\.\d{3}/);
    await expect(page.getByRole("navigation", { name: "Map area" })).toContainText(districtName);

    await list.getByRole("tab", { name: "In view" }).click();
    const person = list.getByRole("tabpanel").getByRole("button").first();
    await expect(person).toBeVisible({ timeout: 15_000 });
    const name = (await person.locator("span").first().textContent())!.trim();
    await person.click();
    const card = page.getByRole("region", { name });
    await expect(card).toBeVisible();
    await expect(card.getByRole("link", { name: "Open profile" })).toHaveAttribute("href", /\/people\/[0-9a-f-]{36}$/);
  });

  test("search finds an area and a person; the to-fix list links to the pin", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/directory/map`);
    await expect(page.getByText("Loading the map…")).toBeHidden({ timeout: 20_000 });
    const search = page.getByRole("combobox", { name: /Find a person, district or region/ });
    await search.fill("Ashanti");
    const results = page.locator("#map-search-results");
    await results.getByRole("group", { name: "Areas" }).getByRole("button", { name: /Ashanti/ }).click();
    await expect(page).toHaveURL(/region=GHA\.001/);

    const list = page.getByRole("complementary", { name: "Map list" });
    await list.getByRole("tab", { name: "To fix" }).click();
    const place = list.getByRole("link", { name: /^Set the exact location of / }).first();
    await expect(place).toHaveAttribute("href", /\/people\/[0-9a-f-]{36}\/details\?residence=pin$/);
  });

  test("the pin dialog opens from the map link and offers hiding from the map", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/directory/map`);
    const list = page.getByRole("complementary", { name: "Map list" });
    await list.getByRole("tab", { name: "To fix" }).click();
    await list.getByRole("link", { name: /^Set the exact location of / }).first().click();
    await expect(page).toHaveURL(/\/details\?residence=pin$/);
    const dialog = page.getByRole("dialog", { name: "Exact location" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("switch", { name: "Hide from the member map" })).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
  });
});

test.describe("member map (auditor: totals only)", () => {
  test.use({ account: "auditor" });

  test("shows area totals, never people", async ({ page }) => {
    const people: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/map/people") || request.url().includes("/map/search")) people.push(request.url());
    });
    await page.goto(`/o/${ORG}/membership/directory/map`);
    await expect(page.getByText("Loading the map…")).toBeHidden({ timeout: 20_000 });
    const list = page.getByRole("complementary", { name: "Map list" });
    await expect(list.getByRole("button", { name: /^Greater Accra/ })).toBeVisible();
    await expect(list.getByRole("tab", { name: "In view" })).toBeDisabled();
    await expect(page.getByRole("combobox", { name: "Find a district or region on the map" })).toBeVisible();
    await list.getByRole("button", { name: /^Greater Accra/ }).click();
    await list.locator("ul ul button").first().click();
    await expect(page).toHaveURL(/district=/);
    expect(people, "no people request for an account without person_location.read").toEqual([]);
  });
});

test.describe("member map (people clerk: no access)", () => {
  test.use({ account: "clerk" });

  test("offers no map and refuses the page", async ({ page }) => {
    await page.goto(`/o/${ORG}/membership/directory/map`);
    await expect(page.getByText("You don't have access to this")).toBeVisible();
    const response = await page.request.get(`/api/o/${ORG}/map/areas`);
    expect(response.status()).toBe(403);
  });
});
