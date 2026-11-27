import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";

import { callerSchema, type Caller } from "@/features/identity/schemas";
import { safeReturnPath } from "@/lib/return-to";

import { apiRequest } from "./api/client";
import { tryReadRuntimeConfig } from "./config";
import { slugForOrganizationId } from "./organizations";
import { readSession } from "./session-cookie";
import { accessTokenNeedsRefresh } from "./session-expiry";

export type TenantView =
  | { kind: "unconfigured" }
  | { kind: "unknown-slug" }
  | { kind: "anonymous"; returnTo: string }
  | { kind: "mismatch"; continueSlug: string | null }
  | { kind: "refresh"; returnTo: string }
  | { kind: "session-ended" }
  | { kind: "unavailable" }
  | { kind: "ready"; caller: Caller; orgSlug: string };

/**
 * Server-side tenant gate, memoized per request. It checks configuration,
 * the slug → organization map, the sealed session's organization, token
 * freshness, and `/auth/me`. It authorizes nothing: the API does that.
 */
export const resolveTenant = cache(async (orgSlug: string): Promise<TenantView> => {
  await connection();
  const config = tryReadRuntimeConfig();
  if (!config) return { kind: "unconfigured" };
  const expectedId = config.organizations.get(orgSlug) ?? null;
  if (!expectedId) return { kind: "unknown-slug" };

  const returnTo = await currentPath(`/o/${orgSlug}`);
  const session = await readSession();
  if (!session) return { kind: "anonymous", returnTo };
  if (session.organizationId !== expectedId) {
    return {
      kind: "mismatch",
      continueSlug: slugForOrganizationId(config.organizations, session.organizationId),
    };
  }

  if (accessTokenNeedsRefresh(session.accessExpiresAt, Date.now())) {
    return { kind: "refresh", returnTo };
  }

  const result = await apiRequest("/api/v1/auth/me", { schema: callerSchema });
  if (!result.ok) {
    if (result.kind === "session-inactive") return { kind: "session-ended" };
    if (result.kind === "unauthenticated") return { kind: "refresh", returnTo };
    return { kind: "unavailable" };
  }
  const caller = result.data;
  if (caller.organization.id.toLowerCase() !== expectedId) {
    return {
      kind: "mismatch",
      continueSlug: slugForOrganizationId(config.organizations, caller.organization.id),
    };
  }
  return { kind: "ready", caller, orgSlug };
});

export function resolvePublicSlug(orgSlug: string): "unconfigured" | "unknown" | "known" {
  const config = tryReadRuntimeConfig();
  if (!config) return "unconfigured";
  return config.organizations.has(orgSlug) ? "known" : "unknown";
}

/** The proxy forwards the requested path; it is re-validated here. */
async function currentPath(fallback: string): Promise<string> {
  const store = await headers();
  return safeReturnPath(store.get("x-coh-path")) ?? fallback;
}
