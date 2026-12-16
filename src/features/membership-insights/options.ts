import "server-only";

import type { Caller } from "@/features/identity/schemas";
import { unitTree } from "@/features/units/api";
import { flattenTree } from "@/features/units/view-models";
import { can } from "@/server/shell-context";

import { membershipSettings, roleTitles } from "./api";
import { classificationLabel } from "./schemas";
import type { ScopeOptions } from "./components/scope-filters";

/**
 * Filter options for the overview ("insights") or the directory. Each list is
 * offered only when the caller may use it there; the API refuses the rest.
 * Overview: any filter with membership_insight.read. Directory: unit needs
 * participation.read, role responsibility.read, age group person_detail.read.
 */
export async function scopeOptions(caller: Caller, surface: "insights" | "directory"): Promise<ScopeOptions> {
  const insights = surface === "insights";
  const wantUnits = can(caller, "unit.read") && (insights || can(caller, "participation.read"));
  const wantRoles = can(caller, "responsibility.read");
  const wantAges = insights || can(caller, "person_detail.read");
  const [tree, roles, settings] = await Promise.all([
    wantUnits ? unitTree() : null,
    wantRoles ? roleTitles() : null,
    wantAges ? membershipSettings() : null,
  ]);
  return {
    units:
      tree && tree.ok
        ? flattenTree(tree.data.items)
            .filter(({ unit }) => unit.status === "ACTIVE")
            .map(({ unit, depth }) => ({
              id: unit.id,
              name: unit.name,
              depth,
              classification: classificationLabel(unit.classification),
            }))
        : null,
    roles: roles && roles.ok ? roles.data.items : null,
    ageGroups: settings && settings.ok ? settings.data.ageGroups : null,
  };
}
