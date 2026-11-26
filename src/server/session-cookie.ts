import "server-only";

import { cookies } from "next/headers";

import { readRuntimeConfig, tryReadRuntimeConfig } from "./config";
import { openSession, sealSession, type SessionEnvelope } from "./session-crypto";

export const SESSION_COOKIE = "coh_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export async function readSession(): Promise<SessionEnvelope | null> {
  const config = tryReadRuntimeConfig();
  if (!config) return null;
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  if (!value) return null;
  return openSession(value, config.sessionSecret);
}

export async function writeSessionCookie(envelope: SessionEnvelope): Promise<void> {
  const config = readRuntimeConfig();
  const store = await cookies();
  store.set(
    SESSION_COOKIE,
    sealSession(envelope, config.sessionSecret),
    cookieOptions(MAX_AGE_SECONDS),
  );
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", cookieOptions(0));
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
