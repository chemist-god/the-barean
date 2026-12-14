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
  /** Compact labels for dense tables (the directory). */
  membershipShort: {
    PENDING: { label: "Awaiting approval", tone: "warning", icon: ClockIcon },
    ACTIVE: { label: "Member", tone: "success", icon: CircleCheckIcon },
    INACTIVE: { label: "Ended", tone: "neutral", icon: CircleSlashIcon },
  },
  transfer: {
    REQUESTED: { label: "Awaiting decision", tone: "warning", icon: ClockIcon },
    COMPLETED: { label: "Completed", tone: "success", icon: CircleCheckIcon },
    REJECTED: { label: "Rejected", tone: "destructive", icon: BanIcon },
    CANCELLED: { label: "Cancelled", tone: "neutral", icon: CircleSlashIcon },
  },
  achievement: {
    ACTIVE: { label: "Recorded", tone: "success", icon: CircleCheckIcon },
    REVOKED: { label: "Revoked", tone: "neutral", icon: CircleSlashIcon },
  },
  catalogue: {
    ACTIVE: { label: "Active", tone: "success", icon: CircleCheckIcon },
    ARCHIVED: { label: "Archived", tone: "neutral", icon: ArchiveIcon },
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
  messageRun: {
    AWAITING_APPROVAL: { label: "Awaiting approval", tone: "warning", icon: ClockIcon },
    QUEUED: { label: "Scheduled or sending", tone: "info", icon: ClockIcon },
    COMPLETED: { label: "Finished", tone: "success", icon: CircleCheckIcon },
    FAILED: { label: "Failed", tone: "destructive", icon: CircleSlashIcon },
    CANCELLED: { label: "Stopped", tone: "neutral", icon: CircleSlashIcon },
  },
  message: {
    PLANNED: { label: "Planned", tone: "info", icon: ClockIcon },
    LEFT_OUT: { label: "Will not get it", tone: "neutral", icon: CircleSlashIcon },
    HELD: { label: "Awaiting approval", tone: "warning", icon: ClockIcon },
    QUEUED: { label: "Waiting to send", tone: "info", icon: ClockIcon },
    SENDING: { label: "Sending", tone: "info", icon: ClockIcon },
    SENT: { label: "Sent", tone: "info", icon: CircleCheckIcon },
    DELIVERED: { label: "Delivered", tone: "success", icon: CircleCheckIcon },
    FAILED: { label: "Failed", tone: "destructive", icon: BanIcon },
    UNCONFIRMED: { label: "Unconfirmed", tone: "warning", icon: CircleDashedIcon },
    CANCELLED: { label: "Stopped", tone: "neutral", icon: CircleSlashIcon },
    SKIPPED: { label: "Left out", tone: "neutral", icon: CircleSlashIcon },
  },
  senderId: {
    PENDING: { label: "Awaiting approval", tone: "warning", icon: ClockIcon },
    APPROVED: { label: "Approved", tone: "success", icon: CircleCheckIcon },
    REJECTED: { label: "Rejected", tone: "destructive", icon: BanIcon },
  },
  followUp: {
    OPEN: { label: "Open", tone: "info", icon: CircleDashedIcon },
    CLOSED: { label: "Closed", tone: "neutral", icon: CircleCheckIcon },
  },
  event: {
    SCHEDULED: { label: "Planned", tone: "info", icon: ClockIcon },
    CANCELLED: { label: "Cancelled", tone: "destructive", icon: BanIcon },
    DID_NOT_MEET: { label: "Did not meet", tone: "neutral", icon: CircleSlashIcon },
  },
  visitor: {
    NEW: { label: "First visit", tone: "neutral", icon: CircleDashedIcon },
    RETURNED: { label: "Came back", tone: "info", icon: CircleCheckIcon },
    JOINED: { label: "Member", tone: "success", icon: CircleCheckIcon },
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
