import { z } from "zod";

/** Mirrors `personResponse` in the API. */
export const personSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  phone: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const peoplePageSchema = z.object({
  items: z.array(personSchema),
  nextCursor: z.string().nullable(),
});

export type Person = z.infer<typeof personSchema>;
export type PeoplePage = z.infer<typeof peoplePageSchema>;

const PHONE = /^[+0-9 ()./-]*$/;

/** Form input for `POST /api/v1/people`; matches the API's strict body. */
export const createPersonInputSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Enter a full name.")
    .max(200, "Use a shorter full name."),
  phone: z
    .string()
    .trim()
    .max(50, "Use a shorter phone number.")
    .regex(PHONE, "Phone can use digits, spaces, and + ( ) . / - only."),
});

export type CreatePersonInput = z.infer<typeof createPersonInputSchema>;

export function createPersonBody(input: CreatePersonInput): {
  fullName: string;
  phone?: string;
} {
  const phone = input.phone.trim();
  return phone.length > 0
    ? { fullName: input.fullName.trim(), phone }
    : { fullName: input.fullName.trim() };
}

export function peopleListPath(query: {
  search?: string;
  cursor?: string;
  limit?: number;
}): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", String(query.limit ?? 25));
  return `/api/v1/people?${params.toString()}`;
}
