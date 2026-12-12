"use client";

import { ArchiveIcon, MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Quiet page options. Archived units stay in this menu instead of a second button. */
export function UnitsOptionsMenu({ showArchived, href }: { showArchived: boolean; href: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-8"
          aria-label={showArchived ? "Unit options, archived units are shown" : "Unit options"}
        >
          <MoreHorizontalIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuItem asChild className="min-h-9">
          <Link href={href}>
            <ArchiveIcon aria-hidden />
            {showArchived ? "Hide archived" : "Show archived"}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
