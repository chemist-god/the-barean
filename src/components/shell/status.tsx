import Link from "next/link";

import { signOut } from "@/app/o/[orgSlug]/(app)/actions";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function Unconfigured() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-4 py-10">
      <h1 className="text-xl font-medium">This application is not configured.</h1>
      <p className="text-sm text-muted-foreground">
        The server is missing its runtime settings.
      </p>
    </main>
  );
}

export function UnknownAddress() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-4 py-10">
      <h1 className="text-xl font-medium">This address is not available.</h1>
      <p className="text-sm text-muted-foreground">Check the link you were given.</p>
    </main>
  );
}

export function SessionMismatch({ continueSlug }: { continueSlug: string | null }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-10">
      <Alert>
        <AlertTitle>This session is for a different organization.</AlertTitle>
        <AlertDescription>
          Sign in again for this address, or continue with the organization this
          session already belongs to.
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap items-center gap-2">
        {continueSlug ? (
          <Button asChild>
            <Link href={`/o/${continueSlug}`}>Continue</Link>
          </Button>
        ) : null}
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}

export function SessionUnavailable() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-10">
      <h1 className="text-xl font-medium">The session could not be loaded.</h1>
      <p className="text-sm text-muted-foreground">Try again shortly.</p>
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </form>
    </main>
  );
}
