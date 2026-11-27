"use client";

import { PageBody } from "@/components/patterns/page-body";
import { ErrorState } from "@/components/patterns/states";
import { Button } from "@/components/ui/button";

/** Unexpected render failure. No stack traces; the digest is a safe reference. */
export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageBody>
      <ErrorState
        title="This page could not be shown"
        correlationId={error.digest ?? null}
        action={
          <Button variant="outline" onClick={() => reset()}>
            Try again
          </Button>
        }
      />
    </PageBody>
  );
}
