import {
  BriefcaseBusinessIcon,
  HomeIcon,
  IdCardIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  NetworkIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import type { NavIcon, Workspace } from "@/lib/nav-model";

export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  home: HomeIcon,
  people: UsersIcon,
  membership: IdCardIcon,
  units: NetworkIcon,
  overview: LayoutDashboardIcon,
  access: KeyRoundIcon,
  roles: ShieldCheckIcon,
  audit: ScrollTextIcon,
};

export const WORKSPACE_ICONS: Record<Workspace["icon"], LucideIcon> = {
  operations: BriefcaseBusinessIcon,
  administration: ShieldCheckIcon,
};
