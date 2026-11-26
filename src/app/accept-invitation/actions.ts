"use server";

import { backendFetch, BackendRequestError } from "@/server/backend";
import { tryReadRuntimeConfig } from "@/server/config";
import { clientForwardedFor } from "@/server/session";

export type AcceptState = { error: string | null; accepted: boolean };

const rejected = "This invitation could not be accepted.";

export async function acceptInvitation(
  _state: AcceptState,
  formData: FormData,
): Promise<AcceptState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (token.length < 16 || token.length > 200 || password.length < 1 || password.length > 1024) {
    return { error: rejected, accepted: false };
  }
  if (!tryReadRuntimeConfig()) {
    return { error: "This application is not configured.", accepted: false };
  }

  try {
    const response = await backendFetch("/api/v1/auth/invitations/accept", {
      method: "POST",
      body: { token, password },
      forwardedFor: await clientForwardedFor(),
    });
    if (response.status === 429) {
      return { error: "Try again shortly.", accepted: false };
    }
    if (response.status === 422) {
      return {
        error: "The password was not accepted. A new password needs at least 12 characters.",
        accepted: false,
      };
    }
    if (response.status !== 204) return { error: rejected, accepted: false };
    return { error: null, accepted: true };
  } catch (error) {
    if (error instanceof BackendRequestError) return { error: rejected, accepted: false };
    throw error;
  }
}
