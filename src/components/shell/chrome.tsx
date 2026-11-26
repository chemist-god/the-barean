import type { ReactNode } from "react";
import Link from "next/link";

import { signOut } from "@/app/o/[orgSlug]/(app)/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { navigationFor } from "@/lib/navigation";
import type { Caller } from "@/server/api-types";

export function AuthScreen({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </main>
  );
}

export function AppFrame({
  orgSlug,
  caller,
  children,
}: {
  orgSlug: string;
  caller: Caller;
  children: ReactNode;
}) {
  const items = navigationFor(caller, orgSlug);

  return (
    <div className="flex min-h-full flex-col">
      <header>
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="truncate text-sm font-medium">{caller.organization.name}</p>
            <p className="truncate text-xs text-muted-foreground">{caller.email}</p>
          </div>
          <nav className="flex flex-wrap items-center gap-1">
            {items.map((item) => (
              <Button key={item.href} variant="ghost" asChild>
                <Link href={item.href}>{item.label}</Link>
              </Button>
            ))}
          </nav>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
        <Separator />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
