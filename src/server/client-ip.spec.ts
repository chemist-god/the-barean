import { describe, expect, it } from "vitest";

import { forwardedClientIp, parseTrustedHops } from "./client-ip";

describe("forwardedClientIp", () => {
  it("forwards nothing when no proxy is trusted", () => {
    expect(forwardedClientIp("203.0.113.9", 0)).toBeNull();
    expect(forwardedClientIp("203.0.113.9, 10.0.0.2", 0)).toBeNull();
  });

  it("takes the address the outermost trusted proxy appended", () => {
    // Client spoofs 1.2.3.4; the proxy appends the real peer.
    expect(forwardedClientIp("1.2.3.4, 203.0.113.9", 1)).toBe("203.0.113.9");
    expect(forwardedClientIp("1.2.3.4, 203.0.113.9, 10.0.0.2", 2)).toBe(
      "203.0.113.9",
    );
    expect(forwardedClientIp("2001:db8::1", 1)).toBe("2001:db8::1");
  });

  it("refuses short chains, junk, and missing headers", () => {
    expect(forwardedClientIp("203.0.113.9", 2)).toBeNull();
    expect(forwardedClientIp("not-an-ip", 1)).toBeNull();
    expect(forwardedClientIp("evil\"><", 1)).toBeNull();
    expect(forwardedClientIp(null, 1)).toBeNull();
    expect(forwardedClientIp("", 1)).toBeNull();
  });
});

describe("parseTrustedHops", () => {
  it("defaults to zero and rejects nonsense", () => {
    expect(parseTrustedHops(undefined)).toBe(0);
    expect(parseTrustedHops("")).toBe(0);
    expect(parseTrustedHops("1")).toBe(1);
    expect(() => parseTrustedHops("-1")).toThrow();
    expect(() => parseTrustedHops("yes")).toThrow();
  });
});
