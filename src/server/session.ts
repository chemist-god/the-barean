import "server-only";

import { randomUUID } from "node:crypto";

import { tokenPairSchema } from "@/features/identity/schemas";

import { backendFetch } from "./backend";
import { createRefreshLock, refreshLockKey } from "./refresh-lock";
import { clearSessionCookie, readSession, writeSessionCookie } from "./session-cookie";
import type { SessionEnvelope } from "./session-crypto";

const refreshLock = createRefreshLock();

/**
 * Rotates the refresh token once per session in this process and stores the
 * new pair. Only callable where cookies are writable (action, route handler).
 */
export async function refreshCurrentSession(
  current: SessionEnvelope,
): Promise<SessionEnvelope | null> {
  const key = refreshLockKey(current.refreshToken);
  const next = await refreshLock.share(key, () => rotate(current));
  if (!next) return null;
  await writeSessionCookie(next);
  return next;
}

export async function revokeCurrentSession(): Promise<void> {
  const current = await readSession();
  if (current) {
    try {
      let accessToken = current.accessToken;
      const refreshed = await refreshCurrentSession(current);
      if (refreshed) accessToken = refreshed.accessToken;
      await backendFetch("/api/v1/auth/logout", {
        method: "POST",
        accessToken,
        idempotencyKey: randomUUID(),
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
