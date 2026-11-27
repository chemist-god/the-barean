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
import type { RequestBody } from "@/server/api/types";

import { unitInputSchema, unitSchema, type Unit } from "./schemas";

export async function createUnitAction(
  orgSlug: string,
  input: { name: string; classification: string; parentId: string | null },
  key: string,
): Promise<ActionResult<Unit>> {
  const parsed = unitInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  if (input.parentId !== null && !isUuid(input.parentId)) return notFoundFailure;
  const body: RequestBody<"/api/v1/units", "post"> = {
    name: parsed.data.name,
    classification: parsed.data.classification,
    ...(input.parentId ? { parentId: input.parentId } : {}),
  };
  return tenantWrite(orgSlug, "/api/v1/units", {
    method: "POST",
    body,
    schema: unitSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

const patchSchema = z
  .object({
    name: unitInputSchema.shape.name.optional(),
    classification: unitInputSchema.shape.classification.optional(),
    parentId: z.uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to change.");

/** Rename, reclassify or move (parentId; null = top level). */
export async function updateUnitAction(
  orgSlug: string,
  unitId: string,
  patch: { name?: string; classification?: string; parentId?: string | null },
  key: string,
): Promise<ActionResult<Unit>> {
  if (!isUuid(unitId)) return notFoundFailure;
  const parsed = patchSchema.safeParse(patch);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/units/{unitId}", "patch"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/units/${unitId}`, {
    method: "PATCH",
    body,
    schema: unitSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function archiveUnitAction(
  orgSlug: string,
  unitId: string,
  key: string,
): Promise<ActionResult<Unit>> {
  if (!isUuid(unitId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/units/${unitId}/archive`, {
    method: "POST",
    schema: unitSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
