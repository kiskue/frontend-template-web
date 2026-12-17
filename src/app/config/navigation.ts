import { LayoutDashboardIcon, ScrollTextIcon, SettingsIcon, UsersIcon } from 'lucide-react';

import type { NavigationItem } from '@/components/shared/SidebarNavigation';
import { hasPermission, type Permission, type UserRole } from '@/lib/permissions';

interface PermittedNavigationItem extends NavigationItem {
  /** Set this when the route of the page calls requirePermission, so that both always agree. */
  permission?: Permission;
}

/**
 * The main navigation. Add an entry here when a new feature gets its own page. On a phone, the first
 * entries have a place in the bar at the bottom, so start with the pages that people need most.
 */
const NAVIGATION_ITEMS: readonly PermittedNavigationItem[] = [
  { label: 'Dashboard', icon: LayoutDashboardIcon, to: '/dashboard', isExact: true },
  { label: 'Users', icon: UsersIcon, to: '/dashboard/users', permission: 'users:manage' },
  {
    label: 'Audit log',
    icon: ScrollTextIcon,
    to: '/dashboard/audit-log',
    permission: 'audit-log:view',
  },
  { label: 'Settings', icon: SettingsIcon, to: '/dashboard/settings' },
];

/** Leaves out the pages that someone with this role cannot open. */
export function getNavigationItems(role: UserRole): NavigationItem[] {
  return NAVIGATION_ITEMS.filter(
    ({ permission }) => !permission || hasPermission(role, permission),
  );
}
