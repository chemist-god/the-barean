/**
 * Pilot display defaults: English (Ghana), Africa/Accra. Formatting is done
 * on the server for first paint and is deterministic on both sides because
 * the time zone is fixed (no hydration drift from the viewer's zone).
 */
export const LOCALE = "en-GH";
export const TIME_ZONE = "Africa/Accra";

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const countFormat = new Intl.NumberFormat(LOCALE);

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateFormat.format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormat.format(date);
}

export function formatCount(value: number): string {
  return countFormat.format(value);
}

/** Catalogue action ids to readable labels; unknown ids are shown verbatim. */
const ACTION_LABELS: Record<string, string> = {
  "person.read": "Read people",
  "person.create": "Register people",
  "person.update": "Update people",
  "person.export": "Export people",
  "membership.read": "Read memberships",
  "membership.register": "Register memberships",
  "membership.approve": "Approve memberships",
  "membership.manage": "End memberships",
  "unit.read": "Read units",
  "unit.create": "Create units",
  "unit.update": "Update units",
  "unit.archive": "Archive units",
  "participation.read": "Read participation",
  "participation.request": "Request or add participants",
  "participation.approve": "Approve participation",
  "participation.end": "End participation",
  "responsibility.read": "Read responsibilities",
  "responsibility.define": "Define positions and functions",
  "responsibility.assign": "Assign responsibilities",
  "responsibility.revoke": "Revoke assignments",
  "access.read": "Read access and grants",
  "access.grant": "Grant and revoke access",
  "audit.read": "Read audit history",
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export const CATALOGUE_ACTIONS = Object.keys(ACTION_LABELS);

/** Unit-level actions a position or function may confer (backend `derivablePermissions`). */
export const DERIVABLE_ACTIONS = [
  "unit.read",
  "unit.create",
  "unit.update",
  "unit.archive",
  "participation.read",
  "participation.request",
  "participation.approve",
  "participation.end",
  "responsibility.read",
  "responsibility.define",
  "responsibility.assign",
  "responsibility.revoke",
] as const;

/** Actions the API refuses without a unit (backend `unitScopedPermissions`). */
export const UNIT_ONLY_ACTIONS = new Set([
  "participation.request",
  "participation.approve",
  "participation.end",
  "responsibility.define",
  "responsibility.assign",
  "responsibility.revoke",
]);
