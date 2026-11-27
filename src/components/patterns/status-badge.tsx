import {
  ArchiveIcon,
  BanIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleSlashIcon,
  ClockIcon,
  MailIcon,
} from "lucide-react";

import { Badge } from "@/components/reui/badge";

type Tone = "success" | "warning" | "info" | "neutral" | "destructive";

type StatusSpec = { label: string; tone: Tone; icon: React.ComponentType<{ className?: string }> };

/**
 * Status is always text plus icon, never color alone (DS-011). Labels are
 * display words for the pilot; the stored states stay PENDING/ACTIVE/INACTIVE.
 */
const SPECS: Record<string, Record<string, StatusSpec>> = {
  membership: {
    PENDING: { label: "Registration awaiting approval", tone: "warning", icon: ClockIcon },
    ACTIVE: { label: "Member", tone: "success", icon: CircleCheckIcon },
    INACTIVE: { label: "Membership ended", tone: "neutral", icon: CircleSlashIcon },
  },
  participation: {
    PENDING: { label: "Awaiting approval", tone: "warning", icon: ClockIcon },
    ACTIVE: { label: "Participating", tone: "success", icon: CircleCheckIcon },
    INACTIVE: { label: "Ended", tone: "neutral", icon: CircleSlashIcon },
  },
  assignment: {
    ACTIVE: { label: "Active", tone: "success", icon: CircleCheckIcon },
    INACTIVE: { label: "Revoked or ended", tone: "neutral", icon: CircleSlashIcon },
  },
  unit: {
    ACTIVE: { label: "Active", tone: "success", icon: CircleCheckIcon },
    ARCHIVED: { label: "Archived", tone: "neutral", icon: ArchiveIcon },
  },
  definition: {
    ACTIVE: { label: "Active", tone: "success", icon: CircleCheckIcon },
    ARCHIVED: { label: "Archived", tone: "neutral", icon: ArchiveIcon },
  },
  access: {
    INVITED: { label: "Invited", tone: "info", icon: MailIcon },
    ACTIVE: { label: "Active", tone: "success", icon: CircleCheckIcon },
    DISABLED: { label: "Disabled", tone: "destructive", icon: BanIcon },
  },
};

export type StatusKind = keyof typeof SPECS;

export function statusLabel(kind: StatusKind, status: string): string {
  return SPECS[kind]?.[status]?.label ?? status;
}

export function StatusBadge({
  kind,
  status,
  className,
}: {
  kind: StatusKind;
  status: string;
  className?: string;
}) {
  const spec = SPECS[kind]?.[status] ?? {
    label: status,
    tone: "neutral" as const,
    icon: CircleDashedIcon,
  };
  const Icon = spec.icon;
  return (
    <Badge variant={spec.tone} className={className}>
      <Icon className="size-3.5" aria-hidden />
      {spec.label}
    </Badge>
  );
}
