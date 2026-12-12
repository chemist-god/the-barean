"use client";

import { CircleAlertIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";

export function RegistrationNotice({ count, href }: { count: number; href: string }) {
  const key = `registration-review:${count}`;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // sessionStorage is outside React. Read the dismissal once after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- external dismissal flag
    setVisible(sessionStorage.getItem(key) !== "1");
  }, [key]);

  if (!visible) return null;

  const description =
    count === 1
      ? "1 registration is awaiting approval."
      : `${formatCount(count)} registrations are awaiting approval.`;

  return (
    <aside
      className="glass-nav-strong relative z-20 mb-4 w-full max-w-sm rounded-2xl p-3 xl:fixed xl:top-[4.25rem] xl:right-6 xl:z-30 xl:mb-0 xl:w-72"
      aria-label="Registration review"
    >
      <div className="flex items-start gap-2.5">
        <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--glass-foreground)]">Registration review</p>
          <p className="mt-0.5 text-[13px] leading-5 text-[var(--glass-muted)]">{description}</p>
          <Button asChild size="sm" className="mt-2.5 h-8">
            <Link href={href}>Review registrations</Link>
          </Button>
        </div>
        <button
          type="button"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--glass-muted)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)]"
          aria-label="Dismiss registration review"
          onClick={() => {
            sessionStorage.setItem(key, "1");
            setVisible(false);
          }}
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      </div>
    </aside>
  );
}
