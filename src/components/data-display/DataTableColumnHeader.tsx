import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

type SortDirection = 'asc' | 'desc' | false;

interface DataTableColumnHeaderProps {
  title: string;
  sortDirection: SortDirection;
  onToggleSort: () => void;
}

/** A column title that sorts the table. Screen readers get the direction from the cell around it. */
export function DataTableColumnHeader({
  title,
  sortDirection,
  onToggleSort,
}: DataTableColumnHeaderProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onToggleSort}
      data-sorted={sortDirection !== false}
      className="-ml-2.5 text-label data-[sorted=true]:text-foreground"
    >
      {title}
      <SortIcon direction={sortDirection} />
    </Button>
  );
}

function SortIcon({ direction }: { direction: SortDirection }) {
  if (direction === 'asc') return <ArrowUpIcon aria-hidden="true" className="size-3.5" />;
  if (direction === 'desc') return <ArrowDownIcon aria-hidden="true" className="size-3.5" />;

  return <ChevronsUpDownIcon aria-hidden="true" className="size-3.5 opacity-60" />;
}
