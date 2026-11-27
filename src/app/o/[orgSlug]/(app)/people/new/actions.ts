"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";

import { holdsOrganizationWide } from "@/lib/navigation";
import { parseCreatePerson } from "@/lib/people";
import { resolveTenant } from "@/server/caller";
import { registerPerson } from "@/server/people";

export type CreatePersonState = { error: string | null };

const rejected = "Those details were not accepted.";
const keyPattern = /^[\x21-\x7e]{1,255}$/;

export async function createPerson(
  orgSlug: string,
  _state: CreatePersonState,
  formData: FormData,
): Promise<CreatePersonState> {
  const view = await resolveTenant(orgSlug);
  if (view.kind === "anonymous") redirect(`/o/${orgSlug}/login`);
  if (view.kind === "refresh") {
    redirect(
      `/api/session/refresh?returnTo=${encodeURIComponent(`/o/${orgSlug}/people/new`)}`,
    );
  }
  if (view.kind !== "ready") return { error: rejected };
  if (!holdsOrganizationWide(view.caller, "person.create")) {
    return { error: "You don't have access." };
  }

  const parsed = parseCreatePerson({
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!parsed.ok) return { error: parsed.message };

  const supplied = String(formData.get("idempotencyKey") ?? "");
  const idempotencyKey = keyPattern.test(supplied) ? supplied : randomUUID();
  const result = await registerPerson(parsed.body, idempotencyKey);
  if (result.kind === "unauthorized") {
    redirect(
      `/api/session/refresh?returnTo=${encodeURIComponent(`/o/${orgSlug}/people/new`)}`,
    );
  }
  if (result.kind === "forbidden") return { error: "You don't have access." };
  if (result.kind === "invalid") return { error: rejected };
  if (result.kind !== "ok") return { error: "The directory is unavailable." };

  redirect(`/o/${orgSlug}/people/${result.value.id}`);
}
