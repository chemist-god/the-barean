"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { parseThemePreference, themeCookie, type ThemePreference } from "@/lib/theme";

function apply(preference: ThemePreference) {
  const root = document.documentElement;
  const dark =
    preference === "dark" ||
    (preference === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.setAttribute("data-mode", preference);
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  document.cookie = themeCookie(preference, window.location.protocol === "https:");
}

/**
 * Light / dark / system. Changes only the mode class; the tenant theme on
 * <html data-tenant> never changes here.
 */
export function ThemeToggle({
  className,
  variant = "ghost",
  labelled = false,
}: {
  className?: string;
  variant?: "ghost" | "outline";
  /** Full-width row for the mobile drawer. The header control stays icon-only. */
  labelled?: boolean;
}) {
  const [preference, setPreference] = useState<ThemePreference>("system");

  useEffect(() => {
    const current = parseThemePreference(document.documentElement.getAttribute("data-mode"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the server-rendered mode once on mount
    setPreference(current);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (document.documentElement.getAttribute("data-mode") === "system") apply("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const Icon = preference === "dark" ? MoonIcon : preference === "light" ? SunIcon : MonitorIcon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={labelled ? "default" : "icon-sm"}
          className={cn(labelled ? "h-11 w-full justify-start gap-2.5 px-2.5" : "size-9 rounded-lg", className)}
          aria-label={`Color mode: ${preference}`}
        >
          <Icon className="size-[18px]" aria-hidden />
          {labelled ? <span aria-hidden>Color mode</span> : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>Color mode</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value) => {
            const next = parseThemePreference(value);
            setPreference(next);
            apply(next);
          }}
        >
          <DropdownMenuRadioItem value="light">
            <SunIcon aria-hidden /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <MoonIcon aria-hidden /> Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <MonitorIcon aria-hidden /> System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
