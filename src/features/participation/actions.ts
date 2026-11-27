"use server";

import type { ActionResult } from "@/lib/action-result";
import {
  idempotencyKeyFrom,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";

import {
  endedParticipationSchema,
  participationSchema,
  type EndedParticipation,
  type Participation,
} from "./schemas";

export async function requestParticipationAction(
  orgSlug: string,
  unitId: string,
  personId: string,
  key: string,
): Promise<ActionResult<Participation>> {
  if (!isUuid(unitId) || !isUuid(personId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/units/${unitId}/participations`, {
    method: "POST",
    body: { personId },
    schema: participationSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function approveParticipationAction(
  orgSlug: string,
  participationId: string,
  key: string,
): Promise<ActionResult<Participation>> {
  if (!isUuid(participationId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/participations/${participationId}/approve`, {
    method: "POST",
    schema: participationSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

/** Ending a participation also ends its assignments (V04-ADR-013). */
export async function endParticipationAction(
  orgSlug: string,
  participationId: string,
  key: string,
): Promise<ActionResult<EndedParticipation>> {
  if (!isUuid(participationId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/participations/${participationId}/end`, {
    method: "POST",
    schema: endedParticipationSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
