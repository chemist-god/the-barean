import { describe, expect, it } from "vitest";
import { ConfigError, readRuntimeConfig } from "./config";

const SECRET = "test-session-secret-must-be-32bx";
const HOPE = "11111111-1111-4111-8111-111111111111";

describe("readRuntimeConfig", () => {
  it("reads the origin, secret, and organization map", () => {
    const config = readRuntimeConfig({
      BACKEND_URL: "http://127.0.0.1:5000/",
      SESSION_SECRET: SECRET,
      ORGANIZATIONS: `city-of-hope-demo=${HOPE}`,
    });
    expect(config.backendUrl).toBe("http://127.0.0.1:5000");
    expect(config.organizations.get("city-of-hope-demo")).toBe(HOPE);
    expect(config.trustedProxyHops).toBe(0);
  });

  it("reads trusted proxy hops and rejects junk", () => {
    const env = {
      BACKEND_URL: "http://127.0.0.1:5000",
      SESSION_SECRET: SECRET,
      ORGANIZATIONS: `city-of-hope-demo=${HOPE}`,
    };
    expect(readRuntimeConfig({ ...env, TRUSTED_PROXY_HOPS: "1" }).trustedProxyHops).toBe(1);
    expect(() => readRuntimeConfig({ ...env, TRUSTED_PROXY_HOPS: "all" })).toThrow(ConfigError);
  });

  it("rejects a short secret and a URL with a path", () => {
    expect(() =>
      readRuntimeConfig({
        BACKEND_URL: "http://127.0.0.1:5000",
        SESSION_SECRET: "too-short",
        ORGANIZATIONS: `city-of-hope-demo=${HOPE}`,
      }),
    ).toThrow(ConfigError);
    expect(() =>
      readRuntimeConfig({
        BACKEND_URL: "http://127.0.0.1:5000/api/v1",
        SESSION_SECRET: SECRET,
        ORGANIZATIONS: `city-of-hope-demo=${HOPE}`,
      }),
    ).toThrow(/without a path/);
  });
});
