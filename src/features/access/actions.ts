"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { CATALOGUE_ACTIONS } from "@/lib/format";
import {
  idempotencyKeyFrom,
  inputFailure,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";
import type { RequestBody } from "@/server/api/types";

import {
  accessSchema,
  grantSchema,
  invitationInputSchema,
  invitationSchema,
  presetResultSchema,
  type Access,
  type Grant,
  type Invitation,
  type PresetResult,
} from "./schemas";

/** The token in the result is shown once to the administrator and never stored. */
export async function inviteAction(
  orgSlug: string,
  input: { email: string; personId: string | null },
  key: string,
): Promise<ActionResult<Invitation>> {
  const parsed = invitationInputSchema.safeParse({ email: input.email.trim() });
  if (!parsed.success) return inputFailure(parsed.error);
  if (input.personId !== null && !isUuid(input.personId)) return notFoundFailure;
  const body: RequestBody<"/api/v1/access/invitations", "post"> = {
    email: parsed.data.email,
    ...(input.personId ? { personId: input.personId } : {}),
  };
  return tenantWrite(orgSlug, "/api/v1/access/invitations", {
    method: "POST",
    body,
    schema: invitationSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function setAccessStatusAction(
  orgSlug: string,
  accessId: string,
  status: "disable" | "enable",
  key: string,
): Promise<ActionResult<Access>> {
  if (!isUuid(accessId) || (status !== "disable" && status !== "enable")) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/access/${accessId}/${status}`, {
    method: "POST",
    schema: accessSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function linkPersonAction(
  orgSlug: string,
  accessId: string,
  personId: string | null,
  key: string,
): Promise<ActionResult<Access>> {
  if (!isUuid(accessId) || (personId !== null && !isUuid(personId))) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/access/${accessId}/person`, {
    method: "PUT",
    body: { personId },
    schema: accessSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

const grantInput = z.object({
  action: z.enum(CATALOGUE_ACTIONS as [string, ...string[]]),
  unitId: z.uuid().nullable(),
});

export async function grantAction(
  orgSlug: string,
  accessId: string,
  input: { action: string; unitId: string | null },
  key: string,
): Promise<ActionResult<Grant>> {
  if (!isUuid(accessId)) return notFoundFailure;
  const parsed = grantInput.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  const body: RequestBody<"/api/v1/access/{accessId}/grants", "post"> = {
    action: parsed.data.action,
    ...(parsed.data.unitId ? { unitId: parsed.data.unitId } : {}),
  };
  return tenantWrite(orgSlug, `/api/v1/access/${accessId}/grants`, {
    method: "POST",
    body,
    schema: grantSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function revokeGrantAction(
  orgSlug: string,
  accessId: string,
  grantId: string,
  key: string,
): Promise<ActionResult<Grant>> {
  if (!isUuid(accessId) || !isUuid(grantId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/access/${accessId}/grants/${grantId}/revoke`, {
    method: "POST",
    schema: grantSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

/**
 * POST /access/{id}/presets. All-or-nothing: either every missing action of the
 * preset is granted as an ordinary DIRECT grant, or nothing is (403
 * CANNOT_DELEGATE_UNHELD_ACTION). No preset is stored on the account.
 */
export async function applyPresetAction(
  orgSlug: string,
  accessId: string,
  preset: string,
  key: string,
): Promise<ActionResult<PresetResult>> {
  if (!isUuid(accessId) || !/^[A-Z_]{1,64}$/.test(preset)) return notFoundFailure;
  const body: RequestBody<"/api/v1/access/{accessId}/presets", "post"> = {
    preset: preset as RequestBody<"/api/v1/access/{accessId}/presets", "post">["preset"],
  };
  return tenantWrite(orgSlug, `/api/v1/access/${accessId}/presets`, {
    method: "POST",
    body,
    schema: presetResultSchema,
    expect: [200, 201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
