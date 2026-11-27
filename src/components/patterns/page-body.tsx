import { cn } from "@/lib/utils";

/** Content padding 16/24/32px (DS-009); wide by default, narrow for forms. */
export function PageBody({
  children,
  width = "wide",
  className,
}: {
  children: React.ReactNode;
  width?: "wide" | "form";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
        width === "wide" ? "max-w-7xl" : "max-w-3xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
