import { Link } from '@tanstack/react-router';
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils/cn';

import { Logo } from './Logo';
import { SidebarNavigation, type NavigationItem } from './SidebarNavigation';

interface ResponsiveSidebarProps {
  appName: string;
  items: readonly NavigationItem[];
  isCollapsed: boolean;
  onCollapsedChange: (isCollapsed: boolean) => void;
  isMobileOpen: boolean;
  onMobileOpenChange: (isOpen: boolean) => void;
}

/**
 * The main navigation with all pages: a column on large screens, a drawer on smaller ones. A phone also
 * has the most important pages in BottomNavigation.
 */
export function ResponsiveSidebar({
  appName,
  items,
  isCollapsed,
  onCollapsedChange,
  isMobileOpen,
  onMobileOpenChange,
}: ResponsiveSidebarProps) {
  return (
    <>
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex',
          isCollapsed ? 'w-16' : 'w-60',
        )}
      >
        <SidebarBrand appName={appName} isCollapsed={isCollapsed} />
        <SidebarNavigation items={items} isCollapsed={isCollapsed} />
        <div className="p-3">
          <CollapseButton isCollapsed={isCollapsed} onCollapsedChange={onCollapsedChange} />
        </div>
      </aside>

      <Sheet open={isMobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-72 gap-0 border-none bg-sidebar text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Links to the main pages</SheetDescription>
          <SidebarBrand appName={appName} onNavigate={() => onMobileOpenChange(false)} />
          <SidebarNavigation items={items} onNavigate={() => onMobileOpenChange(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}

interface SidebarBrandProps {
  appName: string;
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

function SidebarBrand({ appName, isCollapsed = false, onNavigate }: SidebarBrandProps) {
  return (
    <div className="flex h-14 shrink-0 items-center px-4">
      <Link
        to="/"
        onClick={onNavigate}
        className="flex min-w-0 items-center gap-2.5 rounded-md text-heading text-sidebar-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <Logo />
        <span className={isCollapsed ? 'sr-only' : 'truncate'}>{appName}</span>
      </Link>
    </div>
  );
}

type CollapseButtonProps = Pick<ResponsiveSidebarProps, 'isCollapsed' | 'onCollapsedChange'>;

function CollapseButton({ isCollapsed, onCollapsedChange }: CollapseButtonProps) {
  const Icon = isCollapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon;

  return (
    <Button
      variant="ghost"
      aria-expanded={!isCollapsed}
      onClick={() => onCollapsedChange(!isCollapsed)}
      className="w-full justify-start gap-3 px-3 text-label hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-sidebar-ring aria-expanded:bg-transparent aria-expanded:text-inherit aria-expanded:hover:bg-sidebar-accent dark:hover:bg-sidebar-accent"
    >
      <Icon aria-hidden="true" />
      <span className={cn(isCollapsed && 'sr-only')}>
        {isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      </span>
    </Button>
  );
}
