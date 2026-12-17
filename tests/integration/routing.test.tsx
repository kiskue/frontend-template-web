import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { findAccessibilityProblems } from '@tests/support/accessibility';
import { createDeferred } from '@tests/support/deferred';
import { setMediaQuery } from '@tests/support/media-queries';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

describe('navigation', () => {
  it('marks the current page, names the tab and moves the focus to the new page', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    const navigation = within(await screen.findByRole('navigation', { name: 'Main' }));
    const dashboardLink = navigation.getByRole('link', { name: 'Dashboard' });
    const usersLink = navigation.getByRole('link', { name: 'Users' });
    expect(dashboardLink).toHaveAttribute('aria-current', 'page');

    await user.click(usersLink);

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(usersLink).toHaveAttribute('aria-current', 'page');
    expect(dashboardLink).not.toHaveAttribute('aria-current');
    await waitFor(() => expect(document.title).toBe('Users - Test app'));
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('moves the focus as well when someone does not wait for the first page', async () => {
    const response = createDeferred();
    const { router } = renderApp({ path: '/dashboard/users/usr_0009' });
    server.use(http.get('/api/users/:userId', () => response.promise));
    await screen.findByText('Loading page');

    // Not with a click: on a slow computer, the links only appear together with the page.
    void router.navigate({ to: '/dashboard/settings' });

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('closes the menu of small screens when someone goes back', async () => {
    const { user, router } = renderApp({ path: '/dashboard' });
    await user.click(await screen.findByRole('link', { name: 'Settings' }));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const menu = screen.getByRole('dialog', { name: 'Navigation' });

    router.history.back();

    await waitFor(() => expect(menu).not.toBeInTheDocument());
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('closes the menu of small screens when the window becomes large', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    await user.click(await screen.findByRole('button', { name: 'Open navigation' }));
    const menu = screen.getByRole('dialog', { name: 'Navigation' });

    act(() => setMediaQuery('(min-width: 64rem)', true));

    await waitFor(() => expect(menu).not.toBeInTheDocument());
  });

  it('shows the way back as breadcrumbs', async () => {
    const { user } = renderApp({ path: '/dashboard/users/usr_0009' });
    const breadcrumbs = within(await screen.findByRole('navigation', { name: /breadcrumb/i }));

    expect(breadcrumbs.getByText('User details')).toHaveAttribute('aria-current', 'page');
    await user.click(breadcrumbs.getByRole('link', { name: 'Users' }));

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument();
  });

  it.each(['/dashboard', '/dashboard/settings', '/dashboard/users/usr_0009'])(
    'does not show %s without a session',
    async (path) => {
      const { router } = renderApp({ path, isSignedIn: false });

      expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
      expect(router.state.location.search).toMatchObject({ redirect: path });
    },
  );
});

describe('an address that does not exist', () => {
  it.each([
    ['/nowhere', 0],
    ['/dashboard/nowhere', 1],
  ])('%s gets an explanation inside the layout it belongs to', async (path, sidebarCount) => {
    renderApp({ path });

    expect(await screen.findByText('There is no page at this address')).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Page not found - Test app'));
    expect(screen.queryAllByRole('navigation', { name: 'Main' })).toHaveLength(sidebarCount);
  });
});

describe('a page that takes a while', () => {
  afterEach(() => vi.useRealTimers());

  it('says so, and appears as soon as it is ready', async () => {
    const answer = createDeferred();
    // This clock only moves when the test moves it, so a slow computer does not change the result.
    vi.useFakeTimers();
    renderApp({ path: '/dashboard/settings' });
    server.use(http.get('/api/auth/session', () => answer.promise));
    await vi.advanceTimersByTimeAsync(350);
    expect(screen.getByRole('status')).toHaveTextContent('Loading page');

    answer.resolve();
    const answeredAt = Date.now();
    await vi.waitFor(() => screen.getByRole('heading', { name: 'Settings' }), {
      interval: 1,
      timeout: 10_000,
    });

    expect(Date.now() - answeredAt).toBeLessThan(400);
  });
});

describe('a page that cannot be loaded', () => {
  it('explains the problem and works again after another try', async () => {
    // The app and the router report the failure that this test causes.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { user } = renderApp({ path: '/dashboard/users/usr_0009' });
    server.use(
      http.get('/api/users/:userId', () => new HttpResponse(null, { status: 403 }), {
        once: true,
      }),
    );

    expect(await screen.findByText('This page could not be shown')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Something went wrong');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Sofia Marchetti' })).toBeInTheDocument();
  });
});

describe('accessibility', () => {
  it.each([
    ['/', false, /./],
    ['/login', false, 'Sign in'],
    ['/register', false, /./],
    ['/dashboard', true, 'Dashboard'],
    ['/dashboard/users', true, 'Users'],
    ['/dashboard/users/usr_0009', true, 'Sofia Marchetti'],
    ['/dashboard/settings', true, 'Settings'],
  ])('finds no problems on %s', async (path, isSignedIn, heading) => {
    renderApp({ path, isSignedIn });
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();

    expect(await findAccessibilityProblems(document.body)).toEqual([]);
  });
});
