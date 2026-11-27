import { describe, expect, it } from "vitest";

import { sessionCookieName, sessionCookieOptions } from "./session-cookie-name";

describe("session cookie", () => {
  it("uses the __Host- prefix with Secure, Path=/ and no Domain in production", () => {
    expect(sessionCookieName(true)).toBe("__Host-coh_session");
    const options = sessionCookieOptions(true, 60);
    expect(options).toMatchObject({ httpOnly: true, secure: true, path: "/", sameSite: "lax" });
    expect(options).not.toHaveProperty("domain");
  });

  it("keeps http development working without the prefix", () => {
    expect(sessionCookieName(false)).toBe("coh_session");
    expect(sessionCookieOptions(false, 60).secure).toBe(false);
  });
});
