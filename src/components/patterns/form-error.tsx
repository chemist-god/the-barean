import { CircleAlertIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Inline, durable error with the API correlation id when there is one. */
export function FormError({
  message,
  correlationId,
  className,
}: {
  message: string;
  correlationId?: string | null;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-2 rounded-lg border border-destructive/30 bg-destructive-surface px-3 py-2 text-sm text-destructive",
        className,
      )}
    >
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="flex flex-col gap-0.5">
        <span>{message}</span>
        {correlationId ? (
          <span className="text-xs">
            Reference: <code className="font-mono select-all">{correlationId}</code>
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  icon,
  className,
}: {
  tone?: "info" | "warning" | "success" | "neutral";
  title?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
        tone === "info" && "border-info/25 bg-info-surface text-info",
        tone === "warning" && "border-warning/25 bg-warning-surface text-warning",
        tone === "success" && "border-success/25 bg-success-surface text-success",
        tone === "neutral" && "border-border bg-muted text-foreground",
        className,
      )}
    >
      {icon ? <span className="mt-0.5 shrink-0 [&_svg]:size-4">{icon}</span> : null}
      <div className="flex flex-col gap-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
