"use client";

import { createColumnHelper } from "@tanstack/react-table";
import Link from "next/link";

import { DataTable, type DataTableFeatures } from "@/components/patterns/data-table";
import { StatusBadge } from "@/components/patterns/status-badge";

export type AccessRow = {
  id: string;
  email: string;
  status: "INVITED" | "ACTIVE" | "DISABLED";
  person: string;
  direct: number;
  derived: number;
  created: string;
};

const helper = createColumnHelper<DataTableFeatures, AccessRow>();

function grantsText(row: AccessRow) {
  return `${row.direct} direct · ${row.derived} from responsibilities`;
}

export function AccessList({ orgSlug, rows }: { orgSlug: string; rows: AccessRow[] }) {
  const columns = [
    helper.accessor("email", {
      header: "Account",
      cell: (info) => (
        <Link
          href={`/o/${orgSlug}/admin/access/${info.row.original.id}`}
          className="font-medium underline-offset-4 hover:text-primary hover:underline"
        >
          {info.getValue()}
        </Link>
      ),
    }),
    helper.accessor("status", {
      header: "Status",
      cell: (info) => <StatusBadge kind="access" status={info.getValue()} />,
    }),
    helper.accessor("person", { header: "Linked person" }),
    helper.display({
      id: "grants",
      header: "Grants",
      cell: (info) => <span className="text-sm text-muted-foreground">{grantsText(info.row.original)}</span>,
    }),
    helper.accessor("created", {
      header: "Added",
      cell: (info) => <span className="text-muted-foreground tabular-nums">{info.getValue()}</span>,
    }),
  ];
  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      caption="Accounts with access"
      tableFrom="xl"
      mobileRow={(row) => (
        <Link href={`/o/${orgSlug}/admin/access/${row.id}`} className="flex flex-col gap-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{row.email}</span>
            <StatusBadge kind="access" status={row.status} />
          </span>
          <span className="text-sm text-muted-foreground">
            {row.person} · {grantsText(row)}
          </span>
        </Link>
      )}
    />
  );
}
