import type { ReactNode } from 'react';

interface AppHeaderProps {
  /** Before the main area, such as the button that opens the navigation. */
  start?: ReactNode;
  /** The main area, such as breadcrumbs. It shrinks first when space runs out. */
  children?: ReactNode;
  /** After the main area, such as the user menu. */
  end?: ReactNode;
}

/**
 * The bar at the top of the app. It stays visible while the page scrolls. With very large text, the
 * end moves to a second line.
 */
export function AppHeader({ start, children, end }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 border-b bg-background px-4 sm:px-6">
      {start}
      <div className="min-w-0 flex-1">{children}</div>
      {end && <div className="ml-auto flex items-center gap-1">{end}</div>}
    </header>
  );
}
