import { parseTrustedHops } from "./client-ip";
import {
  parseOrganizations,
  type OrganizationMap,
} from "./organizations";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type RuntimeEnv = {
  BACKEND_URL?: string;
  SESSION_SECRET?: string;
  ORGANIZATIONS?: string;
  TRUSTED_PROXY_HOPS?: string;
};

export type RuntimeConfig = {
  backendUrl: string;
  sessionSecret: string;
  organizations: OrganizationMap;
  /** Proxies in front of Next.js that append to X-Forwarded-For. 0 = none. */
  trustedProxyHops: number;
};

export function readRuntimeConfig(
  env: RuntimeEnv = process.env as RuntimeEnv,
): RuntimeConfig {
  const backendUrl = parseBackendUrl(env.BACKEND_URL ?? "");
  const sessionSecret = env.SESSION_SECRET ?? "";
  if (sessionSecret.length < 32) {
    throw new ConfigError("SESSION_SECRET must be at least 32 characters.");
  }
  let organizations: OrganizationMap;
  try {
    organizations = parseOrganizations(env.ORGANIZATIONS ?? "");
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "ORGANIZATIONS is invalid.";
    throw new ConfigError(message);
  }
  let trustedProxyHops: number;
  try {
    trustedProxyHops = parseTrustedHops(env.TRUSTED_PROXY_HOPS);
  } catch (error) {
    throw new ConfigError(
      error instanceof Error ? error.message : "TRUSTED_PROXY_HOPS is invalid.",
    );
  }
  return { backendUrl, sessionSecret, organizations, trustedProxyHops };
}

export function tryReadRuntimeConfig(
  env?: RuntimeEnv,
): RuntimeConfig | null {
  try {
    return readRuntimeConfig(env);
  } catch {
    return null;
  }
}

function parseBackendUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ConfigError("BACKEND_URL must be an absolute http(s) URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ConfigError("BACKEND_URL must be an absolute http(s) URL.");
  }
  if (url.username || url.password) {
    throw new ConfigError("BACKEND_URL must not include credentials.");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new ConfigError("BACKEND_URL must be an origin, without a path.");
  }
  return url.origin;
}
