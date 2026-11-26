import "server-only";

import { cache } from "react";
import { connection } from "next/server";

import { callerSchema, type Caller } from "./api-types";
import { backendFetch } from "./backend";
import { tryReadRuntimeConfig } from "./config";
import { slugForOrganizationId } from "./organizations";
import { readSession } from "./session-cookie";
import { accessTokenNeedsRefresh } from "./session-expiry";

export type TenantView =
  | { kind: "unconfigured" }
  | { kind: "unknown-slug" }
  | { kind: "anonymous" }
  | { kind: "mismatch"; continueSlug: string | null }
  | { kind: "refresh"; returnTo: string }
  | { kind: "unavailable" }
  | { kind: "ready"; caller: Caller };

export const resolveTenant = cache(async (orgSlug: string): Promise<TenantView> => {
  await connection();
  const config = tryReadRuntimeConfig();
  if (!config) return { kind: "unconfigured" };
  const expectedId = config.organizations.get(orgSlug) ?? null;
  if (!expectedId) return { kind: "unknown-slug" };

  const session = await readSession();
  if (!session) return { kind: "anonymous" };
  if (session.organizationId.toLowerCase() !== expectedId) {
    return {
      kind: "mismatch",
      continueSlug: slugForOrganizationId(
        config.organizations,
        session.organizationId,
      ),
    };
  }

  const returnTo = `/o/${orgSlug}`;
  if (accessTokenNeedsRefresh(session.accessExpiresAt, Date.now())) {
    return { kind: "refresh", returnTo };
  }

  const caller = await fetchCaller(session.accessToken);
  if (caller === "unauthorized") return { kind: "refresh", returnTo };
  if (caller === "error") return { kind: "unavailable" };
  if (caller.organization.id.toLowerCase() !== expectedId) {
    return {
      kind: "mismatch",
      continueSlug: slugForOrganizationId(
        config.organizations,
        caller.organization.id,
      ),
    };
  }
  return { kind: "ready", caller };
});

export function resolvePublicSlug(
  orgSlug: string,
): "unconfigured" | "unknown" | "known" {
  const config = tryReadRuntimeConfig();
  if (!config) return "unconfigured";
  return config.organizations.has(orgSlug) ? "known" : "unknown";
}

async function fetchCaller(
  accessToken: string,
): Promise<Caller | "unauthorized" | "error"> {
  try {
    const response = await backendFetch("/api/v1/auth/me", {
      method: "GET",
      accessToken,
    });
    if (response.status === 401) return "unauthorized";
    if (response.status !== 200) return "error";
    const parsed = callerSchema.safeParse(response.body);
    return parsed.success ? parsed.data : "error";
  } catch {
    return "error";
  }
}
