import { z } from "zod";

export const AUDIT_PERIODS = [7, 14, 30, 60, 90, 120] as const;
export type AuditPeriod = (typeof AUDIT_PERIODS)[number];
export const auditOutcomeSchema = z.enum(["SUCCEEDED", "DENIED", "FAILED"]);
export type AuditOutcome = z.infer<typeof auditOutcomeSchema>;

/** Mirrors `auditEntryResponse`. Metadata holds identifiers and state names only. */
export const auditEntrySchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  actor: z.object({ userId: z.uuid().nullable(), email: z.string().nullable() }),
  action: z.string(),
  outcome: auditOutcomeSchema,
  resourceType: z.string(),
  resourceId: z.uuid().nullable(),
  correlationId: z.string().nullable(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

export const auditPageSchema = z.object({
  items: z.array(auditEntrySchema),
  nextCursor: z.string().nullable(),
  period: z.number().int(),
  since: z.iso.datetime(),
  emailsIncluded: z.boolean(),
});

export const auditActionsSchema = z.object({
  items: z.array(
    z.object({
      action: z.string(),
      description: z.string(),
      source: z.enum(["CATALOGUE", "SECURITY"]),
    }),
  ),
});

export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type AuditPage = z.infer<typeof auditPageSchema>;
export type AuditActionInfo = z.infer<typeof auditActionsSchema>["items"][number];

export type AuditFilters = {
  period: AuditPeriod;
  action?: string;
  outcome?: AuditOutcome;
  actorUserId?: string;
  resourceType?: string;
  resourceId?: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTION = /^[a-z_]+(\.[a-z_]+)*\.?$/;

function first(value: string | string[] | undefined): string | undefined {
  const item = Array.isArray(value) ? value[0] : value;
  const trimmed = item?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * URL filters (no personal data, so URL state is fine). Anything invalid is
 * dropped rather than sent to the API.
 */
export function parseAuditFilters(raw: Record<string, string | string[] | undefined>): AuditFilters {
  const period = Number(first(raw.period));
  const action = first(raw.action);
  const outcome = auditOutcomeSchema.safeParse(first(raw.outcome));
  const actor = first(raw.actor);
  const resourceType = first(raw.resourceType);
  const resourceId = first(raw.resourceId);
  return {
    period: (AUDIT_PERIODS as readonly number[]).includes(period) ? (period as AuditPeriod) : 7,
    ...(action && action.length <= 80 && ACTION.test(action) ? { action } : {}),
    ...(outcome.success ? { outcome: outcome.data } : {}),
    ...(actor && UUID.test(actor) ? { actorUserId: actor.toLowerCase() } : {}),
    ...(resourceType && /^[a-z_]{1,40}$/.test(resourceType) ? { resourceType } : {}),
    ...(resourceId && UUID.test(resourceId) ? { resourceId: resourceId.toLowerCase() } : {}),
  };
}

export function auditApiPath(filters: AuditFilters, cursor?: string, limit = 50): string {
  const params = new URLSearchParams({ period: String(filters.period), limit: String(limit) });
  if (filters.action) params.set("action", filters.action);
  if (filters.outcome) params.set("outcome", filters.outcome);
  if (filters.actorUserId) params.set("actorUserId", filters.actorUserId);
  if (filters.resourceType) params.set("resourceType", filters.resourceType);
  if (filters.resourceId) params.set("resourceId", filters.resourceId);
  if (cursor) params.set("cursor", cursor);
  return `/api/v1/audit?${params.toString()}`;
}

/** Page URL for the same filters (period, action, outcome, actor, resource). */
export function auditPageHref(orgSlug: string, filters: AuditFilters): string {
  const params = new URLSearchParams();
  if (filters.period !== 7) params.set("period", String(filters.period));
  if (filters.action) params.set("action", filters.action);
  if (filters.outcome) params.set("outcome", filters.outcome);
  if (filters.actorUserId) params.set("actor", filters.actorUserId);
  if (filters.resourceType) params.set("resourceType", filters.resourceType);
  if (filters.resourceId) params.set("resourceId", filters.resourceId);
  const query = params.toString();
  return `/o/${orgSlug}/admin/audit${query ? `?${query}` : ""}`;
}

/** Group the catalogue by domain prefix for the action filter. */
export function groupActions(items: readonly AuditActionInfo[]): { domain: string; items: AuditActionInfo[] }[] {
  const groups = new Map<string, AuditActionInfo[]>();
  for (const item of [...items].sort((a, b) => a.action.localeCompare(b.action))) {
    const domain = item.action.split(".")[0] ?? item.action;
    groups.set(domain, [...(groups.get(domain) ?? []), item]);
  }
  return [...groups].map(([domain, list]) => ({ domain, items: list }));
}

/** "Account 1a2b3c4d" when emails are not included; "System or unknown" without an actor. */
export function actorLabel(actor: AuditEntry["actor"]): string {
  if (actor.email) return actor.email;
  if (actor.userId) return `Account ${actor.userId.slice(0, 8)}`;
  return "System or unknown";
}

/** Link targets for resources the caller can read. */
export function resourceHref(
  orgSlug: string,
  entry: Pick<AuditEntry, "resourceType" | "resourceId" | "metadata">,
  can: (action: string) => boolean,
): string | null {
  if (!entry.resourceId) return null;
  const base = `/o/${orgSlug}`;
  switch (entry.resourceType) {
    case "person":
      return can("person.read") ? `${base}/people/${entry.resourceId}` : null;
    case "unit":
      return can("unit.read") ? `${base}/units/${entry.resourceId}` : null;
    case "membership": {
      const personId = entry.metadata.personId;
      return typeof personId === "string" && UUID.test(personId) && can("person.read")
        ? `${base}/people/${personId}/membership`
        : null;
    }
    case "access":
      return can("access.read") ? `${base}/admin/access/${entry.resourceId}` : null;
    default:
      return null;
  }
}
