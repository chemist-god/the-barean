import { z } from "zod";

export const eligibilitySchema = z.enum(["NONE", "ACTIVE_MEMBERSHIP"]);
export const definitionKindSchema = z.enum(["POSITION", "FUNCTION"]);

/** Mirrors `definitionResponse` in the API. */
export const definitionSchema = z.object({
  id: z.uuid(),
  unitId: z.uuid(),
  kind: definitionKindSchema,
  title: z.string(),
  eligibility: eligibilitySchema,
  status: z.enum(["ACTIVE", "ARCHIVED"]),
  permissions: z.array(z.string()),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const definitionListSchema = z.object({ items: z.array(definitionSchema) });

/** Mirrors `assignmentResponse` in the API. */
export const assignmentSchema = z.object({
  id: z.uuid(),
  unitId: z.uuid(),
  participationId: z.uuid(),
  definitionId: z.uuid(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  assignedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
});

export const assignmentResultSchema = assignmentSchema.extend({
  derivedGrants: z.number().int(),
});

export const assignmentListSchema = z.object({ items: z.array(assignmentSchema) });

export type Definition = z.infer<typeof definitionSchema>;
export type Eligibility = z.infer<typeof eligibilitySchema>;
export type Assignment = z.infer<typeof assignmentSchema>;
export type AssignmentResult = z.infer<typeof assignmentResultSchema>;

export const definitionInputSchema = z.object({
  kind: definitionKindSchema,
  title: z.string().trim().min(1, "Enter a title.").max(150, "Use a shorter title."),
  eligibility: eligibilitySchema,
});

export type DefinitionInput = z.infer<typeof definitionInputSchema>;
