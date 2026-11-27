import { ServerCogIcon } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";

import { StateBlock } from "@/components/patterns/states";
import { PlatformShell } from "@/components/shells/platform-shell";

export const metadata: Metadata = { title: "Platform administration" };

/** Reserved for the Phase 5 platform console. Shows no data. */
export default async function PlatformPage() {
  await connection();
  return (
    <PlatformShell label="Platform administration">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
        <StateBlock icon={ServerCogIcon} title="Platform administration is coming in Phase 5" role="status">
          Operators will sign in here with a separate platform identity to provision
          organizations, see service health and review platform audit. It never shows a
          tenant&apos;s people records.
        </StateBlock>
      </div>
    </PlatformShell>
  );
}
