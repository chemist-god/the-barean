import "server-only";

import type { z } from "zod";

import { failureMessage, type ActionFailure, type ActionResult } from "@/lib/action-result";

import { apiRequest, type ApiRequestOptions } from "./api/client";
import type { ApiResult } from "./api/result";
import { tryReadRuntimeConfig } from "./config";
import { readSession } from "./session-cookie";

/**
 * Every Server Action starts here. It confirms the screen's organization slug
 * matches the sealed session's organization (no silent cross-tenant write).
 * It does not authorize: the API does, per request.
 */
export async function checkActionTenant(orgSlug: unknown): Promise<ActionFailure | null> {
  const config = tryReadRuntimeConfig();
  if (!config) return failure("unavailable");
  if (typeof orgSlug !== "string") return failure("mismatch");
  const expected = config.organizations.get(orgSlug);
  const session = await readSession();
  if (!session) return failure("unauthenticated");
  if (!expected || session.organizationId !== expected) return failure("mismatch");
  return null;
}

/** Tenant check, then the API call (with refresh), as a serializable result. */
export async function tenantWrite<T>(
  orgSlug: unknown,
  path: string,
  options: ApiRequestOptions<T>,
): Promise<ActionResult<T>> {
  const denied = await checkActionTenant(orgSlug);
  if (denied) return denied;
  return toActionResult(await apiRequest(path, { ...options, canRefresh: true }));
}

export function toActionResult<T>(result: ApiResult<T>): ActionResult<T> {
  if (result.ok) return { ok: true, data: result.data };
  const code = result.problem?.code ?? null;
  return {
    ok: false,
    kind: result.kind,
    code,
    correlationId: result.problem?.correlationId ?? null,
    message: failureMessage(result.kind, code),
  };
}

export function inputFailure<T>(error: z.ZodError<T>): ActionFailure {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    fieldErrors[key] ??= issue.message;
  }
  return { ...failure("input"), fieldErrors };
}

export function failure(kind: ActionFailure["kind"]): ActionFailure {
  return { ok: false, kind, code: null, correlationId: null, message: failureMessage(kind, null) };
}

/** For malformed ids: answered locally, never sent to the API as a path. */
export const notFoundFailure: ActionFailure = failure("not-found");

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export function idempotencyKeyFrom(value: unknown): string | undefined {
  return isUuid(value) ? value : undefined;
}
