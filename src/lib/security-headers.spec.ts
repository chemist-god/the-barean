import { describe, expect, it } from "vitest";

import {
  baselineSecurityHeaders,
  contentSecurityPolicy,
  protectedTenantPath,
} from "./security-headers";
import { showsMap } from "./map-tiles";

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

describe("map pages", () => {
  it("allow the tile origin in connect-src only, and only when asked", () => {
    const map = contentSecurityPolicy("n", false, true);
    expect(map).toContain("connect-src 'self' https://tiles.openfreemap.org;");
    expect(map).toContain("img-src 'self' data: blob:;");
    expect(map).toContain("worker-src 'self' blob:");
    expect(map.match(/openfreemap/g)).toHaveLength(1);
    expect(contentSecurityPolicy("n", false)).not.toContain("openfreemap");
  });

  it("are workspace pages (client navigation keeps the first page's CSP), never sign-in or public pages", () => {
    expect(showsMap("/o/grace/membership/directory/map")).toBe(true);
    expect(showsMap("/o/grace/membership/directory")).toBe(true);
    expect(showsMap("/o/grace/people/0b6c4a2e-1f3d-4c5e-9a7b-2d8e6f0a1b3c/details")).toBe(true);
    expect(showsMap("/o/grace/login")).toBe(false);
    expect(showsMap("/o/grace/login/reset")).toBe(false);
    expect(showsMap("/o/grace")).toBe(false);
    expect(showsMap("/platform/organizations")).toBe(false);
    expect(showsMap("/")).toBe(false);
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
