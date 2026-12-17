import { createColumnHelper, type RowData } from '@tanstack/react-table';

import { Checkbox } from '@/components/ui/checkbox';

import type { DataTableFeatures } from './data-table.features';

interface SelectionColumnOptions<TData> {
  /** Names the row for screen readers, for example the name of a person. */
  getRowLabel: (row: TData) => string;
}

/** A column of checkboxes. Limit it with the table option `enableRowSelection`. */
export function createSelectionColumn<TData extends RowData>({
  getRowLabel,
}: SelectionColumnOptions<TData>) {
  return createColumnHelper<DataTableFeatures, TData>().display({
    id: 'selection',
    enableHiding: false,
    meta: { className: 'w-10' },
    header: ({ table }) => {
      const isAllSelected = table.getIsAllPageRowsSelected();
      const canSelectAny = table.getRowModel().rows.some((row) => row.getCanSelect());

      return (
        <Checkbox
          aria-label="Select all rows on this page"
          disabled={!canSelectAny}
          checked={isAllSelected || (table.getIsSomePageRowsSelected() && 'indeterminate')}
          onCheckedChange={(isChecked) => table.toggleAllPageRowsSelected(isChecked === true)}
        />
      );
    },
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${getRowLabel(row.original)}`}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(isChecked) => row.toggleSelected(isChecked === true)}
      />
    ),
  });
}
