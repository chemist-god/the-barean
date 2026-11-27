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

export type DirectoryQuery =
  | { ok: true; search?: string; cursor?: string }
  | { ok: false; message: string };

export function parseDirectoryQuery(raw: {
  search?: string | string[];
  cursor?: string | string[];
}): DirectoryQuery {
  const search = first(raw.search);
  const cursor = first(raw.cursor);
  if (search && search.length > 100) {
    return { ok: false, message: "Search for a shorter name." };
  }
  if (cursor && cursor.length > 1000) {
    return { ok: false, message: "This page link is not valid." };
  }
  return { ok: true, search, cursor };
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

export function directoryHref(
  orgSlug: string,
  query: { search?: string; cursor?: string } = {},
): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.cursor) params.set("cursor", query.cursor);
  const suffix = params.toString();
  const path = `/o/${orgSlug}/people`;
  return suffix ? `${path}?${suffix}` : path;
}

function first(value: string | string[] | undefined): string | undefined {
  const item = Array.isArray(value) ? value[0] : value;
  if (item == null) return undefined;
  const trimmed = item.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}
