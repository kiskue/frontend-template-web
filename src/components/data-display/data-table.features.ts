import {
  columnVisibilityFeature,
  metaHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  type ReactTable,
  type RowData,
} from '@tanstack/react-table';

interface DataTableColumnMeta {
  /** The name of the column in the menu that shows and hides columns. */
  label?: string;
  /** Added to every cell of the column, for example "hidden md:table-cell" for minor columns. */
  className?: string;
}

/** Pass this to `useTable`. It registers only what the DataTable components use. */
export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  columnMeta: metaHelper<DataTableColumnMeta>(),
});

export type DataTableFeatures = typeof dataTableFeatures;

export type DataTableInstance<TData extends RowData> = ReactTable<DataTableFeatures, TData>;
