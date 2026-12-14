import { describe, expect, it } from "vitest";

import {
  activeItemKey,
  flatItems,
  holdsForUnit,
  navigationFor,
  workspaceForPath,
  type GrantLike,
} from "./nav-model";

const UNIT = "44444444-4444-4444-8444-444444444444";
const org = (...actions: string[]): GrantLike[] =>
  actions.map((action) => ({ action, unitId: null }));

const presets: Record<string, GrantLike[]> = {
  "organization administrator": org(
    "membership_insight.read",
    "membership_setting.update",
    "transfer.read",
    "transfer_type.define",
    "achievement.read",
    "achievement_type.define",
    "person.read",
    "person.create",
    "membership.read",
    "membership.register",
    "membership.approve",
    "membership.manage",
    "unit.read",
    "unit.create",
    "participation.read",
    "responsibility.read",
    "access.read",
    "access.grant",
    "audit.read",
    "message.read",
    "message.send",
    "message.approve",
    "message_usage.read",
    "message_template.define",
    "message_automation.define",
    "messaging_setting.update",
    "provider_account.manage",
    "follow_up.read",
    "event.read",
    "event_setting.update",
    "visitor.read",
    "visitor.capture",
  ),
  "membership officer": org(
    "message.read",
    "message.send",
    "message_usage.read",
    "event.read",
    "visitor.read",
    "visitor.capture",
    "follow_up.read",
    "membership_insight.read",
    "transfer.read",
    "achievement.read",
    "person.read",
    "person.create",
    "membership.read",
    "membership.register",
    "membership.approve",
    "membership.manage",
  ),
  "people clerk": org("person.read", "person.create"),
  usher: org("event.read", "attendance.read", "attendance.count", "visitor.capture"),
  "unit leader": [{ action: "event.read", unitId: UNIT }],
  auditor: org(
    "membership_insight.read",
    "transfer.read",
    "achievement.read",
    "person.read",
    "membership.read",
    "unit.read",
    "participation.read",
    "responsibility.read",
    "access.read",
    "audit.read",
  ),
  "unit coordinator": [
    { action: "unit.read", unitId: UNIT },
    { action: "participation.read", unitId: UNIT },
    { action: "participation.approve", unitId: UNIT },
  ],
  "no grants": [],
};

const keys = (grants: GrantLike[]) => flatItems(navigationFor(grants)).map((item) => item.key);
const workspaces = (grants: GrantLike[]) => navigationFor(grants).map((w) => w.key);

describe("navigationFor presets", () => {
  it("organization administrator sees every screen in every workspace", () => {
    expect(workspaces(presets["organization administrator"])).toEqual([
      "operations",
      "membership",
      "events",
      "messaging",
      "administration",
    ]);
    expect(keys(presets["organization administrator"])).toEqual([
      "home",
      "units",
      "membership-overview",
      "directory",
      "approvals",
      "transfers",
      "follow-ups",
      "reports",
      "membership-settings",
      "calendar",
      "visitors",
      "new-visitor",
      "absences",
      "event-reports",
      "event-settings",
      "messaging-overview",
      "compose",
      "automations",
      "templates",
      "message-history",
      "message-usage",
      "admin-overview",
      "access",
      "roles",
      "integrations",
      "audit",
    ]);
  });

  it("membership officer sees membership and messaging without their settings, no administration", () => {
    expect(workspaces(presets["membership officer"])).toEqual(["operations", "membership", "events", "messaging"]);
    expect(keys(presets["membership officer"])).toEqual([
      "home",
      "membership-overview",
      "directory",
      "approvals",
      "transfers",
      "follow-ups",
      "reports",
      "calendar",
      "visitors",
      "new-visitor",
      "absences",
      "event-reports",
      "messaging-overview",
      "compose",
      "automations",
      "templates",
      "message-history",
      "message-usage",
    ]);
  });

  it("an usher reaches the calendar and the visitor form, never the directory", () => {
    expect(keys(presets.usher)).toEqual(["home", "calendar", "new-visitor"]);
  });

  it("a unit leader opens the calendar with a grant for their unit", () => {
    expect(keys(presets["unit leader"])).toEqual(["home", "calendar"]);
  });

  it("people clerk sees the directory only", () => {
    expect(keys(presets["people clerk"])).toEqual(["home", "directory"]);
  });

  it("membership settings open with any one of the defining actions", () => {
    expect(keys(org("transfer_type.define"))).toEqual(["home", "membership-settings"]);
  });

  it("auditor reads everything, including roles (read-only)", () => {
    expect(workspaces(presets.auditor)).toEqual(["operations", "membership", "administration"]);
    expect(keys(presets.auditor)).toEqual([
      "home",
      "units",
      "membership-overview",
      "directory",
      "approvals",
      "transfers",
      "reports",
      "admin-overview",
      "access",
      "roles",
      "audit",
    ]);
  });

  it("a unit-scoped grant never opens organization screens", () => {
    expect(keys(presets["unit coordinator"])).toEqual(["home"]);
    expect(workspaces(presets["unit coordinator"])).toEqual(["operations"]);
  });

  it("no grants: home only", () => {
    expect(keys(presets["no grants"])).toEqual(["home"]);
  });
});

describe("path helpers", () => {
  it("finds the workspace and the active item", () => {
    const nav = navigationFor(presets["organization administrator"]);
    expect(workspaceForPath("/admin/access/x")).toBe("administration");
    expect(workspaceForPath("/people")).toBe("membership");
    expect(workspaceForPath("/membership/directory")).toBe("membership");
    expect(workspaceForPath("/messaging/history/x")).toBe("messaging");
    expect(workspaceForPath("/events/visitors")).toBe("events");
    expect(activeItemKey(nav, "/events/visitors/new")).toBe("new-visitor");
    expect(activeItemKey(nav, "/events/reports/attendance-by-event")).toBe("event-reports");
    expect(activeItemKey(nav, "/events/abc")).toBe("calendar");
    expect(workspaceForPath("/units/x")).toBe("operations");
    expect(activeItemKey(nav, "/messaging")).toBe("messaging-overview");
    expect(activeItemKey(nav, "/messaging/history/x")).toBe("message-history");
    expect(activeItemKey(nav, "/admin/integrations")).toBe("integrations");
    expect(activeItemKey(nav, "")).toBe("home");
    expect(activeItemKey(nav, "/people/abc/membership")).toBe("directory");
    expect(activeItemKey(nav, "/membership")).toBe("membership-overview");
    expect(activeItemKey(nav, "/membership/reports/birthdays")).toBe("reports");
    expect(activeItemKey(nav, "/admin/access/new")).toBe("access");
    expect(activeItemKey(nav, "/admin")).toBe("admin-overview");
  });

  it("holdsForUnit accepts organization-wide or the exact unit", () => {
    expect(holdsForUnit(presets["unit coordinator"], "participation.approve", UNIT)).toBe(true);
    expect(holdsForUnit(presets["unit coordinator"], "participation.approve", "other")).toBe(false);
    expect(holdsForUnit(org("participation.approve"), "participation.approve", "any")).toBe(true);
  });
});

describe("Stage B screens", () => {
  it("are no longer marked pending", () => {
    const items = flatItems(navigationFor(presets["organization administrator"]));
    expect(items.filter((item) => item.pending).map((item) => item.key)).toEqual([]);
  });

  it("roles needs access.read; access.grant alone reaches access but not roles", () => {
    expect(keys(org("access.grant"))).toEqual(["home", "admin-overview", "access"]);
  });
});
