"use server";

import type { ActionResult } from "@/lib/action-result";
import { idempotencyKeyFrom, inputFailure, isUuid, notFoundFailure, tenantWrite } from "@/server/action-support";
import type { RequestBody } from "@/server/api/types";

import {
  createPersonBody,
  createPersonInputSchema,
  personDetailsPatchBodySchema,
  personDetailsSchema,
  personPatchBodySchema,
  personSchema,
  todayUtc,
  type Person,
  type PersonDetails,
  type PersonDetailsPatch,
  type PersonPatch,
} from "./schemas";
import {
  residencePatchBodySchema,
  residenceSchema,
  type Residence,
  type ResidenceMapPatch,
  type ResidencePatch,
} from "./residence";

/** POST /api/v1/people. Name and optional phone only; no organization id. */
export async function registerPersonAction(
  orgSlug: string,
  input: { fullName: string; phone: string },
  key: string,
): Promise<ActionResult<Person>> {
  const parsed = createPersonInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/people", "post"> = createPersonBody(parsed.data);
  return tenantWrite(orgSlug, "/api/v1/people", {
    method: "POST",
    body,
    schema: personSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

/**
 * PATCH /api/v1/people/{id}: identity and contact. Carries only changed
 * fields; null clears one. Checked here against the same rules as the forms.
 */
export async function updatePersonAction(
  orgSlug: string,
  personId: string,
  patch: PersonPatch,
  key: string,
): Promise<ActionResult<Person>> {
  if (!isUuid(personId)) return notFoundFailure;
  const parsed = personPatchBodySchema.safeParse(patch);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/people/{personId}", "patch"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/people/${personId}`, {
    method: "PATCH",
    body,
    schema: personSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

/** PATCH /api/v1/people/{id}/details: date of birth, place of birth, nationality. */
export async function updatePersonDetailsAction(
  orgSlug: string,
  personId: string,
  patch: PersonDetailsPatch,
  key: string,
): Promise<ActionResult<PersonDetails>> {
  if (!isUuid(personId)) return notFoundFailure;
  const parsed = personDetailsPatchBodySchema(todayUtc()).safeParse(patch);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/people/{personId}/details", "patch"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/people/${personId}/details`, {
    method: "PATCH",
    body,
    schema: personDetailsSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

/** PATCH /api/v1/people/{id}/residence (MP-2). Only the changed fields. */
export async function updateResidenceAction(
  orgSlug: string,
  personId: string,
  patch: ResidencePatch | ResidenceMapPatch,
  key: string,
): Promise<ActionResult<Residence>> {
  if (!isUuid(personId)) return notFoundFailure;
  const parsed = residencePatchBodySchema.safeParse(patch);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/people/{personId}/residence", "patch"> = parsed.data;
  return tenantWrite(orgSlug, `/api/v1/people/${personId}/residence`, {
    method: "PATCH",
    body,
    schema: residenceSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
