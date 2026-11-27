import "server-only";

import type { ShellContext } from "@/components/shells/shell-types";
import { brandForSlug, fallbackBrand } from "@/config/tenants";
import type { Caller } from "@/features/identity/schemas";
import { holdsOrganizationWide, navigationFor } from "@/lib/nav-model";

/** Builds the serializable shell context: identity summary and visible navigation only. */
export function shellContext(caller: Caller, orgSlug: string): ShellContext {
  const brand = brandForSlug(orgSlug) ?? fallbackBrand(caller.organization.name);
  return {
    orgSlug,
    organizationId: caller.organization.id,
    organizationName: caller.organization.name,
    sessionId: caller.sessionId,
    email: caller.email,
    personId: caller.personId,
    brand: { displayName: brand.displayName, logo: brand.logo },
    workspaces: navigationFor(caller.grants),
    canSearchPeople: holdsOrganizationWide(caller.grants, "person.read"),
    canReadPerson: holdsOrganizationWide(caller.grants, "person.read"),
  };
}

export function can(caller: Caller, action: string): boolean {
  return holdsOrganizationWide(caller.grants, action);
}
