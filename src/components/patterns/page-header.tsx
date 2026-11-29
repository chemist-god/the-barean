import { cn } from "@/lib/utils";

/**
 * Title, short context and actions for a page or region (DS-002). One
 * primary action per region; secondary actions outline/ghost.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
  level = 1,
  inlineActions = false,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
  level?: 1 | 2;
  /** Keep actions on the title row, with the description full width underneath. */
  inlineActions?: boolean;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  const heading = (
    <Heading
      className={cn(
        "font-heading font-semibold tracking-tight text-foreground break-words",
        level === 1 ? "text-[1.375rem] leading-7 sm:text-[1.75rem] sm:leading-9" : "text-base leading-6",
      )}
    >
      {title}
    </Heading>
  );
  const descriptionNode = description ? (
    <p className="max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>
  ) : null;
  const actionNode = actions ? (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">{actions}</div>
  ) : null;

  if (inlineActions) {
    return (
      <div className={cn("flex flex-col gap-1", className)}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {eyebrow ? <div className="text-sm text-muted-foreground">{eyebrow}</div> : null}
            {heading}
          </div>
          {actionNode}
        </div>
        {descriptionNode}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? <div className="text-sm text-muted-foreground">{eyebrow}</div> : null}
        {heading}
        {descriptionNode}
      </div>
      {actionNode}
    </div>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
  contentClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section className={cn("rounded-xl border bg-card text-card-foreground", className)}>
      {title ? (
        <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base leading-6 font-semibold">{title}</h2>
            {description ? <p className="text-[13px] leading-5 text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn("p-4", contentClassName)}>{children}</div>
    </section>
  );
}
