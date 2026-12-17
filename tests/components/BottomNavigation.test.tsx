import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { FileIcon } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { BottomNavigation } from '@/components/shared/BottomNavigation';
import type { NavigationItem } from '@/components/shared/SidebarNavigation';
import { findAccessibilityProblems } from '@tests/support/accessibility';

const PAGES = [
  { label: 'Dashboard', to: '/dashboard', isExact: true },
  { label: 'Users', to: '/dashboard/users' },
  { label: 'Audit log', to: '/dashboard/audit-log' },
  { label: 'Home', to: '/' },
  { label: 'Settings', to: '/dashboard/settings' },
  { label: 'Sign in', to: '/login' },
].map((page) => ({ ...page, icon: FileIcon })) as NavigationItem[];

/** jsdom measures nothing. This pretends that the bar is `height` pixels high. */
function pretendHeight(height: number) {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height);
  vi.spyOn(window, 'ResizeObserver').mockImplementation(function (onResize) {
    const observer = {
      observe: () => onResize([], observer),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };

    return observer;
  });
}

async function renderBar({
  items,
  path = '/dashboard',
}: {
  items: NavigationItem[];
  path?: string;
}) {
  const onOpenMenu = vi.fn();
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <BottomNavigation items={items} isMenuOpen={false} onOpenMenu={onOpenMenu} />
      ),
    }),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  const { container, unmount } = render(<RouterProvider router={router} />);
  await screen.findByRole('navigation', { name: 'Main' });

  return { container, unmount, onOpenMenu };
}

function getLinkNames() {
  return screen.getAllByRole('link').map((link) => link.textContent);
}

describe('BottomNavigation', () => {
  it('has a place for each of five pages', async () => {
    const { container } = await renderBar({ items: PAGES.slice(0, 5) });

    expect(getLinkNames()).toEqual(['Dashboard', 'Users', 'Audit log', 'Home', 'Settings']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(await findAccessibilityProblems(container)).toEqual([]);
  });

  it('gives the last place to the menu when there are more pages', async () => {
    const { container, onOpenMenu } = await renderBar({ items: PAGES });

    expect(getLinkNames()).toEqual(['Dashboard', 'Users', 'Audit log', 'Home']);
    expect(await findAccessibilityProblems(container)).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'More pages' }));

    expect(onOpenMenu).toHaveBeenCalledOnce();
  });

  it('marks the current page, and only that one', async () => {
    await renderBar({ items: PAGES, path: '/dashboard/users/usr_0009' });

    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Users');
    expect(screen.getByRole('button', { name: 'More pages' })).not.toHaveAttribute('aria-current');
  });

  it('marks the menu when the current page is in there', async () => {
    await renderBar({ items: PAGES, path: '/dashboard/settings' });

    expect(screen.queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More pages' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('does not mistake a page for the one above it in the address', async () => {
    // Dashboard is the last entry now, so it is in the menu.
    await renderBar({ items: PAGES.toReversed(), path: '/dashboard/settings' });

    expect(screen.getByRole('link', { current: 'page' })).toHaveTextContent('Settings');
    expect(screen.getByRole('button', { name: 'More pages' })).not.toHaveAttribute('aria-current');
  });

  it('tells the page how much it covers, because long names make it higher', async () => {
    pretendHeight(88);
    const { style } = document.documentElement;

    const { unmount } = await renderBar({ items: PAGES });
    expect(style.getPropertyValue('--bottom-inset')).toBe('88px');

    unmount();
    expect(style.getPropertyValue('--bottom-inset')).toBe('');
  });
});
