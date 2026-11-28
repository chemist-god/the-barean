import { ORG, ORG2 } from "../support/env";
import { expect, test } from "../support/fixtures";

test.describe("command search", () => {
  test.use({ account: "admin" });

  test("Ctrl+K opens, typing finds people, Enter navigates, Escape closes and focus returns", async ({ page }) => {
    await page.goto(`/o/${ORG}/people`);
    // A name that exists: the first row of the directory.
    const firstPerson = page.locator('main a[href*="/people/"]').filter({ hasNotText: "Add person" }).first();
    const fullName = (await firstPerson.innerText()).trim().split("\n")[0]!;
    const fragment = fullName.split(/\s+/)[0]!.slice(0, 5);

    const trigger = page.getByRole("button", { name: "Search people and pages" });
    await trigger.focus();
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Search" });
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole("combobox");
    await expect(input).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible();
    await input.fill(fragment);
    const people = dialog.getByRole("group", { name: "People" });
    const option = people.getByRole("option").first();
    await expect(option).toBeVisible();
    await expect(option).toContainText(new RegExp(fragment, "i"));
    await input.press("ArrowDown");
    // Pages that do not match are filtered; move to the first person result.
    while ((await dialog.locator('[cmdk-item][data-selected="true"]').getAttribute("data-value"))?.startsWith("page-")) {
      await input.press("ArrowDown");
    }
    await input.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/o/${ORG}/people/[0-9a-f-]{36}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("pages are reachable from the palette", async ({ page }) => {
    await page.goto(`/o/${ORG}`);
    await page.getByRole("button", { name: "Search people and pages" }).click();
    const dialog = page.getByRole("dialog", { name: "Search" });
    await dialog.getByRole("combobox").fill("audit");
    await dialog.getByRole("option", { name: "Audit log" }).click();
    await expect(page).toHaveURL(new RegExp(`/o/${ORG}/admin/audit`));
  });
});

test.describe("theme", () => {
  test.use({ account: "admin" });

  test("toggle in the top bar switches mode, persists without flash, keeps tenant identity", async ({ page }) => {
    await page.goto(`/o/${ORG}`);
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-tenant", "city-of-hope");
    await expect(html).toHaveClass(/\blight\b/);
    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    await page.getByRole("button", { name: /^Color mode:/ }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(html).toHaveAttribute("data-tenant", "city-of-hope");
    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(darkBg).not.toBe(lightBg);

    // No flash: the server already renders the dark class in the HTML.
    const response = await page.request.get(`/o/${ORG}`);
    expect(await response.text()).toMatch(/<html[^>]*class="dark /);
    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);

    // Every surface adapts: nothing visible is pure white in dark mode.
    const white = await page.evaluate(() => {
      const offenders: string[] = [];
      for (const element of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (rect.width < 24 || rect.height < 24 || style.visibility === "hidden") continue;
        if (element.closest("[data-brand-logo]")) continue;
        if (style.backgroundColor === "rgb(255, 255, 255)") offenders.push(element.tagName + "." + element.className.toString().slice(0, 60));
      }
      return offenders;
    });
    expect(white).toEqual([]);

    await page.getByRole("button", { name: /^Color mode:/ }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await expect(html).toHaveClass(/\blight\b/);
  });

  test("system mode follows the OS preference", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.context().addCookies([{ name: "theme", value: "system", url: page.url() === "about:blank" ? "http://127.0.0.1:3000" : page.url() }]);
    await page.goto(`/o/${ORG}`);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });
});

test.describe("theme on login", () => {
  test("toggle on the login page switches mode", async ({ page }) => {
    await page.goto(`/o/${ORG}/login`);
    const html = page.locator("html");
    await expect(html).toHaveClass(/\blight\b/);
    await page.getByRole("button", { name: /^Color mode:/ }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(html).toHaveClass(/\bdark\b/);
    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(html).toHaveAttribute("data-tenant", "city-of-hope");
  });
});

test.describe("second tenant", () => {
  test.use({ account: "admin2" });

  test("second-church renders with its own primary color and initials logo", async ({ page }) => {
    await page.goto(`/o/${ORG2}/login`);
    await expect(page.locator("html")).toHaveAttribute("data-tenant", "second-church-demo");
    const secondPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
    );
    await page.goto(`/o/${ORG2}`);
    await expect(page.getByRole("button", { name: /^Account:/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Workspaces" }).getByText("SC", { exact: true })).toBeVisible();
    await expect(page.locator("main")).toContainText("Second Church");

    const coh = await page.request.get(`/o/${ORG}/login`);
    expect(await coh.text()).toContain('data-tenant="city-of-hope"');
    await page.goto(`/o/${ORG}/login`);
    const cityPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--primary").trim(),
    );
    expect(secondPrimary).not.toBe("");
    expect(secondPrimary).not.toBe(cityPrimary);
  });
});
