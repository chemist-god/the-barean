"use client";

import { tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** Core-only feature set; stable at module scope as TanStack Table v9 requires. */
export const dataTableFeatures = tableFeatures({});
export type DataTableFeatures = typeof dataTableFeatures;

/**
 * TanStack Table (v9) over server-scoped data (search and paging happen in the
 * API, never on a partial client list). At < 768px the table becomes an
 * accessible record list so the page never scrolls sideways.
 */
export function DataTable<T extends object>({
  data,
  columns,
  getRowId,
  caption,
  mobileRow,
  className,
}: {
  data: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- column value types vary per column
  columns: ColumnDef<DataTableFeatures, T, any>[];
  getRowId: (row: T) => string;
  caption: string;
  mobileRow: (row: T) => React.ReactNode;
  className?: string;
}) {
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId: (row) => getRowId(row),
  });

  return (
    <div className={cn("rounded-xl border bg-card", className)}>
      <div className="hidden md:block">
        <Table>
          <caption className="sr-only">{caption}</caption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    scope="col"
                    className="h-11 px-4 text-xs font-semibold text-muted-foreground"
                  >
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={caption} className="divide-y md:hidden">
        {data.map((row) => (
          <li key={getRowId(row)} className="px-4 py-3">
            {mobileRow(row)}
          </li>
        ))}
      </ul>
    </div>
  );
}
