import { LayoutDashboardIcon, SettingsIcon, UsersIcon } from 'lucide-react';
import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';
import { withRouter } from '@storybook-config/with-router';

import { ResponsiveSidebar } from './ResponsiveSidebar';

const meta = preview.meta({
  component: ResponsiveSidebar,
  decorators: [withRouter('/dashboard/users')],
  parameters: { layout: 'fullscreen' },
  args: {
    appName: 'Acme',
    items: [
      { label: 'Dashboard', icon: LayoutDashboardIcon, to: '/dashboard', isExact: true },
      { label: 'Users', icon: UsersIcon, to: '/dashboard/users' },
      { label: 'Settings', icon: SettingsIcon, to: '/dashboard/settings' },
    ],
    isCollapsed: false,
    onCollapsedChange: fn(),
    isMobileOpen: false,
    onMobileOpenChange: fn(),
  },
});

export const Expanded = meta.story({ globals: { viewport: { value: 'desktop' } } });

/** The labels move into tooltips. Screen readers still get them. */
export const Collapsed = meta.story({
  args: { isCollapsed: true },
  globals: { viewport: { value: 'desktop' } },
});

/** Smaller screens have no column. A button in the header or in the bar at the bottom opens this. */
export const PhoneDrawer = meta.story({
  args: { isMobileOpen: true },
  globals: { viewport: { value: 'mobile1' } },
});

export const Dark = meta.story({
  globals: { theme: 'dark', viewport: { value: 'desktop' } },
});
