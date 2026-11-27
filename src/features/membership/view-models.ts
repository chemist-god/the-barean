import type { Membership } from "./schemas";

/** Newest first by registration time. */
export function sortHistory(items: readonly Membership[]): Membership[] {
  return [...items].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/**
 * The open relationship (PENDING or ACTIVE) if any, else the most recent
 * ended one, else null. PENDING is a registration, never shown as a member.
 */
export function currentMembership(items: readonly Membership[]): Membership | null {
  const sorted = sortHistory(items);
  return sorted.find((m) => m.status !== "INACTIVE") ?? sorted[0] ?? null;
}

export type MembershipAction = "approve" | "end" | "register";

/** Named actions by state × grants. Presentation only; the API decides. */
export function membershipActions(
  current: Membership | null,
  can: (action: string) => boolean,
): MembershipAction[] {
  const actions: MembershipAction[] = [];
  if (!current || current.status === "INACTIVE") {
    if (can("membership.register")) actions.push("register");
    return actions;
  }
  if (current.status === "PENDING" && can("membership.approve")) actions.push("approve");
  if (can("membership.manage")) actions.push("end");
  return actions;
}
