import { Trash2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { handFocusOver } from '@/lib/utils/handFocusOver';
import { pluralize } from '@/lib/utils/pluralize';

interface UsersSelectionBarProps {
  selectedCount: number;
  onDelete: () => void;
  onClear: () => void;
}

/**
 * What can be done with the selected rows. Render it all the time, even while nothing is selected:
 * screen readers only announce a selection when the line was already there.
 */
export function UsersSelectionBar({ selectedCount, onDelete, onClear }: UsersSelectionBarProps) {
  const hasSelection = selectedCount > 0;

  return (
    <div
      className={
        hasSelection
          ? 'flex flex-wrap items-center gap-x-2 rounded-md bg-accent px-3 pt-2 pb-1 text-accent-foreground sm:py-0.5 sm:pr-0.5'
          : 'sr-only'
      }
    >
      <p role="status" className="mr-auto text-label">
        {hasSelection && `${pluralize(selectedCount, 'user')} selected`}
      </p>
      {hasSelection && (
        <div ref={handFocusOver} className="-ml-2.5 flex flex-wrap gap-2 sm:ml-0">
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear selection
          </Button>
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2Icon aria-hidden="true" />
            Delete selected
          </Button>
        </div>
      )}
    </div>
  );
}
