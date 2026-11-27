import { Building2Icon, SettingsIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { StateBlock } from "@/components/patterns/states";
import { AuthShell } from "@/components/shells/auth-shell";
import { PlatformShell } from "@/components/shells/platform-shell";
import { Button } from "@/components/ui/button";
import { brandForSlug, fallbackBrand } from "@/config/tenants";
import { SignInForm } from "@/features/identity/components/sign-in-form";
import { safeReturnPath } from "@/lib/return-to";
import { resolvePublicSlug } from "@/server/caller";

export const metadata: Metadata = { title: "Sign in" };

export default async function OrganizationLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  await connection();
  const { orgSlug } = await params;
  const status = resolvePublicSlug(orgSlug);

  if (status !== "known") {
    return (
      <PlatformShell>
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
          {status === "unconfigured" ? (
            <StateBlock icon={SettingsIcon} title="Sign-in is not configured yet" role="alert">
              An operator needs to finish the server configuration.
            </StateBlock>
          ) : (
            <StateBlock
              icon={Building2Icon}
              title="We don't recognise this organization address"
              role="status"
              action={
                <Button asChild variant="outline">
                  <Link href="/login">Choose an organization</Link>
                </Button>
              }
            >
              Check the address you were given.
            </StateBlock>
          )}
        </div>
      </PlatformShell>
    );
  }

  const brand = brandForSlug(orgSlug) ?? fallbackBrand(orgSlug);
  const raw = (await searchParams).returnTo;
  const requested = safeReturnPath(Array.isArray(raw) ? raw[0] : raw);
  const returnTo = requested && requested.startsWith(`/o/${orgSlug}/`) ? requested : null;

  return (
    <AuthShell
      brand={brand}
      title="Sign in"
      description={`Use the email and password for your ${brand.shortName} account.`}
      footer={
        <span>
          Not your organization?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Choose another
          </Link>
        </span>
      }
    >
      <SignInForm slug={orgSlug} returnTo={returnTo} />
    </AuthShell>
  );
}
