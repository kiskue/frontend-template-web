import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import type { User } from '@/features/users';
import type { MockDatabase } from '@/mocks/database';
import { createDeferred } from '@tests/support/deferred';
import { renderApp } from '@tests/support/renderApp';
import { changeRole, openActions } from '@tests/support/rowActions';
import { server } from '@tests/support/server';

async function startDeleting(user: UserEvent, name: string) {
  await openActions(user, name);
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));

  return screen.getByRole('alertdialog', { name: `Delete ${name}?` });
}

async function deletePage(user: UserEvent) {
  await user.click(await screen.findByRole('checkbox', { name: 'Select all rows on this page' }));
  await user.click(screen.getByRole('button', { name: 'Delete selected' }));
  await user.click(screen.getByRole('button', { name: /^Delete \d+ users$/ }));
}

function findUser(database: MockDatabase, userId: string) {
  return database.read().users.find(({ id }) => id === userId);
}

/** Changes a user behind the back of the app, as another administrator would. */
function changeUser(database: MockDatabase, userId: string, changes: Partial<User>) {
  const { users } = database.read();
  database.write({
    users: users.map((user) => (user.id === userId ? { ...user, ...changes } : user)),
  });

  return users.filter(({ id }) => id === userId);
}

function getRow(name: string) {
  return screen.getByRole('row', { name: new RegExp(name) });
}

describe('adding a user', () => {
  async function openForm(user: UserEvent) {
    await user.click(await screen.findByRole('button', { name: 'Add user' }));
    expect(screen.getByRole('dialog', { name: /^Add/ })).toBeInTheDocument();
  }

  it('validates, saves and shows the new person in the list', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });
    await openForm(user);

    await user.click(screen.getByRole('button', { name: 'Add user' }));
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Email address')).toBeInvalid();

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: 'Add user' }));

    expect(await screen.findByText('Ada Lovelace was added')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(database.read().users.at(-1)).toMatchObject({ role: 'viewer', status: 'invited' });
  });

  it('keeps the form open when the server does not accept a value', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await openForm(user);

    await user.type(screen.getByLabelText('Full name'), 'Priya Nair');
    await user.type(screen.getByLabelText('Email address'), 'priya.nair@example.com');
    await user.click(screen.getByRole('button', { name: 'Add user' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
        'Another user already has this email address',
      ),
    );
    expect(screen.getByLabelText('Full name')).toHaveValue('Priya Nair');
  });

  it('does not mistake a half-typed end date for no end date', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });
    await openForm(user);
    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');

    const endDate = screen.getByLabelText(/^Access ends/);
    // This is how browsers report a date without a year. jsdom cannot do it on its own.
    Object.defineProperty(endDate, 'validity', { value: { badInput: true } });
    await user.click(endDate);
    await user.click(screen.getByRole('button', { name: 'Add user' }));

    expect(endDate).toHaveAccessibleDescription(/Choose a valid date$/);
    expect(database.read().users).toHaveLength(57);
  });

  it('compares the two dates', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    await openForm(user);
    const endDate = screen.getByLabelText(/^Access ends/);

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-03-10' } });
    fireEvent.change(endDate, { target: { value: '2026-03-01' } });
    await user.click(screen.getByRole('button', { name: 'Add user' }));
    expect(endDate).toHaveAccessibleDescription(/Choose a day after the start date$/);

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-02-01' } });
    await waitFor(() => expect(endDate).toBeValid());
  });
});

describe('editing a user', () => {
  async function openForm(user: UserEvent) {
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('dialog', { name: /^Edit/ })).toBeInTheDocument();
  }

  it('shows a new name of your own in the account menu as well', async () => {
    const { user } = renderApp({ path: '/dashboard/users/usr_super_admin' });
    await openForm(user);

    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'Dana Reyes');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('button', { name: 'DR, account menu for Dana Reyes' }),
    ).toBeInTheDocument();
  });

  it('asks for a reason when someone is suspended', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001' });
    await openForm(user);
    expect(screen.queryByLabelText('Reason for the suspension')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Suspended' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Say why this user is suspended')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Reason for the suspension'), 'Lost laptop');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes to Priya Nair were saved')).toBeInTheDocument();
    expect(screen.getByText('Lost laptop')).toBeInTheDocument();
    expect(database.read().users.find(({ id }) => id === 'usr_0001')).toMatchObject({
      status: 'suspended',
      suspensionReason: 'Lost laptop',
    });
  });

  it('keeps what someone else changed in the meantime', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001' });
    await openForm(user);
    const suspension = { status: 'suspended', suspensionReason: 'Lost laptop' } as const;
    const [before] = changeUser(database, 'usr_0001', suspension);

    await user.type(screen.getByLabelText('Full name'), '-Smith');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes to Priya Nair-Smith were saved')).toBeInTheDocument();
    expect(findUser(database, 'usr_0001')).toEqual({
      ...before,
      ...suspension,
      name: 'Priya Nair-Smith',
    });
  });

  it('says nothing about a suspension that was only considered', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001' });
    await openForm(user);
    const suspension = { status: 'suspended', suspensionReason: 'Lost laptop' } as const;
    changeUser(database, 'usr_0001', suspension);

    await user.click(screen.getByRole('radio', { name: 'Suspended' }));
    await user.type(screen.getByLabelText('Reason for the suspension'), 'On leave');
    await user.click(screen.getByRole('radio', { name: 'Invited' }));
    await user.type(screen.getByLabelText('Full name'), '-Smith');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes to Priya Nair-Smith were saved')).toBeInTheDocument();
    expect(findUser(database, 'usr_0001')).toMatchObject(suspension);
  });

  it('removes the reason together with the suspension', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001' });
    changeUser(database, 'usr_0001', { status: 'suspended', suspensionReason: 'Lost laptop' });
    await openForm(user);

    await user.click(screen.getByRole('radio', { name: 'Active' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes to Priya Nair were saved')).toBeInTheDocument();
    expect(findUser(database, 'usr_0001')).toMatchObject({
      status: 'active',
      suspensionReason: null,
    });
  });

  it('updates the list when someone else deleted the user in the meantime', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });
    await openActions(user, 'Priya Nair');
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const { users } = database.read();
    database.write({ users: users.filter(({ name }) => name !== 'Priya Nair') });

    await user.type(await screen.findByLabelText('Full name'), '-Smith');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This user does not exist.');
    expect(await screen.findByText('Showing 1 to 10 of 56')).toBeInTheDocument();
  });

  it('sends nothing when nothing was changed', async () => {
    const onPatch = vi.fn();
    const { user } = renderApp({ path: '/dashboard/users/usr_0001' });
    server.use(http.patch('/api/users/:userId', onPatch));
    await openForm(user);

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onPatch).not.toHaveBeenCalled();
  });

  it('shows a refusal that belongs to no field above the form', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001', role: 'admin' });
    await openForm(user);
    changeUser(database, 'usr_0001', { role: 'super_admin' });

    await user.type(screen.getByLabelText(/^Notes/), 'Works from home.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to do this.',
    );
  });
});

describe('someone who becomes an admin while another admin works on them', () => {
  it('is not mistaken for the person who is signed in', async () => {
    const { user, database, queryClient } = renderApp({
      path: '/dashboard/users/usr_0001',
      role: 'admin',
    });
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    changeUser(database, 'usr_0001', { role: 'admin' });

    await queryClient.refetchQueries({ queryKey: ['users'] });

    expect(await screen.findByText('Only a super admin can change this account.')).toBeVisible();
    expect(screen.queryByText(/their own/)).not.toBeInTheDocument();
  });

  it('is off limits as soon as the server has refused a change', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001', role: 'admin' });
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    changeUser(database, 'usr_0001', { role: 'admin' });

    await user.type(screen.getByLabelText(/^Notes/), 'Works from home.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Only a super admin can change this account.')).toBeVisible();
  });

  it('is not part of a selection anymore', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users', role: 'admin' });
    await user.click(await screen.findByRole('checkbox', { name: 'Select Priya Nair' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Aiko Tanaka' }));
    changeUser(database, 'usr_0001', { role: 'admin' });

    await user.click(screen.getByRole('button', { name: 'Delete selected' }));
    await user.click(screen.getByRole('button', { name: 'Delete 2 users' }));
    expect(await screen.findByText('You do not have permission to do this.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('1 user selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Select Priya Nair' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Select Priya Nair' })).not.toBeChecked();
  });
});

describe('changing a role', () => {
  /** Lets a test look at the page while the server is still working. */
  function holdUpdates() {
    const { promise, resolve: release } = createDeferred();
    const onRequest = vi.fn();

    return {
      onRequest,
      release,
      wait: () => {
        onRequest();

        return promise;
      },
    };
  }

  /** From now on, the list shows only what the app itself puts into the cache. */
  async function freezeList() {
    await screen.findByRole('link', { name: 'Priya Nair' });
    server.use(http.get('/api/users', () => createDeferred().promise));
  }

  it('shows the new role before the server has answered', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });
    const updates = holdUpdates();
    server.use(http.patch('/api/users/:userId', updates.wait));

    await changeRole(user, 'Priya Nair', 'Viewer');
    await waitFor(() => expect(updates.onRequest).toHaveBeenCalledOnce());
    expect(getRow('Priya Nair')).toHaveTextContent('Viewer');
    expect(database.read().users.find(({ name }) => name === 'Priya Nair')?.role).toBe('editor');

    updates.release();
    // Screen readers say nothing about a cell that changes, so a message has to.
    expect(await screen.findByText('The role of Priya Nair is now Viewer')).toBeInTheDocument();
    expect(database.read().users.find(({ name }) => name === 'Priya Nair')?.role).toBe('viewer');
    expect(getRow('Priya Nair')).toHaveTextContent('Viewer');
  });

  it('brings the old role back when the server refuses', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    const updates = holdUpdates();
    await freezeList();
    server.use(
      http.patch('/api/users/:userId', async () => {
        await updates.wait();

        return HttpResponse.json({ detail: 'Only owners can do this.' }, { status: 403 });
      }),
    );

    await changeRole(user, 'Priya Nair', 'Viewer');
    await waitFor(() => expect(getRow('Priya Nair')).toHaveTextContent('Viewer'));
    updates.release();

    expect(await screen.findByText('The role was not changed')).toBeInTheDocument();
    expect(screen.getByText('Only owners can do this.')).toBeInTheDocument();
    await waitFor(() => expect(getRow('Priya Nair')).toHaveTextContent('Editor'));
  });

  it('has to wait until the last change of the same person is done', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    const updates = holdUpdates();
    server.use(http.patch('/api/users/:userId', updates.wait));

    await changeRole(user, 'Priya Nair', 'Viewer');
    await openActions(user, 'Priya Nair');
    expect(screen.getByRole('menuitem', { name: 'Change role' })).toHaveAttribute('aria-disabled');

    updates.release();
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Change role' })).not.toHaveAttribute(
        'aria-disabled',
      ),
    );
  });

  it('takes back only the change that was refused', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });
    const updates = holdUpdates();
    await freezeList();
    server.use(
      http.patch('/api/users/usr_0001', async () => {
        await updates.wait();

        return new HttpResponse(null, { status: 403 });
      }),
    );

    await changeRole(user, 'Priya Nair', 'Viewer');
    await changeRole(user, 'Aiko Tanaka', 'Editor');
    updates.release();

    expect(await screen.findByText('The role was not changed')).toBeInTheDocument();
    await waitFor(() => expect(getRow('Priya Nair')).toHaveTextContent('Editor'));
    expect(getRow('Aiko Tanaka')).toHaveTextContent('Editor');
  });

  it('keeps the focus in the list when the person no longer belongs there', async () => {
    const { user } = renderApp({ path: '/dashboard/users?role=editor' });

    await changeRole(user, 'Priya Nair', 'Viewer');

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Priya Nair' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('region', { name: 'User list' })).toHaveFocus();
  });

  it('leaves nothing behind when the session has ended in the meantime', async () => {
    const { user, database, queryClient } = renderApp({ path: '/dashboard/users' });
    await screen.findByRole('link', { name: 'Priya Nair' });
    database.write({ session: null });

    await changeRole(user, 'Priya Nair', 'Viewer');

    expect(await screen.findByText(/^Your session has ended/)).toBeInTheDocument();
    await waitFor(() => expect(queryClient.getQueriesData({ queryKey: ['users'] })).toEqual([]));
  });
});

describe('deleting users', () => {
  it('does nothing when someone changes their mind', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });

    const dialog = await startDeleting(user, 'Priya Nair');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(database.read().users).toHaveLength(57);
  });

  it('removes the person from the list', async () => {
    const { user } = renderApp({ path: '/dashboard/users' });

    const dialog = await startDeleting(user, 'Priya Nair');
    await user.click(within(dialog).getByRole('button', { name: 'Delete user' }));

    expect(await screen.findByText('Priya Nair was deleted')).toBeInTheDocument();
    expect(await screen.findByText('Showing 1 to 10 of 56')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Priya Nair' })).not.toBeInTheDocument();
  });

  it('deletes everyone who is selected', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users' });

    await user.click(await screen.findByRole('checkbox', { name: 'Select Priya Nair' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Aiko Tanaka' }));
    expect(screen.getByText('2 users selected')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete selected' }));
    await user.click(screen.getByRole('button', { name: 'Delete 2 users' }));

    expect(await screen.findByText('Showing 1 to 10 of 55')).toBeInTheDocument();
    expect(database.read().users.map(({ name }) => name)).not.toContain('Aiko Tanaka');
    expect(screen.queryByText(/ selected$/)).not.toBeInTheDocument();
  });

  it('stays on the page while there are more users behind it', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users?page=2' });

    await deletePage(user);

    expect(await screen.findByText('Showing 11 to 20 of 47')).toBeInTheDocument();
    expect(router.state.location.search).toMatchObject({ page: 2 });
  });

  it('steps back when nobody is left on the last page', async () => {
    const { user, router } = renderApp({
      path: '/dashboard/users?sort=name&order=asc&page=6',
    });

    await deletePage(user);

    expect(await screen.findByText('Showing 41 to 50 of 50')).toBeInTheDocument();
    expect(router.state.location.search).toMatchObject({ page: 5 });
  });

  it('never selects your own account', async () => {
    // Finds Dana Whitfield, Aiko Tanaka and Hiro Watanabe.
    const { user } = renderApp({ path: '/dashboard/users?search=ana' });
    expect(await screen.findByRole('checkbox', { name: 'Select Dana Whitfield' })).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }));

    expect(screen.getByText('2 users selected')).toBeInTheDocument();
  });

  it('does not offer to remove your own access', async () => {
    const { user } = renderApp({ path: '/dashboard/users?search=dana' });

    await openActions(user, 'Dana Whitfield');

    expect(screen.getByRole('menuitem', { name: 'Edit' })).not.toHaveAttribute('aria-disabled');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute('aria-disabled');
    expect(screen.getByRole('menuitem', { name: 'Change role' })).toHaveAttribute('aria-disabled');
  });

  it('returns to the list when the open user is deleted', async () => {
    const { user, router } = renderApp({ path: '/dashboard/users/usr_0009' });

    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete user' }));

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboard/users');
  });
});
