"use client";

import { LogInIcon, RefreshCwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * Renews the session through the same-origin POST route, then reloads the
 * page with a fresh token. A dead session (`ended`) goes to sign-in instead.
 * Full navigation on purpose: it also discards the client query cache.
 */
export function RefreshSession({
  returnTo,
  ended = false,
}: {
  returnTo: string | null;
  ended?: boolean;
}) {
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (ended || started.current) return;
    started.current = true;
    const target = returnTo ?? window.location.pathname + window.location.search;
    fetch("/api/session/refresh", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ returnTo: target }),
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("refresh"))))
      .then((body: { location?: unknown }) => {
        const location = typeof body.location === "string" && body.location.startsWith("/")
          ? body.location
          : "/login";
        window.location.replace(location);
      })
      .catch(() => setFailed(true));
  }, [ended, returnTo]);

  if (ended || failed) {
    return (
      <div role="alert" className="mx-auto flex max-w-sm flex-col items-center gap-3 py-16 text-center">
        <LogInIcon className="size-6 text-muted-foreground" aria-hidden />
        <p className="font-heading text-base font-semibold">
          {ended ? "Your session has ended" : "We couldn't renew your session"}
        </p>
        <p className="text-sm text-muted-foreground">Sign in again to continue.</p>
        <Button onClick={() => window.location.assign(signInPath())}>Sign in again</Button>
      </div>
    );
  }

  return (
    <div role="status" className="mx-auto flex max-w-sm flex-col items-center gap-3 py-16 text-center">
      <Spinner className="size-5" />
      <p className="text-sm text-muted-foreground">
        <RefreshCwIcon className="mr-1 inline size-3.5" aria-hidden />
        Renewing your session…
      </p>
    </div>
  );
}

function signInPath(): string {
  const match = /^\/o\/([a-z0-9-]+)/.exec(window.location.pathname);
  return match ? `/o/${match[1]}/login` : "/login";
}
