import { Suspense } from "react";
import { connection } from "next/server";

import { AcceptInvitationForm } from "@/components/auth/accept-invitation-form";
import { AuthScreen } from "@/components/shell/chrome";
import { Unconfigured } from "@/components/shell/status";
import { Skeleton } from "@/components/ui/skeleton";
import { tryReadRuntimeConfig } from "@/server/config";

export const instant = false;

export default function AcceptInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
          <Skeleton className="h-40 w-full" />
        </main>
      }
    >
      <AcceptScreen searchParams={searchParams} />
    </Suspense>
  );
}

async function AcceptScreen({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  await connection();
  if (!tryReadRuntimeConfig()) return <Unconfigured />;
  const token = first(await searchParams.then((params) => params.token));
  if (!token) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-4 py-10">
        <h1 className="text-xl font-medium">This invitation link is incomplete.</h1>
        <p className="text-sm text-muted-foreground">Use the link you were given.</p>
      </main>
    );
  }
  return (
    <AuthScreen
      title="Accept invitation"
      description="This accepts access for one organization. It does not sign you in."
    >
      <AcceptInvitationForm token={token} />
    </AuthScreen>
  );
}

function first(value: string | string[] | undefined): string | null {
  const token = Array.isArray(value) ? value[0] : value;
  if (!token || token.length < 16 || token.length > 200) return null;
  return token;
}
