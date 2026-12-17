import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';
import { handFocusOver } from '@/lib/utils/handFocusOver';

interface DataTablePaginationProps<TPageSize extends number> {
  /** Starts at 1, like the page in the URL. */
  page: number;
  pageSize: TPageSize;
  pageSizeOptions: readonly TPageSize[];
  /** The number of rows on all pages together, or undefined while nobody knows it. */
  totalItems: number | undefined;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: TPageSize) => void;
}

/**
 * The line below a table. Render it all the time, even while there are no rows: screen readers only
 * announce a new number of results when the line was already there.
 */
export function DataTablePagination<TPageSize extends number>({
  page,
  pageSize,
  pageSizeOptions,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: DataTablePaginationProps<TPageSize>) {
  const pageSizeId = useId();
  const itemCount = totalItems ?? 0;
  const pageCount = Math.ceil(itemCount / pageSize);
  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, itemCount);
  const hasRows = firstItem <= itemCount;

  function describeResults() {
    if (totalItems === undefined) return '';
    if (hasRows) return `Showing ${firstItem} to ${lastItem} of ${itemCount}`;

    return itemCount === 0 ? 'No results' : 'No results on this page';
  }

  function handlePageSizeChange(value: string) {
    const nextPageSize = pageSizeOptions.find((option) => String(option) === value);
    if (nextPageSize !== undefined) onPageSizeChange(nextPageSize);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
      <p role="status" className={cn('text-muted-foreground tabular-nums', !hasRows && 'sr-only')}>
        {describeResults()}
      </p>

      {hasRows && (
        <nav
          ref={handFocusOver}
          aria-label="Pagination"
          className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 sm:w-auto"
        >
          <div className="flex items-center gap-2">
            <Label htmlFor={pageSizeId} className="font-normal text-muted-foreground">
              Rows per page
            </Label>
            <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger id={pageSizeId} size="sm" className="w-18">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* On a phone, the two buttons are at the edges, where the thumbs are. */}
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              isInactive={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeftIcon />
            </Button>
            <span className="text-center tabular-nums sm:min-w-24">
              Page {page} of {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              isInactive={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
