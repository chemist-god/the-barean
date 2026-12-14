import { z } from "zod";

import { INCOMPLETE_PHONE, isCompletePhone } from "./phone";

export const GENDERS = ["FEMALE", "MALE"] as const;
export type Gender = (typeof GENDERS)[number];

/** Mirrors `personResponse` in the API: identity and contact (`person.read`). */
export const personSchema = z.object({
  id: z.uuid(),
  fullName: z.string(),
  givenName: z.string().nullable(),
  middleNames: z.string().nullable(),
  familyName: z.string().nullable(),
  gender: z.enum(GENDERS).nullable(),
  phone: z.string().nullable(),
  alternatePhone: z.string().nullable(),
  email: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** Mirrors `personDetailsResponse`: personal details (`person_detail.read`). */
export const personDetailsSchema = z.object({
  personId: z.uuid(),
  dateOfBirth: z.iso.date().nullable(),
  birthPlace: z.string().nullable(),
  nationality: z.string().nullable(),
  updatedAt: z.iso.datetime(),
});

export type PersonDetails = z.infer<typeof personDetailsSchema>;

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
    .regex(PHONE, "Phone can use digits, spaces, and + ( ) . / - only.")
    .refine((value) => value === "" || isCompletePhone(value), INCOMPLETE_PHONE),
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

// --- Editing (MP-1) -------------------------------------------------------
// Forms hold strings; "" means "not recorded". Bodies carry only the fields
// that changed, with "" sent as null, so an edit never overwrites a field the
// form did not touch.

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `Use a shorter ${label}.`);

/** Same loose rule as the API: one @, no spaces, a dot in the domain. */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const identityInputSchema = z.object({
  fullName: z.string().trim().min(1, "Enter a full name.").max(200, "Use a shorter full name."),
  givenName: optionalText(100, "first name"),
  middleNames: optionalText(100, "middle name"),
  familyName: optionalText(100, "last name"),
  gender: z.enum(["", ...GENDERS]),
});

export const contactInputSchema = z.object({
  phone: optionalText(50, "phone number").regex(PHONE, "Phone can use digits, spaces, and + ( ) . / - only."),
  alternatePhone: optionalText(50, "phone number").regex(
    PHONE,
    "Phone can use digits, spaces, and + ( ) . / - only.",
  ),
  email: optionalText(254, "email address").refine(
    (value) => value === "" || EMAIL.test(value),
    "Enter an email address such as name@example.com.",
  ),
});

export const EARLIEST_BIRTH_DATE = "1900-01-01";

/** `today` is `YYYY-MM-DD`; passed in so validation is testable and matches the API's UTC day. */
export function detailsInputSchema(today: string) {
  return z.object({
    dateOfBirth: z
      .string()
      .refine((value) => value === "" || isCalendarDate(value), "Enter a real date.")
      .refine(
        (value) => value === "" || (value >= EARLIEST_BIRTH_DATE && value <= today),
        "Date of birth must be between 1 January 1900 and today.",
      ),
    birthPlace: optionalText(120, "place of birth"),
    nationality: z.string().refine((value) => value === "" || /^[A-Z]{2}$/.test(value), "Choose a country."),
  });
}

export type IdentityInput = z.infer<typeof identityInputSchema>;
export type ContactInput = z.infer<typeof contactInputSchema>;
export type DetailsInput = z.infer<ReturnType<typeof detailsInputSchema>>;
export type PersonPatch = Partial<Omit<Person, "id" | "createdAt" | "updatedAt">>;
export type PersonDetailsPatch = Partial<Omit<PersonDetails, "personId" | "updatedAt">>;

/** A form field's rule, also accepting null (clear) in a patch body. */
const clearable = <T extends z.ZodType<string>>(schema: T) =>
  z.union([schema, z.null()]).transform((value) => (value === "" ? null : value));

const nonEmptyPatch = (body: object) => Object.keys(body).length > 0;

/** Body of PATCH /people/{id}; strict, at least one field, fullName never null. */
export const personPatchBodySchema = z
  .strictObject({
    fullName: identityInputSchema.shape.fullName.optional(),
    givenName: clearable(identityInputSchema.shape.givenName).optional(),
    middleNames: clearable(identityInputSchema.shape.middleNames).optional(),
    familyName: clearable(identityInputSchema.shape.familyName).optional(),
    gender: z.enum(GENDERS).nullable().optional(),
    phone: clearable(contactInputSchema.shape.phone).optional(),
    alternatePhone: clearable(contactInputSchema.shape.alternatePhone).optional(),
    email: clearable(contactInputSchema.shape.email).optional(),
  })
  .refine(nonEmptyPatch, "Nothing to save.");

/** Body of PATCH /people/{id}/details. */
export function personDetailsPatchBodySchema(today: string) {
  const fields = detailsInputSchema(today).shape;
  return z
    .strictObject({
      dateOfBirth: clearable(fields.dateOfBirth).optional(),
      birthPlace: clearable(fields.birthPlace).optional(),
      nationality: clearable(fields.nationality).optional(),
    })
    .refine(nonEmptyPatch, "Nothing to save.");
}

export function identityFormValues(person: Person): IdentityInput {
  return {
    fullName: person.fullName,
    givenName: person.givenName ?? "",
    middleNames: person.middleNames ?? "",
    familyName: person.familyName ?? "",
    gender: person.gender ?? "",
  };
}

export function contactFormValues(person: Person): ContactInput {
  return {
    phone: person.phone ?? "",
    alternatePhone: person.alternatePhone ?? "",
    email: person.email ?? "",
  };
}

export function detailsFormValues(details: PersonDetails): DetailsInput {
  return {
    dateOfBirth: details.dateOfBirth ?? "",
    birthPlace: details.birthPlace ?? "",
    nationality: details.nationality ?? "",
  };
}

/**
 * The fields of `next` whose trimmed value differs from `current`, with ""
 * as null. The API normalizes further (collapsing spaces in names) and
 * writes nothing when the result is unchanged.
 */
export function changedFields<K extends string>(
  current: Record<K, string | null>,
  next: Record<K, string>,
): Partial<Record<K, string | null>> {
  const patch: Partial<Record<K, string | null>> = {};
  for (const key of Object.keys(next) as K[]) {
    const trimmed = next[key].trim();
    const value = trimmed === "" ? null : trimmed;
    if (value !== (current[key] ?? null)) patch[key] = value;
  }
  return patch;
}

/** "Ama Serwaa Mensah" from its parts, or null when there are none. */
export function fullNameFromParts(parts: { givenName: string; middleNames: string; familyName: string }): string | null {
  const name = [parts.givenName, parts.middleNames, parts.familyName]
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(" ")
    .replace(/\s+/g, " ");
  return name.length > 0 ? name : null;
}

/** `YYYY-MM-DD` that names a real day. */
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Today's calendar day in UTC, the API's (and Ghana's) day. */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}
