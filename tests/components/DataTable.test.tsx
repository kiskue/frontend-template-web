import {
  createColumnHelper,
  functionalUpdate,
  useTable,
  type ColumnVisibilityState,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  dataTableFeatures,
  type DataTableFeatures,
} from '@/components/data-display/data-table.features';
import { DataTable } from '@/components/data-display/DataTable';
import { DataTableColumnsMenu } from '@/components/data-display/DataTableColumnsMenu';
import { DataTablePagination } from '@/components/data-display/DataTablePagination';
import { createSelectionColumn } from '@/components/data-display/selection-column';
import { sortableHeader } from '@/components/data-display/sortable-header';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { findAccessibilityProblems } from '@tests/support/accessibility';

interface Product {
  id: string;
  name: string;
  price: number;
}

const PRODUCTS: Product[] = [
  { id: 'lamp', name: 'Lamp', price: 40 },
  { id: 'desk', name: 'Desk', price: 300 },
];

const columnHelper = createColumnHelper<DataTableFeatures, Product>();
const columns = columnHelper.columns([
  createSelectionColumn<Product>({ getRowLabel: (product) => product.name }),
  columnHelper.accessor('name', { enableHiding: false, header: sortableHeader('Name') }),
  columnHelper.accessor('price', { meta: { label: 'Price' }, header: sortableHeader('Price') }),
]);

interface ProductTableProps {
  products?: Product[];
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  onSort?: (sorting: SortingState) => void;
}

function ProductTable({
  products = PRODUCTS,
  isLoading,
  hasError = false,
  onRetry,
  onSort,
}: ProductTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: products,
    rowCount: products.length,
    getRowId: (product) => product.id,
    enableRowSelection: (row) => row.original.id !== 'desk',
    enableSortingRemoval: false,
    manualPagination: true,
    manualSorting: true,
    state: {
      columnVisibility,
      pagination: { pageIndex: 0, pageSize: 3 },
      rowSelection,
      sorting,
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater) => {
      const nextSorting = functionalUpdate(updater, sorting);
      setSorting(nextSorting);
      onSort?.(nextSorting);
    },
  });

  return (
    <>
      <DataTableColumnsMenu table={table} />
      <DataTable
        table={table}
        caption="Products"
        isLoading={isLoading}
        emptyState={<EmptyState title="No products yet" />}
        errorState={hasError && <ErrorState title="Could not load products" onRetry={onRetry} />}
        renderRowActions={(product) => <button type="button">Edit {product.name}</button>}
      />
    </>
  );
}

describe('DataTable', () => {
  it('shows a row for every item, with its actions', async () => {
    const { container } = render(<ProductTable />);

    const table = screen.getByRole('table', { name: 'Products' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByRole('button', { name: 'Edit Lamp' })).toBeInTheDocument();
    expect(await findAccessibilityProblems(container)).toEqual([]);
  });

  it('says that it is busy while the first rows are loading', () => {
    render(<ProductTable products={[]} isLoading />);

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByRole('row')).toHaveLength(4);
    expect(screen.queryByText('No products yet')).not.toBeInTheDocument();
  });

  it('explains an empty list', () => {
    render(<ProductTable products={[]} />);

    expect(screen.getByText('No products yet')).toBeInTheDocument();
  });

  it('offers to try again after an error', async () => {
    const onRetry = vi.fn();
    render(<ProductTable products={[]} hasError onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load products');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('sorts by a column and tells assistive technology about it', async () => {
    const onSort = vi.fn();
    render(<ProductTable onSort={onSort} />);
    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));

    expect(onSort).toHaveBeenCalledWith([{ id: 'name', desc: true }]);
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(screen.getByRole('columnheader', { name: 'Price' })).not.toHaveAttribute('aria-sort');
  });

  it('selects the rows that may be selected', async () => {
    const user = userEvent.setup();
    render(<ProductTable />);

    expect(screen.getByRole('checkbox', { name: 'Select Desk' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));
    expect(screen.getByRole('checkbox', { name: 'Select Lamp' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select Desk' })).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Select Lamp' }));
    expect(screen.getByRole('checkbox', { name: 'Select Lamp' })).not.toBeChecked();
  });

  it('hides a column, but never the one that names the row', async () => {
    const user = userEvent.setup();
    render(<ProductTable />);

    await user.click(screen.getByRole('button', { name: 'Columns' }));
    expect(screen.getAllByRole('menuitemcheckbox')).toHaveLength(1);
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Price' }));
    await user.keyboard('{Escape}');

    expect(await screen.findByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Price' })).not.toBeInTheDocument();
  });
});

describe('DataTablePagination', () => {
  const pagination = {
    pageSize: 10,
    pageSizeOptions: [10, 20],
    totalItems: 25,
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
  };

  it('says which rows are on screen and changes the page', async () => {
    const onPageChange = vi.fn();
    render(<DataTablePagination {...pagination} page={2} onPageChange={onPageChange} />);

    expect(screen.getByRole('status')).toHaveTextContent('Showing 11 to 20 of 25');
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));

    expect(onPageChange.mock.calls).toEqual([[3], [1]]);
  });

  it('stops at both ends and keeps the focus there', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const props = { ...pagination, onPageChange };
    const { rerender } = render(<DataTablePagination {...props} page={1} />);
    await user.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).not.toHaveBeenCalled();

    rerender(<DataTablePagination {...props} page={2} />);
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    rerender(<DataTablePagination {...props} page={3} />);

    expect(screen.getByRole('button', { name: 'Next page' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled');
    expect(screen.getByRole('status')).toHaveTextContent('Showing 21 to 25 of 25');
  });

  it('announces the number of results in a line that is always there', () => {
    const { rerender } = render(
      <DataTablePagination {...pagination} page={1} totalItems={undefined} />,
    );
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();

    rerender(<DataTablePagination {...pagination} page={1} totalItems={25} />);
    expect(status).toHaveTextContent('Showing 1 to 10 of 25');

    rerender(<DataTablePagination {...pagination} page={1} totalItems={0} />);
    expect(status).toHaveTextContent('No results');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    rerender(<DataTablePagination {...pagination} page={9} totalItems={25} />);
    expect(status).toHaveTextContent('No results on this page');
  });

  it('changes the number of rows', async () => {
    const user = userEvent.setup();
    const onPageSizeChange = vi.fn();
    render(<DataTablePagination {...pagination} page={1} onPageSizeChange={onPageSizeChange} />);

    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    await user.click(screen.getByRole('option', { name: '20' }));

    expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(20);
  });
});
