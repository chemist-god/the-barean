import { z } from "zod";

/** Mirrors `transferTypeResponse` and `transferResponse` (V04-ADR-045). */
export const transferModeSchema = z.enum(["MOVE", "ADD"]);
export type TransferMode = z.infer<typeof transferModeSchema>;

export const transferTypeSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  mode: transferModeSchema,
  sourceClassifications: z.array(z.string()),
  targetClassifications: z.array(z.string()),
  requiresApproval: z.boolean(),
  status: z.enum(["ACTIVE", "ARCHIVED"]),
});
export type TransferType = z.infer<typeof transferTypeSchema>;
export const transferTypesSchema = z.object({ items: z.array(transferTypeSchema) });

export const transferStatusSchema = z.enum(["REQUESTED", "COMPLETED", "REJECTED", "CANCELLED"]);
export type TransferStatus = z.infer<typeof transferStatusSchema>;

export const transferSchema = z.object({
  id: z.uuid(),
  transferTypeId: z.uuid(),
  typeName: z.string(),
  mode: transferModeSchema,
  personId: z.uuid(),
  personName: z.string().nullable(),
  sourceUnitId: z.uuid().nullable(),
  sourceUnitName: z.string().nullable(),
  targetUnitId: z.uuid(),
  targetUnitName: z.string(),
  sourceParticipationId: z.uuid().nullable(),
  targetParticipationId: z.uuid().nullable(),
  status: transferStatusSchema,
  note: z.string().nullable(),
  decisionNote: z.string().nullable(),
  requestedAt: z.iso.datetime(),
  decidedAt: z.iso.datetime().nullable(),
});
export type Transfer = z.infer<typeof transferSchema>;

export const transferPageSchema = z.object({
  items: z.array(transferSchema),
  nextCursor: z.string().nullable(),
  open: z.number().int(),
});

export const transferTypeInputSchema = z.object({
  name: z.string().trim().min(1, "Name the transfer type").max(80, "At most 80 characters"),
  description: z.string().trim().max(300, "At most 300 characters").nullable(),
  mode: transferModeSchema,
  sourceClassifications: z.array(z.string().max(80)).max(20),
  targetClassifications: z.array(z.string().max(80)).max(20),
  requiresApproval: z.boolean(),
});
export type TransferTypeInput = z.infer<typeof transferTypeInputSchema>;

export const transferRequestInputSchema = z.object({
  transferTypeId: z.uuid("Choose a transfer type"),
  personId: z.uuid("Choose a person"),
  sourceParticipationId: z.uuid().nullable(),
  targetUnitId: z.uuid("Choose where they go"),
  note: z.string().trim().max(500, "At most 500 characters").nullable(),
});
export type TransferRequestInput = z.infer<typeof transferRequestInputSchema>;

export function parseTransferStatus(value: unknown): TransferStatus | undefined {
  const parsed = transferStatusSchema.safeParse(typeof value === "string" ? value.toUpperCase() : value);
  return parsed.success ? parsed.data : undefined;
}
