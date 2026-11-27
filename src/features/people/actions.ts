"use server";

import type { ActionResult } from "@/lib/action-result";
import { idempotencyKeyFrom, inputFailure, tenantWrite } from "@/server/action-support";
import type { RequestBody } from "@/server/api/types";

import { createPersonBody, createPersonInputSchema, personSchema, type Person } from "./schemas";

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
