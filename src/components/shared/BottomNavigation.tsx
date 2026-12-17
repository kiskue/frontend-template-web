import { Link, useLocation } from '@tanstack/react-router';
import { EllipsisIcon } from 'lucide-react';

import type { NavigationItem } from './SidebarNavigation';

interface BottomNavigationProps {
  items: readonly NavigationItem[];
  isMenuOpen: boolean;
  /** Opens the menu with all pages. The bar needs it when it has no place for each of them. */
  onOpenMenu: () => void;
}

/** With more places than this, the names would not fit on a phone. */
const PLACES = 5;

const ENTRY_CLASS_NAME = [
  'relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-center text-xs wrap-anywhere hyphens-auto outline-none',
  'hover:text-sidebar-accent-foreground active:bg-sidebar-accent',
  'focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset',
  'aria-[current]:text-sidebar-accent-foreground',
  // The marker of the sidebar. Here it lies on the edge between the page and the bar.
  'before:absolute before:inset-x-1/4 before:top-0 before:h-1 before:rounded-b-full before:bg-marker before:opacity-0 aria-[current]:before:opacity-100 forced-colors:before:bg-[CanvasText]',
].join(' ');

/** Follows the same rule as Link, for the pages that have no link in the bar. */
function isCurrentPage({ to, isExact = false }: NavigationItem, pathname: string) {
  return pathname === to || (!isExact && pathname.startsWith(`${to}/`));
}

/**
 * Tells the page how much of it the bar covers, see globals.css. Nobody can know that in advance: long
 * names and enlarged text make the bar higher.
 */
function shareHeight(bar: HTMLElement) {
  const { style } = document.documentElement;
  const observer = new ResizeObserver(() => {
    style.setProperty('--bottom-inset', `${bar.offsetHeight}px`);
  });
  observer.observe(bar);

  return () => {
    observer.disconnect();
    style.removeProperty('--bottom-inset');
  };
}

/**
 * The main navigation of a phone: a bar at the bottom edge, where the thumb reaches it. When there are
 * more pages than places, the last place opens the menu with all of them.
 */
export function BottomNavigation({ items, isMenuOpen, onOpenMenu }: BottomNavigationProps) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const hasMenu = items.length > PLACES;
  const visibleItems = hasMenu ? items.slice(0, PLACES - 1) : items;
  const isCurrentInMenu = items
    .slice(visibleItems.length)
    .some((item) => isCurrentPage(item, pathname));

  return (
    <nav
      ref={shareHeight}
      aria-label="Main"
      // Not "sticky": the page would jump whenever an entry gets the focus. Radix sets the variable
      // while a dialog hides the scroll bar of the page, so the entries stay where they are.
      className="fixed right-(--removed-body-scroll-bar-size,0px) bottom-0 left-0 z-30 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground print:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {visibleItems.map(({ label, icon: Icon, to, isExact = false }) => (
          <li key={label} className="flex min-w-0 flex-1">
            <Link
              to={to}
              activeOptions={{ exact: isExact, includeSearch: false }}
              className={ENTRY_CLASS_NAME}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              {label}
            </Link>
          </li>
        ))}
        {hasMenu && (
          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              aria-label="More pages"
              aria-expanded={isMenuOpen}
              aria-current={isCurrentInMenu || undefined}
              onClick={onOpenMenu}
              className={ENTRY_CLASS_NAME}
            >
              <EllipsisIcon aria-hidden="true" className="size-5 shrink-0" />
              More
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
