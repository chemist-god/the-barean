"use server";

import { redirect } from "next/navigation";

import { tokenPairSchema } from "@/server/api-types";
import { BackendRequestError, backendFetch } from "@/server/backend";
import { tryReadRuntimeConfig } from "@/server/config";
import { organizationIdForSlug } from "@/server/organizations";
import { clientForwardedFor } from "@/server/session";
import { writeSessionCookie } from "@/server/session-cookie";

export type SignInState = { error: string | null };

const rejected = "Those details were not accepted.";

export async function signIn(
  _state: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  if (!email || !password || !slug) {
    return { error: "Enter your email, password, and organization." };
  }
  if (Buffer.byteLength(password) > 256) return { error: rejected };

  const config = tryReadRuntimeConfig();
  if (!config) return { error: "This application is not configured." };
  const organizationId = organizationIdForSlug(config.organizations, slug);
  if (!organizationId) return { error: rejected };

  try {
    const response = await backendFetch("/api/v1/auth/login", {
      method: "POST",
      body: { email, password, organizationId },
      forwardedFor: await clientForwardedFor(),
    });
    if (response.status === 429) return { error: "Try again shortly." };
    if (response.status !== 200) return { error: rejected };
    const parsed = tokenPairSchema.safeParse(response.body);
    if (!parsed.success) return { error: rejected };
    await writeSessionCookie({
      v: 1,
      refreshToken: parsed.data.refreshToken,
      accessToken: parsed.data.accessToken,
      accessExpiresAt: parsed.data.expiresAt,
      organizationId,
    });
  } catch (error) {
    if (error instanceof BackendRequestError) return { error: rejected };
    throw error;
  }

  redirect(`/o/${slug}`);
}
