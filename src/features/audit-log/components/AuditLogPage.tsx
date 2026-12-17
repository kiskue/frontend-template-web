import { useQuery } from '@tanstack/react-query';
import { useTable } from '@tanstack/react-table';

import { dataTableFeatures } from '@/components/data-display/data-table.features';
import { DataTable, type DataTableDensity } from '@/components/data-display/DataTable';
import { DataTableEmptyState } from '@/components/data-display/DataTableEmptyState';
import { DataTableFilter } from '@/components/data-display/DataTableFilter';
import { DataTablePagination } from '@/components/data-display/DataTablePagination';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/api/errors';
import { handFocusOver } from '@/lib/utils/handFocusOver';

import { auditLogQueryOptions } from '../api/audit-log.queries';
import type { AuditEntry, AuditLogSearch } from '../types/audit-log.types';
import { OUTCOME_OPTIONS } from '../utils/outcome-options';

import { auditLogColumns } from './audit-log-columns';

interface AuditLogPageProps<TPageSize extends number> {
  /** The state of the list, from the URL. */
  search: AuditLogSearch;
  /** Called with what changed. The page number returns to 1 unless it is part of the changes. */
  onSearchChange: (changes: Partial<AuditLogSearch>) => void;
  pageSize: TPageSize;
  pageSizeOptions: readonly TPageSize[];
  onPageSizeChange: (pageSize: TPageSize) => void;
  density: DataTableDensity;
}

const NO_ENTRIES: AuditEntry[] = [];

/** Only shows the log. It has no buttons to change it, because the API has no way to do that. */
export function AuditLogPage<TPageSize extends number>({
  search,
  onSearchChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  density,
}: AuditLogPageProps<TPageSize>) {
  const auditLogQuery = useQuery(auditLogQueryOptions({ ...search, pageSize }));
  const totalItems = auditLogQuery.data?.totalItems;
  const hasFilters = search.search !== '' || search.outcome !== undefined;
  const table = useTable({
    features: dataTableFeatures,
    columns: auditLogColumns,
    data: auditLogQuery.data?.items ?? NO_ENTRIES,
    rowCount: totalItems ?? 0,
    getRowId: (entry) => entry.id,
    manualPagination: true,
    state: { pagination: { pageIndex: search.page - 1, pageSize } },
  });

  function clearFilters() {
    onSearchChange({ search: '', outcome: undefined });
  }

  return (
    <PageContainer>
      <PageHeader
        title="Audit log"
        description="Who did what, and when. The times are in your time zone."
      />

      {/* Takes over the focus when a button in the list disappears. See handFocusOver. */}
      <section aria-label="Entries" tabIndex={-1} className="flex flex-col gap-4 outline-none">
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            label="Search by person"
            placeholder="Search by person"
            value={search.search}
            onSearch={(value) => onSearchChange({ search: value })}
            className="w-full sm:w-72"
          />
          <DataTableFilter
            label="Filter by result"
            allLabel="All results"
            options={OUTCOME_OPTIONS}
            value={search.outcome}
            onValueChange={(outcome) => onSearchChange({ outcome })}
          />
          {hasFilters && (
            <Button ref={handFocusOver} variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        <DataTable
          table={table}
          caption="Audit log"
          density={density}
          isLoading={auditLogQuery.isPending}
          isRefreshing={auditLogQuery.isPlaceholderData}
          emptyState={
            <DataTableEmptyState
              itemsLabel="entries"
              filterHint="Try another name, or remove a filter."
              page={search.page}
              onFirstPage={() => onSearchChange({ page: 1 })}
              hasFilters={hasFilters}
              onClearFilters={clearFilters}
            >
              <EmptyState
                title="No entries yet"
                description="What people do in this app will show up here."
              />
            </DataTableEmptyState>
          }
          errorState={
            auditLogQuery.isLoadingError && (
              <ErrorState
                title="The audit log could not be loaded"
                description={getErrorMessage(auditLogQuery.error)}
                onRetry={() => void auditLogQuery.refetch()}
                isRetrying={auditLogQuery.isFetching}
              />
            )
          }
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
    </PageContainer>
  );
}
