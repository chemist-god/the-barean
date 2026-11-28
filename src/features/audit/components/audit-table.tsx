"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ChevronDownIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleXIcon,
  CopyIcon,
  ScrollTextIcon,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";

import { Badge } from "@/components/reui/badge";
import { FormError } from "@/components/patterns/form-error";
import { EmptyState } from "@/components/patterns/states";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format";
import { tenantKey } from "@/lib/tenant-key";

import {
  actorLabel,
  auditApiPath,
  auditPageSchema,
  resourceHref,
  type AuditEntry,
  type AuditFilters,
  type AuditPage,
} from "../schemas";

const OUTCOME = {
  SUCCEEDED: { label: "Succeeded", variant: "success", icon: CircleCheckIcon },
  DENIED: { label: "Denied", variant: "warning", icon: CircleAlertIcon },
  FAILED: { label: "Failed", variant: "destructive", icon: CircleXIcon },
} as const;

/** Lets a long email wrap after "@" instead of mid-word. */
function breakableEmail(label: string): React.ReactNode {
  const at = label.indexOf("@");
  if (at < 0) return label;
  return (
    <>
      {label.slice(0, at + 1)}
      <wbr />
      {label.slice(at + 1)}
    </>
  );
}

function relative(iso: string, now: number): string {
  const minutes = Math.round((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/**
 * Audit entries, newest first. The first page comes from the server; "Load
 * more" follows the cursor through the BFF, cached per organization + session
 * + filters. Metadata holds identifiers and states only.
 */
export function AuditTable({
  scope,
  filters,
  initial,
  descriptions,
  grants,
  renderedAt,
}: {
  scope: { orgSlug: string; organizationId: string; sessionId: string };
  filters: AuditFilters;
  initial: AuditPage;
  descriptions: Record<string, string>;
  grants: string[];
  renderedAt: number;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const can = (action: string) => grants.includes(action);
  const query = useInfiniteQuery({
    queryKey: tenantKey(scope.organizationId, scope.sessionId, "audit", auditApiPath(filters)),
    initialPageParam: null as string | null,
    initialData: { pages: [initial], pageParams: [null] },
    getNextPageParam: (last: AuditPage) => last.nextCursor,
    staleTime: 0,
    queryFn: async ({ pageParam, signal }) => {
      const path = auditApiPath(filters, pageParam ?? undefined).replace("/api/v1/audit", `/api/o/${scope.orgSlug}/audit`);
      const response = await fetch(path, { signal, credentials: "same-origin", cache: "no-store" });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const info = (body ?? {}) as { code?: string; correlationId?: string };
        throw Object.assign(new Error(info.code ?? "unavailable"), { correlationId: info.correlationId ?? null });
      }
      return auditPageSchema.parse(body);
    },
  });
  const entries = query.data.pages.flatMap((page) => page.items);

  if (entries.length === 0) {
    return (
      <EmptyState icon={ScrollTextIcon} title="No audit entries match">
        Try a longer period or fewer filters.
      </EmptyState>
    );
  }

  const describe = (entry: AuditEntry) => descriptions[entry.action] ?? entry.action;
  const outcome = (entry: AuditEntry) => {
    const spec = OUTCOME[entry.outcome];
    const Icon = spec.icon;
    return (
      <Badge variant={spec.variant}>
        <Icon className="size-3.5" aria-hidden />
        {spec.label}
      </Badge>
    );
  };
  const resource = (entry: AuditEntry) => {
    const href = resourceHref(scope.orgSlug, entry, can);
    const text = `${entry.resourceType.replace(/_/g, " ")}${entry.resourceId ? ` ${entry.resourceId.slice(0, 8)}` : ""}`;
    return href ? (
      <Link href={href} className="text-primary hover:underline">
        {text}
      </Link>
    ) : (
      <span>{text}</span>
    );
  };
  const details = (entry: AuditEntry) => (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[max-content_1fr]">
        <dt className="text-muted-foreground">Action id</dt>
        <dd><code className="font-mono">{entry.action}</code></dd>
        <dt className="text-muted-foreground">Resource id</dt>
        <dd><code className="font-mono break-all">{entry.resourceId ?? "—"}</code></dd>
        <dt className="text-muted-foreground">Actor id</dt>
        <dd><code className="font-mono break-all">{entry.actor.userId ?? "—"}</code></dd>
        <dt className="text-muted-foreground">Correlation id</dt>
        <dd className="flex items-center gap-2">
          <code className="font-mono break-all">{entry.correlationId ?? "—"}</code>
          {entry.correlationId ? (
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label="Copy correlation id"
              onClick={() => navigator.clipboard.writeText(entry.correlationId ?? "").catch(() => undefined)}
            >
              <CopyIcon aria-hidden />
            </Button>
          ) : null}
        </dd>
      </dl>
      {Object.keys(entry.metadata).length > 0 ? (
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">Details recorded</p>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[max-content_1fr]">
            {Object.entries(entry.metadata).map(([key, value]) => (
              <Fragment key={key}>
                <dt className="text-muted-foreground">{key}</dt>
                <dd><code className="font-mono break-all">{value === null ? "null" : String(value)}</code></dd>
              </Fragment>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border bg-card">
        <table className="hidden w-full text-sm xl:table">
          <caption className="sr-only">Audit entries, newest first</caption>
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-semibold">When (Accra)</th>
              <th scope="col" className="px-4 py-3 font-semibold">Actor</th>
              <th scope="col" className="px-4 py-3 font-semibold">Action</th>
              <th scope="col" className="px-4 py-3 font-semibold">Outcome</th>
              <th scope="col" className="px-4 py-3 font-semibold">Resource</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <Fragment key={entry.id}>
                <tr className="border-b align-top last:border-b-0">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="block">{relative(entry.createdAt, renderedAt)}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{formatDateTime(entry.createdAt)}</span>
                  </td>
                  <td className="px-4 py-3 break-words">{breakableEmail(actorLabel(entry.actor))}</td>
                  <td className="px-4 py-3">{describe(entry)}</td>
                  <td className="px-4 py-3">{outcome(entry)}</td>
                  <td className="px-4 py-3">{resource(entry)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-expanded={open === entry.id}
                      aria-controls={`audit-${entry.id}`}
                      onClick={() => setOpen(open === entry.id ? null : entry.id)}
                    >
                      Details
                      <ChevronDownIcon className={open === entry.id ? "rotate-180" : ""} aria-hidden />
                    </Button>
                  </td>
                </tr>
                {open === entry.id ? (
                  <tr id={`audit-${entry.id}`} className="border-b bg-muted/40">
                    <td colSpan={6} className="px-4 py-3">{details(entry)}</td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
          </tbody>
        </table>
        <ul className="divide-y xl:hidden" aria-label="Audit entries, newest first">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-1.5 px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">{describe(entry)}</span>
                {outcome(entry)}
              </div>
              <span className="flex flex-col text-sm text-muted-foreground">
                <span className="break-words">{breakableEmail(actorLabel(entry.actor))}</span>
                <span>
                  {relative(entry.createdAt, renderedAt)} · <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                </span>
              </span>
              <span className="text-sm">{resource(entry)}</span>
              <details>
                <summary className="cursor-pointer text-sm text-primary">Details</summary>
                <div className="mt-2">{details(entry)}</div>
              </details>
            </li>
          ))}
        </ul>
      </div>
      {query.error ? (
        <FormError
          message={query.error.message === "INVALID_CURSOR" ? "These results expired. Reload the page." : "More entries could not be loaded."}
          correlationId={(query.error as Error & { correlationId?: string | null }).correlationId ?? null}
        />
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing {entries.length} {entries.length === 1 ? "entry" : "entries"}
        </p>
        {query.hasNextPage ? (
          <Button variant="outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
            {query.isFetchingNextPage ? <Spinner /> : null}
            Load more
          </Button>
        ) : null}
      </div>
    </div>
  );
}
