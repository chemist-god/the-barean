"use server";

import type { ActionResult } from "@/lib/action-result";
import {
  idempotencyKeyFrom,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";

import { membershipSchema, type Membership } from "./schemas";

export async function registerMembershipAction(
  orgSlug: string,
  personId: string,
  key: string,
): Promise<ActionResult<Membership>> {
  if (!isUuid(personId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/people/${personId}/memberships`, {
    method: "POST",
    schema: membershipSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function approveMembershipAction(
  orgSlug: string,
  membershipId: string,
  key: string,
): Promise<ActionResult<Membership>> {
  if (!isUuid(membershipId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/memberships/${membershipId}/approve`, {
    method: "POST",
    schema: membershipSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function endMembershipAction(
  orgSlug: string,
  membershipId: string,
  key: string,
): Promise<ActionResult<Membership>> {
  if (!isUuid(membershipId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/memberships/${membershipId}/end`, {
    method: "POST",
    schema: membershipSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
