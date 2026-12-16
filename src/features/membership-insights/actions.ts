"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import {
  idempotencyKeyFrom,
  inputFailure,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";

import {
  bulkResultSchema,
  directoryFiltersSchema,
  personImportSchema,
  savedViewSchema,
  settingsSchema,
  type BulkResult,
  type DirectoryFilters,
  type MembershipSettings,
  type PersonImport,
  type SavedView,
} from "./schemas";

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, "Use lowercase letters, digits and hyphens");
const age = z.number().int().min(0).max(150);
const subGroupInput = z.object({ id: slug, label: z.string().trim().min(1).max(40), minAge: age, maxAge: age.nullable() });
const settingsInput = z.object({
  version: z.number().int().min(0),
  ageGroups: z
    .array(subGroupInput.extend({ children: z.array(subGroupInput).max(8) }))
    .min(1)
    .max(12),
  groupings: z.object({
    structureClassifications: z.array(z.string().max(80)).max(20),
    groupClassifications: z.array(z.string().max(80)).max(20),
    leadershipKinds: z.array(z.enum(["POSITION", "FUNCTION"])).min(1).max(2),
  }),
});
export type SettingsInput = z.infer<typeof settingsInput>;

export async function updateMembershipSettingsAction(
  orgSlug: string,
  input: SettingsInput,
): Promise<ActionResult<MembershipSettings>> {
  const parsed = settingsInput.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/membership/settings", {
    method: "PUT",
    body: parsed.data,
    schema: settingsSchema,
    expect: [200],
  });
}

const viewName = z.string().trim().min(1, "Name the view").max(80, "At most 80 characters");

export async function saveViewAction(
  orgSlug: string,
  name: string,
  filters: DirectoryFilters,
  key: string,
): Promise<ActionResult<SavedView>> {
  const parsed = z.object({ name: viewName, filters: directoryFiltersSchema }).safeParse({ name, filters });
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/directory/views", {
    method: "POST",
    body: parsed.data,
    schema: savedViewSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function renameViewAction(orgSlug: string, viewId: string, name: string): Promise<ActionResult<SavedView>> {
  if (!isUuid(viewId)) return notFoundFailure;
  const parsed = z.object({ name: viewName }).safeParse({ name });
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/directory/views/${viewId}`, {
    method: "PATCH",
    body: parsed.data,
    schema: savedViewSchema,
    expect: [200],
  });
}

export async function archiveViewAction(orgSlug: string, viewId: string): Promise<ActionResult<null>> {
  if (!isUuid(viewId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/directory/views/${viewId}/archive`, {
    method: "POST",
    schema: null,
    expect: [204],
  });
}

const ids = z.array(z.uuid()).min(1).max(100);

export async function bulkApproveAction(
  orgSlug: string,
  membershipIds: string[],
  key: string,
): Promise<ActionResult<BulkResult>> {
  const parsed = ids.safeParse(membershipIds);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/memberships/bulk-approve", {
    method: "POST",
    body: { membershipIds: parsed.data },
    schema: bulkResultSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function bulkRegisterAction(
  orgSlug: string,
  personIds: string[],
  key: string,
): Promise<ActionResult<BulkResult>> {
  const parsed = ids.safeParse(personIds);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/memberships/bulk-register", {
    method: "POST",
    body: { personIds: parsed.data },
    schema: bulkResultSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function commitImportAction(
  orgSlug: string,
  importId: string,
  skipLines: number[],
  key: string,
): Promise<ActionResult<PersonImport>> {
  if (!isUuid(importId)) return notFoundFailure;
  const parsed = z.array(z.number().int().min(2)).max(2000).safeParse(skipLines);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/people/imports/${importId}/commit`, {
    method: "POST",
    body: { skipLines: parsed.data },
    schema: personImportSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function discardImportAction(orgSlug: string, importId: string): Promise<ActionResult<PersonImport>> {
  if (!isUuid(importId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/people/imports/${importId}/discard`, {
    method: "POST",
    schema: personImportSchema,
    expect: [200],
  });
}
