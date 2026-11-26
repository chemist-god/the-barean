import { Suspense } from "react";

import { resolveTenant } from "@/server/caller";

export const instant = false;

export default function AccessPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  return (
    <Suspense>
      <Later params={params} />
    </Suspense>
  );
}

async function Later({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const view = await resolveTenant(orgSlug);
  if (view.kind !== "ready") return null;
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-xl font-medium">Access</h1>
      <p className="text-sm text-muted-foreground">Not in this increment.</p>
    </div>
  );
}
