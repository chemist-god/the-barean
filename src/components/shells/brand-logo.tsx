import Image from "next/image";

import type { BrandLogo as Logo } from "@/config/tenants";
import { cn } from "@/lib/utils";

/**
 * Tenant or platform logo from the brand registry. Image logos keep their
 * aspect ratio; tenants without an approved logo get initials, never another
 * tenant's mark.
 */
export function BrandLogo({
  logo,
  name,
  height = 32,
  className,
  decorative = false,
  priority = false,
}: {
  logo: Logo;
  name: string;
  height?: number;
  className?: string;
  /** True when the name is printed next to the logo. */
  decorative?: boolean;
  priority?: boolean;
}) {
  if (logo.kind === "initials") {
    return (
      <span
        aria-hidden={decorative || undefined}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : name}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg bg-primary font-semibold text-primary-foreground",
          className,
        )}
        style={{ width: height, height, fontSize: Math.round(height * 0.4) }}
      >
        {logo.initials}
      </span>
    );
  }

  const width = Math.round((logo.light.width / logo.light.height) * height);
  const alt = decorative ? "" : logo.alt;
  return (
    <span className={cn("inline-flex shrink-0", className)} style={{ height }}>
      <Image
        src={logo.light.src}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        className={cn("h-full w-auto object-contain", logo.dark && "dark:hidden")}
      />
      {logo.dark ? (
        <Image
          src={logo.dark.src}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          className="hidden h-full w-auto object-contain dark:block"
        />
      ) : null}
    </span>
  );
}
