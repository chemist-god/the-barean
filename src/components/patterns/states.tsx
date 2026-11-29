import {
  CircleAlertIcon,
  CloudOffIcon,
  HourglassIcon,
  LockIcon,
  SearchXIcon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Distinct states (DS-011): empty, no results, not available, forbidden,
 * not found, unavailable/error. Never a blank page, never a fake zero.
 */
export function StateBlock({
  icon: Icon,
  title,
  children,
  action,
  tone = "neutral",
  className,
  role,
  titleAs = "p",
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  tone?: "neutral" | "warning" | "destructive";
  className?: string;
  role?: "status" | "alert";
  titleAs?: "p" | "h2";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-10 text-center",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-full",
          tone === "neutral" && "bg-muted text-foreground",
          tone === "warning" && "bg-warning-surface text-warning",
          tone === "destructive" && "bg-destructive-surface text-destructive",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        {titleAs === "h2" ? (
          <h2 className="font-heading text-base font-semibold text-foreground">{title}</h2>
        ) : (
          <p className="font-heading text-base font-semibold text-foreground">{title}</p>
        )}
        {children ? <div className="text-sm text-muted-foreground">{children}</div> : null}
      </div>
      {action ? <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState(props: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
  titleAs?: "p" | "h2";
}) {
  return <StateBlock icon={props.icon ?? SearchXIcon} role="status" {...props} />;
}

/** Data the caller may not see, or that no endpoint provides yet. Never "0". */
export function NotAvailable({
  title = "Not available yet",
  children,
  className,
}: {
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <StateBlock icon={HourglassIcon} title={title} role="status" className={className}>
      {children}
    </StateBlock>
  );
}

/** 403 without saying whether the record exists. */
export function ForbiddenState({ className }: { className?: string }) {
  return (
    <StateBlock icon={LockIcon} title="You don't have access to this" role="status" className={className}>
      Ask an administrator in your organization if you need it.
    </StateBlock>
  );
}

export function NotFoundState({
  title = "We couldn't find that",
  children,
  action,
}: {
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <StateBlock icon={SearchXIcon} title={title} role="status" action={action}>
      {children ?? "It may have moved, or the link is incomplete."}
    </StateBlock>
  );
}

export function ErrorState({
  title = "Something went wrong",
  correlationId,
  children,
  action,
}: {
  title?: string;
  correlationId?: string | null;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <StateBlock icon={CircleAlertIcon} title={title} tone="destructive" role="alert" action={action}>
      {children ?? "Try again in a moment."}
      {correlationId ? <CorrelationId value={correlationId} /> : null}
    </StateBlock>
  );
}

export function UnavailableState({ correlationId }: { correlationId?: string | null }) {
  return (
    <StateBlock icon={CloudOffIcon} title="This information is unavailable right now" role="alert">
      The service did not answer. Try again in a moment.
      {correlationId ? <CorrelationId value={correlationId} /> : null}
    </StateBlock>
  );
}

export function CorrelationId({ value }: { value: string }) {
  return (
    <span className="mt-2 block text-xs text-muted-foreground">
      Reference: <code className="font-mono select-all">{value}</code>
    </span>
  );
}
