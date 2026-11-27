/**
 * Code-owned navigation model: catalogue action -> screen. Presentation only.
 * It hides what the caller cannot use; it never authorizes. The API checks
 * every request and every 403 is still handled on the screen.
 */

export type GrantLike = { action: string; unitId: string | null };

export type WorkspaceKey = "operations" | "administration";

export type NavIcon =
  | "home"
  | "people"
  | "membership"
  | "units"
  | "overview"
  | "access"
  | "roles"
  | "audit";

export type NavItem = {
  key: string;
  label: string;
  /** Path below /o/[orgSlug]; "" is the organization home. */
  path: string;
  icon: NavIcon;
  /** Shown when the caller holds ANY of these organization-wide. Empty = everyone. */
  anyOf: readonly string[];
  /** Screen exists but waits for a Stage B endpoint. */
  pending?: boolean;
};

export type NavGroup = { label: string; items: NavItem[] };

export type Workspace = {
  key: WorkspaceKey;
  label: string;
  icon: "operations" | "administration";
  groups: NavGroup[];
};

export const ADMINISTRATION_ACTIONS = ["access.read", "access.grant", "audit.read"] as const;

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
          { key: "people", label: "People", path: "/people", icon: "people", anyOf: ["person.read"] },
          {
            key: "memberships",
            label: "Memberships",
            path: "/memberships",
            icon: "membership",
            anyOf: ["membership.read"],
            pending: true,
          },
          { key: "units", label: "Units", path: "/units", icon: "units", anyOf: ["unit.read"] },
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
            anyOf: ["access.grant"],
            pending: true,
          },
          {
            key: "audit",
            label: "Audit log",
            path: "/admin/audit",
            icon: "audit",
            anyOf: ["audit.read"],
            pending: true,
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

function visible(item: NavItem, grants: readonly GrantLike[]): boolean {
  return item.anyOf.length === 0 || item.anyOf.some((action) => holdsOrganizationWide(grants, action));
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
    .filter((workspace) => {
      if (workspace.groups.length === 0) return false;
      if (workspace.key === "administration") {
        return ADMINISTRATION_ACTIONS.some((action) => holdsOrganizationWide(grants, action));
      }
      return true;
    });
}

/** Which workspace a path below /o/[slug] belongs to. */
export function workspaceForPath(path: string): WorkspaceKey {
  return path === "/admin" || path.startsWith("/admin/") ? "administration" : "operations";
}

/** Current item: the longest matching path prefix. */
export function activeItemKey(workspaces: readonly Workspace[], path: string): string | null {
  let best: NavItem | null = null;
  for (const workspace of workspaces) {
    for (const group of workspace.groups) {
      for (const item of group.items) {
        const matches =
          item.path === ""
            ? path === "" || path === "/"
            : path === item.path || path.startsWith(`${item.path}/`);
        if (matches && (!best || item.path.length > best.path.length)) best = item;
      }
    }
  }
  return best?.key ?? null;
}

export function flatItems(workspaces: readonly Workspace[]): NavItem[] {
  return workspaces.flatMap((workspace) => workspace.groups.flatMap((group) => group.items));
}
