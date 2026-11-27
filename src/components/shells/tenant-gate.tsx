import "server-only";

import { Building2Icon, CloudOffIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StateBlock } from "@/components/patterns/states";
import { Button } from "@/components/ui/button";
import type { Caller } from "@/features/identity/schemas";
import { signOut } from "@/features/identity/actions";
import { resolveTenant, type TenantView } from "@/server/caller";

import { RefreshSession } from "./refresh-session";

export type ReadyTenant = { caller: Caller; orgSlug: string };

/**
 * The shared tenant guard (R5). Every workspace layout and page goes through
 * it, so no state ends in a blank page: signed out redirects to sign-in, a
 * session for another organization explains itself, an expired token renews,
 * an ended session asks to sign in again, an unreachable API says so.
 */
export async function pageTenant(
  params: Promise<{ orgSlug: string }>,
): Promise<{ ok: true; tenant: ReadyTenant } | { ok: false; gate: React.ReactNode }> {
  const { orgSlug } = await params;
  const view = await resolveTenant(orgSlug);
  if (view.kind === "ready") return { ok: true, tenant: { caller: view.caller, orgSlug } };
  return { ok: false, gate: <TenantGate view={view} orgSlug={orgSlug} /> };
}

function TenantGate({ view, orgSlug }: { view: Exclude<TenantView, { kind: "ready" }>; orgSlug: string }) {
  switch (view.kind) {
    case "anonymous": {
      const suffix =
        view.returnTo !== `/o/${orgSlug}` ? `?returnTo=${encodeURIComponent(view.returnTo)}` : "";
      redirect(`/o/${orgSlug}/login${suffix}`);
    }
    case "unconfigured":
      return (
        <GateFrame>
          <StateBlock icon={SettingsIcon} title="This application is not configured yet" role="alert">
            An operator needs to finish the server configuration.
          </StateBlock>
        </GateFrame>
      );
    case "unknown-slug":
      return (
        <GateFrame>
          <StateBlock
            icon={Building2Icon}
            title="We don't recognise this organization address"
            role="status"
            action={
              <Button asChild variant="outline">
                <Link href="/login">Choose an organization</Link>
              </Button>
            }
          >
            Check the address you were given.
          </StateBlock>
        </GateFrame>
      );
    case "mismatch":
      return (
        <GateFrame>
          <StateBlock
            icon={Building2Icon}
            title="You're signed in to a different organization"
            role="status"
            action={
              <>
                {view.continueSlug ? (
                  <Button asChild>
                    <a href={`/o/${view.continueSlug}`}>Continue to that organization</a>
                  </Button>
                ) : null}
                <form action={signOut}>
                  <input type="hidden" name="orgSlug" value={orgSlug} />
                  <Button type="submit" variant="outline">
                    Sign out and switch
                  </Button>
                </form>
              </>
            }
          >
            One session covers one organization. Sign out to use this one.
          </StateBlock>
        </GateFrame>
      );
    case "refresh":
      return <RefreshSession returnTo={view.returnTo} />;
    case "session-ended":
      return <RefreshSession returnTo={null} ended />;
    case "unavailable":
      return (
        <GateFrame>
          <StateBlock
            icon={CloudOffIcon}
            title="We can't reach the service right now"
            role="alert"
            action={
              <Button asChild variant="outline">
                <a href={`/o/${orgSlug}`}>Try again</a>
              </Button>
            }
          >
            Your session is safe. Try again in a moment.
          </StateBlock>
        </GateFrame>
      );
  }
}

function GateFrame({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">{children}</div>;
}
