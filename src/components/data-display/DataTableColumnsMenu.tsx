import type { RowData } from '@tanstack/react-table';
import { Columns3Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import type { DataTableInstance } from './data-table.features';

interface DataTableColumnsMenuProps<TData extends RowData> {
  table: DataTableInstance<TData>;
}

/** Shows and hides columns. Only columns with a `meta.label` that may be hidden are listed. */
export function DataTableColumnsMenu<TData extends RowData>({
  table,
}: DataTableColumnsMenuProps<TData>) {
  const columns = table.getAllLeafColumns().filter((column) => column.getCanHide());

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Columns3Icon aria-hidden="true" />
          Columns
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Visible columns</DropdownMenuLabel>
        {columns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(isVisible) => column.toggleVisibility(isVisible)}
            // Keep the menu open, so that several columns can be changed at once.
            onSelect={(event) => event.preventDefault()}
          >
            {column.columnDef.meta?.label ?? column.id}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
