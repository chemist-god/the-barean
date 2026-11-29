import { cn } from "@/lib/utils";

/** Content column. The shell supplies the rail inset and page padding. */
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
        "mx-auto flex w-full min-w-0 max-w-[1520px] flex-col gap-6",
        width === "form" && "*:w-full *:max-w-3xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
