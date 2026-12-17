import { LoaderCircleIcon } from 'lucide-react';
import type * as React from 'react';

import { cn } from '@/lib/utils/cn';

/** Decorative. Say what is loading in text next to it, or in a surrounding element with a role. */
function Spinner({ className, ...props }: React.ComponentProps<typeof LoaderCircleIcon>) {
  return (
    <LoaderCircleIcon
      data-slot="spinner"
      aria-hidden="true"
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
