import { useQuery } from '@tanstack/react-query';
import { PlusIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';

import { DataTable, type DataTableDensity } from '@/components/data-display/DataTable';
import { DataTableColumnsMenu } from '@/components/data-display/DataTableColumnsMenu';
import { DataTableEmptyState } from '@/components/data-display/DataTableEmptyState';
import { DataTablePagination } from '@/components/data-display/DataTablePagination';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import type { Session } from '@/features/auth';
import { getErrorMessage } from '@/lib/api/errors';
import type { UserRole } from '@/lib/permissions';

import { usersQueryOptions } from '../api/users.queries';
import { useUsersTable } from '../hooks/useUsersTable';
import type { User, UserSearch } from '../types/user.types';

import { ChangeRoleDialog } from './ChangeRoleDialog';
import { CreateUserDialog } from './CreateUserDialog';
import { DeleteUsersDialog } from './DeleteUsersDialog';
import { EditUserDialog } from './EditUserDialog';
import { UserRowActions } from './UserRowActions';
import { UsersSelectionBar } from './UsersSelectionBar';
import { UsersToolbar } from './UsersToolbar';

interface UsersPageProps<TPageSize extends number> {
  /** The state of the list, from the URL. */
  search: UserSearch;
  /** Called with what changed. The page number returns to 1 unless it is part of the changes. */
  onSearchChange: (changes: Partial<UserSearch>) => void;
  pageSize: TPageSize;
  pageSizeOptions: readonly TPageSize[];
  onPageSizeChange: (pageSize: TPageSize) => void;
  density: DataTableDensity;
  currentUser: Session['user'];
}

type OpenDialog =
  | { type: 'create' }
  | { type: 'edit'; user: User }
  | { type: 'change-role'; user: User; role: UserRole }
  | { type: 'delete'; users: User[] };

const NO_USERS: User[] = [];
const NO_FILTERS = { search: '', role: undefined, status: undefined };

export function UsersPage<TPageSize extends number>({
  search,
  onSearchChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  density,
  currentUser,
}: UsersPageProps<TPageSize>) {
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null);
  const params = { ...search, pageSize };
  const usersQuery = useQuery(usersQueryOptions(params));
  const users = usersQuery.data?.items ?? NO_USERS;
  const totalItems = usersQuery.data?.totalItems;
  const { table, selectedUsers, clearSelection } = useUsersTable({
    users,
    totalItems: totalItems ?? 0,
    params,
    currentUser,
    onSearchChange,
  });
  const hasFilters =
    search.search !== '' || search.role !== undefined || search.status !== undefined;

  function clearFilters() {
    onSearchChange(NO_FILTERS);
  }

  function handleDeleted(remainingItems: number) {
    clearSelection();
    // Nobody should be left on a page that does not exist anymore.
    const lastPage = Math.max(1, Math.ceil(remainingItems / pageSize));
    if (search.page > lastPage) onSearchChange({ page: lastPage });
  }

  return (
    <PageContainer>
      <PageHeader
        title="Users"
        description="Everyone who can sign in, and what they are allowed to do."
        actions={
          <Button onClick={() => setOpenDialog({ type: 'create' })}>
            <PlusIcon aria-hidden="true" />
            Add user
          </Button>
        }
      />

      {/* Takes over the focus when a button in the list disappears. See handFocusOver. */}
      <section aria-label="User list" tabIndex={-1} className="flex flex-col gap-4 outline-none">
        <UsersSelectionBar
          selectedCount={selectedUsers.length}
          onDelete={() => setOpenDialog({ type: 'delete', users: selectedUsers })}
          onClear={clearSelection}
        />
        {selectedUsers.length === 0 && (
          <UsersToolbar
            search={search}
            onSearchChange={onSearchChange}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
          >
            {/* Smaller screens leave out some columns anyway, so this menu could not show them. */}
            <div className="ml-auto hidden lg:block">
              <DataTableColumnsMenu table={table} />
            </div>
          </UsersToolbar>
        )}

        <DataTable
          table={table}
          caption="Users"
          density={density}
          isLoading={usersQuery.isPending}
          isRefreshing={usersQuery.isPlaceholderData}
          emptyState={
            <DataTableEmptyState
              itemsLabel="users"
              filterHint="Try another name or email address, or remove a filter."
              page={search.page}
              onFirstPage={() => onSearchChange({ page: 1 })}
              hasFilters={hasFilters}
              onClearFilters={clearFilters}
            >
              <EmptyState
                icon={UsersIcon}
                title="No users yet"
                description="Use “Add user” to invite the first person."
              />
            </DataTableEmptyState>
          }
          errorState={
            usersQuery.isLoadingError && (
              <ErrorState
                title="The users could not be loaded"
                description={getErrorMessage(usersQuery.error)}
                onRetry={() => void usersQuery.refetch()}
                isRetrying={usersQuery.isFetching}
              />
            )
          }
          renderRowActions={(user) => (
            <UserRowActions
              user={user}
              currentUser={currentUser}
              onEdit={() => setOpenDialog({ type: 'edit', user })}
              onAdminRoleChange={(role) => setOpenDialog({ type: 'change-role', user, role })}
              onDelete={() => setOpenDialog({ type: 'delete', users: [user] })}
            />
          )}
        />

        <DataTablePagination
          page={search.page}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          totalItems={totalItems}
          onPageChange={(page) => onSearchChange({ page })}
          onPageSizeChange={onPageSizeChange}
        />
      </section>

      {openDialog?.type === 'create' && (
        <CreateUserDialog currentUser={currentUser} onClose={() => setOpenDialog(null)} />
      )}
      {openDialog?.type === 'edit' && (
        <EditUserDialog
          user={openDialog.user}
          currentUser={currentUser}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog?.type === 'change-role' && (
        <ChangeRoleDialog
          user={openDialog.user}
          role={openDialog.role}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog?.type === 'delete' && (
        <DeleteUsersDialog
          users={openDialog.users}
          onClose={() => setOpenDialog(null)}
          onDeleted={() => handleDeleted((totalItems ?? 0) - openDialog.users.length)}
        />
      )}
    </PageContainer>
  );
}
