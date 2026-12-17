import type { ReactNode } from 'react';

import { DataTableFilter } from '@/components/data-display/DataTableFilter';
import { SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { handFocusOver } from '@/lib/utils/handFocusOver';

import type { UserSearch } from '../types/user.types';
import { USER_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '../utils/user-options';

interface UsersToolbarProps {
  search: UserSearch;
  onSearchChange: (changes: Partial<UserSearch>) => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  /** Controls that belong to the table, at the end of the row. */
  children?: ReactNode;
}

export function UsersToolbar({
  search,
  onSearchChange,
  hasFilters,
  onClearFilters,
  children,
}: UsersToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        label="Search users"
        placeholder="Search by name or email"
        value={search.search}
        onSearch={(value) => onSearchChange({ search: value })}
        className="w-full sm:w-72"
      />
      <DataTableFilter
        label="Filter by role"
        allLabel="All roles"
        options={USER_ROLE_OPTIONS}
        value={search.role}
        onValueChange={(role) => onSearchChange({ role })}
      />
      <DataTableFilter
        label="Filter by status"
        allLabel="All statuses"
        options={USER_STATUS_OPTIONS}
        value={search.status}
        onValueChange={(status) => onSearchChange({ status })}
      />
      {hasFilters && (
        <Button ref={handFocusOver} variant="ghost" onClick={onClearFilters}>
          Clear filters
        </Button>
      )}
      {children}
    </div>
  );
}
