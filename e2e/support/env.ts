import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Test accounts are local synthetic seeds. The password is read at runtime
 * from E2E_PASSWORD or the backend's .env (SEED_PASSWORD); it is never
 * committed or printed.
 */
export function seedPassword(): string {
  if (process.env.E2E_PASSWORD) return process.env.E2E_PASSWORD;
  const file = path.resolve(__dirname, "../../../backend/.env");
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = /^\s*SEED_PASSWORD\s*=\s*(.*)\s*$/.exec(line);
      if (match) return match[1]!.replace(/^["']|["']$/g, "");
    }
  }
  throw new Error("Set E2E_PASSWORD or SEED_PASSWORD in ../backend/.env");
}

export const ORG = "city-of-hope-demo";
export const ORG2 = "second-church-demo";

export const ACCOUNTS = {
  admin: { email: "admin@example.invalid", org: ORG },
  membership: { email: "membership@example.invalid", org: ORG },
  clerk: { email: "clerk@example.invalid", org: ORG },
  auditor: { email: "auditor@example.invalid", org: ORG },
  coordinator: { email: "coordinator@example.invalid", org: ORG },
  nogrants: { email: "nogrants@example.invalid", org: ORG },
  admin2: { email: "admin@example.invalid", org: ORG2 },
} as const;

export type AccountKey = keyof typeof ACCOUNTS;

export function stateFile(account: AccountKey): string {
  return path.resolve(__dirname, "../.auth", `${account}.json`);
}
