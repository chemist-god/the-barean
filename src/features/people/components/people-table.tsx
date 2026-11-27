"use client";

import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { DataTable, type DataTableFeatures } from "@/components/patterns/data-table";

export type PersonRow = { id: string; fullName: string; phone: string | null; added: string };

const helper = createColumnHelper<DataTableFeatures, PersonRow>();

export function PeopleTable({ orgSlug, rows }: { orgSlug: string; rows: PersonRow[] }) {
  const columns = [
    helper.accessor("fullName", {
      header: "Name",
      cell: (info) => (
        <Link
          href={`/o/${orgSlug}/people/${info.row.original.id}`}
          className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    helper.accessor("phone", {
      header: "Phone",
      cell: (info) => info.getValue() ?? <span className="text-muted-foreground">Not recorded</span>,
    }),
    helper.accessor("added", {
      header: "Added",
      cell: (info) => <span className="text-muted-foreground tabular-nums">{info.getValue()}</span>,
    }),
  ];

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      caption="People"
      mobileRow={(row) => (
        <Link href={`/o/${orgSlug}/people/${row.id}`} className="flex flex-col gap-0.5 rounded-md">
          <span className="font-medium">{row.fullName}</span>
          <span className="text-sm text-muted-foreground">
            {row.phone ?? "No phone recorded"} · Added {row.added}
          </span>
        </Link>
      )}
    />
  );
}
