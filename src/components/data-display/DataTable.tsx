import type { RowData } from '@tanstack/react-table';
import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils/cn';
import { handFocusOver } from '@/lib/utils/handFocusOver';

import type { DataTableInstance } from './data-table.features';

export type DataTableDensity = 'comfortable' | 'compact';

interface DataTableProps<TData extends RowData> {
  table: DataTableInstance<TData>;
  /** Tells screen readers what the table contains. */
  caption: string;
  density?: DataTableDensity;
  /** The first rows are on their way. Shows placeholders. */
  isLoading?: boolean;
  /** Other rows are on their way. The current ones stay readable below a progress line. */
  isRefreshing?: boolean;
  /** Replaces the rows when there are none. */
  emptyState: ReactNode;
  /** Replaces the rows when they could not be loaded. */
  errorState?: ReactNode;
  /**
   * Renders the menu or buttons at the end of a row. This is a prop and not a column, because column
   * definitions have to stay the same object: a new one would remount every cell and close its menu.
   */
  renderRowActions?: (row: TData) => ReactNode;
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

/**
 * Renders a TanStack Table instance. The feature that owns the data creates the instance with
 * `useTable`, so this component knows nothing about fetching, columns or row actions.
 */
export function DataTable<TData extends RowData>({
  table,
  caption,
  density = 'comfortable',
  isLoading = false,
  isRefreshing = false,
  emptyState,
  errorState,
  renderRowActions,
}: DataTableProps<TData>) {
  const rows = table.getRowModel().rows;
  const columns = table.getVisibleLeafColumns();
  const columnCount = columns.length + (renderRowActions ? 1 : 0);
  const cellClassName = density === 'compact' ? 'py-1.5' : 'py-3';

  function renderBody() {
    if (errorState) return <MessageRow columnCount={columnCount}>{errorState}</MessageRow>;
    if (isLoading) {
      return (
        <PlaceholderRows
          rowCount={table.state.pagination.pageSize}
          columns={columns.map((column) => ({
            id: column.id,
            className: column.columnDef.meta?.className,
          }))}
          cellClassName={cellClassName}
        />
      );
    }
    if (rows.length === 0) return <MessageRow columnCount={columnCount}>{emptyState}</MessageRow>;

    return rows.map((row) => (
      <TableRow
        key={row.id}
        // Someone can delete or change a row, and it leaves the list while its button has the focus.
        ref={handFocusOver}
        data-state={row.getIsSelected() ? 'selected' : undefined}
      >
        {row.getVisibleCells().map((cell) => (
          <TableCell
            key={cell.id}
            className={cn('px-2 sm:px-3', cellClassName, cell.column.columnDef.meta?.className)}
          >
            <table.FlexRender cell={cell} />
          </TableCell>
        ))}
        {renderRowActions && (
          <TableCell className={cn('px-1 text-right sm:px-3', cellClassName)}>
            {renderRowActions(row.original)}
          </TableCell>
        )}
      </TableRow>
    ));
  }

  return (
    <div className="relative overflow-hidden rounded-lg border bg-card">
      {isRefreshing && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary"
        />
      )}
      <Table aria-busy={isLoading || isRefreshing}>
        <caption className="sr-only">{caption}</caption>
        <TableHeader className="bg-muted/60">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => {
                const sortDirection = header.column.getIsSorted();

                return (
                  <TableHead
                    key={header.id}
                    scope="col"
                    aria-sort={sortDirection ? ARIA_SORT[sortDirection] : undefined}
                    className={cn(
                      'px-2 text-label text-muted-foreground sm:px-3',
                      header.column.columnDef.meta?.className,
                    )}
                  >
                    {!header.isPlaceholder && <table.FlexRender header={header} />}
                  </TableHead>
                );
              })}
              {renderRowActions && (
                <TableHead scope="col" className="w-12 px-1 sm:px-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              )}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>{renderBody()}</TableBody>
      </Table>
    </div>
  );
}

function MessageRow({ columnCount, children }: { columnCount: number; children: ReactNode }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columnCount} className="whitespace-normal">
        {children}
      </TableCell>
    </TableRow>
  );
}

interface PlaceholderRowsProps {
  rowCount: number;
  columns: readonly { id: string; className: string | undefined }[];
  cellClassName: string;
}

function PlaceholderRows({ rowCount, columns, cellClassName }: PlaceholderRowsProps) {
  return Array.from({ length: rowCount }, (_, rowIndex) => (
    <TableRow key={rowIndex} className="hover:bg-transparent">
      {columns.map(({ id, className }) => (
        <TableCell key={id} className={cn('px-2 sm:px-3', cellClassName, className)}>
          <Skeleton className="h-5 w-full max-w-40" />
        </TableCell>
      ))}
    </TableRow>
  ));
}
