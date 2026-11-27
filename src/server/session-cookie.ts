import "server-only";

import { cookies } from "next/headers";

import { readRuntimeConfig, tryReadRuntimeConfig } from "./config";
import { SESSION_COOKIE, sessionCookieOptions } from "./session-cookie-name";
import { openSession, sealSession, type SessionEnvelope } from "./session-crypto";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const production = process.env.NODE_ENV === "production";

export async function readSession(): Promise<SessionEnvelope | null> {
  const config = tryReadRuntimeConfig();
  if (!config) return null;
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  if (!value) return null;
  return openSession(value, config.sessionSecret);
}

/** Only callable from a Server Action or Route Handler. */
export async function writeSessionCookie(envelope: SessionEnvelope): Promise<void> {
  const config = readRuntimeConfig();
  const store = await cookies();
  store.set(
    SESSION_COOKIE,
    sealSession(envelope, config.sessionSecret),
    sessionCookieOptions(production, MAX_AGE_SECONDS),
  );
}

/** Only callable from a Server Action or Route Handler. */
export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", sessionCookieOptions(production, 0));
}
