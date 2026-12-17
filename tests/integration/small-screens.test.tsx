import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { getNavigationItems } from '@/app/config/navigation';
import { setMediaQuery } from '@tests/support/media-queries';
import { renderApp } from '@tests/support/renderApp';

const LARGE_SCREEN = '(min-width: 64rem)';
const TALL_SCREEN = '(min-height: 30rem)';

const config = vi.hoisted(() => ({ hasManyPages: false }));

vi.mock(import('@/app/config/navigation'), async (importOriginal) => {
  const original = await importOriginal();

  return {
    // The template has four pages. A project that grows has more than fit into the bar.
    getNavigationItems: (role: Parameters<typeof getNavigationItems>[0]) => {
      const items = original.getNavigationItems(role);
      const moreItems = items.map((item) => ({ ...item, label: `${item.label} of the team` }));

      return config.hasManyPages ? [...items, ...moreItems] : items;
    },
  };
});

/** The bar comes last. jsdom knows no CSS, so the column of large screens is in the page as well. */
async function findBar(): Promise<HTMLElement> {
  const navigations = await screen.findAllByRole('navigation', { name: 'Main' });
  expect(navigations).toHaveLength(2);

  return navigations.at(-1) ?? document.body;
}

describe('the navigation of a phone', () => {
  beforeEach(() => {
    config.hasManyPages = false;
  });

  it('is a bar at the bottom, so nothing has to be opened first', async () => {
    setMediaQuery(TALL_SCREEN, true);
    const { user } = renderApp({ path: '/dashboard' });
    const bar = await findBar();
    expect(screen.queryByRole('button', { name: 'Open navigation' })).not.toBeInTheDocument();

    await user.click(within(bar).getByRole('link', { name: 'Users' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument();
    expect(within(bar).getByRole('link', { current: 'page' })).toHaveTextContent('Users');
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('is a button in the header while the window is too low for the bar', async () => {
    setMediaQuery(TALL_SCREEN, true);
    renderApp({ path: '/dashboard' });
    await findBar();

    act(() => setMediaQuery(TALL_SCREEN, false));

    expect(screen.getByRole('button', { name: 'Open navigation' })).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Main' })).toHaveLength(1);
  });

  it('leaves the bar out on a large screen', async () => {
    setMediaQuery(TALL_SCREEN, true);
    setMediaQuery(LARGE_SCREEN, true);
    renderApp({ path: '/dashboard' });

    expect(await screen.findAllByRole('navigation', { name: 'Main' })).toHaveLength(1);
  });

  it('opens the menu with every page when the bar has no place for all of them', async () => {
    config.hasManyPages = true;
    setMediaQuery(TALL_SCREEN, true);
    const { user } = renderApp({ path: '/dashboard' });
    const menuButton = within(await findBar()).getByRole('button', { name: 'More pages' });

    await user.click(menuButton);
    const menu = within(screen.getByRole('dialog', { name: 'Navigation' }));
    expect(menu.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(
      menu.getAllByRole('link', { name: /(Dashboard|Users|Audit log|Settings)/ }),
    ).toHaveLength(8);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(menuButton).toHaveFocus());

    await user.click(menuButton);
    await user.click(screen.getByRole('link', { name: 'Settings of the team' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('the user list on a phone', () => {
  it('names the role below the person, because there is no room for its column', async () => {
    renderApp({ path: '/dashboard/users' });

    const link = await screen.findByRole('link', { name: 'Priya Nair' });

    expect(screen.getByRole('cell', { name: /^Priya Nair.*Editor$/ })).toContainElement(link);
  });
});
