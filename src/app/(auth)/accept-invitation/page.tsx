import { LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { StateBlock } from "@/components/patterns/states";
import { PlatformShell } from "@/components/shells/platform-shell";
import { Button } from "@/components/ui/button";
import { brandForSlug } from "@/config/tenants";
import { AcceptInvitationForm } from "@/features/identity/components/accept-invitation-form";
import { tryReadRuntimeConfig } from "@/server/config";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; org?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const token = first(params.token);
  const org = first(params.org);
  const config = tryReadRuntimeConfig();
  // The org hint only picks where to sign in afterwards; the token decides acceptance.
  const slug = org && config?.organizations.has(org) ? org : null;
  const brand = slug ? brandForSlug(slug) : null;
  const loginHref = slug ? `/o/${slug}/login` : "/login";

  return (
    <PlatformShell label="Invitation">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10">
        {!token || token.length < 16 || token.length > 200 ? (
          <StateBlock
            icon={LinkIcon}
            title="This invitation link is incomplete"
            role="status"
            action={
              <Button asChild variant="outline">
                <Link href="/login">Go to sign in</Link>
              </Button>
            }
          >
            Open the full link you were sent, or ask the person who invited you for a new one.
          </StateBlock>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-heading text-2xl font-semibold tracking-tight">
                Accept your invitation
              </h1>
              <p className="text-sm text-muted-foreground">
                {brand
                  ? `This gives your account access to ${brand.displayName}.`
                  : "This gives your account access to one organization."}{" "}
                Set a password, then sign in.
              </p>
            </div>
            <div className="rounded-xl border bg-card p-5 shadow-subtle sm:p-6">
              <AcceptInvitationForm token={token} loginHref={loginHref} />
            </div>
          </>
        )}
      </div>
    </PlatformShell>
  );
}

function first(value: string | string[] | undefined): string | null {
  const item = Array.isArray(value) ? value[0] : value;
  return item && item.length > 0 ? item : null;
}
