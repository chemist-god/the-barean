import { z } from "zod";

export const participationStatusSchema = z.enum(["PENDING", "ACTIVE", "INACTIVE"]);

/** Mirrors `participationResponse` in the API. */
export const participationSchema = z.object({
  id: z.uuid(),
  personId: z.uuid(),
  unitId: z.uuid(),
  status: participationStatusSchema,
  startedAt: z.iso.datetime(),
  approvedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
});

/** `POST /participations/:id/end` also lists the assignments it ended (V04-ADR-013). */
export const endedParticipationSchema = participationSchema.extend({
  endedAssignmentIds: z.array(z.uuid()),
});

export const participationListSchema = z.object({
  items: z.array(participationSchema),
});

export type Participation = z.infer<typeof participationSchema>;
export type ParticipationStatus = z.infer<typeof participationStatusSchema>;
export type EndedParticipation = z.infer<typeof endedParticipationSchema>;
