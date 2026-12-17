import {
  functionalUpdate,
  useTable,
  type ColumnVisibilityState,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';
import { useState } from 'react';

import { dataTableFeatures } from '@/components/data-display/data-table.features';
import type { Session } from '@/features/auth';
import { canChangeAccess } from '@/lib/permissions';

import { userColumns } from '../components/user-columns';
import { USER_SORT_FIELDS } from '../schemas/user-search.schema';
import type { User, UserListParams, UserSearch } from '../types/user.types';

interface UsersTableOptions {
  users: User[];
  totalItems: number;
  params: UserListParams;
  currentUser: Session['user'];
  onSearchChange: (changes: Partial<UserSearch>) => void;
}

/**
 * Connects the user list to TanStack Table. The server sorts and splits the list into pages, so the
 * table only reports what was clicked. Sorting lives in the URL, the rest of the state in here.
 */
export function useUsersTable({
  users,
  totalItems,
  params,
  currentUser,
  onSearchChange,
}: UsersTableOptions) {
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
  const sorting: SortingState = [{ id: params.sort, desc: params.order === 'desc' }];

  // A selection belongs to the rows that were on screen. With another page or filter it starts again.
  const listKey = JSON.stringify(params);
  const [previousListKey, setPreviousListKey] = useState(listKey);
  if (listKey !== previousListKey) {
    setPreviousListKey(listKey);
    setSelection({});
  }

  // Nobody should delete something they cannot see, or someone who has become an admin since then.
  const selectedUsers = users.filter(
    (user) => selection[user.id] && canChangeAccess(currentUser, user),
  );
  const rowSelection = Object.fromEntries(selectedUsers.map((user) => [user.id, true as const]));

  function handleSortingChange(updater: Updater<SortingState>) {
    const [nextSorting] = functionalUpdate(updater, sorting);
    const sort = USER_SORT_FIELDS.find((field) => field === nextSorting?.id);
    if (!nextSorting || !sort) return;

    onSearchChange({ sort, order: nextSorting.desc ? 'desc' : 'asc' });
  }

  const table = useTable({
    features: dataTableFeatures,
    columns: userColumns,
    data: users,
    rowCount: totalItems,
    getRowId: (user) => user.id,
    // A selection is there to be deleted, so it has room only for people who can be.
    enableRowSelection: (row) => canChangeAccess(currentUser, row.original),
    enableSortingRemoval: false,
    manualPagination: true,
    manualSorting: true,
    state: {
      columnVisibility,
      pagination: { pageIndex: params.page - 1, pageSize: params.pageSize },
      rowSelection,
      sorting,
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setSelection,
    onSortingChange: handleSortingChange,
  });

  return {
    table,
    selectedUsers,
    clearSelection: () => setSelection({}),
  };
}
