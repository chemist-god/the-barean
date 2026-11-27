"use server";

import { redirect } from "next/navigation";

import { safeReturnPath } from "@/lib/return-to";
import { tryReadRuntimeConfig } from "@/server/config";
import { organizationIdForSlug } from "@/server/organizations";
import { BackendRequestError, backendFetch } from "@/server/backend";
import { revokeCurrentSession } from "@/server/session";
import { writeSessionCookie } from "@/server/session-cookie";

import { acceptInvitationInputSchema, signInInputSchema, tokenPairSchema } from "./schemas";

export type SignInState = { error: string | null; email: string };

/** One message for every credential failure: no account enumeration. */
const REJECTED = "Those details were not accepted.";

export async function signIn(_state: SignInState, formData: FormData): Promise<SignInState> {
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const rawEmail = String(formData.get("email") ?? "");
  const parsed = signInInputSchema.safeParse({
    email: rawEmail,
    password: String(formData.get("password") ?? ""),
  });
  const email = rawEmail.trim().slice(0, 320);
  if (!parsed.success) return { error: "Enter your email and password.", email };

  const config = tryReadRuntimeConfig();
  if (!config) return { error: "Sign-in is not available right now.", email };
  const organizationId = organizationIdForSlug(config.organizations, slug);
  if (!organizationId) return { error: REJECTED, email };

  try {
    const response = await backendFetch("/api/v1/auth/login", {
      method: "POST",
      body: { email: parsed.data.email, password: parsed.data.password, organizationId },
    });
    if (response.status === 429) {
      return { error: "Too many attempts. Wait a minute, then try again.", email };
    }
    if (response.status !== 200) return { error: REJECTED, email };
    const tokens = tokenPairSchema.safeParse(response.body);
    if (!tokens.success) return { error: "Sign-in is not available right now.", email };
    await writeSessionCookie({
      v: 1,
      refreshToken: tokens.data.refreshToken,
      accessToken: tokens.data.accessToken,
      accessExpiresAt: tokens.data.expiresAt,
      organizationId,
    });
  } catch (error) {
    if (error instanceof BackendRequestError) {
      return { error: "Sign-in is not available right now.", email };
    }
    throw error;
  }

  const requested = safeReturnPath(String(formData.get("returnTo") ?? ""));
  redirect(requested && requested.startsWith(`/o/${slug}/`) ? requested : `/o/${slug}`);
}

export async function signOut(formData: FormData): Promise<void> {
  const slug = String(formData.get("orgSlug") ?? "");
  await revokeCurrentSession();
  const config = tryReadRuntimeConfig();
  redirect(config?.organizations.has(slug) ? `/o/${slug}/login` : "/login");
}

export type AcceptState = {
  error: string | null;
  fieldErrors: Partial<Record<"password" | "confirm", string>>;
  accepted: boolean;
};

export async function acceptInvitation(
  _state: AcceptState,
  formData: FormData,
): Promise<AcceptState> {
  const parsed = acceptInvitationInputSchema.safeParse({
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: AcceptState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "password" || key === "confirm") && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    const tokenProblem = parsed.error.issues.some((issue) => issue.path[0] === "token");
    return {
      error: tokenProblem ? "This invitation link is not valid." : null,
      fieldErrors,
      accepted: false,
    };
  }
  if (!tryReadRuntimeConfig()) {
    return { error: "This is not available right now.", fieldErrors: {}, accepted: false };
  }

  try {
    const response = await backendFetch("/api/v1/auth/invitations/accept", {
      method: "POST",
      body: { token: parsed.data.token, password: parsed.data.password },
    });
    if (response.status === 204) return { error: null, fieldErrors: {}, accepted: true };
    if (response.status === 429) {
      return { error: "Too many attempts. Wait a minute, then try again.", fieldErrors: {}, accepted: false };
    }
    if (response.status === 422) {
      return {
        error: null,
        fieldErrors: { password: "The password was not accepted. Use at least 12 characters." },
        accepted: false,
      };
    }
    return {
      error: "This invitation could not be accepted. It may have expired or already been used.",
      fieldErrors: {},
      accepted: false,
    };
  } catch (error) {
    if (error instanceof BackendRequestError) {
      return { error: "This is not available right now.", fieldErrors: {}, accepted: false };
    }
    throw error;
  }
}
