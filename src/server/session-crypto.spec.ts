import { describe, expect, it } from "vitest";
import { openSession, sealSession, type SessionEnvelope } from "./session-crypto";

const SECRET = "test-session-secret-must-be-32b";

const envelope: SessionEnvelope = {
  v: 1,
  refreshToken: "refresh-token",
  accessToken: "access-token",
  accessExpiresAt: "2026-11-25T16:00:00.000Z",
  organizationId: "11111111-1111-4111-8111-111111111111",
};

describe("session crypto", () => {
  it("round-trips a session envelope", () => {
    const sealed = sealSession(envelope, SECRET);
    expect(openSession(sealed, SECRET)).toEqual(envelope);
  });

  it("returns null when the ciphertext is tampered or the secret differs", () => {
    const sealed = sealSession(envelope, SECRET);
    // Flip a real ciphertext byte: the last base64url character can carry
    // only padding bits, so editing it may not change the bytes at all.
    const raw = Buffer.from(sealed, "base64url");
    raw[raw.length - 1] ^= 0x01;
    const flipped = raw.toString("base64url");
    expect(openSession(flipped, SECRET)).toBeNull();
    expect(openSession(sealed, `${SECRET}-other-secret-value`)).toBeNull();
    expect(openSession("not-a-seal", SECRET)).toBeNull();
  });
});
