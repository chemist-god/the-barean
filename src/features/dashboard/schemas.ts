import { z } from "zod";

const count = z.number().int().nonnegative();

/**
 * Mirrors `summaryResponse` (GET /api/v1/organization/summary). A null section
 * means the caller may not see that figure: show "Not available", never 0.
 */
export const summarySchema = z.object({
  people: z.object({ total: count }).nullable(),
  memberships: z.object({ pending: count, active: count, inactive: count }).nullable(),
  units: z.object({ active: count, archived: count }).nullable(),
  access: z.object({ active: count, invited: count, disabled: count }).nullable(),
  assignments: z.object({ active: count }).nullable(),
  generatedAt: z.iso.datetime(),
});

export type OrganizationSummary = z.infer<typeof summarySchema>;
