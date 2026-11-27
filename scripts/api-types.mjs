// Generates src/server/api/openapi.d.ts from the backend OpenAPI document.
// Source order: ../backend/openapi/openapi.json (checked-in contract), else the
// running API's live document. Override with OPENAPI_SOURCE.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const file = resolve(import.meta.dirname, "../../backend/openapi/openapi.json");
const source =
  process.env.OPENAPI_SOURCE ??
  (existsSync(file) ? file : "http://127.0.0.1:5000/api/docs/openapi.json");
const out = resolve(import.meta.dirname, "../src/server/api/openapi.d.ts");

console.log(`openapi-typescript: ${source}`);
const result = spawnSync(
  process.platform === "win32" ? "pnpm.cmd" : "pnpm",
  ["exec", "openapi-typescript", source, "--output", out, "--alphabetize"],
  { stdio: "inherit", shell: process.platform === "win32" },
);
process.exit(result.status ?? 1);
