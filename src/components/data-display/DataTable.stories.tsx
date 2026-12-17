import {
  createColumnHelper,
  useTable,
  type ColumnVisibilityState,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { EllipsisIcon } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Button } from '@/components/ui/button';
import preview from '@storybook-config/preview';

import { dataTableFeatures, type DataTableFeatures } from './data-table.features';
import { DataTable, type DataTableDensity } from './DataTable';
import { DataTableColumnsMenu } from './DataTableColumnsMenu';
import { DataTablePagination } from './DataTablePagination';
import { createSelectionColumn } from './selection-column';
import { sortableHeader } from './sortable-header';

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
}

const PRODUCTS: Product[] = ['Lamp', 'Desk', 'Chair', 'Shelf', 'Stool', 'Bench', 'Rug'].map(
  (name, index) => ({
    id: name.toLowerCase(),
    name,
    category: index % 2 === 0 ? 'Living room' : 'Office',
    price: 40 + index * 35,
  }),
);
const PAGE_SIZES = [5, 10];

const priceFormatter = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' });

// Column definitions stay outside of the component. A new object would remount every cell.
const columnHelper = createColumnHelper<DataTableFeatures, Product>();
const columns = columnHelper.columns([
  createSelectionColumn<Product>({ getRowLabel: (product) => product.name }),
  columnHelper.accessor('name', { enableHiding: false, header: sortableHeader('Name') }),
  columnHelper.accessor('category', {
    meta: { label: 'Category', className: 'hidden sm:table-cell' },
    header: sortableHeader('Category'),
  }),
  columnHelper.accessor('price', {
    meta: { label: 'Price' },
    header: sortableHeader('Price'),
    cell: ({ getValue }) => priceFormatter.format(getValue()),
  }),
]);

interface ProductTableProps {
  products?: Product[];
  density?: DataTableDensity;
  isLoading?: boolean;
  isRefreshing?: boolean;
  hasError?: boolean;
}

/** Stands in for a feature: it owns the state and plays the part of a server that sorts. */
function ProductTable({
  products = PRODUCTS,
  density,
  isLoading,
  isRefreshing,
  hasError = false,
}: ProductTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 5 });
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const { pageIndex, pageSize } = pagination;

  const [sortedColumn] = sorting;
  const sortKey = sortedColumn?.id as keyof Product | undefined; // The ids are the property names.
  const sortedProducts = sortKey
    ? products.toSorted(
        (first, second) =>
          String(first[sortKey]).localeCompare(String(second[sortKey]), undefined, {
            numeric: true,
          }) * (sortedColumn?.desc ? -1 : 1),
      )
    : products;
  const visibleProducts = sortedProducts.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: visibleProducts,
    rowCount: products.length,
    getRowId: (product) => product.id,
    enableSortingRemoval: false,
    manualPagination: true,
    manualSorting: true,
    state: { columnVisibility, pagination, rowSelection, sorting },
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="self-end">
        <DataTableColumnsMenu table={table} />
      </div>
      <DataTable
        table={table}
        caption="Products"
        density={density}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        emptyState={
          <EmptyState title="No products yet" description="Add the first product to see it here." />
        }
        errorState={
          hasError && (
            <ErrorState
              title="The products could not be loaded"
              description="The server had a problem. Try again in a few minutes."
              onRetry={() => undefined}
            />
          )
        }
        renderRowActions={(product) => (
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${product.name}`}>
            <EllipsisIcon />
          </Button>
        )}
      />
      <DataTablePagination
        page={pageIndex + 1}
        pageSize={pageSize}
        pageSizeOptions={PAGE_SIZES}
        totalItems={isLoading || hasError ? undefined : products.length}
        onPageChange={(page) => setPagination({ pageIndex: page - 1, pageSize })}
        onPageSizeChange={(nextSize) => setPagination({ pageIndex: 0, pageSize: nextSize })}
      />
    </div>
  );
}

const meta = preview.meta({ component: ProductTable });

/** Sorting, selection, hidden columns and pages all work. */
export const Default = meta.story();

/** Row height is a setting of the person who uses the app. */
export const Compact = meta.story({ args: { density: 'compact' } });

export const Loading = meta.story({ args: { products: [], isLoading: true } });

/** The old rows stay while new ones are on their way. */
export const Refreshing = meta.story({ args: { isRefreshing: true } });

export const Empty = meta.story({ args: { products: [] } });

export const Failed = meta.story({ args: { products: [], hasError: true } });

/** Less important columns disappear, so nobody has to scroll sideways. */
export const Phone = meta.story({ globals: { viewport: { value: 'mobile1' } } });

export const Dark = meta.story({ globals: { theme: 'dark' } });
