import { SearchXIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/button';

interface DataTableEmptyStateProps {
  /** What the table lists, in the plural, for example "users". */
  itemsLabel: string;
  /** What else someone can try when the filters find nothing. */
  filterHint: string;
  /** Starts at 1, like the page in the URL. */
  page: number;
  onFirstPage: () => void;
  hasFilters: boolean;
  onClearFilters: () => void;
  /** Shown when there is nothing to list at all. */
  children: ReactNode;
}

/** Says why a table is empty and offers the way back to its rows. */
export function DataTableEmptyState({
  itemsLabel,
  filterHint,
  page,
  onFirstPage,
  hasFilters,
  onClearFilters,
  children,
}: DataTableEmptyStateProps) {
  if (page > 1) {
    return (
      <EmptyState
        icon={SearchXIcon}
        title="There is nothing on this page"
        description="The list is shorter than this page number."
        action={
          <Button variant="outline" onClick={onFirstPage}>
            Go to the first page
          </Button>
        }
      />
    );
  }
  if (hasFilters) {
    return (
      <EmptyState
        icon={SearchXIcon}
        title={`No ${itemsLabel} match your filters`}
        description={filterHint}
        action={
          <Button variant="outline" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  return children;
}
