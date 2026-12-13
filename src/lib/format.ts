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

/** Whole days from an instant until now; a display hint computed per request. */
export function daysSince(iso: string): number {
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? 0 : Math.max(0, Math.floor((Date.now() - at) / 86_400_000));
}

export function formatCount(value: number): string {
  return countFormat.format(value);
}

/** Catalogue action ids to readable labels; unknown ids are shown verbatim. */
const ACTION_LABELS: Record<string, string> = {
  "person.read": "Read people",
  "person.create": "Register people",
  "person.update": "Update people",
  "person.export": "Export people and reports",
  "person.import": "Import people from a file",
  "person_detail.read": "Read personal details",
  "person_detail.update": "Update personal details",
  "residence.read": "Read where people live",
  "residence.update": "Update where people live",
  "person_location.read": "See people on the member map",
  "membership.read": "Read memberships",
  "membership.register": "Register memberships",
  "membership.approve": "Approve memberships",
  "membership.manage": "End memberships",
  "membership_insight.read": "Read membership statistics and reports",
  "membership_setting.update": "Change membership settings",
  "birthday.read": "Read birthdays",
  "transfer.read": "Read transfers",
  "transfer.request": "Request transfers",
  "transfer.approve": "Approve transfers",
  "transfer_type.define": "Define transfer types",
  "achievement.read": "Read achievements",
  "achievement.award": "Record achievements",
  "achievement_type.define": "Define achievement types",
  "message.read": "Read messages and delivery",
  "message.send": "Send messages",
  "message.approve": "Approve messages",
  "message_usage.read": "Read SMS usage and cost",
  "message_template.define": "Define message templates",
  "message_automation.define": "Define message automations",
  "messaging_setting.update": "Change sending rules",
  "provider_account.manage": "Manage SMS providers and sender IDs",
  "contact_preference.update": "Record who agreed to messages",
  "follow_up.read": "Read follow-ups",
  "follow_up.assign": "Create and assign follow-ups",
  "follow_up.record": "Record and close follow-ups",
  "follow_up.view_sensitive": "Read sensitive follow-up notes",
  "event.read": "See the calendar",
  "event.manage": "Plan and cancel events",
  "event_setting.update": "Change event and attendance settings",
  "attendance.read": "Read attendance numbers",
  "attendance.count": "Record headcounts",
  "attendance.record": "Mark who was present",
  "attendance.correct": "Reopen finished attendance",
  "visitor.read": "Read first-time visitors",
  "visitor.capture": "Record first-time visitors",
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
  "person_location.read",
  "event.read",
  "event.manage",
  "attendance.read",
  "attendance.count",
  "attendance.record",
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
