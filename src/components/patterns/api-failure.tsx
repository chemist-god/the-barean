import type { ApiFailure } from "@/server/api/result";

import { RefreshSession } from "@/components/shells/refresh-session";

import {
  ErrorState,
  ForbiddenState,
  NotFoundState,
  UnavailableState,
} from "./states";

/**
 * One rendering for every API failure on a server-rendered screen.
 * 401 refreshes (or asks to sign in again), 403 never reveals existence.
 */
export function ApiFailureState({
  failure,
  notFoundTitle,
  returnTo,
}: {
  failure: ApiFailure;
  notFoundTitle?: string;
  returnTo?: string;
}) {
  switch (failure.kind) {
    case "unauthenticated":
      return <RefreshSession returnTo={returnTo ?? null} />;
    case "session-inactive":
      return <RefreshSession returnTo={returnTo ?? null} ended />;
    case "forbidden":
      return <ForbiddenState />;
    case "not-found":
      return <NotFoundState title={notFoundTitle} />;
    case "conflict":
    case "invalid":
      return (
        <ErrorState title="This could not be shown" correlationId={failure.problem?.correlationId}>
          {failure.problem?.detail ?? "The request was not accepted."}
        </ErrorState>
      );
    case "rate-limited":
      return <ErrorState title="Too many requests">Wait a moment, then try again.</ErrorState>;
    case "unavailable":
      return <UnavailableState correlationId={failure.problem?.correlationId} />;
  }
}
