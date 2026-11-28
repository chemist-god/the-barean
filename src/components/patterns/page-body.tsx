import { cn } from "@/lib/utils";

/** Content padding 16/24/32px (DS-009); wide by default, reading width for forms (left aligned). */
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
        // Forms keep a reading width but align with every other page's header.
        width === "wide" ? "max-w-7xl" : "max-w-7xl *:w-full *:max-w-3xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
