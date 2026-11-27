import type { Caller } from "../server/api-types";

export type NavItem = {
  href: string;
  label: string;
};

/**
 * Presentation only. A listed grant does not authorize the screen;
 * the API still checks every request.
 */
export function navigationFor(caller: Caller, orgSlug: string): NavItem[] {
  const items: NavItem[] = [{ href: `/o/${orgSlug}`, label: "Home" }];
  if (holdsOrganizationWide(caller, "person.read")) {
    items.push({ href: `/o/${orgSlug}/people`, label: "People" });
  }
  if (holdsOrganizationWide(caller, "unit.read")) {
    items.push({ href: `/o/${orgSlug}/units`, label: "Units" });
  }
  if (holdsOrganizationWide(caller, "access.read")) {
    items.push({ href: `/o/${orgSlug}/admin/access`, label: "Access" });
  }
  return items;
}

/** Presentation only. The API still decides whether the action is allowed. */
export function holdsOrganizationWide(caller: Caller, action: string): boolean {
  return caller.grants.some(
    (grant) => grant.action === action && grant.unitId === null,
  );
}
