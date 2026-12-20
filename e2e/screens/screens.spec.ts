import { mkdirSync } from "node:fs";
import path from "node:path";

import type { Page, TestInfo } from "@playwright/test";

import { ORG, ORG2, type AccountKey } from "../support/env";
import { expect, horizontalOverflow, seriousViolations, settle, test } from "../support/fixtures";

/**
 * Every main screen at every project width and mode:
 * - reflow: no horizontal page scroll (WCAG 1.4.10), at every width
 * - structure: one h1, no skipped heading levels, main landmark
 * - axe: zero serious/critical violations at 375 and 1440
 * - review screenshots at 375, 1024 and 1440 (e2e/__screenshots__/review)
 */
const AXE_WIDTHS = new Set([375, 1440]);
const SHOT_WIDTHS = new Set([375, 1024, 1440]);
const SHOT_DIR = path.resolve(__dirname, "../__screenshots__/review");

type Ids = { person: string; unit: string; access: string };
const ids: Partial<Ids> = {};

async function discover(page: Page, key: keyof Ids) {
  if (ids[key]) return ids[key]!;
  const source = { person: "/membership/directory", unit: "/units", access: "/admin/access" }[key];
  const pattern = { person: /\/people\/([0-9a-f-]{36})$/, unit: /\/units\/([0-9a-f-]{36})$/, access: /\/admin\/access\/([0-9a-f-]{36})$/ }[key];
  await page.goto(`/o/${ORG}${source}`);
  await expect(page.locator("main h1").first()).toBeVisible();
  await settle(page);
  await expect(page.locator("main a[href]").first()).toBeAttached();
  const hrefs = await page.locator("main a[href]").evaluateAll((links) => links.map((l) => l.getAttribute("href") ?? ""));
  const match = hrefs.map((href) => pattern.exec(href)).find(Boolean);
  if (!match) throw new Error(`no ${key} link on ${source}`);
  ids[key] = match[1]!;
  return ids[key]!;
}

/** Today's event in the second church, if the sample there has one; null otherwise. */
async function plannedEvent(page: Page, part: string | null) {
  const base = `/o/${ORG2}/events`;
  await page.goto(base);
  await expect(page.locator("main h1").first()).toBeVisible();
  await settle(page);
  const link = page.locator('main a[href*="/events/"]').filter({ hasText: /\d (am|pm)/ }).first();
  if ((await link.count()) === 0) return null;
  return part === null ? base : `${await link.getAttribute("href")}${part}`;
}

type Screen = {
  name: string;
  account: AccountKey | null;
  /** Null when the demo church has nothing to show here, which skips the screen. */
  path: (page: Page) => Promise<string | null>;
  ready: (page: Page) => Promise<void>;
};

const h1 = (text: string | RegExp) => async (page: Page) => {
  await expect(page.getByRole("heading", { level: 1, name: text })).toBeVisible();
};
const anyH1 = async (page: Page) => {
  await expect(page.locator("h1").first()).toBeVisible();
};
const fixed = (p: string) => async () => p;

const SCREENS: Screen[] = [
  { name: "login", account: null, path: fixed(`/o/${ORG}/login`), ready: h1("City of Hope") },
  { name: "login-second-church", account: null, path: fixed(`/o/${ORG2}/login`), ready: h1("Second Church (demo)") },
  { name: "home", account: "admin", path: fixed(`/o/${ORG}`), ready: h1(/City of Hope/) },
  { name: "membership-overview", account: "admin", path: fixed(`/o/${ORG}/membership`), ready: h1("Membership") },
  { name: "directory", account: "admin", path: fixed(`/o/${ORG}/membership/directory`), ready: h1("Directory") },
  { name: "directory-import", account: "admin", path: fixed(`/o/${ORG}/membership/directory/import`), ready: h1("Import people") },
  { name: "people-new", account: "admin", path: fixed(`/o/${ORG}/people/new`), ready: h1("Add a person") },
  ...(["", "/details", "/membership", "/participation", "/responsibilities"] as const).map((tab) => ({
    name: `person${tab.replace("/", "-") || "-overview"}`,
    account: "admin" as const,
    path: async (page: Page) => `/o/${ORG}/people/${await discover(page, "person")}${tab}`,
    ready: anyH1,
  })),
  {
    name: "person-achievements",
    account: "admin",
    path: async (page: Page) => `/o/${ORG}/people/${await discover(page, "person")}/achievements`,
    ready: anyH1,
  },
  { name: "approvals", account: "admin", path: fixed(`/o/${ORG}/membership/approvals`), ready: h1(/Approvals/) },
  { name: "transfers", account: "admin", path: fixed(`/o/${ORG}/membership/transfers?status=all`), ready: h1(/Transfers/) },
  { name: "reports", account: "admin", path: fixed(`/o/${ORG}/membership/reports`), ready: h1("Reports") },
  { name: "report-birthdays", account: "admin", path: fixed(`/o/${ORG}/membership/reports/birthdays?month=12`), ready: h1("Birthday celebrants") },
  { name: "membership-settings", account: "admin", path: fixed(`/o/${ORG}/membership/settings`), ready: h1("Membership settings") },
  { name: "settings-transfers", account: "admin", path: fixed(`/o/${ORG}/membership/settings/transfers`), ready: h1("Membership settings") },
  { name: "settings-achievements", account: "admin", path: fixed(`/o/${ORG}/membership/settings/achievements`), ready: h1("Membership settings") },
  { name: "units", account: "admin", path: fixed(`/o/${ORG}/units`), ready: h1("Units") },
  ...(["", "/responsibilities", "/assignments"] as const).map((tab) => ({
    name: `unit${tab.replace("/", "-") || "-participants"}`,
    account: "admin" as const,
    path: async (page: Page) => `/o/${ORG}/units/${await discover(page, "unit")}${tab}`,
    ready: anyH1,
  })),
  { name: "admin-overview", account: "admin", path: fixed(`/o/${ORG}/admin`), ready: h1("Administration") },
  { name: "access", account: "admin", path: fixed(`/o/${ORG}/admin/access`), ready: h1("Access & invitations") },
  {
    name: "access-detail",
    account: "admin",
    path: async (page) => `/o/${ORG}/admin/access/${await discover(page, "access")}`,
    ready: anyH1,
  },
  { name: "invitation-new", account: "admin", path: fixed(`/o/${ORG}/admin/invitations/new`), ready: h1("New invitation") },
  { name: "roles", account: "admin", path: fixed(`/o/${ORG}/admin/roles`), ready: h1("Roles") },
  { name: "audit", account: "admin", path: fixed(`/o/${ORG}/admin/audit`), ready: h1("Audit log") },
  { name: "integrations", account: "admin", path: fixed(`/o/${ORG}/admin/integrations`), ready: h1("Integrations") },
  { name: "messaging", account: "admin", path: fixed(`/o/${ORG}/messaging`), ready: h1("Messaging") },
  { name: "messaging-calendar", account: "admin", path: fixed(`/o/${ORG}/messaging?view=calendar`), ready: h1("Messaging") },
  { name: "message-new", account: "admin", path: fixed(`/o/${ORG}/messaging/new`), ready: h1("New message") },
  { name: "message-automations", account: "admin", path: fixed(`/o/${ORG}/messaging/automations`), ready: h1("Automations") },
  { name: "message-templates", account: "admin", path: fixed(`/o/${ORG}/messaging/templates`), ready: h1("Templates") },
  { name: "message-history", account: "admin", path: fixed(`/o/${ORG}/messaging/history`), ready: h1("History") },
  { name: "message-usage", account: "admin", path: fixed(`/o/${ORG}/messaging/usage`), ready: h1("Usage") },
  { name: "follow-ups", account: "admin", path: fixed(`/o/${ORG}/membership/follow-ups`), ready: h1("Follow-ups") },
  ...(["messages", "follow-ups"] as const).map((tab) => ({
    name: `person-${tab}`,
    account: "admin" as const,
    path: async (page: Page) => `/o/${ORG}/people/${await discover(page, "person")}/${tab}`,
    ready: anyH1,
  })),
  { name: "events", account: "admin", path: fixed(`/o/${ORG}/events`), ready: h1("Events") },
  { name: "event-visitors", account: "admin", path: fixed(`/o/${ORG}/events/visitors`), ready: h1("Visitors") },
  { name: "event-absences", account: "admin", path: fixed(`/o/${ORG}/events/absences`), ready: h1("Absences") },
  { name: "event-reports", account: "admin", path: fixed(`/o/${ORG}/events/reports`), ready: h1("Attendance reports") },
  { name: "event-settings", account: "admin", path: fixed(`/o/${ORG}/events/settings`), ready: h1("Event settings") },
  { name: "event-counting", account: "admin", path: fixed(`/o/${ORG}/events/settings/counting`), ready: h1("Event settings") },
  { name: "unit-events", account: "admin", path: async (page) => `/o/${ORG}/units/${await discover(page, "unit")}/events`, ready: anyH1 },
  { name: "person-attendance", account: "admin", path: async (page) => `/o/${ORG}/people/${await discover(page, "person")}/attendance`, ready: anyH1 },
  ...(["", "/register"] as const).map((part) => ({
    name: `event-detail${part.replace("/", "-")}`,
    account: "admin2" as const,
    path: (page: Page) => plannedEvent(page, part),
    ready: anyH1,
  })),
  { name: "events-planned", account: "admin2", path: (page) => plannedEvent(page, null), ready: h1("Events") },
  { name: "absences-planned", account: "admin2", path: async (page) => ((await plannedEvent(page, null)) ? `/o/${ORG2}/events/absences` : null), ready: h1("Absences") },
  { name: "report-attendance", account: "admin2", path: async (page) => ((await plannedEvent(page, null)) ? `/o/${ORG2}/events/reports/attendance-by-event` : null), ready: h1("Attendance at each event") },
  { name: "report-breakdown", account: "admin2", path: async (page) => ((await plannedEvent(page, null)) ? `/o/${ORG2}/events/reports/attendance-breakdown` : null), ready: h1("Who came") },
  { name: "visitor-new", account: "admin2", path: async (page) => ((await plannedEvent(page, null)) ? `/o/${ORG2}/events/visitors/new` : null), ready: h1("New visitor") },
  { name: "home-nogrants", account: "nogrants", path: fixed(`/o/${ORG}`), ready: h1(/City of Hope/) },
  {
    name: "forbidden-nogrants",
    account: "nogrants",
    path: fixed(`/o/${ORG}/membership/directory`),
    ready: async (page) => {
      await expect(page.getByText("You don't have access to this")).toBeVisible();
    },
  },
  { name: "home-second-church", account: "admin2", path: fixed(`/o/${ORG2}`), ready: h1(/Second Church/) },
];

function width(testInfo: TestInfo) {
  return testInfo.project.use.viewport?.width ?? 1440;
}

async function checkStructure(page: Page) {
  await expect(page.locator("main")).toHaveCount(1);
  const levels = await page
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => (n as HTMLElement).offsetParent !== null || getComputedStyle(n).position === "fixed")
        .map((n) => Number(n.tagName[1])),
    );
  expect(levels.filter((l) => l === 1), "exactly one h1").toHaveLength(1);
  for (let i = 1; i < levels.length; i += 1) {
    expect(levels[i]! - levels[i - 1]!, `heading levels ${levels.join(",")} skip a level`).toBeLessThanOrEqual(1);
  }
}

async function shoot(page: Page, testInfo: TestInfo, name: string) {
  mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(SHOT_DIR, `${name}--${testInfo.project.name}.png`),
    fullPage: true,
    animations: "disabled",
    // The Next.js dev indicator is not part of the product UI.
    style: "nextjs-portal { display: none !important; }",
  });
}

for (const screen of SCREENS) {
  test.describe(screen.name, () => {
    test.use({ account: screen.account });

    test(`${screen.name}: reflow, structure, axe, screenshot`, async ({ page }, testInfo) => {
      const w = width(testInfo);
      const target = await screen.path(page);
      test.skip(target === null, "the demo church has nothing to show here");
      await page.goto(target!);
      await screen.ready(page);
      await settle(page);
      // Screenshot first so a failing check still leaves the picture for review.
      if (SHOT_WIDTHS.has(w)) await shoot(page, testInfo, screen.name);

      const overflow = await horizontalOverflow(page);
      expect(overflow.scrollWidth, `horizontal page scroll at ${w}px`).toBeLessThanOrEqual(overflow.clientWidth);
      await checkStructure(page);

      if (AXE_WIDTHS.has(w)) {
        const violations = await seriousViolations(page);
        expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
      }
    });
  });
}

test.describe("shell", () => {
  test.use({ account: "admin" });

  test("skip link, visible focus and navigation (sheet on mobile, collapse on desktop)", async ({ page }, testInfo) => {
    const w = width(testInfo);
    await page.goto(`/o/${ORG}/membership/directory`);
    await h1("Directory")(page);
    await settle(page);

    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();

    // Visible focus on the next focusable control.
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      return { outline: s.outlineStyle !== "none" && s.outlineWidth !== "0px", shadow: s.boxShadow !== "none" };
    });
    expect(ring && (ring.outline || ring.shadow), "focused control shows a focus indicator").toBeTruthy();

    if (w < 1024) {
      await page.getByRole("button", { name: "Open navigation" }).click();
      const sheet = page.getByRole("dialog", { name: "Navigation" });
      await expect(sheet).toBeVisible();
      await expect(sheet.getByRole("link", { name: "Approvals" })).toBeVisible();
      if (SHOT_WIDTHS.has(w)) await shoot(page, testInfo, "shell-mobile-nav");
      await sheet.getByRole("link", { name: "Approvals" }).click();
      await expect(sheet).toBeHidden();
      // Client navigation; a cold dev server can take a while to render the target.
      await expect(page.getByRole("heading", { level: 1, name: /Approvals/ })).toBeVisible({ timeout: 60_000 });
    } else {
      await expect(page.getByRole("navigation", { name: "Workspaces" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Directory" })).toBeVisible();
      const overflow = await horizontalOverflow(page);
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
      await page.evaluate(() => window.scrollTo(0, 0));
      if (SHOT_WIDTHS.has(w)) await shoot(page, testInfo, "shell-floating");
    }
  });

  test("touch targets in the shell are at least 24×24", async ({ page }, testInfo) => {
    await page.goto(`/o/${ORG}`);
    await settle(page);
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("header a, header button, nav a, nav button"))
        // Inline text links in the breadcrumb are exempt (WCAG 2.5.8 inline exception).
        .filter((el) => el.offsetParent !== null && !el.closest('[data-slot="breadcrumb"]'))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.width < 24 || r.height < 24))
        .map(({ el, r }) => `${el.textContent?.trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(small, `small targets at ${width(testInfo)}px`).toEqual([]);
  });
});
