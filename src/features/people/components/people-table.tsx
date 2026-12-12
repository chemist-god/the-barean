"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { DataTable, type DataTableFeatures } from "@/components/patterns/data-table";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateTime } from "@/lib/format";

import { formatPhoneDisplay, personAvatarTone, personInitials } from "../person-display";

export type PersonRow = {
  id: string;
  fullName: string;
  phone: string | null;
  added: string;
  addedAt: string;
};

const helper = createColumnHelper<DataTableFeatures, PersonRow>();

function PersonAvatar({ id, name, size }: { id: string; name: string; size: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium ${personAvatarTone(id)} ${
        size === "sm" ? "size-8 text-[11px]" : "size-10 text-xs"
      }`}
    >
      {personInitials(name)}
    </span>
  );
}

function PhoneValue({ phone, mobile }: { phone: string | null; mobile?: boolean }) {
  if (!phone) {
    return mobile ? (
      <span className="text-[13px] text-muted-foreground">No phone number</span>
    ) : (
      <span className="text-muted-foreground" aria-label="No phone number">
        —
      </span>
    );
  }
  return (
    <span className="tabular-nums">{formatPhoneDisplay(phone)}</span>
  );
}

function PersonActions({
  orgSlug,
  row,
  canOpenMembership,
}: {
  orgSlug: string;
  row: PersonRow;
  canOpenMembership: boolean;
}) {
  const profile = `/o/${orgSlug}/people/${row.id}`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 rounded-lg lg:size-8"
          aria-label={`Actions for ${row.fullName}`}
        >
          <MoreHorizontalIcon className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem asChild className="py-2">
          <Link href={profile}>View profile</Link>
        </DropdownMenuItem>
        {row.phone ? (
          <DropdownMenuItem
            className="py-2"
            onSelect={() => {
              const phone = row.phone;
              if (!phone) return;
              void navigator.clipboard.writeText(phone).then(
                () => toast.success("Phone number copied"),
                () => toast.error("Couldn't copy the phone number"),
              );
            }}
          >
            Copy phone number
          </DropdownMenuItem>
        ) : null}
        {canOpenMembership ? (
          <DropdownMenuItem asChild className="py-2">
            <Link href={`${profile}/membership`}>View membership</Link>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PeopleTable({
  orgSlug,
  rows,
  canOpenMembership,
}: {
  orgSlug: string;
  rows: PersonRow[];
  canOpenMembership: boolean;
}) {
  const columns = [
    helper.accessor("fullName", {
      header: "Person",
      meta: { ariaSort: "ascending" as const },
      cell: (info) => {
        const row = info.row.original;
        return (
          <Link
            href={`/o/${orgSlug}/people/${row.id}`}
            className="flex min-w-0 scroll-mt-20 items-center gap-2.5 rounded-md font-medium text-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PersonAvatar id={row.id} name={row.fullName} size="sm" />
            <span className="truncate" title={row.fullName}>
              {row.fullName}
            </span>
          </Link>
        );
      },
    }),
    helper.accessor("phone", {
      header: "Phone",
      meta: { className: "w-56" },
      cell: (info) => <PhoneValue phone={info.getValue()} />,
    }),
    helper.accessor("added", {
      header: "Date added",
      meta: { className: "w-40" },
      cell: (info) => (
        <time
          dateTime={info.row.original.addedAt}
          title={formatDateTime(info.row.original.addedAt)}
          className="text-muted-foreground tabular-nums"
        >
          {info.getValue()}
        </time>
      ),
    }),
    helper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      meta: { className: "w-14 text-right" },
      cell: (info) => (
        <div className="flex justify-end">
          <PersonActions orgSlug={orgSlug} row={info.row.original} canOpenMembership={canOpenMembership} />
        </div>
      ),
    }),
  ];

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      caption="People"
      framed={false}
      tableFrom="lg"
      tableClassName="table-fixed"
      mobileRow={(row) => (
        <div className="flex min-h-[4.5rem] items-center gap-3">
          <Link
            href={`/o/${orgSlug}/people/${row.id}`}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PersonAvatar id={row.id} name={row.fullName} size="md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium" title={row.fullName}>
                {row.fullName}
              </span>
              <PhoneValue phone={row.phone} mobile />
            </span>
          </Link>
          <PersonActions orgSlug={orgSlug} row={row} canOpenMembership={canOpenMembership} />
        </div>
      )}
    />
  );
}
