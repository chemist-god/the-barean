import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SessionEnvelope = {
  v: 1;
  refreshToken: string;
  accessToken: string;
  accessExpiresAt: string;
  organizationId: string;
};

export function sealSession(
  envelope: SessionEnvelope,
  secret: string,
): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sessionKey(secret), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(envelope), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64url");
}

export function openSession(
  sealed: string,
  secret: string,
): SessionEnvelope | null {
  try {
    const raw = Buffer.from(sealed, "base64url");
    if (raw.length < 12 + 16 + 2) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", sessionKey(secret), iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    return parseEnvelope(JSON.parse(plaintext) as unknown);
  } catch {
    return null;
  }
}

function sessionKey(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

function parseEnvelope(value: unknown): SessionEnvelope | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.v !== 1) return null;
  if (!boundedString(record.refreshToken, 4096)) return null;
  if (!boundedString(record.accessToken, 8192)) return null;
  if (!boundedString(record.accessExpiresAt, 64)) return null;
  if (typeof record.organizationId !== "string" || !UUID.test(record.organizationId)) {
    return null;
  }
  return {
    v: 1,
    refreshToken: record.refreshToken,
    accessToken: record.accessToken,
    accessExpiresAt: record.accessExpiresAt,
    organizationId: record.organizationId.toLowerCase(),
  };
}

function boundedString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}
