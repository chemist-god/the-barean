/**
 * Code-owned navigation model: catalogue action -> screen. Presentation only.
 * It hides what the caller cannot use; it never authorizes. The API checks
 * every request and every 403 is still handled on the screen.
 */

export type GrantLike = { action: string; unitId: string | null };

export type WorkspaceKey = "operations" | "membership" | "events" | "messaging" | "administration";

export type NavIcon =
  | "home"
  | "people"
  | "membership"
  | "units"
  | "overview"
  | "access"
  | "roles"
  | "audit"
  | "directory"
  | "approvals"
  | "transfers"
  | "reports"
  | "settings"
  | "follow-ups"
  | "compose"
  | "automations"
  | "templates"
  | "history"
  | "usage"
  | "integrations"
  | "calendar"
  | "visitors"
  | "new-visitor"
  | "absences";

export type NavItem = {
  key: string;
  label: string;
  /** Path below /o/[orgSlug]; "" is the organization home. */
  path: string;
  icon: NavIcon;
  /** Shown when the caller holds ANY of these organization-wide. Empty = everyone. */
  anyOf: readonly string[];
  /** Also shown to someone who holds one of them for a unit only. */
  orUnit?: boolean;
  /** Screen exists but waits for a Stage B endpoint. */
  pending?: boolean;
  /** Other path prefixes that belong to this item (the person profile belongs to the directory). */
  alsoMatches?: readonly string[];
};

export type NavGroup = { label: string; items: NavItem[] };

export type Workspace = {
  key: WorkspaceKey;
  label: string;
  icon: WorkspaceKey;
  groups: NavGroup[];
};

export const ADMINISTRATION_ACTIONS = ["access.read", "access.grant", "audit.read"] as const;

export const MEMBERSHIP_INSIGHT_ACTIONS = ["membership_insight.read"] as const;

/** Who may open Membership settings: the age groups, groupings, transfer and achievement types. */
export const MEMBERSHIP_SETTING_ACTIONS = [
  "membership_setting.update",
  "transfer_type.define",
  "achievement_type.define",
] as const;

/** Who may open the messaging overview: anyone who reads, writes or sets up messages. */
export const MESSAGING_ACTIONS = [
  "message.read",
  "message.send",
  "message_automation.define",
  "message_template.define",
] as const;

export const INTEGRATION_ACTIONS = ["provider_account.manage", "messaging_setting.update"] as const;

const catalogue: readonly Workspace[] = [
  {
    key: "operations",
    label: "Operations",
    icon: "operations",
    groups: [
      {
        label: "Operations",
        items: [
          { key: "home", label: "Home", path: "", icon: "home", anyOf: [] },
          { key: "units", label: "Units", path: "/units", icon: "units", anyOf: ["unit.read"] },
        ],
      },
    ],
  },
  {
    key: "membership",
    label: "Membership",
    icon: "membership",
    groups: [
      {
        label: "Membership",
        items: [
          {
            key: "membership-overview",
            label: "Overview",
            path: "/membership",
            icon: "overview",
            anyOf: MEMBERSHIP_INSIGHT_ACTIONS,
          },
          {
            key: "directory",
            label: "Directory",
            path: "/membership/directory",
            icon: "directory",
            anyOf: ["person.read"],
            alsoMatches: ["/people"],
          },
          {
            key: "approvals",
            label: "Approvals",
            path: "/membership/approvals",
            icon: "approvals",
            anyOf: ["membership.read"],
          },
          {
            key: "transfers",
            label: "Transfers",
            path: "/membership/transfers",
            icon: "transfers",
            anyOf: ["transfer.read"],
          },
          {
            key: "follow-ups",
            label: "Follow-ups",
            path: "/membership/follow-ups",
            icon: "follow-ups",
            anyOf: ["follow_up.read"],
          },
          {
            key: "reports",
            label: "Reports",
            path: "/membership/reports",
            icon: "reports",
            anyOf: ["membership_insight.read", "membership.read", "transfer.read", "achievement.read"],
          },
          {
            key: "membership-settings",
            label: "Settings",
            path: "/membership/settings",
            icon: "settings",
            anyOf: MEMBERSHIP_SETTING_ACTIONS,
          },
        ],
      },
    ],
  },
  {
    key: "events",
    label: "Events",
    icon: "events",
    groups: [
      {
        label: "Events",
        items: [
          { key: "calendar", label: "Calendar", path: "/events", icon: "calendar", anyOf: ["event.read"], orUnit: true },
          { key: "visitors", label: "Visitors", path: "/events/visitors", icon: "visitors", anyOf: ["visitor.read"] },
          { key: "new-visitor", label: "New visitor", path: "/events/visitors/new", icon: "new-visitor", anyOf: ["visitor.capture"] },
          { key: "absences", label: "Absences", path: "/events/absences", icon: "absences", anyOf: ["follow_up.read"] },
          { key: "event-reports", label: "Reports", path: "/events/reports", icon: "reports", anyOf: ["event.manage", "visitor.read"] },
          { key: "event-settings", label: "Settings", path: "/events/settings", icon: "settings", anyOf: ["event_setting.update"] },
        ],
      },
    ],
  },
  {
    key: "messaging",
    label: "Messaging",
    icon: "messaging",
    groups: [
      {
        label: "Messaging",
        items: [
          { key: "messaging-overview", label: "Overview", path: "/messaging", icon: "overview", anyOf: MESSAGING_ACTIONS },
          { key: "compose", label: "New message", path: "/messaging/new", icon: "compose", anyOf: ["message.send"] },
          {
            key: "automations",
            label: "Automations",
            path: "/messaging/automations",
            icon: "automations",
            anyOf: ["message.read", "message_automation.define", "message.send"],
          },
          {
            key: "templates",
            label: "Templates",
            path: "/messaging/templates",
            icon: "templates",
            anyOf: ["message.send", "message_template.define", "message_automation.define"],
          },
          {
            key: "message-history",
            label: "History",
            path: "/messaging/history",
            icon: "history",
            anyOf: ["message.read", "message.approve"],
          },
          { key: "message-usage", label: "Usage", path: "/messaging/usage", icon: "usage", anyOf: ["message_usage.read"] },
        ],
      },
    ],
  },
  {
    key: "administration",
    label: "Administration",
    icon: "administration",
    groups: [
      {
        label: "Administration",
        items: [
          {
            key: "admin-overview",
            label: "Overview",
            path: "/admin",
            icon: "overview",
            anyOf: ADMINISTRATION_ACTIONS,
          },
          {
            key: "access",
            label: "Access & invitations",
            path: "/admin/access",
            icon: "access",
            anyOf: ["access.read", "access.grant"],
          },
          {
            key: "roles",
            label: "Roles",
            path: "/admin/roles",
            icon: "roles",
            anyOf: ["access.read"],
          },
          {
            key: "integrations",
            label: "Integrations",
            path: "/admin/integrations",
            icon: "integrations",
            anyOf: INTEGRATION_ACTIONS,
          },
          {
            key: "audit",
            label: "Audit log",
            path: "/admin/audit",
            icon: "audit",
            anyOf: ["audit.read"],
          },
        ],
      },
    ],
  },
];

/** Presentation only. The API still decides whether the action is allowed. */
export function holdsOrganizationWide(grants: readonly GrantLike[], action: string): boolean {
  return grants.some((grant) => grant.action === action && grant.unitId === null);
}

/** Organization-wide, or scoped to exactly this unit. Presentation only. */
export function holdsForUnit(
  grants: readonly GrantLike[],
  action: string,
  unitId: string,
): boolean {
  return grants.some(
    (grant) => grant.action === action && (grant.unitId === null || grant.unitId === unitId),
  );
}

/** Organization-wide or for at least one unit. Presentation only. */
export function holdsAnywhere(grants: readonly GrantLike[], action: string): boolean {
  return grants.some((grant) => grant.action === action);
}

function visible(item: NavItem, grants: readonly GrantLike[]): boolean {
  const holds = item.orUnit ? holdsAnywhere : holdsOrganizationWide;
  return item.anyOf.length === 0 || item.anyOf.some((action) => holds(grants, action));
}

/** Workspaces and items the caller may see. A workspace with no items is dropped. */
export function navigationFor(grants: readonly GrantLike[]): Workspace[] {
  return catalogue
    .map((workspace) => ({
      ...workspace,
      groups: workspace.groups
        .map((group) => ({ ...group, items: group.items.filter((item) => visible(item, grants)) }))
        .filter((group) => group.items.length > 0),
    }))
    .filter((workspace) => workspace.groups.length > 0);
}

/** Which workspace a path below /o/[slug] belongs to. */
export function workspaceForPath(path: string): WorkspaceKey {
  const under = (prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
  if (under("/admin")) return "administration";
  if (under("/events")) return "events";
  if (under("/messaging")) return "messaging";
  if (under("/membership") || under("/people")) return "membership";
  return "operations";
}

/** Current item: the longest matching path prefix. */
export function activeItemKey(workspaces: readonly Workspace[], path: string): string | null {
  let best: string | null = null;
  let bestItem: NavItem | null = null;
  for (const workspace of workspaces) {
    for (const group of workspace.groups) {
      for (const item of group.items) {
        const prefixes = item.path === "" ? [] : [item.path, ...(item.alsoMatches ?? [])];
        const hit =
          item.path === ""
            ? path === "" || path === "/"
              ? item.path
              : null
            : (prefixes.find((prefix) => path === prefix || path.startsWith(`${prefix}/`)) ?? null);
        if (hit !== null && (!best || hit.length > best.length)) {
          best = hit;
          bestItem = item;
        }
      }
    }
  }
  return bestItem?.key ?? null;
}

export function flatItems(workspaces: readonly Workspace[]): NavItem[] {
  return workspaces.flatMap((workspace) => workspace.groups.flatMap((group) => group.items));
}
