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
  ),
  "membership officer": org(
    "person.read",
    "person.create",
    "membership.read",
    "membership.register",
    "membership.approve",
    "membership.manage",
  ),
  "people clerk": org("person.read", "person.create"),
  auditor: org(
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
  it("organization administrator sees every screen in both workspaces", () => {
    expect(workspaces(presets["organization administrator"])).toEqual([
      "operations",
      "administration",
    ]);
    expect(keys(presets["organization administrator"])).toEqual([
      "home",
      "people",
      "memberships",
      "units",
      "admin-overview",
      "access",
      "roles",
      "audit",
    ]);
  });

  it("membership officer sees people and memberships, no administration", () => {
    expect(workspaces(presets["membership officer"])).toEqual(["operations"]);
    expect(keys(presets["membership officer"])).toEqual(["home", "people", "memberships"]);
  });

  it("people clerk sees people only", () => {
    expect(keys(presets["people clerk"])).toEqual(["home", "people"]);
  });

  it("auditor reads everything, including roles (read-only)", () => {
    expect(workspaces(presets.auditor)).toEqual(["operations", "administration"]);
    expect(keys(presets.auditor)).toEqual([
      "home",
      "people",
      "memberships",
      "units",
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
    expect(workspaceForPath("/people")).toBe("operations");
    expect(activeItemKey(nav, "")).toBe("home");
    expect(activeItemKey(nav, "/people/abc/membership")).toBe("people");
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
