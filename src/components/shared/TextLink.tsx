import { createLink } from '@tanstack/react-router';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils/cn';

function TextAnchor({ className, children, ...props }: ComponentProps<'a'>) {
  return (
    <a
      className={cn(
        'rounded-sm font-medium text-primary underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

/** A link within a text to another page of the app. ExternalLink leads to other sites. */
export const TextLink = createLink(TextAnchor);
