import { z } from "zod";

export const unitStatusSchema = z.enum(["ACTIVE", "ARCHIVED"]);

/** Mirrors `unitResponse` in the API. */
export const unitSchema = z.object({
  id: z.uuid(),
  parentId: z.uuid().nullable(),
  name: z.string(),
  classification: z.string(),
  status: unitStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type Unit = z.infer<typeof unitSchema>;
export type UnitNode = Unit & { children: UnitNode[] };

export const unitNodeSchema: z.ZodType<UnitNode> = unitSchema.extend({
  children: z.array(z.lazy(() => unitNodeSchema)),
});

/** Mirrors `unitTreeResponse`: sub-units nest with the same shape. */
export const unitTreeSchema = z.object({ items: z.array(unitNodeSchema) });

export const unitInputSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(200, "Use a shorter name."),
  classification: z
    .string()
    .trim()
    .min(1, "Enter a classification, such as Department.")
    .max(80, "Use a shorter classification."),
});

export type UnitInput = z.infer<typeof unitInputSchema>;
