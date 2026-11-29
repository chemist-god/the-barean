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
 * API, never on a partial client list). Below `tableFrom` the table becomes an
 * accessible record list so the page never scrolls sideways.
 */
export function DataTable<T extends object>({
  data,
  columns,
  getRowId,
  caption,
  mobileRow,
  className,
  tableFrom = "md",
  framed = true,
  tableClassName,
}: {
  data: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- column value types vary per column
  columns: ColumnDef<DataTableFeatures, T, any>[];
  getRowId: (row: T) => string;
  caption: string;
  mobileRow: (row: T) => React.ReactNode;
  className?: string;
  /** Width from which the table shows; below it, the record list. */
  tableFrom?: "md" | "lg" | "xl";
  /** False when a parent draws the card, for example to attach a footer. */
  framed?: boolean;
  tableClassName?: string;
}) {
  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId: (row) => getRowId(row),
  });

  const from =
    tableFrom === "md" ? "md:block" : tableFrom === "lg" ? "lg:block" : "xl:block";
  const until =
    tableFrom === "md" ? "md:hidden" : tableFrom === "lg" ? "lg:hidden" : "xl:hidden";

  return (
    <div className={cn(framed && "rounded-xl border bg-card", className)}>
      <div className={cn("hidden", from)}>
        <Table className={tableClassName}>
          <caption className="sr-only">{caption}</caption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta as
                    | { className?: string; ariaSort?: "ascending" | "descending" | "none" }
                    | undefined;
                  return (
                    <TableHead
                      key={header.id}
                      scope="col"
                      aria-sort={meta?.ariaSort}
                      className={cn(
                        "h-11 bg-muted px-4 text-xs font-medium text-muted-foreground",
                        meta?.className,
                      )}
                    >
                      {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="hover:bg-accent/50">
                {row.getAllCells().map((cell) => {
                  const meta = cell.column.columnDef.meta as { className?: string } | undefined;
                  return (
                    <TableCell key={cell.id} className={cn("px-4 py-2.5", meta?.className)}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={caption} className={cn("divide-y", until)}>
        {data.map((row) => (
          <li key={getRowId(row)} className="px-3 py-2.5 sm:px-4">
            {mobileRow(row)}
          </li>
        ))}
      </ul>
    </div>
  );
}
