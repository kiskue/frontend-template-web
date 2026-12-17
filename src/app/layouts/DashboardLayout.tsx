import { Link, useLocation } from '@tanstack/react-router';
import { MenuIcon, SettingsIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

import { getNavigationItems } from '@/app/config/navigation';
import { useBreadcrumbs } from '@/app/router/useBreadcrumbs';
import { AppHeader } from '@/components/shared/AppHeader';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { Breadcrumbs } from '@/components/shared/Breadcrumbs';
import { ResponsiveSidebar } from '@/components/shared/ResponsiveSidebar';
import { MAIN_CONTENT_ID } from '@/components/shared/SkipLink';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { UserMenu, type Session } from '@/features/auth';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { env } from '@/lib/env';
import { useUiStore } from '@/stores/ui.store';

import { BrandLink } from './BrandLink';
import { ConnectedThemeMenu } from './ConnectedThemeMenu';
import { EnvironmentBadge } from './EnvironmentBadge';

/** From this width on, there is room for the sidebar. The same value as "lg" in Tailwind CSS. */
const LARGE_SCREEN = '(min-width: 64rem)';

/**
 * From this height on, there is room for the bar at the bottom. A phone on its side has less, and so
 * has a page that is magnified by 400 percent.
 */
const TALL_SCREEN = '(min-height: 30rem)';

interface DashboardLayoutProps {
  user: Session['user'];
  onSignedOut: () => Promise<void>;
  children: ReactNode;
}

/**
 * For everything behind the sign-in: breadcrumbs and menus on top, and the navigation at the bottom of
 * a phone or on the side of a large screen.
 */
export function DashboardLayout({ user, onSignedOut, children }: DashboardLayoutProps) {
  const breadcrumbs = useBreadcrumbs();
  const navigationItems = getNavigationItems(user.role);
  const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);
  const isMobileNavigationOpen = useUiStore((state) => state.isMobileNavigationOpen);
  const setMobileNavigationOpen = useUiStore((state) => state.setMobileNavigationOpen);
  const pathname = useLocation({ select: (location) => location.pathname });
  const isLargeScreen = useMediaQuery(LARGE_SCREEN);
  const isTallScreen = useMediaQuery(TALL_SCREEN);
  const hasBottomNavigation = isTallScreen && !isLargeScreen;

  // The drawer belongs to one page on a small screen. The Back button or a turned tablet can change
  // both while it is open.
  useEffect(
    () => setMobileNavigationOpen(false),
    [pathname, isLargeScreen, setMobileNavigationOpen],
  );

  return (
    <div className="flex min-h-dvh">
      <ResponsiveSidebar
        appName={env.appName}
        items={navigationItems}
        isCollapsed={isSidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        isMobileOpen={isMobileNavigationOpen}
        onMobileOpenChange={setMobileNavigationOpen}
      />
      <div className="flex min-w-0 flex-1 flex-col pb-(--bottom-inset)">
        <AppHeader
          start={
            hasBottomNavigation ? (
              <BrandLink isNameHidden />
            ) : (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open navigation"
                aria-expanded={isMobileNavigationOpen}
                className="-ml-2 lg:hidden"
                onClick={() => setMobileNavigationOpen(true)}
              >
                <MenuIcon />
              </Button>
            )
          }
          end={
            <>
              <EnvironmentBadge />
              <ConnectedThemeMenu />
              <UserMenu user={user} onSignedOut={onSignedOut}>
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/settings">
                    <SettingsIcon aria-hidden="true" />
                    Settings
                  </Link>
                </DropdownMenuItem>
              </UserMenu>
            </>
          }
        >
          <Breadcrumbs entries={breadcrumbs} />
        </AppHeader>
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        {hasBottomNavigation && (
          <BottomNavigation
            items={navigationItems}
            isMenuOpen={isMobileNavigationOpen}
            onOpenMenu={() => setMobileNavigationOpen(true)}
          />
        )}
      </div>
    </div>
  );
}
