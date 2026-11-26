import "server-only";

import { randomUUID } from "node:crypto";

import { headers } from "next/headers";

import { tokenPairSchema } from "./api-types";
import { backendFetch, leftmostForwardedFor } from "./backend";
import { readRuntimeConfig } from "./config";
import { createRefreshLock, refreshLockKey } from "./refresh-lock";
import { clearSessionCookie, readSession, writeSessionCookie } from "./session-cookie";
import type { SessionEnvelope } from "./session-crypto";

const refreshLock = createRefreshLock();

export async function clientForwardedFor(): Promise<string | null> {
  const headerStore = await headers();
  return leftmostForwardedFor(
    headerStore.get("x-forwarded-for") ?? headerStore.get("x-real-ip"),
  );
}

export async function refreshCurrentSession(
  current: SessionEnvelope,
): Promise<SessionEnvelope | null> {
  readRuntimeConfig();
  const key = refreshLockKey(current.refreshToken);
  const next = await refreshLock.share(key, () => rotate(current));
  if (!next) return null;
  await writeSessionCookie(next);
  return next;
}

export async function revokeCurrentSession(): Promise<void> {
  const current = await readSession();
  if (current) {
    let accessToken = current.accessToken;
    const refreshed = await refreshCurrentSession(current);
    if (refreshed) accessToken = refreshed.accessToken;
    try {
      await backendFetch("/api/v1/auth/logout", {
        method: "POST",
        accessToken,
        idempotencyKey: randomUUID(),
        forwardedFor: await clientForwardedFor(),
      });
    } catch {
      // The cookie is cleared either way. A failed revoke leaves the family
      // until it expires; the browser no longer holds the refresh token.
    }
  }
  await clearSessionCookie();
}

async function rotate(current: SessionEnvelope): Promise<SessionEnvelope | null> {
  const response = await backendFetch("/api/v1/auth/refresh", {
    method: "POST",
    body: { refreshToken: current.refreshToken },
    forwardedFor: await clientForwardedFor(),
  });
  if (response.status !== 200) return null;
  const parsed = tokenPairSchema.safeParse(response.body);
  if (!parsed.success) return null;
  return {
    v: 1,
    refreshToken: parsed.data.refreshToken,
    accessToken: parsed.data.accessToken,
    accessExpiresAt: parsed.data.expiresAt,
    organizationId: current.organizationId,
  };
}
