import type { paths } from "./openapi";

/**
 * Request bodies typed from the generated OpenAPI document (`pnpm api:types`).
 * Responses are validated at runtime with Zod in `features/<domain>/schemas.ts`.
 */
export type RequestBody<
  P extends keyof paths,
  M extends "post" | "put" | "patch",
> = paths[P][M] extends {
  requestBody?: { content: { "application/json": infer B } };
}
  ? B
  : never;

export type { paths };
