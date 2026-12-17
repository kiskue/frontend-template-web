import { Link, type LinkProps } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils/cn';

export interface NavigationItem {
  label: string;
  icon: LucideIcon;
  to: LinkProps['to'];
  /** Set this when other items live below this path, so that only one of them is highlighted. */
  isExact?: boolean;
}

interface SidebarNavigationProps {
  items: readonly NavigationItem[];
  /** Shows the icons only. The labels move into tooltips. */
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNavigation({
  items,
  isCollapsed = false,
  onNavigate,
}: SidebarNavigationProps) {
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
      <ul className="space-y-1">
        {items.map(({ label, icon: Icon, to, isExact = false }) => {
          const link = (
            <Link
              to={to}
              activeOptions={{ exact: isExact, includeSearch: false }}
              onClick={onNavigate}
              className={cn(
                'relative flex h-10 items-center gap-3 rounded-md px-3 text-label outline-none',
                'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                'focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                'aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground',
                // The marker shows where you are, without relying on the background color alone.
                'before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-marker before:opacity-0 aria-[current=page]:before:opacity-100 forced-colors:before:bg-[CanvasText]',
                'pointer-coarse:h-11',
              )}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span className={cn('truncate', isCollapsed && 'sr-only')}>{label}</span>
            </Link>
          );

          return (
            <li key={label}>
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    {label}
                  </TooltipContent>
                </Tooltip>
              ) : (
                link
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
