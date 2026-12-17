import { DataTableColumnHeader } from './DataTableColumnHeader';

interface SortableColumn {
  getIsSorted: () => false | 'asc' | 'desc';
  toggleSorting: () => void;
}

/**
 * The `header` of a sortable column: `header: sortableHeader('Name')`.
 *
 * The returned function has no name on purpose. React Compiler would take a named one for a component
 * and cache its result, because the column object stays the same when the sort direction changes.
 */
export function sortableHeader(title: string) {
  return ({ column }: { column: SortableColumn }) => (
    <DataTableColumnHeader
      title={title}
      sortDirection={column.getIsSorted()}
      onToggleSort={() => column.toggleSorting()}
    />
  );
}
