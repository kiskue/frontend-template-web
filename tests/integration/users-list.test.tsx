import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';

import { usePreferencesStore } from '@/stores/preferences.store';
import { createDeferred } from '@tests/support/deferred';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

/** Returns the names in the list, from top to bottom. */
function getListedNames() {
  return screen
    .getAllByRole('link')
    .filter((link) => link.closest('table'))
    .map((link) => link.textContent);
}

async function waitForList() {
  await waitFor(() => expect(getListedNames()).not.toHaveLength(0));
}

describe('the user list', () => {
  it('starts with the newest people', async () => {
    renderApp({ path: '/dashboard/users' });

    await waitForList();

    expect(getListedNames()).toHaveLength(10);
    expect(getListedNames().slice(0, 3)).toEqual(['Priya Nair', 'Tomás Rivera', 'Aiko Tanaka']);
    expect(screen.getByText('Showing 1 to 10 of 57')).toBeInTheDocument();
  });

  it('searches and keeps the search in the URL', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users?page=3' });
    await waitForList();

    await user.type(screen.getByRole('searchbox', { name: 'Search users' }), 'sofia');

    await waitFor(() => expect(getListedNames()).toEqual(['Sofia Marchetti']));
    expect(router.state.location.href).toBe('/dashboard/users?search=sofia');
  });

  it('adds nothing to the browser history while someone types', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users' });
    await waitForList();

    await user.type(screen.getByRole('searchbox', { name: 'Search users' }), 'sofia');
    await waitFor(() => expect(getListedNames()).toEqual(['Sofia Marchetti']));

    expect(router.history).toHaveLength(1);
  });

  it('lets a click on a person win over a search that has not started yet', async () => {
    const { user } = renderApp({ path: '/dashboard/users?role=editor' });
    const link = await screen.findByRole('link', { name: 'Priya Nair' });
    const { promise: isAnswerAllowed, resolve: allowAnswer } = createDeferred();
    server.use(http.get('/api/users/:userId', () => isAnswerAllowed));

    await user.type(screen.getByRole('searchbox', { name: 'Search users' }), 'x');
    await user.click(link);
    // The search starts after a pause of 300 milliseconds, while the person is still loading.
    await delay(400);
    allowAnswer();

    expect(await screen.findByRole('heading', { name: 'Priya Nair' })).toBeInTheDocument();
  });

  it('brings the filters back when someone goes back', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users?search=sofia' });
    await user.click(await screen.findByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Showing 1 to 10 of 57')).toBeInTheDocument();

    act(() => router.history.back());

    await waitFor(() => expect(getListedNames()).toEqual(['Sofia Marchetti']));
    expect(screen.getByRole('searchbox', { name: 'Search users' })).toHaveValue('sofia');
  });

  it('combines filters and removes them all at once', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users' });
    await waitForList();

    await user.click(screen.getByRole('combobox', { name: 'Filter by role' }));
    await user.click(screen.getByRole('option', { name: 'Admin' }));
    await user.click(await screen.findByRole('combobox', { name: 'Filter by status' }));
    await user.click(screen.getByRole('option', { name: 'Suspended' }));
    const emptyMessage = await screen.findByText('No users match your filters');
    expect(router.state.location.search).toMatchObject({ role: 'admin', status: 'suspended' });

    const table = screen.getByRole('table', { name: 'Users' });
    expect(table).toContainElement(emptyMessage);
    await user.click(within(table).getByRole('button', { name: 'Clear filters' }));

    await waitForList();
    expect(router.state.location.href).toBe('/dashboard/users');
  });

  it('sorts by the column that is clicked', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users' });
    await waitForList();

    await user.click(screen.getByRole('button', { name: 'Name' }));

    await waitFor(() => expect(getListedNames()[0]).toBe('Adaeze Nwosu'));
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    expect(router.state.location.search).toMatchObject({ sort: 'name', order: 'asc' });
  });

  it('starts with the access that ends first, so that someone can review it', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await waitForList();

    await user.click(screen.getByRole('button', { name: /^Access ends/ }));

    await waitFor(() => expect(getListedNames()[0]).toBe('Agnes Virtanen'));
    const [, ended, next] = screen.getAllByRole('row');
    expect(ended).toHaveTextContent(/Ended \w{3} \d/);
    expect(next).toHaveTextContent('Oliver Hughes');
    expect(next).not.toHaveTextContent('Ended');
  });

  it('moves between pages and remembers how many rows someone wants', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await waitForList();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Showing 11 to 20 of 57')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    await user.click(screen.getByRole('option', { name: '50' }));

    expect(await screen.findByText('Showing 1 to 50 of 57')).toBeInTheDocument();
    expect(usePreferencesStore.getState().pageSize).toBe(50);
  });

  it('forgets who was selected when it shows other people', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await user.click(await screen.findByRole('checkbox', { name: 'Select Priya Nair' }));
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Showing 11 to 20 of 57')).toBeInTheDocument();

    const searchField = screen.getByRole('searchbox', { name: 'Search users' });
    await user.type(searchField, 'priya');

    await waitFor(() => expect(getListedNames()).toEqual(['Priya Nair']));
    expect(searchField).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: 'Select Priya Nair' })).not.toBeChecked();
  });

  it('announces a selection in a line that was there before', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await waitForList();
    const announcements = screen.getAllByRole('status');

    await user.click(screen.getByRole('checkbox', { name: 'Select Priya Nair' }));

    expect(announcements.map(({ textContent }) => textContent)).toContain('1 user selected');
  });

  it('works with a damaged URL', async () => {
    renderApp({ path: '/dashboard/users?page=zero&sort=password&role=king' });

    await waitForList();

    expect(screen.getByText('Showing 1 to 10 of 57')).toBeInTheDocument();
  });

  it('helps someone who lands past the last page', async () => {
    const { user } = renderApp({ path: '/dashboard/users?page=99' });

    await user.click(await screen.findByRole('button', { name: 'Go to the first page' }));

    expect(await screen.findByText('Showing 1 to 10 of 57')).toBeInTheDocument();
  });

  it('recovers when the server answers again', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    server.use(
      http.get('/api/users', () => HttpResponse.json({ detail: 'No access' }, { status: 403 }), {
        once: true,
      }),
    );

    expect(await screen.findByText('The users could not be loaded')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitForList();
  });
});

describe('the keyboard focus in the user list', () => {
  const getList = () => screen.getByRole('region', { name: 'User list' });

  it('stays in the list when the button with the focus disappears', async () => {
    const { user } = renderApp({ path: '/dashboard/users?status=suspended' });
    await waitForList();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(getList()).toHaveFocus());

    await user.click(await screen.findByRole('checkbox', { name: 'Select Priya Nair' }));
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    await waitFor(() => expect(getList()).toHaveFocus());
  });

  it('stays on the number of rows when the open page does not exist with the new one', async () => {
    const { user } = renderApp({ path: '/dashboard/users?page=3' });
    await waitForList();

    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    await user.click(screen.getByRole('option', { name: '50' }));

    expect(await screen.findByText('Showing 1 to 50 of 57')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Rows per page' })).toHaveFocus();
  });

  it('stays in the list when the next page cannot be loaded', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await waitForList();
    server.use(http.get('/api/users', () => new HttpResponse(null, { status: 403 })));

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('The users could not be loaded')).toBeInTheDocument();
    expect(getList()).toHaveFocus();
  });

  it('stays in the list when someone leaves an empty page', async () => {
    const { user } = renderApp({ path: '/dashboard/users?page=99' });
    const button = await screen.findByRole('button', { name: 'Go to the first page' });
    server.use(http.get('/api/users', () => createDeferred().promise));

    await user.click(button);

    await waitFor(() => expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true'));
    expect(getList()).toHaveFocus();
    // Nobody knows yet what is on the first page.
    expect(screen.queryByText('No users yet')).not.toBeInTheDocument();
  });
});

describe('the page of one user', () => {
  it('opens from the list and shows the details', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users' });

    await user.click(await screen.findByRole('link', { name: 'Sofia Marchetti' }));

    expect(await screen.findByRole('heading', { name: 'Sofia Marchetti' })).toBeInTheDocument();
    expect(screen.getByText('sofia.marchetti@example.com')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboard/users/usr_0009');
  });

  it('says so when the user does not exist', async () => {
    renderApp({ path: '/dashboard/users/usr_unknown' });

    expect(await screen.findByText('This user does not exist')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to all users' })).toBeInTheDocument();
  });
});
