"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { toast } from "sonner";

import type { ActionFailure, ActionResult } from "@/lib/action-result";

/** A fresh Idempotency-Key per user intent; reuse it when retrying the same intent. */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

/**
 * Runs a Server Action and applies the shared failure policy:
 * session problems leave for sign-in, conflicts refresh and explain,
 * nothing is updated optimistically.
 */
export function useServerAction<A extends unknown[], T>(
  action: (...args: A) => Promise<ActionResult<T>>,
  options: { success?: string | ((data: T) => string | null); refreshOnSuccess?: boolean } = {},
) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<ActionFailure | null>(null);

  const run = useCallback(
    (...args: A) =>
      new Promise<ActionResult<T>>((resolve) => {
        setFailure(null);
        startTransition(async () => {
          let result: ActionResult<T>;
          try {
            result = await action(...args);
          } catch {
            result = {
              ok: false,
              kind: "unavailable",
              code: null,
              correlationId: null,
              message: "The service is unavailable. Try again in a moment.",
            };
          }
          if (result.ok) {
            const message =
              typeof options.success === "function" ? options.success(result.data) : options.success;
            if (message) toast.success(message);
            if (options.refreshOnSuccess !== false) router.refresh();
          } else {
            setFailure(result);
            handleFailure(result, router.refresh);
          }
          resolve(result);
        });
      }),
    [action, options, router],
  );

  return { run, pending, failure, clearFailure: () => setFailure(null) };
}

export function handleFailure(failure: ActionFailure, refresh: () => void) {
  if (failure.kind === "unauthenticated" || failure.kind === "session-inactive") {
    const match = /^\/o\/([a-z0-9-]+)/.exec(window.location.pathname);
    const login = match ? `/o/${match[1]}/login` : "/login";
    const returnTo = window.location.pathname + window.location.search;
    // Full navigation on purpose: it discards the in-memory query cache.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
    window.location.assign(`${login}?returnTo=${encodeURIComponent(returnTo)}`);
    return;
  }
  if (failure.kind === "conflict" || failure.kind === "not-found") refresh();
}

/** Wraps a one-off action call (e.g. inside ConfirmDialog) with the shared policy. */
export function useActionHandler() {
  const router = useRouter();
  return useCallback(
    async <T,>(call: () => Promise<ActionResult<T>>, success?: string | ((data: T) => string)) => {
      let result: ActionResult<T>;
      try {
        result = await call();
      } catch {
        result = {
          ok: false,
          kind: "unavailable",
          code: null,
          correlationId: null,
          message: "The service is unavailable. Try again in a moment.",
        };
      }
      if (result.ok) {
        const message = typeof success === "function" ? success(result.data) : success;
        if (message) toast.success(message);
        router.refresh();
      } else {
        handleFailure(result, router.refresh);
      }
      return result;
    },
    [router],
  );
}
