import { useId } from 'react';

import { cn } from '@/lib/utils/cn';

/** Three layers of ground. public/favicon.svg is the same drawing. */
export function Logo({ className }: { className?: string }) {
  const clipId = useId();

  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8 shrink-0', className)}>
      <clipPath id={clipId}>
        <rect width="32" height="32" rx="7" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="32" height="32" fill="#c8ebe5" />
        <path d="M0 12.5C6 9 10 14.5 17 12.5S27 8 32 10.5V32H0Z" fill="#3f9f95" />
        <path d="M0 22C7 24.5 12 19 18 20.5S27 24 32 20.5V32H0Z" fill="#12514f" />
      </g>
    </svg>
  );
}
