"use client";

import dynamic from "next/dynamic";

import { Spinner } from "@/components/ui/spinner";

import type { MemberMapProps } from "./member-map";

/**
 * MapLibre needs the browser (WebGL, workers), so the map is never rendered on
 * the server, and its code (about 250 kB gzipped) loads only on this page.
 */
const MemberMap = dynamic(() => import("./member-map"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[calc(100dvh-13rem)] min-h-[420px] place-items-center rounded-xl border bg-muted" role="status">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Loading the map…
      </span>
    </div>
  ),
});

export function MemberMapLoader(props: MemberMapProps) {
  return <MemberMap {...props} />;
}
