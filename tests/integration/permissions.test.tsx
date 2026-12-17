import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import type { UserRole } from '@/lib/permissions';
import type { MockDatabase } from '@/mocks/database';
import { findAccessibilityProblems } from '@tests/support/accessibility';
import { createDeferred } from '@tests/support/deferred';
import { renderApp } from '@tests/support/renderApp';
import { changeRole, openActions } from '@tests/support/rowActions';
import { server } from '@tests/support/server';

const NO_ACCESS = 'You do not have access to this page';

function setRole(database: MockDatabase, name: string, role: UserRole) {
  const { users } = database.read();
  database.write({ users: users.map((user) => (user.name === name ? { ...user, role } : user)) });
}

describe('the navigation', () => {
  it.each([
    ['super_admin', ['Dashboard', 'Users', 'Audit log', 'Settings']],
    ['admin', ['Dashboard', 'Users', 'Settings']],
    ['editor', ['Dashboard', 'Settings']],
    ['viewer', ['Dashboard', 'Settings']],
  ] as const)('shows the role %s only pages that open', async (role, pages) => {
    const { user } = renderApp({ path: '/dashboard', role });
    const navigation = within(await screen.findByRole('navigation', { name: 'Main' }));
    expect(navigation.getAllByRole('link').map((link) => link.textContent)).toEqual(pages);

    for (const page of pages) {
      await user.click(navigation.getByRole('link', { name: page }));
      expect(await screen.findByRole('heading', { level: 1, name: page })).toBeInTheDocument();
    }
  });
});

describe('a page that is off limits', () => {
  it.each(['/dashboard/users', '/dashboard/users/usr_0009'])(
    'explains itself at %s and asks the server for nothing',
    async (path) => {
      const onRequest = vi.fn();
      const { user, router } = renderApp({ path, role: 'editor' });
      server.use(http.get('/api/users', onRequest), http.get('/api/users/:userId', onRequest));

      expect(await screen.findByText(NO_ACCESS)).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('No access');
      await waitFor(() => expect(document.title).toBe('Users - Test app'));
      expect(router.state.location.href).toBe(path);
      expect(onRequest).not.toHaveBeenCalled();
      expect(await findAccessibilityProblems(document.body)).toEqual([]);

      await user.click(screen.getByRole('link', { name: 'Go to the dashboard' }));
      expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    },
  );

  it('closes as soon as the server refuses someone whose role has changed', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users', role: 'admin' });
    await screen.findByRole('link', { name: 'Priya Nair' });
    setRole(database, 'Camille Laurent', 'viewer');

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText(NO_ACCESS)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    // The button that had the focus is gone. Keyboards continue at the message.
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

describe('the dashboard without the right to manage users', () => {
  it('shows the figures, but neither the people behind them nor what others did', async () => {
    const onActivityRequest = vi.fn();
    renderApp({ path: '/dashboard', role: 'editor' });
    server.use(http.get('/api/dashboard/activity', onActivityRequest));

    expect(await screen.findByText('57')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^All users/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Recent activity')).not.toBeInTheDocument();
    expect(onActivityRequest).not.toHaveBeenCalled();
  });
});

describe('an admin', () => {
  it.each([
    ['super_admin', 'Dana Whitfield'],
    ['admin', 'Grace Kim'],
  ])('can only look at someone with the role %s', async (role, name) => {
    const { user } = renderApp({ path: `/dashboard/users?role=${role}`, role: 'admin' });

    expect(await screen.findByRole('checkbox', { name: `Select ${name}` })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toBeDisabled();
    await openActions(user, name);
    for (const action of ['Edit', 'Change role', 'Delete']) {
      expect(screen.getByRole('menuitem', { name: action })).toHaveAttribute('aria-disabled');
    }

    await user.click(screen.getByRole('menuitem', { name: 'View details' }));
    expect(
      await screen.findByText('Only a super admin can change this account.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('can give others only the roles below their own', async () => {
    const { user } = renderApp({ path: '/dashboard/users', role: 'admin' });

    await openActions(user, 'Priya Nair');
    await user.keyboard('c{ArrowRight}');
    expect(
      (await screen.findAllByRole('menuitemradio')).map((option) => option.textContent),
    ).toEqual(['Editor', 'Viewer']);
    await user.keyboard('{Escape}');

    await user.click(await screen.findByRole('button', { name: 'Add user' }));
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Editor',
      'Viewer',
    ]);
  });
});

describe('a change of who is an admin', () => {
  const GRACE = 'usr_0034';

  it.each([
    ['Priya Nair', 'Super admin', 'super_admin', /other admins included/],
    ['Priya Nair', 'Admin', 'admin', /everyone who is not an admin/],
    ['Grace Kim', 'Viewer', 'viewer', /loses access to the user list/],
  ])('asks before %s becomes %s', async (name, label, role, consequence) => {
    const { user, database } = renderApp({ path: `/dashboard/users?search=${name}` });
    const getPerson = () => database.read().users.find((person) => person.name === name);
    const oldRole = getPerson()?.role;

    await changeRole(user, name, label);
    const dialog = await screen.findByRole('alertdialog', { name: `Change the role of ${name}?` });
    expect(dialog).toHaveAccessibleDescription(consequence);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(getPerson()?.role).toBe(oldRole);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: `Actions for ${name}` })).toHaveFocus(),
    );

    await changeRole(user, name, label);
    await user.click(await screen.findByRole('button', { name: 'Change role' }));

    expect(await screen.findByText(`The role of ${name} is now ${label}`)).toBeInTheDocument();
    expect(getPerson()?.role).toBe(role);
  });

  it('is explained in the forms as well', async () => {
    const { user } = renderApp({ path: `/dashboard/users/${GRACE}` });
    const getRoleField = () => screen.getByRole('combobox', { name: 'Role' });
    const chooseRole = async (role: string) => {
      await user.click(getRoleField());
      await user.click(screen.getByRole('option', { name: role }));
    };

    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(getRoleField()).not.toHaveAccessibleDescription();
    await chooseRole('Viewer');
    expect(getRoleField()).toHaveAccessibleDescription(/loses access to the user list/);
    await chooseRole('Admin');
    expect(getRoleField()).not.toHaveAccessibleDescription();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    const breadcrumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
    await user.click(breadcrumbs.getByRole('link', { name: 'Users' }));
    await user.click(await screen.findByRole('button', { name: 'Add user' }));
    expect(getRoleField()).not.toHaveAccessibleDescription();
    await chooseRole('Super admin');
    expect(getRoleField()).toHaveAccessibleDescription(/other admins included/);
  });

  it('shows the new role only after the server has accepted it', async () => {
    const { user } = renderApp({ path: '/dashboard/users?search=Grace' });
    const { promise, resolve: refuse } = createDeferred();
    server.use(
      http.patch(`/api/users/${GRACE}`, async () => {
        await promise;

        return HttpResponse.json({ detail: 'Ask the owner of the project.' }, { status: 409 });
      }),
    );

    await changeRole(user, 'Grace Kim', 'Super admin');
    await user.click(await screen.findByRole('button', { name: 'Change role' }));
    expect(await screen.findByRole('button', { name: 'Changing role' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Grace Kim/, hidden: true })).not.toHaveTextContent(
      'Super admin',
    );
    refuse();

    expect(await screen.findByText('Ask the owner of the project.')).toBeInTheDocument();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });
});

describe('a super admin', () => {
  it('can make someone else a super admin', async () => {
    const { user, database } = renderApp({ path: '/dashboard/users/usr_0001' });
    await user.click(await screen.findByRole('button', { name: 'Edit' }));

    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(screen.getByRole('option', { name: 'Super admin' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(database.read().users.find(({ id }) => id === 'usr_0001')).toMatchObject({
        role: 'super_admin',
      }),
    );
  });
});

describe('the own account', () => {
  it.each([
    ['super_admin', 'Super admin'],
    ['admin', 'Admin'],
  ] as const)('of the role %s shows its role, but cannot change it', async (role, label) => {
    const { user, database } = renderApp({ path: '/dashboard', role });
    const userId = database.read().session?.userId;

    await user.click(await screen.findByRole('button', { name: /account menu/ }));
    expect(screen.getByRole('menu')).toHaveTextContent(label);
    await user.keyboard('{Escape}');

    const { user: secondUser } = renderApp({ path: `/dashboard/users/${userId}`, role });
    await secondUser.click(await screen.findByRole('button', { name: 'Edit' }));

    const roleField = screen.getByRole('combobox', { name: 'Role' });
    expect(roleField).toBeDisabled();
    expect(roleField).toHaveTextContent(label);
    expect(roleField).toHaveAccessibleDescription('Nobody can change their own role.');
    expect(screen.getByRole('radiogroup', { name: 'Status' })).toHaveAccessibleDescription(
      'Nobody can change their own status.',
    );
    for (const status of screen.getAllByRole('radio')) expect(status).toBeDisabled();
    expect(screen.getByLabelText(/^Access ends/)).toBeDisabled();
    expect(screen.getByLabelText(/^Access ends/)).toHaveAccessibleDescription(
      'Nobody can change the end of their own access.',
    );
  });
});
