import "server-only";

import { z } from "zod";

import { peopleListPath } from "@/lib/people";
import { backendFetch, BackendRequestError } from "@/server/backend";
import { readSession } from "@/server/session-cookie";
import { clientForwardedFor } from "@/server/session";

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

export type PersonRecord = z.infer<typeof personSchema>;
export type PeoplePage = z.infer<typeof peoplePageSchema>;

export type PeopleFailure =
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "invalid"
  | "unavailable";

export type PeopleResult<T> =
  | { kind: "ok"; value: T }
  | { kind: PeopleFailure };

export async function listPeople(query: {
  search?: string;
  cursor?: string;
}): Promise<PeopleResult<PeoplePage>> {
  return readJson(peopleListPath(query), peoplePageSchema);
}

export async function getPerson(personId: string): Promise<PeopleResult<PersonRecord>> {
  if (!z.uuid().safeParse(personId).success) return { kind: "not-found" };
  return readJson(`/api/v1/people/${personId}`, personSchema);
}

export async function registerPerson(
  body: { fullName: string; phone?: string },
  idempotencyKey: string,
): Promise<PeopleResult<PersonRecord>> {
  const session = await readSession();
  if (!session) return { kind: "unauthorized" };
  try {
    const response = await backendFetch("/api/v1/people", {
      method: "POST",
      body,
      accessToken: session.accessToken,
      idempotencyKey,
      forwardedFor: await clientForwardedFor(),
    });
    return classify(response.status, response.body, personSchema, 201);
  } catch (error) {
    if (error instanceof BackendRequestError) return { kind: "unavailable" };
    throw error;
  }
}

async function readJson<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<PeopleResult<T>> {
  const session = await readSession();
  if (!session) return { kind: "unauthorized" };
  try {
    const response = await backendFetch(path, {
      method: "GET",
      accessToken: session.accessToken,
    });
    return classify(response.status, response.body, schema, 200);
  } catch (error) {
    if (error instanceof BackendRequestError) return { kind: "unavailable" };
    throw error;
  }
}

function classify<T>(
  status: number,
  body: unknown,
  schema: z.ZodType<T>,
  success: number,
): PeopleResult<T> {
  if (status === 401) return { kind: "unauthorized" };
  if (status === 403) return { kind: "forbidden" };
  if (status === 404) return { kind: "not-found" };
  if (status === 400 || status === 422) return { kind: "invalid" };
  if (status !== success) return { kind: "unavailable" };
  const parsed = schema.safeParse(body);
  return parsed.success ? { kind: "ok", value: parsed.data } : { kind: "unavailable" };
}
