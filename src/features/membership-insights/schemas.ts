import { z } from "zod";

/* Mirrors the membership-insights API (V04-ADR-041 to 044). Runtime contracts. */

const leadershipKind = z.enum(["POSITION", "FUNCTION"]);

const band = z.object({
  id: z.string(),
  label: z.string(),
  minAge: z.number().int(),
  maxAge: z.number().int().nullable(),
});

export const settingsSchema = z.object({
  ageGroups: z.array(band.extend({ children: z.array(band.extend({ children: z.array(z.never()) })) })),
  groupings: z.object({
    structureClassifications: z.array(z.string()),
    groupClassifications: z.array(z.string()),
    leadershipKinds: z.array(leadershipKind),
  }),
  version: z.number().int(),
  isDefault: z.boolean(),
  updatedAt: z.iso.datetime().nullable(),
});
export type MembershipSettings = z.infer<typeof settingsSchema>;
export type AgeGroup = MembershipSettings["ageGroups"][number];

const split = { total: z.number().int(), female: z.number().int(), male: z.number().int(), unknown: z.number().int() };
const unitCount = z.object({
  unitId: z.uuid(),
  name: z.string(),
  classification: z.string(),
  parentId: z.uuid().nullable(),
  total: z.number().int(),
  female: z.number().int(),
  male: z.number().int(),
});
export type UnitCount = z.infer<typeof unitCount>;

export const overviewSchema = z.object({
  figures: z.object({
    people: z.number().int(),
    active: z.object(split),
    pending: z.number().int(),
    notMembers: z.number().int(),
    endedThisYear: z.number().int(),
    joinedThisMonth: z.number().int(),
    joinedLastMonth: z.number().int(),
    joinedThisMonthByAgeGroup: z.array(z.object({ id: z.string(), label: z.string(), count: z.number().int() })),
    ageGroups: z.array(band.extend({ ...split, children: z.array(band.extend(split)) })),
    unknownAge: z.object(split),
  }),
  distribution: z.object({
    structure: z.array(unitCount),
    groups: z.array(unitCount),
    other: z.array(unitCount),
    leadership: z.array(z.object({ title: z.string(), kind: leadershipKind, total: z.number().int() })),
  }),
  settingsVersion: z.number().int(),
  generatedAt: z.iso.datetime(),
});
export type MembershipOverview = z.infer<typeof overviewSchema>;

export const trendSchema = z.object({
  points: z.array(
    z.object({ month: z.string(), active: z.number().int(), joined: z.number().int(), ended: z.number().int() }),
  ),
  generatedAt: z.iso.datetime(),
});
export type TrendPoint = z.infer<typeof trendSchema>["points"][number];

export const membershipFilterSchema = z.enum(["ANY", "ACTIVE", "PENDING", "INACTIVE", "NONE", "NOT_MEMBER"]);
export type MembershipFilter = z.infer<typeof membershipFilterSchema>;
export const directorySortSchema = z.enum(["name", "memberCode", "recent"]);
export type DirectorySort = z.infer<typeof directorySortSchema>;
export const genderFilterSchema = z.enum(["FEMALE", "MALE", "UNKNOWN"]);

export const directoryEntrySchema = z.object({
  personId: z.uuid(),
  fullName: z.string(),
  gender: z.enum(["FEMALE", "MALE"]).nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  recordedAt: z.iso.datetime(),
  membership: z
    .object({
      id: z.uuid(),
      status: z.enum(["PENDING", "ACTIVE", "INACTIVE"]),
      memberCode: z.string().nullable(),
      registeredAt: z.iso.datetime(),
      approvedAt: z.iso.datetime().nullable(),
      endedAt: z.iso.datetime().nullable(),
    })
    .nullable(),
  units: z.array(z.object({ unitId: z.uuid(), name: z.string(), classification: z.string() })).nullable(),
  roles: z
    .array(z.object({ definitionId: z.uuid(), title: z.string(), kind: leadershipKind, unitName: z.string() }))
    .nullable(),
  ageGroup: z.object({ id: z.string(), label: z.string(), subgroup: z.string().nullable() }).nullable(),
});
export type DirectoryEntry = z.infer<typeof directoryEntrySchema>;

export const directoryColumnsSchema = z.object({
  membership: z.boolean(),
  units: z.boolean(),
  roles: z.boolean(),
  ageGroups: z.boolean(),
});
export type DirectoryColumns = z.infer<typeof directoryColumnsSchema>;

export const directoryPageSchema = z.object({
  items: z.array(directoryEntrySchema),
  nextCursor: z.string().nullable(),
  total: z.number().int().nullable(),
  columns: directoryColumnsSchema,
});
export type DirectoryPage = z.infer<typeof directoryPageSchema>;

export const roleTitlesSchema = z.object({ items: z.array(z.string()) });

/** Directory filters: shared by the URL, saved views and the API query. */
export const directoryFiltersSchema = z.object({
  unitId: z.uuid().optional(),
  includeSubunits: z.boolean().optional(),
  roleTitle: z.string().trim().min(1).max(150).optional(),
  gender: genderFilterSchema.optional(),
  ageGroup: z.string().trim().min(1).max(40).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  membership: membershipFilterSchema.optional(),
  sort: directorySortSchema.optional(),
});
export type DirectoryFilters = z.infer<typeof directoryFiltersSchema>;

export const savedViewSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  filters: directoryFiltersSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SavedView = z.infer<typeof savedViewSchema>;
export const savedViewsSchema = z.object({ items: z.array(savedViewSchema) });

const reportParam = z.enum(["period", "month", "unit", "role", "achievementType", "eventType"]);
const reportColumn = z.object({
  key: z.string(),
  label: z.string(),
  kind: z.enum(["text", "number", "date", "dayMonth"]),
});
export type ReportColumn = z.infer<typeof reportColumn>;
const reportDefinition = z.object({
  key: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  requires: z.array(z.string()),
  params: z.array(reportParam),
  columns: z.array(reportColumn),
});
export const reportsSchema = z.object({ items: z.array(reportDefinition.extend({ available: z.boolean() })) });
export type ReportSummary = z.infer<typeof reportsSchema>["items"][number];

export const reportParamsSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  unitId: z.uuid().optional(),
  roleTitle: z.string().trim().min(1).max(150).optional(),
  achievementTypeId: z.uuid().optional(),
  eventTypeId: z.uuid().optional(),
});
export type ReportParams = z.infer<typeof reportParamsSchema>;

export const reportResultSchema = z.object({
  report: reportDefinition,
  params: z.object({
    from: z.string().optional(),
    to: z.string().optional(),
    month: z.number().int().optional(),
    unitId: z.string().optional(),
    roleTitle: z.string().optional(),
    achievementTypeId: z.string().optional(),
    eventTypeId: z.string().optional(),
  }),
  rows: z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()]))),
  truncated: z.boolean(),
  generatedAt: z.iso.datetime(),
});
export type ReportResult = z.infer<typeof reportResultSchema>;

/** A report or the directory as the API hands it over for a PDF. */
export const documentDataSchema = z.object({
  source: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  columns: z.array(reportColumn),
  rows: reportResultSchema.shape.rows,
  params: reportResultSchema.shape.params,
  names: z.object({ unit: z.string().nullable(), achievementType: z.string().nullable(), eventType: z.string().nullable() }),
  generatedAt: z.iso.datetime(),
});
export type DocumentData = z.infer<typeof documentDataSchema>;

export const bulkResultSchema = z.object({
  items: z.array(z.object({ id: z.uuid(), outcome: z.string(), membership: z.looseObject({ id: z.uuid() }).nullable() })),
  done: z.number().int(),
  refused: z.number().int(),
});
export type BulkResult = z.infer<typeof bulkResultSchema>;

export const personImportSchema = z.object({
  id: z.uuid(),
  fileName: z.string(),
  status: z.enum(["DRAFT", "COMMITTED", "DISCARDED"]),
  columns: z.object({ recognized: z.array(z.string()), ignored: z.array(z.string()) }),
  summary: z.object({
    rows: z.number().int(),
    valid: z.number().int(),
    invalid: z.number().int(),
    possibleDuplicates: z.number().int(),
  }),
  rows: z.array(
    z.object({
      line: z.number().int(),
      values: z.record(z.string(), z.string()),
      errors: z.array(z.string()),
      duplicates: z.array(
        z.object({
          personId: z.uuid().nullable(),
          fullName: z.string(),
          reason: z.enum(["PHONE", "EMAIL", "NAME"]),
          line: z.number().int().nullable(),
        }),
      ),
    }),
  ),
  result: z.object({ created: z.number().int(), skipped: z.number().int(), personIds: z.array(z.uuid()) }).nullable(),
  createdAt: z.iso.datetime(),
  committedAt: z.iso.datetime().nullable(),
  discardedAt: z.iso.datetime().nullable(),
});
export type PersonImport = z.infer<typeof personImportSchema>;

/* ------------------------------------------------------------- query strings */

/** Scope filters shared by overview, trend and directory. Unknown values are dropped. */
export type ScopeFilters = Pick<DirectoryFilters, "unitId" | "roleTitle" | "gender" | "ageGroup">;

type Raw = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the overview/directory filters from a URL query. Invalid values are ignored, never sent. */
export function parseDirectoryFilters(raw: Raw): DirectoryFilters {
  const candidate: Record<string, unknown> = {};
  for (const key of ["unitId", "roleTitle", "ageGroup", "search"] as const) {
    const value = first(raw[key])?.trim();
    if (value) candidate[key] = value;
  }
  const gender = first(raw.gender)?.toUpperCase();
  if (gender) candidate.gender = gender;
  const membership = first(raw.membership)?.toUpperCase();
  if (membership) candidate.membership = membership;
  const sort = first(raw.sort);
  if (sort) candidate.sort = sort;
  const out: DirectoryFilters = {};
  for (const [key, value] of Object.entries(candidate)) {
    const field = directoryFiltersSchema.shape[key as keyof DirectoryFilters];
    const parsed = field.safeParse(value);
    if (parsed.success && parsed.data !== undefined) (out as Record<string, unknown>)[key] = parsed.data;
  }
  return out;
}

export function scopeOf(filters: DirectoryFilters): ScopeFilters {
  const scope: ScopeFilters = {};
  if (filters.unitId) scope.unitId = filters.unitId;
  if (filters.roleTitle) scope.roleTitle = filters.roleTitle;
  if (filters.gender) scope.gender = filters.gender;
  if (filters.ageGroup) scope.ageGroup = filters.ageGroup;
  return scope;
}

/** Query string for the API and for page URLs; ANY and name are defaults and left out. */
export function filtersQuery(filters: DirectoryFilters, extra: Record<string, string | undefined> = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") continue;
    if (key === "membership" && value === "ANY") continue;
    if (key === "sort" && value === "name") continue;
    if (key === "includeSubunits") continue;
    params.set(key, String(value));
  }
  for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
  return params.toString();
}

export function withQuery(path: string, query: string): string {
  return query ? `${path}?${query}` : path;
}

export function activeFilterCount(filters: DirectoryFilters): number {
  return Object.entries(filters).filter(
    ([key, value]) =>
      value !== undefined && key !== "sort" && key !== "search" && !(key === "membership" && value === "ANY"),
  ).length;
}

/** A report's parameters from a URL query; invalid ones dropped. */
export function parseReportParams(raw: Raw): ReportParams {
  const out: ReportParams = {};
  for (const key of Object.keys(reportParamsSchema.shape) as (keyof ReportParams)[]) {
    const value = first(raw[key])?.trim();
    if (!value) continue;
    const parsed = reportParamsSchema.shape[key].safeParse(value);
    if (parsed.success && parsed.data !== undefined) (out as Record<string, unknown>)[key] = parsed.data;
  }
  return out;
}

export function reportQuery(params: ReportParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") query.set(key, String(value));
  return query.toString();
}

/** "Children 0–12", "Adults 26+". */
export function bandRange(group: { minAge: number; maxAge: number | null }): string {
  return group.maxAge === null ? `${group.minAge}+` : `${group.minAge}–${group.maxAge}`;
}

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-03" → "Mar 2026"; short form "Mar". */
export function monthLabel(month: string, short = false): string {
  const [year, m] = month.split("-");
  const name = monthNames[Number(m) - 1] ?? month;
  return short ? name : `${name} ${year}`;
}

/** Classification codes (HOUSE_CHURCH) to words (House church). */
export function classificationLabel(code: string): string {
  const words = code.replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
