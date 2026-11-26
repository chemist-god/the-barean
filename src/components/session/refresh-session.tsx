"use client";

import { useEffect } from "react";

export function RefreshSession({ returnTo }: { returnTo: string }) {
  const href = `/api/session/refresh?returnTo=${encodeURIComponent(returnTo)}`;

  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return (
    <p className="text-sm text-muted-foreground">
      Refreshing your session…{" "}
      <a className="text-foreground underline underline-offset-4" href={href}>
        Continue
      </a>
    </p>
  );
}
