import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { createDeferred } from '@tests/support/deferred';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

describe('the dashboard', () => {
  it('shows the key figures, each with a link to the people behind it', async () => {
    const { user, router } = renderApp({ path: '/dashboard' });

    expect(await screen.findByRole('link', { name: /^All users\s*57$/ })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /^Suspended\s*5$/ }));

    expect(await screen.findByText('Showing 1 to 5 of 5')).toBeInTheDocument();
    expect(router.state.location.href).toBe('/dashboard/users?status=suspended');
  });

  it('offers the numbers of the chart as a table', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    await screen.findByRole('link', { name: /^All users\s*57$/ });

    await user.click(screen.getByRole('button', { name: 'Show table' }));

    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(13);
    expect(screen.getByRole('button', { name: 'Show chart' })).toBeInTheDocument();
  });

  it('loads older activity on request', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    const button = await screen.findByRole('button', { name: 'Show older activity' });
    const getActivities = () => within(document.body).getAllByRole('time');
    expect(getActivities().length).toBeLessThan(8);

    await user.click(button);

    await waitFor(() => expect(getActivities().length).toBeGreaterThan(10));
    expect(button).toHaveFocus();
  });

  it('says when there is no older activity, and keeps the focus', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    const button = await screen.findByRole('button', { name: 'Show older activity' });

    while (button.textContent !== 'No older activity') {
      await user.click(button);
      await waitFor(() => expect(button).not.toHaveTextContent('Loading'));
    }

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps the focus on the button while it refreshes the figures', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    await screen.findByRole('link', { name: /^All users\s*57$/ });
    const button = screen.getByRole('button', { name: 'Refresh' });
    await waitFor(() => expect(button).not.toHaveAttribute('aria-disabled'));
    server.use(http.get('/api/dashboard/summary', () => createDeferred().promise));

    await user.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
  });

  it('keeps the activity when only the figures fail', async () => {
    const { user } = renderApp({ path: '/dashboard' });
    server.use(
      http.get('/api/dashboard/summary', () => new HttpResponse(null, { status: 403 }), {
        once: true,
      }),
    );

    expect(await screen.findByText('The figures could not be loaded')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Show older activity' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /^All users\s*57$/ })).toBeInTheDocument();
  });
});

describe('the sidebar', () => {
  it('names its links in tooltips when only the icons are left', async () => {
    const { user } = renderApp({ path: '/dashboard' });

    await user.click(await screen.findByRole('button', { name: 'Collapse sidebar' }));
    await user.hover(screen.getByRole('link', { name: 'Users' }));

    expect(await screen.findByRole('tooltip', { name: 'Users' })).toBeInTheDocument();
  });
});
