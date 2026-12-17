import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

interface PageContainerProps {
  /** "narrow" keeps text and forms readable. Titles start at the same place on every page. */
  width?: 'wide' | 'narrow';
  children: ReactNode;
}

/**
 * Sets the width and the outer spacing of a page, and the distance between its sections. The large
 * space at the bottom keeps messages in the corner from covering the last controls.
 */
export function PageContainer({ width = 'wide', children }: PageContainerProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-20 sm:px-6 lg:pt-8">
      <div className={cn('flex flex-col gap-6', width === 'narrow' && 'max-w-3xl')}>{children}</div>
    </div>
  );
}
