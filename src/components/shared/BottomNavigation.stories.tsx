import {
  BoxesIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  SettingsIcon,
  UsersIcon,
} from 'lucide-react';
import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';
import { withRouter } from '@storybook-config/with-router';

import { BottomNavigation } from './BottomNavigation';

const dashboard = { label: 'Dashboard', icon: LayoutDashboardIcon, to: '/dashboard' } as const;
const users = { label: 'Users', icon: UsersIcon, to: '/dashboard/users' } as const;
const auditLog = { label: 'Audit log', icon: ScrollTextIcon, to: '/dashboard/audit-log' } as const;
const settings = { label: 'Settings', icon: SettingsIcon, to: '/dashboard/settings' } as const;

const meta = preview.meta({
  component: BottomNavigation,
  decorators: [withRouter('/dashboard/users')],
  parameters: {
    layout: 'fullscreen',
    // The bar lies at the edge of the window, so each example needs a window of its own.
    docs: { story: { inline: false, height: '7rem' } },
  },
  globals: { viewport: { value: 'mobile1' } },
  args: {
    items: [{ ...dashboard, isExact: true }, users, auditLog, settings],
    isMenuOpen: false,
    onOpenMenu: fn(),
  },
});

export const Default = meta.story();

/** There are five places. With more pages than that, the last place opens the menu with all of them. */
export const MorePagesThanPlaces = meta.story({
  args: {
    items: [
      { ...dashboard, isExact: true },
      { label: 'Products', icon: BoxesIcon, to: '/' },
      { label: 'Invoices', icon: ReceiptTextIcon, to: '/register' },
      auditLog,
      users,
      settings,
    ],
  },
});

/** A long name breaks into two lines, and the page keeps more room free for the bar. */
export const LongNames = meta.story({
  args: {
    items: [
      { ...dashboard, isExact: true },
      { ...users, label: 'Customers and partners' },
      { label: 'Purchase orders', icon: BoxesIcon, to: '/' },
      { label: 'Notifications', icon: ReceiptTextIcon, to: '/register' },
      settings,
    ],
  },
});

export const Dark = meta.story({ globals: { theme: 'dark', viewport: { value: 'mobile1' } } });
