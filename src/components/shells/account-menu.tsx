"use client";

import { Building2Icon, LogOutIcon, UserIcon } from "lucide-react";
import Link from "next/link";

import { signOut } from "@/features/identity/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";

import type { ShellContext } from "./shell-types";

export function AccountMenu({ context, className }: { context: ShellContext; className?: string }) {
  const initial = context.email.slice(0, 1).toUpperCase() || "?";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "size-11 rounded-full text-[var(--glass-foreground)] hover:bg-[var(--glass-hover)] hover:text-[var(--glass-foreground)] lg:size-8",
            className,
          )}
        >
          <Avatar className="size-7" aria-hidden>
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="sr-only">Account: {context.email}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-xs font-normal text-muted-foreground">Signed in as</span>
          <span className="truncate text-sm font-semibold">{context.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem disabled className="opacity-100">
            <Building2Icon aria-hidden />
            <span className="truncate">{context.organizationName}</span>
          </DropdownMenuItem>
          {context.personId && context.canReadPerson ? (
            <DropdownMenuItem asChild>
              <Link href={`/o/${context.orgSlug}/people/${context.personId}`}>
                <UserIcon aria-hidden />
                My person record
              </Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled className="opacity-100">
              <UserIcon aria-hidden />
              <span className="text-muted-foreground">
                {context.personId ? "Linked to a person record" : "No linked person record"}
              </span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <input type="hidden" name="orgSlug" value={context.orgSlug} />
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOutIcon aria-hidden />
              Sign out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
