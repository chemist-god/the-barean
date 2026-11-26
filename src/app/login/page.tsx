import { Suspense } from "react";
import { connection } from "next/server";

import { SignInForm } from "@/components/auth/sign-in-form";
import { AuthScreen } from "@/components/shell/chrome";
import { Unconfigured } from "@/components/shell/status";
import { Skeleton } from "@/components/ui/skeleton";
import { tryReadRuntimeConfig } from "@/server/config";

export const instant = false;

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthFallback />}>
      <LoginScreen />
    </Suspense>
  );
}

async function LoginScreen() {
  await connection();
  if (!tryReadRuntimeConfig()) return <Unconfigured />;
  return (
    <AuthScreen
      title="Sign in"
      description="Enter the email, password, and organization you were given."
    >
      <SignInForm />
    </AuthScreen>
  );
}

function AuthFallback() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 px-4 py-10">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-40 w-full" />
    </main>
  );
}
