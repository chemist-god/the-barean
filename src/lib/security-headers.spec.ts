import { describe, expect, it } from "vitest";

import {
  baselineSecurityHeaders,
  contentSecurityPolicy,
  protectedTenantPath,
} from "./security-headers";

describe("contentSecurityPolicy", () => {
  it("is strict in production", () => {
    const csp = contentSecurityPolicy("abc123", false);
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    for (const directive of [
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' data: blob:",
      "upgrade-insecure-requests",
    ]) {
      expect(csp).toContain(directive);
    }
  });

  it("allows eval only in development", () => {
    expect(contentSecurityPolicy("n", true)).toContain("'unsafe-eval'");
    expect(contentSecurityPolicy("n", true)).not.toContain("upgrade-insecure-requests");
    expect(contentSecurityPolicy("n", true)).toContain("connect-src 'self'");
    expect(contentSecurityPolicy("n", true)).not.toContain("localhost:8400");
  });
});

describe("baselineSecurityHeaders", () => {
  it("adds HSTS only in production", () => {
    expect(baselineSecurityHeaders(true)["Strict-Transport-Security"]).toMatch(/max-age=/);
    expect(baselineSecurityHeaders(false)).not.toHaveProperty("Strict-Transport-Security");
    expect(baselineSecurityHeaders(false)).toMatchObject({
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Opener-Policy": "same-origin",
    });
    expect(baselineSecurityHeaders(false)["Permissions-Policy"]).toContain("camera=()");
  });
});

describe("protectedTenantPath", () => {
  it("protects workspace paths but not the organization login", () => {
    expect(protectedTenantPath("/o/city-of-hope-demo")).toEqual({ slug: "city-of-hope-demo" });
    expect(protectedTenantPath("/o/city-of-hope-demo/people/x")).toEqual({
      slug: "city-of-hope-demo",
    });
    expect(protectedTenantPath("/o/city-of-hope-demo/login")).toBeNull();
    expect(protectedTenantPath("/login")).toBeNull();
    expect(protectedTenantPath("/o/Bad_Slug")).toBeNull();
  });
});
