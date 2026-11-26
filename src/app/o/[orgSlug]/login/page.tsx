import { Suspense } from "react";
import { connection } from "next/server";

import { SignInForm } from "@/components/auth/sign-in-form";
import { AuthScreen } from "@/components/shell/chrome";
import { UnknownAddress, Unconfigured } from "@/components/shell/status";
import { Skeleton } from "@/components/ui/skeleton";
import { resolvePublicSlug } from "@/server/caller";

export const instant = false;

export default function OrganizationLoginPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <Skeleton className="h-40 w-full" />
        </main>
      }
    >
      <OrganizationLogin params={params} />
    </Suspense>
  );
}

async function OrganizationLogin({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  await connection();
  const { orgSlug } = await params;
  const status = resolvePublicSlug(orgSlug);
  if (status === "unconfigured") return <Unconfigured />;
  if (status === "unknown") return <UnknownAddress />;
  return (
    <AuthScreen
      title="Sign in"
      description={`Organization ${orgSlug}. Enter the email and password you were given.`}
    >
      <SignInForm slug={orgSlug} />
    </AuthScreen>
  );
}
