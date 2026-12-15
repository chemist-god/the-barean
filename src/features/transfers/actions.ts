"use server";

import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import {
  idempotencyKeyFrom,
  inputFailure,
  isUuid,
  notFoundFailure,
  tenantWrite,
} from "@/server/action-support";

import {
  transferRequestInputSchema,
  transferSchema,
  transferTypeInputSchema,
  transferTypeSchema,
  type Transfer,
  type TransferRequestInput,
  type TransferType,
  type TransferTypeInput,
} from "./schemas";

export async function defineTransferTypeAction(
  orgSlug: string,
  input: TransferTypeInput,
  key: string,
): Promise<ActionResult<TransferType>> {
  const parsed = transferTypeInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/transfer-types", {
    method: "POST",
    body: { ...parsed.data, description: parsed.data.description || null },
    schema: transferTypeSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

export async function changeTransferTypeAction(
  orgSlug: string,
  typeId: string,
  input: TransferTypeInput,
): Promise<ActionResult<TransferType>> {
  if (!isUuid(typeId)) return notFoundFailure;
  const parsed = transferTypeInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/transfer-types/${typeId}`, {
    method: "PATCH",
    body: { ...parsed.data, description: parsed.data.description || null },
    schema: transferTypeSchema,
    expect: [200],
  });
}

export async function archiveTransferTypeAction(orgSlug: string, typeId: string): Promise<ActionResult<TransferType>> {
  if (!isUuid(typeId)) return notFoundFailure;
  return tenantWrite(orgSlug, `/api/v1/transfer-types/${typeId}/archive`, {
    method: "POST",
    schema: transferTypeSchema,
    expect: [200],
  });
}

export async function requestTransferAction(
  orgSlug: string,
  input: TransferRequestInput,
  key: string,
): Promise<ActionResult<Transfer>> {
  const parsed = transferRequestInputSchema.safeParse(input);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, "/api/v1/transfers", {
    method: "POST",
    body: { ...parsed.data, note: parsed.data.note || null },
    schema: transferSchema,
    expect: [201],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}

const decisionNote = z.string().trim().max(500, "At most 500 characters");

export async function decideTransferAction(
  orgSlug: string,
  transferId: string,
  decision: "approve" | "reject" | "cancel",
  note: string,
  key: string,
): Promise<ActionResult<Transfer>> {
  if (!isUuid(transferId) || !["approve", "reject", "cancel"].includes(decision)) return notFoundFailure;
  const parsed = decisionNote.safeParse(note);
  if (!parsed.success) return inputFailure(parsed.error);
  return tenantWrite(orgSlug, `/api/v1/transfers/${transferId}/${decision}`, {
    method: "POST",
    body: { note: parsed.data || null },
    schema: transferSchema,
    expect: [200],
    idempotencyKey: idempotencyKeyFrom(key),
  });
}
