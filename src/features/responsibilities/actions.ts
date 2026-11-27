"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { DERIVABLE_ACTIONS } from "@/lib/format";
import {
  idempotencyKeyFrom,
  inputFailure,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";
import type { RequestBody } from "@/server/api/types";

import {
  assignmentResultSchema,
  assignmentSchema,
  definitionInputSchema,
  definitionSchema,
  eligibilitySchema,
  type Assignment,
  type AssignmentResult,
  type Definition,
} from "./schemas";

export async function defineResponsibilityAction(
  orgSlug: string,
  unitId: string,
  input: { kind: string; title: string; eligibility: string },
  key: string,
): Promise<ActionResult<Definition>> {
  if (!isUuid(unitId)) return notFoundFailure;
  const parsed = definitionInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/units/{unitId}/responsibilities", "post"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/units/${unitId}/responsibilities`, {
    method: "POST",
    body,
    schema: definitionSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

const definitionPatch = z
  .object({
    title: definitionInputSchema.shape.title.optional(),
    eligibility: eligibilitySchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Nothing to change.");

export async function updateDefinitionAction(
  orgSlug: string,
  definitionId: string,
  patch: { title?: string; eligibility?: string },
  key: string,
): Promise<ActionResult<Definition>> {
  if (!isUuid(definitionId)) return notFoundFailure;
  const parsed = definitionPatch.safeParse(patch);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/responsibilities/{definitionId}", "patch"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/responsibilities/${definitionId}`, {
    method: "PATCH",
    body,
    schema: definitionSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function archiveDefinitionAction(
  orgSlug: string,
  definitionId: string,
  key: string,
): Promise<ActionResult<Definition>> {
  if (!isUuid(definitionId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/responsibilities/${definitionId}/archive`, {
    method: "POST",
    schema: definitionSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

const permissionsInput = z.array(z.enum(DERIVABLE_ACTIONS)).max(50);

/** Replaces the template: unit-level actions every holder receives on this unit. */
export async function setDefinitionPermissionsAction(
  orgSlug: string,
  definitionId: string,
  actions: string[],
  key: string,
): Promise<ActionResult<Definition>> {
  if (!isUuid(definitionId)) return notFoundFailure;
  const parsed = permissionsInput.safeParse(actions);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/responsibilities/${definitionId}/permissions`, {
    method: "PUT",
    body: { actions: parsed.data },
    schema: definitionSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function assignResponsibilityAction(
  orgSlug: string,
  definitionId: string,
  participationId: string,
  key: string,
): Promise<ActionResult<AssignmentResult>> {
  if (!isUuid(definitionId) || !isUuid(participationId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/responsibilities/${definitionId}/assignments`, {
    method: "POST",
    body: { participationId },
    schema: assignmentResultSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function revokeAssignmentAction(
  orgSlug: string,
  assignmentId: string,
  key: string,
): Promise<ActionResult<Assignment>> {
  if (!isUuid(assignmentId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/assignments/${assignmentId}/revoke`, {
    method: "POST",
    schema: assignmentSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
